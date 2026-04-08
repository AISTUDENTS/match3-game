#!/bin/bash
# ============================================
# Match3 消消乐游戏 - Docker 部署脚本
# ============================================

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 脚本目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"

cd "$SCRIPT_DIR"

# 日志函数
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 显示帮助
show_help() {
    cat << EOF
Match3 Game Docker Deployment Script

Usage: $0 [COMMAND]

Commands:
    start       启动生产环境服务
    dev         启动开发环境（包含pgAdmin和RedisInsight）
    stop        停止所有服务
    restart     重启服务
    status      查看服务状态
    logs        查看日志
    build       重新构建镜像
    clean       清理所有数据和镜像（⚠️ 危险）

Examples:
    $0 start
    $0 dev
    $0 logs server
    $0 status
EOF
}

# 启动生产环境
start_prod() {
    log_info "启动生产环境..."
    docker-compose up -d
    log_success "服务已启动"
    
    echo
    log_info "服务访问地址:"
    echo "  - 游戏服务端: http://localhost:3000"
    echo "  - PostgreSQL: localhost:5432"
    echo "  - Redis:      localhost:6379"
}

# 启动开发环境
start_dev() {
    log_info "启动开发环境..."
    docker-compose --profile dev up -d
    log_success "开发环境已启动"
    
    echo
    log_info "服务访问地址:"
    echo "  - 游戏服务端:   http://localhost:3000"
    echo "  - pgAdmin:      http://localhost:5050"
    echo "  - RedisInsight: http://localhost:5540"
    echo "  - PostgreSQL:   localhost:5432"
    echo "  - Redis:        localhost:6379"
    echo
    log_info "pgAdmin 登录信息:"
    echo "  - Email: admin@match3.com"
    echo "  - Password: admin"
}

# 停止服务
stop_services() {
    log_info "停止服务..."
    docker-compose --profile dev down
    log_success "服务已停止"
}

# 重启服务
restart_services() {
    log_info "重启服务..."
    docker-compose restart
    log_success "服务已重启"
}

# 查看状态
show_status() {
    log_info "服务状态:"
    docker-compose ps
}

# 查看日志
show_logs() {
    local service="$1"
    if [ -z "$service" ]; then
        docker-compose logs -f
    else
        docker-compose logs -f "$service"
    fi
}

# 重新构建
build_images() {
    log_info "重新构建镜像..."
    docker-compose build --no-cache
    log_success "镜像构建完成"
}

# 清理环境
clean_all() {
    log_warn "即将清理所有数据！"
    log_warn "这将删除："
    log_warn "  - 所有容器"
    log_warn "  - 所有数据卷"
    log_warn "  - 所有镜像"
    
    read -p "确定要继续吗？输入 'yes' 确认: " confirm
    
    if [ "$confirm" != "yes" ]; then
        log_info "操作已取消"
        exit 0
    fi
    
    log_info "清理环境..."
    docker-compose --profile dev down -v --rmi all
    docker system prune -f
    log_success "环境已清理"
}

# 主函数
main() {
    local command="${1:-start}"
    local service="$2"
    
    case $command in
        start)
            start_prod
            ;;
        dev)
            start_dev
            ;;
        stop)
            stop_services
            ;;
        restart)
            restart_services
            ;;
        status)
            show_status
            ;;
        logs)
            show_logs "$service"
            ;;
        build)
            build_images
            ;;
        clean)
            clean_all
            ;;
        --help|-h|help)
            show_help
            ;;
        *)
            log_error "未知命令: $command"
            show_help
            exit 1
            ;;
    esac
}

main "$@"
