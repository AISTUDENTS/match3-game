-- 消消乐游戏 - 常用查询和统计视图
-- 方便运维和数据分析

-- =============================================
-- 视图: 用户完整信息
-- =============================================
CREATE OR REPLACE VIEW v_user_stats AS
SELECT 
    u.id,
    u.nickname,
    u.region,
    u.points_balance,
    u.recharge_total,
    COUNT(DISTINCT lp.level_id) FILTER (WHERE lp.is_unlocked) AS unlocked_levels,
    COUNT(DISTINCT lp.level_id) FILTER (WHERE lp.stars > 0) AS cleared_levels,
    COALESCE(SUM(lp.stars), 0) AS total_stars,
    COALESCE(SUM(ii.quantity), 0) AS total_items
FROM users u
LEFT JOIN level_progress lp ON u.id = lp.user_id
LEFT JOIN item_inventory ii ON u.id = ii.user_id
GROUP BY u.id, u.nickname, u.region, u.points_balance, u.recharge_total;

COMMENT ON VIEW v_user_stats IS '用户综合统计视图';

-- =============================================
-- 视图: 关卡排行榜（实时）
-- =============================================
CREATE OR REPLACE VIEW v_level_leaderboard AS
SELECT 
    lp.level_id,
    u.nickname,
    u.region,
    lp.highest_score,
    lp.stars,
    lp.cleared_at,
    RANK() OVER (PARTITION BY lp.level_id ORDER BY lp.highest_score DESC) AS rank
FROM level_progress lp
JOIN users u ON lp.user_id = u.id
WHERE lp.stars > 0;

COMMENT ON VIEW v_level_leaderboard IS '关卡实时排行榜视图';

-- =============================================
-- 视图: 地区排行榜
-- =============================================
CREATE OR REPLACE VIEW v_region_leaderboard AS
SELECT 
    u.region,
    u.id AS user_id,
    u.nickname,
    u.points_balance,
    COALESCE(SUM(lp.highest_score), 0) AS total_score,
    RANK() OVER (PARTITION BY u.region ORDER BY COALESCE(SUM(lp.highest_score), 0) DESC) AS rank
FROM users u
LEFT JOIN level_progress lp ON u.id = lp.user_id AND lp.stars > 0
GROUP BY u.region, u.id, u.nickname, u.points_balance;

COMMENT ON VIEW v_region_leaderboard IS '地区排行榜视图';

-- =============================================
-- 视图: 对战统计
-- =============================================
CREATE OR REPLACE VIEW v_battle_stats AS
SELECT 
    u.id AS user_id,
    u.nickname,
    COUNT(br.id) FILTER (WHERE br.ended_at IS NOT NULL) AS total_games,
    COUNT(br.id) FILTER (WHERE br.winner_id = u.id) AS wins,
    COUNT(br.id) FILTER (WHERE br.winner_id IS NOT NULL AND br.winner_id != u.id) AS losses,
    COUNT(br.id) FILTER (WHERE br.winner_id IS NULL AND br.ended_at IS NOT NULL) AS draws,
    ROUND(
        COUNT(br.id) FILTER (WHERE br.winner_id = u.id) * 100.0 / 
        NULLIF(COUNT(br.id) FILTER (WHERE br.ended_at IS NOT NULL), 0), 
        2
    ) AS win_rate
FROM users u
LEFT JOIN battle_records br ON u.id = br.player1_id OR u.id = br.player2_id
GROUP BY u.id, u.nickname;

COMMENT ON VIEW v_battle_stats IS '用户对战统计视图';

-- =============================================
-- 视图: 收入统计
-- =============================================
CREATE OR REPLACE VIEW v_revenue_stats AS
SELECT 
    DATE_TRUNC('day', created_at) AS date,
    COUNT(*) FILTER (WHERE status = 'paid') AS paid_orders,
    COALESCE(SUM(amount) FILTER (WHERE status = 'paid'), 0) AS daily_revenue,
    COUNT(*) FILTER (WHERE status = 'pending') AS pending_orders
FROM orders
WHERE order_type = 'recharge'
GROUP BY DATE_TRUNC('day', created_at)
ORDER BY date DESC;

COMMENT ON VIEW v_revenue_stats IS '每日收入统计视图';

-- =============================================
-- 存储过程: 清理过期数据
-- =============================================
CREATE OR REPLACE PROCEDURE cleanup_old_data(retention_days INTEGER DEFAULT 90)
LANGUAGE plpgsql
AS $$
BEGIN
    -- 清理未完成的旧订单
    DELETE FROM orders 
    WHERE status = 'pending' 
      AND created_at < NOW() - INTERVAL '1 day' * retention_days;
    
    -- 清理旧的对战记录（保留统计数据）
    -- 实际生产环境可以归档到历史表而不是删除
    
    RAISE NOTICE 'Cleanup completed for data older than % days', retention_days;
END;
$$;

COMMENT ON PROCEDURE cleanup_old_data IS '清理过期数据存储过程';
