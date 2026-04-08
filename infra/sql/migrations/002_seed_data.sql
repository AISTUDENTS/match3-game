-- ============================================
-- Match3 消消乐游戏数据库种子数据
-- ============================================

-- 创建测试用户
INSERT INTO users (id, nickname, region, coins, points_balance, created_at, is_active) VALUES
    ('550e8400-e29b-41d4-a716-446655440000', '玩家小明', 'cn', 1000, 500, NOW(), TRUE),
    ('550e8400-e29b-41d4-a716-446655440001', '玩家小红', 'cn', 2000, 800, NOW(), TRUE),
    ('550e8400-e29b-41d4-a716-446655440002', 'PlayerJohn', 'us', 500, 200, NOW(), TRUE),
    ('550e8400-e29b-41d4-a716-446655440003', 'PlayerEmma', 'eu', 1500, 600, NOW(), TRUE),
    ('550e8400-e29b-41d4-a716-446655440004', 'TestUser', 'cn', 9999, 9999, NOW(), TRUE);

-- 初始化所有用户的关卡进度（每个用户99关）
DO $$
DECLARE
    user_record RECORD;
    level_num INTEGER;
BEGIN
    FOR user_record IN SELECT id FROM users LOOP
        FOR level_num IN 1..99 LOOP
            INSERT INTO level_progress (user_id, level_id, unlocked, best_score, stars)
            VALUES (
                user_record.id, 
                level_num, 
                level_num = 1,  -- 只有第1关解锁
                CASE 
                    WHEN level_num <= 5 THEN (level_num * 1000 + random() * 500)::INTEGER
                    ELSE 0
                END,
                CASE 
                    WHEN level_num <= 3 THEN 3
                    WHEN level_num <= 5 THEN 2
                    ELSE 0
                END
            )
            ON CONFLICT (user_id, level_id) DO NOTHING;
        END LOOP;
    END LOOP;
END $$;

-- 给用户添加道具
INSERT INTO user_items (user_id, item_type, quantity) VALUES
    ('550e8400-e29b-41d4-a716-446655440000', 'BOMB', 5),
    ('550e8400-e29b-41d4-a716-446655440000', 'REFRESH', 3),
    ('550e8400-e29b-41d4-a716-446655440000', 'TIME_EXTEND', 3),
    ('550e8400-e29b-41d4-a716-446655440000', 'HINT', 10),
    ('550e8400-e29b-41d4-a716-446655440000', 'RAINBOW', 2),
    
    ('550e8400-e29b-41d4-a716-446655440001', 'BOMB', 8),
    ('550e8400-e29b-41d4-a716-446655440001', 'REFRESH', 5),
    ('550e8400-e29b-41d4-a716-446655440001', 'TIME_EXTEND', 5),
    ('550e8400-e29b-41d4-a716-446655440001', 'HINT', 15),
    ('550e8400-e29b-41d4-a716-446655440001', 'RAINBOW', 3),
    
    ('550e8400-e29b-41d4-a716-446655440004', 'BOMB', 99),
    ('550e8400-e29b-41d4-a716-446655440004', 'REFRESH', 99),
    ('550e8400-e29b-41d4-a716-446655440004', 'TIME_EXTEND', 99),
    ('550e8400-e29b-41d4-a716-446655440004', 'HINT', 99),
    ('550e8400-e29b-41d4-a716-446655440004', 'RAINBOW', 99);

-- 添加分数记录
INSERT INTO scores (user_id, level_id, score, moves, combo, timestamp) VALUES
    -- 玩家小明的记录
    ('550e8400-e29b-41d4-a716-446655440000', 1, 3500, 18, 3, NOW() - INTERVAL '2 days'),
    ('550e8400-e29b-41d4-a716-446655440000', 1, 4200, 15, 5, NOW() - INTERVAL '1 day'),
    ('550e8400-e29b-41d4-a716-446655440000', 2, 5800, 20, 4, NOW() - INTERVAL '1 day'),
    ('550e8400-e29b-41d4-a716-446655440000', 3, 7200, 22, 6, NOW() - INTERVAL '12 hours'),
    
    -- 玩家小红的记录
    ('550e8400-e29b-41d4-a716-446655440001', 1, 4800, 16, 4, NOW() - INTERVAL '3 days'),
    ('550e8400-e29b-41d4-a716-446655440001', 1, 5200, 14, 6, NOW() - INTERVAL '2 days'),
    ('550e8400-e29b-41d4-a716-446655440001', 2, 6500, 19, 5, NOW() - INTERVAL '1 day'),
    ('550e8400-e29b-41d4-a716-446655440001', 2, 7100, 17, 7, NOW() - INTERVAL '12 hours'),
    ('550e8400-e29b-41d4-a716-446655440001', 3, 8900, 21, 8, NOW() - INTERVAL '6 hours'),
    
    -- 其他玩家的记录
    ('550e8400-e29b-41d4-a716-446655440002', 1, 2800, 20, 2, NOW() - INTERVAL '1 day'),
    ('550e8400-e29b-41d4-a716-446655440002', 2, 4200, 23, 3, NOW() - INTERVAL '6 hours'),
    ('550e8400-e29b-41d4-a716-446655440003', 1, 3900, 19, 3, NOW() - INTERVAL '2 days'),
    ('550e8400-e29b-41d4-a716-446655440003', 1, 4500, 17, 4, NOW() - INTERVAL '1 day');

