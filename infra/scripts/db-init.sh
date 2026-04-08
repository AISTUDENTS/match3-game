#!/bin/bash
# ============================================
# Match3 消消乐游戏 - 数据库初始化脚本
# ============================================

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 默认配置
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_USER="${DB_USER:-match3}"
DB_PASSWORD="${DB_PASSWORD:-match3_password}"
DB_NAME="${DB_NAME:-match3_db}"

# 脚本目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../../.." && pwd)"

# 帮助信息
show_help() {
    cat << EOF
Match3 Game Database Initialization Script

Usage: $0 [COMMAND] [OPTIONS]

Commands:
    init        初始化数据库（创建表、索引、触发器）
    seed        插入测试数据
    reset       重置数据库（删除所有数据）
    migrate     执行所有迁移
    fresh       完全重置并重新初始化
    backup      备份数据库
    restore     恢复数据库
    status      查看数据库状态

Options:
    -h, --host      数据库主机 (默认: localhost)
    -p, --port      数据库端口 (默认: 5432)
    -u, --user      数据库用户 (默认: match3)
    -w, --password  数据库密码 (默认: match3_password)
    -d, --database  数据库名称 (默认: match3_db)
    --help          显示帮助信息

Examples:
    $0 init
    $0 seed
    $0 fresh
    $0 backup
    $0 restore ./backups/match3_20240401.sql.gz
    $0 status -h 192.168.1.100 -p 5433
EOF
}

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

# 检查 PostgreSQL 连接
check_connection() {
    log_info "检查数据库连接..."
    if ! PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "SELECT 1" > /dev/null 2>&1; then
        log_error "无法连接到数据库 $DB_NAME@$DB_HOST:$DB_PORT"
        log_error "请检查:"
        log_error "  1. PostgreSQL 是否运行"
        log_error "  2. 数据库和用户是否存在"
        log_error "  3. 连接参数是否正确"
        exit 1
    fi
    log_success "数据库连接正常"
}

# 初始化数据库
init_database() {
    log_info "初始化数据库..."
    
    check_connection
    
    # 执行 schema 脚本
    local schema_file="${PROJECT_ROOT}/infra/sql/migrations/001_initial_schema.sql"
    if [ -f "$schema_file" ]; then
        log_info "执行 schema 脚本: $schema_file"
        PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$schema_file"
        log_success "Schema 创建完成"
    else
        log_error "Schema 文件不存在: $schema_file"
        exit 1
    fi
}

# 插入种子数据
seed_data() {
    log_info "插入种子数据..."
    
    check_connection
    
    local seed_file="${PROJECT_ROOT}/infra/sql/migrations/002_seed_data.sql"
    if [ -f "$seed_file" ]; then
        log_info "执行种子脚本: $seed_file"
        PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$seed_file"
        log_success "种子数据插入完成"
    else
        log_error "种子文件不存在: $seed_file"
        exit 1
    fi
}

# 重置数据库
reset_database() {
    log_warn "即将删除所有数据！"
    read -p "确定要继续吗？输入 'yes' 确认: " confirm
    
    if [ "$confirm" != "yes" ]; then
        log_info "操作已取消"
        exit 0
    fi
    
    log_info "重置数据库..."
    check_connection
    
    # 删除所有表
    PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" << EOF
DO \$\$
DECLARE
    r RECORD;
BEGIN
    -- 删除所有表
    FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
        EXECUTE 'DROP TABLE IF EXISTS ' || quote_ident(r.tablename) || ' CASCADE';
    END LOOP;
    
    -- 删除所有类型
    FOR r IN (SELECT typname FROM pg_type WHERE typtype = 'e' AND typnamespace = 'public'::regnamespace) LOOP
        EXECUTE 'DROP TYPE IF EXISTS ' || quote_ident(r.typname) || ' CASCADE';
    END LOOP;
    
    -- 删除所有函数
    FOR r IN (SELECT proname, oidvectortypes(proargtypes) as args 
              FROM pg_proc 
              WHERE pronamespace = 'public'::regnamespace) LOOP
        EXECUTE 'DROP FUNCTION IF EXISTS ' || quote_ident(r.proname) || '(' || r.args || ')';
    END LOOP;
END \$\$;
EOF
    
    log_success "数据库已重置"
}

# 执行所有迁移
migrate_all() {
    log_info "执行所有迁移..."
    init_database
    seed_data
    log_success "所有迁移执行完成"
}

# 完全重置并重新初始化
fresh() {
    log_warn "即将完全重置并重新初始化数据库！"
    read -p "确定要继续吗？输入 'yes' 确认: " confirm
    
    if [ "$confirm" != "yes" ]; then
        log_info "操作已取消"
        exit 0
    fi
    
    reset_database
    migrate_all
}

