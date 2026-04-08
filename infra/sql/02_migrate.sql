-- 消消乐游戏 - 数据库迁移脚本
-- 用于初始化数据库和后续版本升级

\echo '========================================'
\echo 'Match3 Game Database Migration'
\echo '========================================'

-- 检查数据库连接
\conninfo

-- 设置会话参数
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;

-- 开始事务
BEGIN;

-- 记录迁移开始
\echo 'Starting migration...'

-- 执行Schema创建
\i 01_schema.sql

-- 验证表创建
DO $$
DECLARE
    table_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO table_count
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name IN ('users', 'level_progress', 'item_inventory', 'leaderboards', 'battle_records', 'orders');
    
    IF table_count < 6 THEN
        RAISE EXCEPTION 'Not all tables were created. Expected 6, found %', table_count;
    END IF;
    
    RAISE NOTICE 'All % tables verified successfully', table_count;
END $$;

-- 提交事务
COMMIT;

\echo '========================================'
\echo 'Migration completed successfully!'
\echo '========================================'
