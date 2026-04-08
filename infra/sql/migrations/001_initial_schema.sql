-- ============================================
-- Match3 消消乐游戏数据库 Schema
-- PostgreSQL 15+
-- ============================================

-- 启用 UUID 扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- 1. 用户表 (users)
-- ============================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nickname VARCHAR(32) NOT NULL,
    avatar VARCHAR(255),
    region VARCHAR(16) DEFAULT 'global' NOT NULL,
    coins INTEGER DEFAULT 0 NOT NULL,
    points_balance INTEGER DEFAULT 0 NOT NULL,
    recharge_total INTEGER DEFAULT 0 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    last_login_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,

    -- 约束
    CONSTRAINT chk_coins_non_negative CHECK (coins >= 0),
    CONSTRAINT chk_points_non_negative CHECK (points_balance >= 0),
    CONSTRAINT chk_recharge_non_negative CHECK (recharge_total >= 0)
);

-- 索引
CREATE INDEX idx_users_region ON users(region);
CREATE INDEX idx_users_created_at ON users(created_at);
CREATE INDEX idx_users_is_active ON users(is_active);
CREATE INDEX idx_users_nickname ON users(nickname);

-- 注释
COMMENT ON TABLE users IS '用户基础信息表';
COMMENT ON COLUMN users.coins IS '金币余额';
COMMENT ON COLUMN users.points_balance IS '积分余额';
COMMENT ON COLUMN users.recharge_total IS '累计充值金额（分）';

-- ============================================
-- 2. 关卡进度表 (level_progress)
-- ============================================
CREATE TABLE level_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    level_id INTEGER NOT NULL,
    best_score INTEGER DEFAULT 0 NOT NULL,
    stars INTEGER DEFAULT 0 NOT NULL,
    unlocked BOOLEAN DEFAULT FALSE NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE,
    play_count INTEGER DEFAULT 0 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,

    -- 约束
    CONSTRAINT uq_level_progress_user_level UNIQUE (user_id, level_id),
    CONSTRAINT chk_best_score_non_negative CHECK (best_score >= 0),
    CONSTRAINT chk_stars_range CHECK (stars >= 0 AND stars <= 3),
    CONSTRAINT chk_play_count_non_negative CHECK (play_count >= 0),
    CONSTRAINT chk_level_id_positive CHECK (level_id > 0)
);

-- 索引
CREATE INDEX idx_level_progress_user_id ON level_progress(user_id);
CREATE INDEX idx_level_progress_level_id ON level_progress(level_id);
CREATE INDEX idx_level_progress_best_score ON level_progress(best_score);
CREATE INDEX idx_level_progress_unlocked ON level_progress(user_id, unlocked) WHERE unlocked = TRUE;

-- 注释
COMMENT ON TABLE level_progress IS '用户关卡进度表';

-- ============================================
-- 3. 用户道具表 (user_items)
-- ============================================
CREATE TABLE user_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_type VARCHAR(32) NOT NULL,
    quantity INTEGER DEFAULT 0 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,

    -- 约束
    CONSTRAINT uq_user_items_user_type UNIQUE (user_id, item_type),
    CONSTRAINT chk_quantity_non_negative CHECK (quantity >= 0)
);

-- 索引
CREATE INDEX idx_user_items_user_id ON user_items(user_id);

-- 注释
COMMENT ON TABLE user_items IS '用户道具库存表';
COMMENT ON COLUMN user_items.item_type IS '道具类型: BOMB, REFRESH, TIME_EXTEND, HINT, RAINBOW';

-- ============================================
-- 4. 分数记录表 (scores)
-- ============================================
CREATE TABLE scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    level_id INTEGER NOT NULL,
    score INTEGER NOT NULL,
    moves INTEGER NOT NULL,
    combo INTEGER DEFAULT 0 NOT NULL,
    items_used TEXT[] DEFAULT '{}',
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,

    -- 约束
    CONSTRAINT chk_score_non_negative CHECK (score >= 0),
    CONSTRAINT chk_moves_positive CHECK (moves >= 0),
    CONSTRAINT chk_combo_non_negative CHECK (combo >= 0)
);

-- 索引
CREATE INDEX idx_scores_user_id ON scores(user_id);
CREATE INDEX idx_scores_level_id ON scores(level_id);
CREATE INDEX idx_scores_score ON scores(score);
CREATE INDEX idx_scores_timestamp ON scores(timestamp);
CREATE INDEX idx_scores_user_level ON scores(user_id, level_id);

-- 分区准备（如果需要按时间分区）
-- CREATE TABLE scores_partitioned (LIKE scores INCLUDING ALL) PARTITION BY RANGE (timestamp);

-- 注释
COMMENT ON TABLE scores IS '游戏分数记录表';

-- ============================================
-- 5. 游戏会话表 (game_sessions)
-- ============================================
CREATE TYPE game_session_state AS ENUM ('PLAYING', 'PAUSED', 'COMPLETED', 'ABANDONED', 'TIMEOUT');

