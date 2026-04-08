# ============================================
# Match3 Game - 性能优化指南
# ============================================

## 客户端优化

### 1. 资源压缩

#### 构建优化
```typescript
// vite.config.ts 优化配置
export default defineConfig({
  build: {
    // 代码分割
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          game: ['./src/game/engine', './src/game/renderer'],
        },
      },
    },
    // 压缩选项
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
    // 资源内联阈值
    assetsInlineLimit: 4096,
  },
});
```

#### 图片优化
- 使用WebP格式 (比PNG/JPEG小25-35%)
- 实现响应式图片
- 使用图片懒加载
- 精灵图合并小图标

### 2. CDN配置建议

#### 推荐CDN服务商
| 服务商 | 特点 | 适用场景 |
|--------|------|---------|
| CloudFlare | 免费层功能丰富 | 小中型项目 |
| AWS CloudFront | 与AWS生态集成 | 大型项目 |
| 阿里云CDN | 国内节点多 | 国内用户为主 |
| 腾讯云CDN | 性价比高 | 预算有限 |

#### CDN配置
```nginx
# 静态资源缓存
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
    add_header Vary "Accept-Encoding";
}

# API响应不缓存
location /api/ {
    add_header Cache-Control "no-cache, no-store, must-revalidate";
}
```

### 3. 加载优化

#### 首屏加载
- 使用骨架屏
- 关键CSS内联
- 异步加载非关键JS
- 使用Preload/Prefetch

```html
<!-- 预加载关键资源 -->
<link rel="preload" href="/assets/game-engine.js" as="script">
<link rel="preload" href="/assets/main.css" as="style">

<!-- 预获取下一页资源 -->
<link rel="prefetch" href="/assets/level-select.js">
```

---

## 服务端优化

### 1. 数据库查询优化

#### 索引建议
```sql
-- 用户表
CREATE INDEX idx_users_nickname ON users(nickname);
CREATE INDEX idx_users_region ON users(region);
CREATE INDEX idx_users_created_at ON users(created_at);

-- 关卡进度表
CREATE INDEX idx_level_progress_user ON level_progress(user_id);
CREATE INDEX idx_level_progress_level ON level_progress(level_id);
CREATE INDEX idx_level_progress_score ON level_progress(highest_score DESC);

-- 排行榜表
CREATE INDEX idx_leaderboards_type ON leaderboards(board_type, level_id);
CREATE INDEX idx_leaderboards_score ON leaderboards(score DESC);
CREATE INDEX idx_leaderboards_region ON leaderboards(region);

-- 道具库存表
CREATE INDEX idx_item_inventory_user ON item_inventory(user_id);
```

#### 查询优化
```sql
-- 使用覆盖索引
SELECT user_id, level_id, highest_score 
FROM level_progress 
WHERE user_id = 'xxx';

-- 避免全表扫描
SELECT * FROM leaderboards 
WHERE board_type = 'level' 
  AND level_id = 1 
ORDER BY score DESC 
LIMIT 100;
```

### 2. Redis缓存策略

#### 缓存模式
```typescript
// 读取穿透模式
async function getLevelLeaderboard(levelId: number) {
  const cacheKey = `leaderboard:level:${levelId}`;
  
  // 1. 尝试从缓存获取
  let leaderboard = await redis.zrevrange(cacheKey, 0, 99, 'WITHSCORES');
  
  // 2. 缓存未命中，从数据库获取
  if (!leaderboard || leaderboard.length === 0) {
    leaderboard = await db.query('SELECT ...');
    
    // 3. 写入缓存 (设置过期时间)
    await Promise.all(
      leaderboard.map((entry, index) => 
        redis.zadd(cacheKey, entry.score, JSON.stringify(entry))
      )
    );
    await redis.expire(cacheKey, 300); // 5分钟过期
  }
  
  return leaderboard;
}
```

#### 缓存更新策略
| 策略 | 适用场景 | 说明 |
|------|---------|------|
| Cache Aside | 读多写少 | 应用负责读写缓存 |
| Write Through | 读写均衡 | 写入时同步更新缓存 |
| Write Behind | 写多读少 | 异步批量更新缓存 |

### 3. 连接池优化

```typescript
// PostgreSQL连接池配置
const pool = new Pool({
  max: 20,                    // 最大连接数
  min: 5,                     // 最小连接数
  idleTimeoutMillis: 30000,   // 空闲超时
  connectionTimeoutMillis: 2000, // 连接超时
  // 根据CPU核心数调整: max = CPU cores * 2 + 1
});

// Redis连接池配置
const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: parseInt(process.env.REDIS_PORT || '6379'),
  retryStrategy: (times) => {
    return Math.min(times * 50, 2000);
  },
  maxRetriesPerRequest: 3,
});
```

---

## 系统级优化

### 1. Docker优化

```dockerfile
# 多阶段构建减小镜像
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
# ... 其他配置
```

### 2. Nginx优化

```nginx
# /etc/nginx/nginx.conf
worker_processes auto;
worker_rlimit_nofile 65535;

events {
    worker_connections 4096;
    use epoll;
    multi_accept on;
}

http {
    # 开启压缩
    gzip on;
    gzip_vary on;
    gzip_comp_level 6;
    gzip_types text/plain text/css application/json application/javascript;
    
    # 开启缓存
    open_file_cache max=100000 inactive=20s;
    open_file_cache_valid 30s;
    open_file_cache_min_uses 2;
    open_file_cache_errors on;
    
    # 连接优化
    keepalive_timeout 30;
    keepalive_requests 1000;
    
    # 缓冲区优化
    client_body_buffer_size 128k;
    client_max_body_size 50m;
    client_header_buffer_size 1k;
    large_client_header_buffers 4 4k;
}
```

### 3. 内核参数优化

```bash
# /etc/sysctl.conf
# 增加文件描述符
fs.file-max = 655360

# TCP优化
net.ipv4.tcp_tw_reuse = 1
net.ipv4.tcp_fin_timeout = 30
net.ipv4.tcp_keepalive_time = 1200
net.ipv4.tcp_max_syn_backlog = 8192
net.ipv4.tcp_max_tw_buckets = 5000

# 内存优化
net.core.rmem_max = 16777216
net.core.wmem_max = 16777216
net.ipv4.tcp_rmem = 4096 87380 16777216
net.ipv4.tcp_wmem = 4096 65536 16777216
```

---

## 性能监控指标

### 关键指标

| 指标 | 目标值 | 告警阈值 |
|------|--------|---------|
| 页面加载时间 | < 2s | > 5s |
| API响应时间 (P95) | < 200ms | > 500ms |
| 数据库查询时间 | < 50ms | > 200ms |
| Redis命中率 | > 95% | < 90% |
| CPU使用率 | < 60% | > 80% |
| 内存使用率 | < 70% | > 85% |
| 错误率 | < 0.1% | > 1% |

### 监控工具

```bash
# 实时性能监控
docker stats

# 数据库性能
SELECT * FROM pg_stat_statements ORDER BY total_time DESC LIMIT 10;

# Redis性能
redis-cli INFO stats
redis-cli SLOWLOG get 10
```
