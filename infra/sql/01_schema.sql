-- 消消乐游戏 - PostgreSQL 数据库Schema
-- 版本: 1.0.0
-- 创建时间: 2026-04-07

-- 启用必要的扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";

-- =============================================
-- 1. 用户表 (users)
-- =============================================
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nickname        VARCHAR(32) NOT NULL,
    region          VARCHAR(10) NOT NULL DEFAULT 'CN',      -- 地区代码: CN, US, JP, etc.
    points_balance  INTEGER NOT NULL DEFAULT 0,              -- 积分余额
    recharge_total  DECIMAL(12, 2) NOT NULL DEFAULT 0.00,    -- 累计充值金额
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_login_at   TIMESTAMPTZ,
    
    CONSTRAINT chk_nickname CHECK (nickname ~ '^[\u4e00-\u9fa5a-zA-Z0-9_]{2,32}$'),
    CONSTRAINT chk_points_balance CHECK (points_balance >= 0),
    CONSTRAINT chk_recharge_total CHECK (recharge_total >= 0)
);

COMMENT ON TABLE users IS '用户基础信息表';
COMMENT ON COLUMN users.region IS '地区代码，用于分区和排行榜';
COMMENT ON COLUMN users.points_balance IS '游戏内积分，可用于兑换道具';
COMMENT ON COLUMN users.recharge_total IS '累计充值金额（人民币）';

-- 索引
CREATE INDEX idx_users_region ON users(region);
CREATE INDEX idx_users_created_at ON users(created_at DESC);

-- =============================================
-- 2. 关卡进度表 (level_progress)
-- =============================================
CREATE TABLE IF NOT EXISTS level_progress (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    level_id        INTEGER NOT NULL,
    highest_score   INTEGER NOT NULL DEFAULT 0,              -- 最高分
    stars           SMALLINT NOT NULL DEFAULT 0,             -- 星级 0-3
    is_unlocked     BOOLEAN NOT NULL DEFAULT FALSE,          -- 是否已解锁
    play_count      INTEGER NOT NULL DEFAULT 0,              -- 游玩次数
    cleared_at      TIMESTAMPTZ,                             -- 首次通关时间
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    CONSTRAINT uniq_user_level UNIQUE (user_id, level_id),
    CONSTRAINT chk_level_id CHECK (level_id > 0),
    CONSTRAINT chk_stars CHECK (stars >= 0 AND stars <= 3),
    CONSTRAINT chk_play_count CHECK (play_count >= 0)
);

COMMENT ON TABLE level_progress IS '用户关卡进度表';
COMMENT ON COLUMN level_progress.stars IS '通关星级，0-3星';

-- 索引
CREATE INDEX idx_level_progress_user_id ON level_progress(user_id);
CREATE INDEX idx_level_progress_level_id ON level_progress(level_id);
CREATE INDEX idx_level_progress_high_score ON level_progress(level_id, highest_score DESC);

-- =============================================
-- 3. 道具库存表 (item_inventory)
-- =============================================
CREATE TABLE IF NOT EXISTS item_inventory (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_type       VARCHAR(32) NOT NULL,                    -- 道具类型: hammer, bomb, shuffle, etc.
    quantity        INTEGER NOT NULL DEFAULT 0,              -- 数量
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    CONSTRAINT uniq_user_item UNIQUE (user_id, item_type),
    CONSTRAINT chk_quantity CHECK (quantity >= 0)
);

COMMENT ON TABLE item_inventory IS '用户道具库存表';
COMMENT ON COLUMN item_inventory.item_type IS '道具类型: hammer(锤子), bomb(炸弹), shuffle(重排), rainbow(彩虹球)';

-- 索引
CREATE INDEX idx_item_inventory_user_id ON item_inventory(user_id);

-- =============================================
-- 4. 排行榜表 (leaderboards)
-- =============================================
CREATE TABLE IF NOT EXISTS leaderboards (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    board_type      VARCHAR(20) NOT NULL,                    -- 榜单类型: level, total, region
    level_id        INTEGER,                                 -- 关卡ID，total榜为空
    region          VARCHAR(10),                             -- 地区，全球榜为空
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    score           INTEGER NOT NULL,
    rank            INTEGER,                                 -- 实时排名（定期更新）
    recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    CONSTRAINT chk_board_type CHECK (board_type IN ('level', 'total', 'region')),
    CONSTRAINT chk_score CHECK (score >= 0)
);

COMMENT ON TABLE leaderboards IS '排行榜数据表';
COMMENT ON COLUMN leaderboards.board_type IS 'level=关卡榜, total=总榜, region=地区榜';

