# ============================================
# Match3 Game Server - 多阶段构建 Dockerfile
# 优化目标: 镜像体积小、启动快、安全性高
# ============================================

# ============================================
# Stage 1: 基础镜像
# ============================================
FROM node:20-alpine AS base

# 安装dumb-init处理信号
RUN apk add --no-cache dumb-init ca-certificates

WORKDIR /app

# ============================================
# Stage 2: 依赖安装 (分离依赖缓存层)
# ============================================
FROM base AS deps

# 复制依赖文件
COPY package*.json ./

# 安装所有依赖(包括devDependencies用于编译)
RUN npm ci --omit=optional && npm cache clean --force

# ============================================
# Stage 3: 构建阶段
# ============================================
FROM deps AS builder

# 复制源码
COPY . .

# TypeScript编译
RUN npm run build

# ============================================
# Stage 4: 生产依赖安装
# ============================================
FROM base AS prod-deps

COPY package*.json ./

# 只安装生产依赖
RUN npm ci --omit=dev --omit=optional && npm cache clean --force

# ============================================
# Stage 5: 生产镜像
# ============================================
FROM node:20-alpine AS production

# 安装必要工具
RUN apk add --no-cache dumb-init ca-certificates curl

# 创建非root用户(安全最佳实践)
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# 设置时区
ENV TZ=Asia/Shanghai
RUN ln -snf /usr/share/zoneinfo/$TZ /etc/localtime && echo $TZ > /etc/timezone

WORKDIR /app

# 复制生产依赖
COPY --from=prod-deps --chown=nodejs:nodejs /app/node_modules ./node_modules

# 复制构建产物
COPY --from=builder --chown=nodejs:nodejs /app/dist ./dist

# 复制必要文件
COPY --chown=nodejs:nodejs package.json ./

# 创建日志目录
RUN mkdir -p /app/logs && chown -R nodejs:nodejs /app/logs

# 切换到非root用户
USER nodejs

# 健康检查
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD curl -f http://localhost:3000/health || exit 1

# 暴露端口
EXPOSE 3000

# 环境变量
ENV NODE_ENV=production
ENV PORT=3000

# 使用dumb-init作为entrypoint处理信号
ENTRYPOINT ["dumb-init", "--"]

# 启动命令
CMD ["node", "dist/server.js"]

# ============================================
# Stage 6: 开发镜像 (可选)
# ============================================
FROM base AS development

# 安装开发工具
RUN apk add --no-cache git

# 复制所有文件
COPY . .

# 安装所有依赖
RUN npm ci

# 开发模式
ENV NODE_ENV=development
ENV PORT=3000

EXPOSE 3000

CMD ["npm", "run", "dev"]
