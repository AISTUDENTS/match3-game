#!/bin/bash
# ============================================
# Match3 Game - 数据库迁移脚本
# ============================================

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 默认配置
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_USER="${DB_USER:-match3}"
DB_PASSWORD="${DB_PASSWORD:-match3_password}"
DB_NAME="${DB_NAME:-match3_db}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SQL_DIR="${SCRIPT_DIR}/../../server/sql"

# ============================================
# 帮助信息
# ============================================
show_help() {
    echo "用法: $0 [命令] [选项]"
    echo ""
    echo "命令:"
    echo "  init          初始化数据库 (创建表结构)"
    echo "  seed          插入测试数据"
    echo "  reset         重置数据库 (⚠️ 清空所有数据)"
    echo "  backup        备份数据库"
    echo "  restore       恢复数据库 [备份文件路径]"
    echo "  migrate       执行迁移脚本"
    echo "  status        查看迁移状态"
    echo ""
    echo "选项:"
    echo "  -h, --host    数据库主机 (默认: localhost)"
    echo "  -p, --port    数据库端口 (默认: 5432)"
    echo "  -u, --user    数据库用户 (默认: match3)"
    echo "  -d, --db      数据库名称 (默认: match3_db)"
    echo ""
}

# ============================================
# 数据库连接字符串
# ============================================
get_psql_cmd() {
    echo "PGPASSWORD=${DB_PASSWORD} psql -h ${DB_HOST} -p ${DB_PORT} -U ${DB_USER} -d ${DB_NAME}"
}

# ============================================
# 检查数据库连接
# ============================================
check_connection() {
    if ! PGPASSWORD="${DB_PASSWORD}" psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d "${DB_NAME}" -c "SELECT 1;" > /dev/null 2>&1; then
        echo -e "${RED}错误: 无法连接到数据库${NC}"
        echo "请检查:"
        echo "  1. 数据库服务是否运行"
        echo "  2. 连接参数是否正确"
        echo "  3. 网络是否通畅"
        exit 1
    fi
}