-- 添加对战记录
INSERT INTO battle_records (room_id, player1_id, player2_id, winner_id, player1_score, player2_score, duration, created_at, ended_at) VALUES
    ('room-001', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', 8500, 12000, 180, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day' + INTERVAL '3 minutes'),
    ('room-002', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440000', 9500, 7800, 240, NOW() - INTERVAL '12 hours', NOW() - INTERVAL '12 hours' + INTERVAL '4 minutes'),
    ('room-003', '550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440001', 11000, 9500, 200, NOW() - INTERVAL '6 hours', NOW() - INTERVAL '6 hours' + INTERVAL '3 minutes'),
    ('room-004', '550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440003', 8200, 8900, 160, NOW() - INTERVAL '2 hours', NOW() - INTERVAL '2 hours' + INTERVAL '2 minutes');

-- 添加好友关系
INSERT INTO friends (requester_id, addressee_id, status, created_at) VALUES
    ('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', 'ACCEPTED', NOW() - INTERVAL '7 days'),
    ('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440002', 'ACCEPTED', NOW() - INTERVAL '5 days'),
    ('550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440003', 'ACCEPTED', NOW() - INTERVAL '3 days'),
    ('550e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440004', 'PENDING', NOW() - INTERVAL '1 day');

-- 添加订单记录
INSERT INTO orders (order_no, user_id, order_type, amount, currency, status, payment_method, paid_at, completed_at, created_at) VALUES
    ('ORD202404010001', '550e8400-e29b-41d4-a716-446655440000', 'RECHARGE', 1000, 'CNY', 'COMPLETED', 'WECHAT', NOW() - INTERVAL '7 days', NOW() - INTERVAL '7 days', NOW() - INTERVAL '7 days'),
    ('ORD202404010002', '550e8400-e29b-41d4-a716-446655440000', 'ITEM_PURCHASE', 200, 'CNY', 'COMPLETED', 'WECHAT', NOW() - INTERVAL '5 days', NOW() - INTERVAL '5 days', NOW() - INTERVAL '5 days'),
    ('ORD202404010003', '550e8400-e29b-41d4-a716-446655440001', 'RECHARGE', 2000, 'CNY', 'COMPLETED', 'ALIPAY', NOW() - INTERVAL '6 days', NOW() - INTERVAL '6 days', NOW() - INTERVAL '6 days'),
    ('ORD202404010004', '550e8400-e29b-41d4-a716-446655440002', 'RECHARGE', 500, 'CNY', 'COMPLETED', 'APPLE', NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days'),
    ('ORD202404010005', '550e8400-e29b-41d4-a716-446655440004', 'RECHARGE', 99900, 'CNY', 'COMPLETED', 'WECHAT', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day');

-- ============================================
-- 更新统计信息
-- ============================================

-- 更新用户的充值总额
UPDATE users 
SET recharge_total = subquery.total
FROM (
    SELECT user_id, SUM(amount) as total 
    FROM orders 
    WHERE status IN ('PAID', 'COMPLETED') AND order_type = 'RECHARGE'
    GROUP BY user_id
) AS subquery
WHERE users.id = subquery.user_id;

-- 更新关卡进度的最佳分数和星星
UPDATE level_progress lp
SET 
    best_score = subquery.best_score,
    stars = CASE 
        WHEN subquery.best_score >= 2500 THEN 3
        WHEN subquery.best_score >= 1800 THEN 2
        WHEN subquery.best_score >= 1000 THEN 1
        ELSE 0
    END
FROM (
    SELECT user_id, level_id, MAX(score) as best_score
    FROM scores
    GROUP BY user_id, level_id
) AS subquery
WHERE lp.user_id = subquery.user_id AND lp.level_id = subquery.level_id;

-- ============================================
-- 打印统计
-- ============================================
DO $$
DECLARE
    user_count INTEGER;
    score_count INTEGER;
    battle_count INTEGER;
    order_total INTEGER;
BEGIN
    SELECT COUNT(*) INTO user_count FROM users;
    SELECT COUNT(*) INTO score_count FROM scores;
    SELECT COUNT(*) INTO battle_count FROM battle_records;
    SELECT SUM(amount) INTO order_total FROM orders WHERE status = 'COMPLETED';
    
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Seed Data Summary:';
    RAISE NOTICE '  Users: %', user_count;
    RAISE NOTICE '  Scores: %', score_count;
    RAISE NOTICE '  Battles: %', battle_count;
    RAISE NOTICE '  Total Revenue: %', order_total;
    RAISE NOTICE '========================================';
END $$;
