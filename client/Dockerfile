# ============================================
# Match3 Game Client - Nginx 静态服务 Dockerfile
# 优化目标: 资源压缩、CDN友好、快速启动
# ============================================

# ============================================
# Stage 1: 构建阶段
# ============================================
FROM node:20-alpine AS builder

WORKDIR /app

# 复制依赖文件
COPY package*.json ./

# 安装依赖
RUN npm ci && npm cache clean --force

# 复制源码
COPY . .

# 生产构建 (启用压缩和优化)
ENV NODE_ENV=production
RUN npm run build

# ============================================
# Stage 2: 生产镜像 (Nginx)
# ============================================
FROM nginx:alpine AS production

# 安装curl用于健康检查
RUN apk add --no-cache curl

# 复制自定义Nginx配置
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 复制构建产物到Nginx服务目录
COPY --from=builder /app/dist /usr/share/nginx/html

# 确保静态资源权限正确
RUN chown -R nginx:nginx /usr/share/nginx/html && \
    chmod -R 755 /usr/share/nginx/html

# 创建日志目录
RUN mkdir -p /var/log/nginx && \
    chown -R nginx:nginx /var/log/nginx

# 健康检查
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD curl -f http://localhost:80/health || exit 1

# 暴露端口
EXPOSE 80

# Nginx在非root模式下运行
USER nginx

# 启动Nginx
CMD ["nginx", "-g", "daemon off;"]
