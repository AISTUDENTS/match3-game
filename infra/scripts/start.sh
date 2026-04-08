#!/bin/bash
# ============================================
# 消消乐游戏 - 一键启动脚本
# 用途: 快速启动整个游戏服务栈
# ============================================

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 脚本目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
COMPOSE_FILE="$SCRIPT_DIR/deploy/docker-compose.yml"

# 打印带颜色的消息
print_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查命令是否存在
check_command() {
    if ! command -v "$1" &> /dev/null; then
        print_error "$1 未安装，请先安装 $1"
        exit 1
    fi
}

# 显示帮助信息
show_help() {
    cat << EOF
消消乐游戏服务管理脚本

用法: $0 [选项] [命令]

命令:
    start       启动所有服务（默认）
    stop        停止所有服务
    restart     重启所有服务
    status      查看服务状态
    logs        查看服务日志
    migrate     执行数据库迁移
    clean       清理所有数据和容器（⚠️ 危险操作）
    dev         启动开发环境（包含PGAdmin和RedisInsight）

选项:
    -h, --help  显示帮助信息

示例:
    $0 start              # 启动生产环境
    $0 dev                # 启动开发环境
    $0 logs server        # 查看服务端日志
    $0 migrate            # 执行数据库迁移
EOF
}

# 检查环境
check_environment() {
    print_info "检查环境..."
    
    check_command docker
    check_command docker-compose
    
    # 检查Docker是否运行
    if ! docker info > /dev/null 2>&1; then
        print_error "Docker 服务未运行，请先启动 Docker"
        exit 1
    fi
    
    # 检查.env文件
    if [[ ! -f "$SCRIPT_DIR/.env" ]]; then
        print_warning ".env 文件不存在，复制模板文件..."
        cp "$SCRIPT_DIR/.env.example" "$SCRIPT_DIR/.env"
        print_warning "请编辑 $SCRIPT_DIR/.env 文件配置环境变量"
    fi
    
    print_success "环境检查通过"
}

# 启动服务
start_services() {
    print_info "启动消消乐游戏服务..."
    
    cd "$SCRIPT_DIR"
    
    # 拉取最新镜像
    docker-compose pull
    
    # 启动服务
    docker-compose up -d --build
    
    print_success "服务启动完成"
    
    # 等待服务就绪
    print_info "等待服务就绪..."
    sleep 5
    
    # 检查健康状态
    check_health
    
    print_info "======================================"
    print_success "服务已启动!"
    print_info "======================================"
    print_info "游戏服务端: http://localhost:3000"
    print_info "PostgreSQL:  localhost:5432"
    print_info "Redis:       localhost:6379"
    
    if [[ -f "$SCRIPT_DIR/.env" ]]; then
        source "$SCRIPT_DIR/.env"
        if [[ "$PGADMIN_PORT" != "" ]]; then
            print_info "PGAdmin:     http://localhost:$PGADMIN_PORT"
        fi
        if [[ "$REDISINSIGHT_PORT" != "" ]]; then
            print_info "RedisInsight: http://localhost:$REDISINSIGHT_PORT"
        fi
    fi
    print_info "======================================"
}

# 启动开发环境
start_dev() {
    print_info "启动开发环境..."
    
    cd "$SCRIPT_DIR"
    docker-compose --profile dev up -d --build
    
    print_success "开发环境启动完成"
    print_info "PGAdmin:      http://localhost:5050"
    print_info "RedisInsight: http://localhost:5540"
}

# 停止服务
stop_services() {
    print_info "停止服务..."
    
    cd "$SCRIPT_DIR"
    docker-compose down
    
    print_success "服务已停止"
}

# 查看状态
show_status() {
    print_info "服务状态:"
    cd "$SCRIPT_DIR"
    docker-compose ps
}

# 查看日志
show_logs() {
    local service="$1"
    
    cd "$SCRIPT_DIR"
    
    if [[ -z "$service" ]]; then
        docker-compose logs -f
    else
        docker-compose logs -f "$service"
    fi
}

# 检查健康状态
check_health() {
    cd "$SCRIPT_DIR"
    
    local retries=10
    local count=0
    
    while [[ $count -lt $retries ]]; do
        if docker-compose ps | grep -q "healthy"; then
            print_success "所有服务健康运行"
            return 0
        fi
        
        count=$((count + 1))
        if [[ $count -lt $retries ]]; then
            print_info "等待服务就绪... ($count/$retries)"
            sleep 3
        fi
    done
    
    print_warning "部分服务可能尚未就绪，请使用 '$0 logs' 查看详情"
}

# 执行数据库迁移
run_migration() {
    print_info "执行数据库迁移..."
    
    cd "$SCRIPT_DIR"
    
    # 等待PostgreSQL就绪
    print_info "等待 PostgreSQL 就绪..."
    docker-compose exec -T postgres pg_isready -U match3 -d match3_db
    
    # 执行迁移脚本
    docker-compose exec -T postgres psql -U match3 -d match3_db -f /docker-entrypoint-initdb.d/02_migrate.sql
    
    print_success "数据库迁移完成"
}

# 清理所有数据
clean_all() {
    print_warning "⚠️  这将删除所有容器和数据卷！"
    read -p "确认要继续吗? (yes/no): " confirm
    
    if [[ "$confirm" != "yes" ]]; then
        print_info "操作已取消"
        exit 0
    fi
    
    cd "$SCRIPT_DIR"
    
    # 停止并删除容器
    docker-compose down -v
    
    # 删除镜像
    docker-compose rm -f
    
    print_success "清理完成"
}

# 主函数
main() {
    local command="${1:-start}"
    
    case "$command" in
        start)
            check_environment
            start_services
            ;;
        dev)
            check_environment
            start_dev
            ;;
        stop)
            stop_services
            ;;
        restart)
            stop_services
            start_services
            ;;
        status)
            show_status
            ;;
        logs)
            show_logs "$2"
            ;;
        migrate)
            run_migration
            ;;
        clean)
            clean_all
            ;;
        -h|--help|help)
            show_help
            ;;
        *)
            print_error "未知命令: $command"
            show_help
            exit 1
            ;;
    esac
}

# 执行主函数
main "$@"