# 备份数据库
backup_database() {
    local backup_dir="${PROJECT_ROOT}/backups"
    mkdir -p "$backup_dir"
    
    local timestamp=$(date +%Y%m%d_%H%M%S)
    local backup_file="${backup_dir}/match3_backup_${timestamp}.sql.gz"
    
    log_info "备份数据库到: $backup_file"
    
    PGPASSWORD="$DB_PASSWORD" pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" | gzip > "$backup_file"
    
    log_success "备份完成: $backup_file"
    
    # 保留最近10个备份
    ls -t "${backup_dir}"/match3_backup_*.sql.gz | tail -n +11 | xargs -r rm
    log_info "已清理旧备份，保留最近10个"
}

# 恢复数据库
restore_database() {
    local backup_file="$1"
    
    if [ -z "$backup_file" ]; then
        log_error "请指定备份文件路径"
        exit 1
    fi
    
    if [ ! -f "$backup_file" ]; then
        log_error "备份文件不存在: $backup_file"
        exit 1
    fi
    
    log_warn "即将从 $backup_file 恢复数据库！"
    log_warn "这将覆盖当前数据库的所有数据！"
    read -p "确定要继续吗？输入 'yes' 确认: " confirm
    
    if [ "$confirm" != "yes" ]; then
        log_info "操作已取消"
        exit 0
    fi
    
    log_info "恢复数据库..."
    
    # 判断文件类型并解压
    if [[ "$backup_file" == *.gz ]]; then
        gunzip -c "$backup_file" | PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME"
    else
        PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" < "$backup_file"
    fi
    
    log_success "数据库恢复完成"
}

# 查看数据库状态
show_status() {
    log_info "数据库状态:"
    echo
    
    check_connection
    
    # 表统计
    echo "========================================"
    echo "表统计:"
    echo "========================================"
    PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "
        SELECT 
            schemaname,
            tablename,
            pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size,
            (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = tablename) as columns
        FROM pg_tables
        WHERE schemaname = 'public'
        ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
    "
    
    echo
    echo "========================================"
    echo "数据统计:"
    echo "========================================"
    PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "
        SELECT 
            'users' as table_name, COUNT(*) as count FROM users
        UNION ALL SELECT 'level_progress', COUNT(*) FROM level_progress
        UNION ALL SELECT 'scores', COUNT(*) FROM scores
        UNION ALL SELECT 'game_sessions', COUNT(*) FROM game_sessions
        UNION ALL SELECT 'orders', COUNT(*) FROM orders
        UNION ALL SELECT 'friends', COUNT(*) FROM friends
        UNION ALL SELECT 'battle_records', COUNT(*) FROM battle_records
        ORDER BY table_name;
    "
    
    echo
    echo "========================================"
    echo "今日收入:"
    echo "========================================"
    PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "
        SELECT * FROM v_daily_revenue LIMIT 5;
    "
}

# 主函数
main() {
    local command=""
    local restore_file=""
    
    # 解析参数
    while [[ $# -gt 0 ]]; do
        case $1 in
            init|seed|reset|migrate|fresh|backup|restore|status)
                command="$1"
                shift
                ;;
            -h|--host)
                DB_HOST="$2"
                shift 2
                ;;
            -p|--port)
                DB_PORT="$2"
                shift 2
                ;;
            -u|--user)
                DB_USER="$2"
                shift 2
                ;;
            -w|--password)
                DB_PASSWORD="$2"
                shift 2
                ;;
            -d|--database)
                DB_NAME="$2"
                shift 2
                ;;
            --help)
                show_help
                exit 0
                ;;
            -*)
                log_error "未知选项: $1"
                show_help
                exit 1
                ;;
            *)
                if [ -z "$restore_file" ]; then
                    restore_file="$1"
                fi
                shift
                ;;
        esac
    done
    
    # 检查命令
    if [ -z "$command" ]; then
        log_error "请指定命令"
        show_help
        exit 1
    fi
    
    # 执行命令
    case $command in
        init)
            init_database
            ;;
        seed)
            seed_data
            ;;
        reset)
            reset_database
            ;;
        migrate)
            migrate_all
            ;;
        fresh)
            fresh
            ;;
        backup)
            backup_database
            ;;
        restore)
            restore_database "$restore_file"
            ;;
        status)
            show_status
            ;;
        *)
            log_error "未知命令: $command"
            show_help
            exit 1
            ;;
    esac
}

main "$@"
