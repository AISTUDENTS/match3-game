# Match3 Game - DevOps 配置

本目录包含完整的容器化和部署配置。

## 目录结构

```
.
├── docker-compose.yml           # 主编排文件 (生产环境)
├── docker-compose.dev.yml       # 开发环境扩展
├── .env.example                 # 环境变量模板
├── server/
│   └── Dockerfile               # 服务端多阶段构建
├── client/
│   ├── Dockerfile               # 客户端Nginx构建
│   └── nginx.conf               # Nginx静态服务配置
├── infra/
│   ├── deploy/
│   │   └── deploy.sh            # 生产部署脚本
│   ├── scripts/
│   │   └── migrate.sh           # 数据库迁移脚本
│   ├── nginx/
│   │   ├── nginx.conf           # Nginx主配置
│   │   └── conf.d/
│   │       └── default.conf     # 站点配置
│   └── monitoring/
│       ├── prometheus.yml       # Prometheus配置
│       ├── fluent-bit.conf      # 日志收集配置
│       └── grafana/             # Grafana仪表板
├── .github/workflows/
│   ├── ci-cd.yml                # CI/CD主流程
│   └── docker-test.yml          # Docker构建测试
└── docs/
    ├── PRODUCTION_CHECKLIST.md  # 生产检查清单
    └── PERFORMANCE.md           # 性能优化指南
```

## 快速开始

```bash
# 1. 配置环境变量
cp .env.example .env

# 2. 启动所有服务
docker-compose up -d

# 3. 初始化数据库
./infra/scripts/migrate.sh init

# 4. 访问服务
# - 客户端: http://localhost:8080
# - 服务端: http://localhost:3000
```

## 生产部署

```bash
# 使用部署脚本
./infra/deploy/deploy.sh deploy

# 或手动部署
docker-compose up -d
```

## 技术特点

- **多阶段构建**: 服务端和客户端均使用多阶段Dockerfile，镜像体积小
- **健康检查**: 每个服务都有健康检查端点
- **自动扩缩容**: 支持水平扩展配置
- **监控集成**: Prometheus + Grafana + Fluent Bit
- **CI/CD**: GitHub Actions自动构建和部署
- **安全**: 非root用户、最小权限、SSL/TLS

## 性能优化

- 静态资源CDN缓存
- Gzip压缩
- 数据库连接池
- Redis缓存层
- 镜像层缓存

详见 [docs/PERFORMANCE.md](./docs/PERFORMANCE.md)