CREATE TABLE game_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    level_id INTEGER NOT NULL,
    board_state JSONB NOT NULL,
    score INTEGER DEFAULT 0 NOT NULL,
    moves_left INTEGER NOT NULL,
    time_left INTEGER,
    combo INTEGER DEFAULT 0 NOT NULL,
    items_used TEXT[] DEFAULT '{}',
    state game_session_state DEFAULT 'PLAYING' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    ended_at TIMESTAMP WITH TIME ZONE,

    -- 约束
    CONSTRAINT chk_session_score_non_negative CHECK (score >= 0),
    CONSTRAINT chk_moves_left_non_negative CHECK (moves_left >= 0),
    CONSTRAINT chk_time_left_positive CHECK (time_left IS NULL OR time_left > 0)
);

-- 索引
CREATE INDEX idx_game_sessions_user_id ON game_sessions(user_id);
CREATE INDEX idx_game_sessions_state ON game_sessions(state);
CREATE INDEX idx_game_sessions_created_at ON game_sessions(created_at);
CREATE INDEX idx_game_sessions_user_state ON game_sessions(user_id, state);

-- 注释
COMMENT ON TABLE game_sessions IS '游戏会话表（进行中的游戏）';
COMMENT ON COLUMN game_sessions.board_state IS '棋盘状态JSON';

-- ============================================
-- 6. 订单表 (orders)
-- ============================================
CREATE TYPE order_type AS ENUM ('RECHARGE', 'ITEM_PURCHASE', 'LEVEL_UNLOCK');
CREATE TYPE order_status AS ENUM ('PENDING', 'PAID', 'COMPLETED', 'FAILED', 'REFUNDED');
CREATE TYPE payment_method AS ENUM ('WECHAT', 'ALIPAY', 'APPLE', 'GOOGLE');

CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_no VARCHAR(64) UNIQUE NOT NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    order_type order_type NOT NULL,
    amount INTEGER NOT NULL, -- 金额（分）
    currency VARCHAR(8) DEFAULT 'CNY' NOT NULL,
    status order_status DEFAULT 'PENDING' NOT NULL,
    payment_method payment_method,
    paid_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,

    -- 约束
    CONSTRAINT chk_amount_positive CHECK (amount > 0)
);

-- 索引
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_order_no ON orders(order_no);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_orders_user_status ON orders(user_id, status);
CREATE INDEX idx_orders_paid_at ON orders(paid_at) WHERE paid_at IS NOT NULL;

-- 注释
COMMENT ON TABLE orders IS '订单表（充值/购买）';
COMMENT ON COLUMN orders.amount IS '金额（分）';
COMMENT ON COLUMN orders.metadata IS '额外信息（如道具类型、数量等）';

-- ============================================
-- 7. 好友关系表 (friends)
-- ============================================
CREATE TYPE friend_status AS ENUM ('PENDING', 'ACCEPTED', 'BLOCKED');

CREATE TABLE friends (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    addressee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status friend_status DEFAULT 'PENDING' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,

    -- 约束
    CONSTRAINT uq_friends_requester_addressee UNIQUE (requester_id, addressee_id),
    CONSTRAINT chk_not_self_friend CHECK (requester_id != addressee_id)
);

-- 索引
CREATE INDEX idx_friends_requester_id ON friends(requester_id);
CREATE INDEX idx_friends_addressee_id ON friends(addressee_id);
CREATE INDEX idx_friends_status ON friends(status);
CREATE INDEX idx_friends_accepted ON friends(requester_id, addressee_id, status) 
    WHERE status = 'ACCEPTED';

-- 注释
COMMENT ON TABLE friends IS '好友关系表';
COMMENT ON COLUMN friends.status IS 'PENDING=等待确认, ACCEPTED=已接受, BLOCKED=已拉黑';

-- ============================================
-- 8. 对战记录表 (battle_records)
-- ============================================
CREATE TABLE battle_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id VARCHAR(64) NOT NULL,
    player1_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    player2_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    winner_id UUID REFERENCES users(id) ON DELETE SET NULL,
    player1_score INTEGER DEFAULT 0 NOT NULL,
    player2_score INTEGER DEFAULT 0 NOT NULL,
    duration INTEGER, -- 对战时长（秒）
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    ended_at TIMESTAMP WITH TIME ZONE,

    -- 约束
    CONSTRAINT chk_player1_score_non_negative CHECK (player1_score >= 0),
    CONSTRAINT chk_player2_score_non_negative CHECK (player2_score >= 0),
    CONSTRAINT chk_duration_positive CHECK (duration IS NULL OR duration > 0)
);

-- 索引
CREATE INDEX idx_battle_records_room_id ON battle_records(room_id);
CREATE INDEX idx_battle_records_player1_id ON battle_records(player1_id);
CREATE INDEX idx_battle_records_player2_id ON battle_records(player2_id);
CREATE INDEX idx_battle_records_winner_id ON battle_records(winner_id);
CREATE INDEX idx_battle_records_created_at ON battle_records(created_at);

-- 注释
COMMENT ON TABLE battle_records IS '对战记录表';
COMMENT ON COLUMN battle_records.duration IS '对战时长（秒）';

