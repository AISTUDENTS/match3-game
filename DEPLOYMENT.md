# ============================================
# Match3 Game - 部署指南
# ============================================

## 快速开始 (本地开发)

### 1. 环境准备

```bash
# 安装依赖
docker --version
docker-compose --version

# 克隆项目
git clone <repository-url>
cd match3-game
```

### 2. 配置环境变量

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑配置 (可选，使用默认即可本地运行)
nano .env
```

### 3. 一键启动

```bash
# 启动所有服务
docker-compose up -d

# 查看状态
docker-compose ps

# 查看日志
docker-compose logs -f
```

服务启动后访问:
- 游戏客户端: http://localhost:8080
- 游戏服务端: http://localhost:3000
- 数据库: localhost:5432
- Redis: localhost:6379

### 4. 初始化数据库

```bash
# 执行数据库迁移
chmod +x infra/scripts/migrate.sh
./infra/scripts/migrate.sh init

# 插入测试数据
./infra/scripts/migrate.sh seed
```

---

## 生产环境部署

### 系统要求

| 组件 | 最低配置 | 推荐配置 |
|------|---------|---------|
| CPU | 2核 | 4核+ |
| 内存 | 4GB | 8GB+ |
| 磁盘 | 20GB SSD | 50GB+ SSD |
| 网络 | 10Mbps | 100Mbps+ |

### 部署步骤

#### 1. 准备服务器

```bash
# 安装Docker
curl -fsSL https://get.docker.com | sh

# 安装Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# 创建项目目录
mkdir -p /opt/match3-game
cd /opt/match3-game
```

#### 2. 上传代码

```bash
# 方式1: 从Git拉取
git clone <repository-url> .

# 方式2: 直接上传
tar -czf match3-game.tar.gz .
scp match3-game.tar.gz root@your-server:/opt/match3-game/
tar -xzf match3-game.tar.gz
```

#### 3. 配置生产环境

```bash
# 复制并编辑环境变量
cp .env.example .env
nano .env
```

关键配置项:
```env
NODE_ENV=production
DB_PASSWORD=your_strong_password_here
JWT_SECRET=$(openssl rand -base64 32)
DOMAIN=your-domain.com
SSL_EMAIL=admin@your-domain.com
```

#### 4. 配置SSL证书

```bash
# 自动配置Let's Encrypt
chmod +x infra/deploy/deploy.sh
./infra/deploy/deploy.sh ssl
```

或手动配置:
```bash
# 安装certbot
sudo apt install certbot

# 获取证书
sudo certbot certonly --standalone -d your-domain.com

# 复制证书
cp /etc/letsencrypt/live/your-domain.com/fullchain.pem infra/nginx/ssl/
cp /etc/letsencrypt/live/your-domain.com/privkey.pem infra/nginx/ssl/
```

#### 5. 部署应用

```bash
# 完整部署
./infra/deploy/deploy.sh deploy

# 或手动部署
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

#### 6. 配置自动更新SSL证书

```bash
# 添加定时任务
crontab -e

# 添加以下行
0 2 * * * /usr/bin/certbot renew --quiet && /opt/match3-game/infra/deploy/deploy.sh restart
```

---

## 运维管理

### 部署脚本命令

```bash
# 查看所有命令
./infra/deploy/deploy.sh help

# 查看服务状态
./infra/deploy/deploy.sh status

# 查看日志
./infra/deploy/deploy.sh logs server
./infra/deploy/deploy.sh logs client
./infra/deploy/deploy.sh logs postgres

# 重启服务
./infra/deploy/deploy.sh restart

# 停止服务
./infra/deploy/deploy.sh stop

# 备份数据库
./infra/deploy/deploy.sh backup

# 更新部署
./infra/deploy/deploy.sh update

# 回滚
./infra/deploy/deploy.sh rollback
```

### 数据库管理

```bash
# 初始化数据库
./infra/scripts/migrate.sh init

# 插入测试数据
./infra/scripts/migrate.sh seed

# 重置数据库 (危险!)
./infra/scripts/migrate.sh reset

# 备份数据库
./infra/scripts/migrate.sh backup

# 恢复数据库
./infra/scripts/migrate.sh restore ./backups/match3_backup_xxx.sql.gz
```

---

## 监控和日志

### 健康检查

```bash
# 服务端健康检查
curl http://localhost:3000/health

# 客户端健康检查
curl http://localhost:80/health
```

### 查看指标

```bash
# Prometheus指标
curl http://localhost:9090/metrics

# 系统指标
curl http://localhost:3000/metrics
```

### 日志收集

```bash
# 查看所有日志
docker-compose logs -f

# 查看特定服务
docker-compose logs -f server
docker-compose logs -f client
docker-compose logs -f postgres

# 查看最近的100行
docker-compose logs --tail=100 server
```

---

## 水平扩展

### 扩展服务端实例

```bash
# 修改 .env
SERVER_REPLICAS=3

# 重启
docker-compose up -d --scale server=3
```

### 使用Docker Swarm

```bash
# 初始化Swarm
docker swarm init

# 部署Stack
docker stack deploy -c docker-compose.yml match3

# 扩展服务
docker service scale match3_server=3
```

---

## 故障排查

### 服务无法启动

```bash
# 检查日志
docker-compose logs server

# 检查端口占用
netstat -tlnp | grep 3000

# 检查环境变量
docker-compose config
```

### 数据库连接失败

```bash
# 检查Postgres状态
docker-compose ps postgres

# 进入Postgres容器
docker-compose exec postgres psql -U match3 -d match3_db

# 检查连接配置
cat .env | grep DB_
```

### 性能问题

```bash
# 查看资源使用
docker stats

# 查看慢查询 (进入Postgres)
docker-compose exec postgres psql -U match3 -c "SELECT * FROM pg_stat_activity WHERE state = 'active';"
```

---

## 安全检查清单

部署前务必确认:

- [ ] 修改了默认的数据库密码
- [ ] 设置了强JWT密钥
- [ ] 配置了SSL证书
- [ ] 关闭了不必要的端口
- [ ] 配置了防火墙规则
- [ ] 启用了日志收集
- [ ] 配置了备份策略
- [ ] 设置了监控告警

---

## 更新历史

| 版本 | 日期 | 变更 |
|------|------|------|
| 1.0.0 | 2026-04-08 | 初始版本 |
