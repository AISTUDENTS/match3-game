# Match3 消消乐游戏

一个基于 TypeScript 的消消乐游戏，包含完整的前后端实现和DevOps配置。

## 项目结构

```
match3-game/
├── server/          # 游戏服务端 (Node.js + TypeScript)
├── client/          # 游戏客户端 (HTML5 Canvas + TypeScript)
├── infra/           # 基础设施和部署配置
├── docs/            # 文档
├── docker-compose.yml      # Docker编排
├── .env.example            # 环境变量模板
└── DEPLOYMENT.md           # 部署指南
```

## 快速开始

### 使用 Docker Compose (推荐)

```bash
# 1. 配置环境变量
cp .env.example .env

# 2. 一键启动所有服务
docker-compose up -d

# 3. 初始化数据库
./infra/scripts/migrate.sh init
./infra/scripts/migrate.sh seed

# 4. 访问游戏
open http://localhost:8080
```

### 手动启动

**服务端:**
```bash
cd server
npm install
npm run build
npm start
```

**客户端:**
```bash
cd client
npm install
npm run dev
```

## 功能特性

- 🎮 经典三消玩法
- 📊 实时排行榜 (Redis + PostgreSQL)
- ⚔️ 在线对战模式 (WebSocket)
- 🎁 道具系统
- 🔐 用户认证
- 📱 响应式设计

## DevOps 特性

- 🐳 Docker 容器化 (多阶段构建)
- 🔄 CI/CD (GitHub Actions)
- 📈 监控 (Prometheus + Grafana)
- 🔒 SSL/TLS (Let's Encrypt)
- 📊 日志收集 (Fluent Bit)
- 🚀 水平扩展支持

## 文档

- [部署指南](./DEPLOYMENT.md) - 完整的部署说明
- [生产检查清单](./docs/PRODUCTION_CHECKLIST.md) - 上线前检查
- [性能优化指南](./docs/PERFORMANCE.md) - 优化建议

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | TypeScript, Vite, HTML5 Canvas |
| 后端 | Node.js, Express, WebSocket |
| 数据库 | PostgreSQL |
| 缓存 | Redis |
| 部署 | Docker, Docker Compose |
| 监控 | Prometheus, Grafana |

## 许可证

MIT