-- ============================================
-- 9. 触发器：自动更新 updated_at
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 为需要自动更新 updated_at 的表创建触发器
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_level_progress_updated_at
    BEFORE UPDATE ON level_progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_items_updated_at
    BEFORE UPDATE ON user_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_game_sessions_updated_at
    BEFORE UPDATE ON game_sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
    BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_friends_updated_at
    BEFORE UPDATE ON friends
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 10. 视图
-- ============================================

-- 用户综合统计视图
CREATE OR REPLACE VIEW v_user_stats AS
SELECT 
    u.id AS user_id,
    u.nickname,
    u.region,
    u.coins,
    u.points_balance,
    u.recharge_total,
    COUNT(DISTINCT lp.level_id) FILTER (WHERE lp.unlocked = TRUE) AS unlocked_levels,
    COUNT(DISTINCT lp.level_id) FILTER (WHERE lp.completed_at IS NOT NULL) AS completed_levels,
    COALESCE(SUM(lp.stars), 0) AS total_stars,
    COALESCE(SUM(lp.best_score), 0) AS total_level_score,
    COUNT(DISTINCT br.id) AS total_battles,
    COUNT(DISTINCT br.id) FILTER (WHERE br.winner_id = u.id) AS battle_wins,
    u.created_at,
    u.last_login_at
FROM users u
LEFT JOIN level_progress lp ON u.id = lp.user_id
LEFT JOIN battle_records br ON u.id = br.player1_id OR u.id = br.player2_id
GROUP BY u.id;

-- 关卡排行榜视图
CREATE OR REPLACE VIEW v_level_leaderboard AS
SELECT 
    s.level_id,
    s.user_id,
    u.nickname,
    MAX(s.score) AS best_score,
    COUNT(s.id) AS play_count,
    MAX(s.timestamp) AS last_played
FROM scores s
JOIN users u ON s.user_id = u.id
GROUP BY s.level_id, s.user_id, u.nickname
ORDER BY s.level_id, best_score DESC;

-- 对战统计视图
CREATE OR REPLACE VIEW v_battle_stats AS
SELECT 
    u.id AS user_id,
    COUNT(DISTINCT br.id) AS total_games,
    COUNT(DISTINCT br.id) FILTER (WHERE br.winner_id = u.id) AS wins,
    COUNT(DISTINCT br.id) FILTER (WHERE br.winner_id IS NOT NULL AND br.winner_id != u.id) AS losses,
    COUNT(DISTINCT br.id) FILTER (WHERE br.winner_id IS NULL) AS draws,
    CASE 
        WHEN COUNT(DISTINCT br.id) > 0 
        THEN ROUND(COUNT(DISTINCT br.id) FILTER (WHERE br.winner_id = u.id) * 100.0 / COUNT(DISTINCT br.id), 2)
        ELSE 0 
    END AS win_rate
FROM users u
LEFT JOIN battle_records br ON u.id = br.player1_id OR u.id = br.player2_id
GROUP BY u.id;

-- 每日收入统计视图
CREATE OR REPLACE VIEW v_daily_revenue AS
SELECT 
    DATE(created_at) AS date,
    COUNT(*) AS order_count,
    SUM(amount) FILTER (WHERE status IN ('PAID', 'COMPLETED')) AS total_revenue,
    COUNT(*) FILTER (WHERE status = 'PENDING') AS pending_count,
    COUNT(*) FILTER (WHERE status = 'FAILED') AS failed_count
FROM orders
WHERE order_type = 'RECHARGE'
GROUP BY DATE(created_at)
ORDER BY date DESC;

-- ============================================
-- 11. 函数
-- ============================================

-- 获取用户在某关的排名
CREATE OR REPLACE FUNCTION get_user_level_rank(
    p_user_id UUID,
    p_level_id INTEGER
) RETURNS TABLE (
    rank BIGINT,
    best_score INTEGER,
    total_players BIGINT
) AS $$
BEGIN
    RETURN QUERY
    WITH ranked AS (
        SELECT 
            s.user_id,
            MAX(s.score) AS score,
            RANK() OVER (ORDER BY MAX(s.score) DESC) AS rnk
        FROM scores s
        WHERE s.level_id = p_level_id
        GROUP BY s.user_id
    )
    SELECT 
        r.rnk,
        r.score::INTEGER,
        (SELECT COUNT(DISTINCT user_id) FROM scores WHERE level_id = p_level_id)
    FROM ranked r
    WHERE r.user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- 初始化用户关卡进度
CREATE OR REPLACE FUNCTION init_user_level_progress(p_user_id UUID)
RETURNS VOID AS $$
DECLARE
    i INTEGER;
BEGIN
    FOR i IN 1..99 LOOP
        INSERT INTO level_progress (user_id, level_id, unlocked)
        VALUES (p_user_id, i, i = 1)
        ON CONFLICT (user_id, level_id) DO NOTHING;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 12. 注释
-- ============================================
COMMENT ON FUNCTION update_updated_at_column IS '自动更新 updated_at 字段的触发器函数';
COMMENT ON FUNCTION get_user_level_rank IS '获取用户在某关卡的排名';
COMMENT ON FUNCTION init_user_level_progress IS '为新用户初始化99个关卡的进度记录';