-- 索引
CREATE INDEX idx_leaderboards_type_level ON leaderboards(board_type, level_id);
CREATE INDEX idx_leaderboards_type_region ON leaderboards(board_type, region);
CREATE INDEX idx_leaderboards_score ON leaderboards(board_type, level_id, region, score DESC);
CREATE INDEX idx_leaderboards_user ON leaderboards(user_id);

-- 分区（按board_type分区）
-- 注意: 分区表在PostgreSQL 12+支持，这里使用普通表+索引优化

-- =============================================
-- 5. 对战记录表 (battle_records)
-- =============================================
CREATE TABLE IF NOT EXISTS battle_records (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id         VARCHAR(64) NOT NULL,                    -- 房间ID
    player1_id      UUID NOT NULL REFERENCES users(id),
    player2_id      UUID REFERENCES users(id),               -- 可能为空（人机对战）
    winner_id       UUID REFERENCES users(id),               -- 胜利者，NULL为平局
    battle_type     VARCHAR(20) NOT NULL DEFAULT 'pvp',      -- pvp, pve
    score1          INTEGER NOT NULL DEFAULT 0,              -- 玩家1得分
    score2          INTEGER NOT NULL DEFAULT 0,              -- 玩家2得分
    duration_sec    INTEGER,                                 -- 对战时长（秒）
    started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at        TIMESTAMPTZ,
    
    CONSTRAINT chk_battle_type CHECK (battle_type IN ('pvp', 'pve')),
    CONSTRAINT chk_score1 CHECK (score1 >= 0),
    CONSTRAINT chk_score2 CHECK (score2 >= 0),
    CONSTRAINT chk_duration CHECK (duration_sec IS NULL OR duration_sec > 0)
);

COMMENT ON TABLE battle_records IS '对战记录表';
COMMENT ON COLUMN battle_records.room_id IS '对战房间唯一标识';
COMMENT ON COLUMN battle_records.winner_id IS 'NULL表示平局';

-- 索引
CREATE INDEX idx_battle_records_room ON battle_records(room_id);
CREATE INDEX idx_battle_records_player1 ON battle_records(player1_id, ended_at DESC);
CREATE INDEX idx_battle_records_player2 ON battle_records(player2_id, ended_at DESC);
CREATE INDEX idx_battle_records_started ON battle_records(started_at DESC);

-- =============================================
-- 6. 订单表 (orders)
-- =============================================
CREATE TABLE IF NOT EXISTS orders (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_no        VARCHAR(64) NOT NULL UNIQUE,             -- 订单号
    user_id         UUID NOT NULL REFERENCES users(id),
    order_type      VARCHAR(20) NOT NULL,                    -- recharge(充值), exchange(兑换)
    status          VARCHAR(20) NOT NULL DEFAULT 'pending',  -- pending, paid, cancelled, refunded
    amount          DECIMAL(12, 2),                          -- 充值金额（人民币）
    points_amount   INTEGER,                                 -- 兑换积分数量
    currency        VARCHAR(3) DEFAULT 'CNY',
    payment_method  VARCHAR(20),                             -- wechat, alipay, apple
    paid_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    CONSTRAINT chk_order_type CHECK (order_type IN ('recharge', 'exchange')),
    CONSTRAINT chk_status CHECK (status IN ('pending', 'paid', 'cancelled', 'refunded')),
    CONSTRAINT chk_amount CHECK (amount IS NULL OR amount > 0),
    CONSTRAINT chk_points_amount CHECK (points_amount IS NULL OR points_amount > 0)
);

COMMENT ON TABLE orders IS '充值/兑换订单表';
COMMENT ON COLUMN orders.order_type IS 'recharge=充值, exchange=积分兑换';

-- 索引
CREATE INDEX idx_orders_user ON orders(user_id, created_at DESC);
CREATE INDEX idx_orders_status ON orders(status, created_at);
CREATE INDEX idx_orders_order_no ON orders(order_no);

-- =============================================
-- 触发器: 自动更新 updated_at
-- =============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_level_progress_updated_at
    BEFORE UPDATE ON level_progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_item_inventory_updated_at
    BEFORE UPDATE ON item_inventory
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
    BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- 初始化数据
-- =============================================

-- 默认道具定义（用于应用层参考）
-- hammer: 锤子 - 消除单个方块
-- bomb: 炸弹 - 消除3x3区域
-- shuffle: 重排 - 重新排列棋盘
-- rainbow: 彩虹球 - 消除所有同色方块
-- time_plus: 时间加成 - 增加30秒

-- =============================================
-- 权限设置（用于应用连接）
-- =============================================
-- 建议创建专用应用用户:
-- CREATE USER match3_app WITH PASSWORD 'your_secure_password';
-- GRANT CONNECT ON DATABASE match3_db TO match3_app;
-- GRANT USAGE ON SCHEMA public TO match3_app;
-- GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO match3_app;
-- GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO match3_app;