# ============================================
# 初始化数据库
# ============================================
init_db() {
    echo -e "${BLUE}初始化数据库...${NC}"
    
    check_connection
    
    # 执行SQL文件
    if [ -d "$SQL_DIR" ]; then
        for sql_file in "$SQL_DIR"/*.sql; do
            if [ -f "$sql_file" ]; then
                echo "执行: $(basename "$sql_file")"
                PGPASSWORD="${DB_PASSWORD}" psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d "${DB_NAME}" -f "$sql_file"
            fi
        done
    fi
    
    echo -e "${GREEN}✓ 数据库初始化完成${NC}"
}

# ============================================
# 插入测试数据
# ============================================
seed_data() {
    echo -e "${BLUE}插入测试数据...${NC}"
    
    check_connection
    
    # 测试用户
    PGPASSWORD="${DB_PASSWORD}" psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d "${DB_NAME}" <<EOF
-- 测试用户
INSERT INTO users (id, nickname, region) VALUES 
    ('user_001', '测试玩家1', 'CN'),
    ('user_002', '测试玩家2', 'CN'),
    ('user_003', '测试玩家3', 'US')
ON CONFLICT (id) DO NOTHING;

-- 测试关卡进度
INSERT INTO level_progress (user_id, level_id, highest_score, stars, is_unlocked) VALUES
    ('user_001', 1, 15000, 3, true),
    ('user_001', 2, 12000, 2, true),
    ('user_001', 3, 8000, 1, true),
    ('user_002', 1, 20000, 3, true),
    ('user_002', 2, 15000, 3, true)
ON CONFLICT (user_id, level_id) DO NOTHING;

-- 测试道具
INSERT INTO item_inventory (user_id, item_type, quantity) VALUES
    ('user_001', 'BOMB', 5),
    ('user_001', 'REFRESH', 3),
    ('user_001', 'TIME_EXTEND', 2),
    ('user_002', 'BOMB', 3),
    ('user_002', 'HINT', 5)
ON CONFLICT (user_id, item_type) DO NOTHING;
EOF

    echo -e "${GREEN}✓ 测试数据插入完成${NC}"
}

# ============================================
# 重置数据库
# ============================================
reset_db() {
    echo -e "${RED}警告: 这将清空所有数据!${NC}"
    read -p "确定要继续吗? (yes/no): " confirm
    
    if [ "$confirm" = "yes" ]; then
        echo -e "${YELLOW}重置数据库...${NC}"
        
        # 删除并重新创建数据库
        PGPASSWORD="${DB_PASSWORD}" psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d postgres <<EOF
DROP DATABASE IF EXISTS ${DB_NAME};
CREATE DATABASE ${DB_NAME};
GRANT ALL PRIVILEGES ON DATABASE ${DB_NAME} TO ${DB_USER};
EOF
        
        # 重新初始化
        init_db
        
        echo -e "${GREEN}✓ 数据库已重置${NC}"
    else
        echo "已取消"
    fi
}

# ============================================
# 备份数据库
# ============================================
backup_db() {
    echo -e "${BLUE}备份数据库...${NC}"
    
    BACKUP_DIR="${SCRIPT_DIR}/../../backups"
    mkdir -p "$BACKUP_DIR"
    
    TIMESTAMP=$(date +%Y%m%d_%H%M%S)
    BACKUP_FILE="${BACKUP_DIR}/match3_backup_${TIMESTAMP}.sql.gz"
    
    PGPASSWORD="${DB_PASSWORD}" pg_dump -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" "${DB_NAME}" | gzip > "$BACKUP_FILE"
    
    echo -e "${GREEN}✓ 备份完成: ${BACKUP_FILE}${NC}"
    
    # 清理旧备份
    find "$BACKUP_DIR" -name "match3_backup_*.sql.gz" -mtime +30 -delete 2>/dev/null || true
}

# ============================================
# 恢复数据库
# ============================================
restore_db() {
    BACKUP_FILE="$1"
    
    if [ -z "$BACKUP_FILE" ] || [ ! -f "$BACKUP_FILE" ]; then
        echo -e "${RED}错误: 请指定有效的备份文件路径${NC}"
        exit 1
    fi
    
    echo -e "${YELLOW}警告: 这将覆盖当前数据库!${NC}"
    read -p "确定要继续吗? (yes/no): " confirm
    
    if [ "$confirm" = "yes" ]; then
        echo -e "${BLUE}恢复数据库...${NC}"
        
        # 解压并恢复
        gunzip < "$BACKUP_FILE" | PGPASSWORD="${DB_PASSWORD}" psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d "${DB_NAME}"
        
        echo -e "${GREEN}✓ 数据库恢复完成${NC}"
    else
        echo "已取消"
    fi
}

# ============================================
# 查看迁移状态
# ============================================
migration_status() {
    echo -e "${BLUE}迁移状态:${NC}"
    
    check_connection
    
    # 检查表是否存在
    PGPASSWORD="${DB_PASSWORD}" psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d "${DB_NAME}" -c "\dt" 2> /dev/null || echo "无表"
}

# ============================================
# 解析参数
# ============================================
parse_args() {
    while [[ $# -gt 0 ]]; do
        case $1 in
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
            -d|--db)
                DB_NAME="$2"
                shift 2
                ;;
            *)
                break
                ;;
        esac
    done
}

# ============================================
# 主入口
# ============================================
parse_args "$@"

case "${1:-init}" in
    init)
        init_db
        ;;
    seed)
        seed_data
        ;;
    reset)
        reset_db
        ;;
    backup)
        backup_db
        ;;
    restore)
        restore_db "$2"
        ;;
    status)
        migration_status
        ;;
    help|--help|-h)
        show_help
        ;;
    *)
        echo -e "${RED}未知命令: $1${NC}"
        show_help
        exit 1
        ;;
esac
