-- ============================================
-- Match3 Game Payment System Database Schema
-- 支付系统数据库表结构
-- ============================================

-- 订单表 (Orders)
CREATE TABLE IF NOT EXISTS orders (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_no        VARCHAR(64) NOT NULL UNIQUE COMMENT '订单号: PAY年月日时分秒+6位随机数',
    user_id         VARCHAR(64) NOT NULL COMMENT '用户ID',
    
    -- 支付渠道信息
    channel         VARCHAR(32) NOT NULL COMMENT '支付渠道: wechat/alipay',
    channel_order_no VARCHAR(128) COMMENT '第三方渠道订单号',
    
    -- 商品信息
    product_type    VARCHAR(32) NOT NULL COMMENT '商品类型: item/gold/vip',
    product_id      VARCHAR(64) NOT NULL COMMENT '商品ID',
    product_name    VARCHAR(128) NOT NULL COMMENT '商品名称',
    product_desc    VARCHAR(256) COMMENT '商品描述',
    quantity        INT UNSIGNED NOT NULL DEFAULT 1 COMMENT '购买数量',
    
    -- 金额信息 (单位: 分，避免浮点精度问题)
    amount_total    INT UNSIGNED NOT NULL COMMENT '订单总金额(分)',
    amount_discount INT UNSIGNED DEFAULT 0 COMMENT '优惠金额(分)',
    amount_actual   INT UNSIGNED NOT NULL COMMENT '实际支付金额(分)',
    currency        VARCHAR(8) DEFAULT 'CNY' COMMENT '货币类型',
    
    -- 订单状态
    status          VARCHAR(32) NOT NULL DEFAULT 'pending' COMMENT '订单状态: pending/paid/failed/cancelled/refunded',
    paid_at         DATETIME COMMENT '支付完成时间',
    expired_at      DATETIME NOT NULL COMMENT '订单过期时间',
    
    -- 客户端信息
    client_ip       VARCHAR(64) COMMENT '客户端IP',
    device_info     VARCHAR(256) COMMENT '设备信息',
    
    -- 扩展字段 (JSON存储额外信息)
    extra_data      JSON COMMENT '扩展数据: 如微信openId、支付宝buyer_id等',
    
    -- 道具发放状态
    item_delivered  TINYINT DEFAULT 0 COMMENT '道具是否已发放: 0=未发放, 1=已发放',
    delivered_at    DATETIME COMMENT '道具发放时间',
    
    -- 时间戳
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- 索引
    INDEX idx_user_id (user_id),
    INDEX idx_channel_order_no (channel_order_no),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at),
    INDEX idx_user_status (user_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='支付订单表';

-- 用户道具库存表 (User Items Inventory)
CREATE TABLE IF NOT EXISTS user_items (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         VARCHAR(64) NOT NULL COMMENT '用户ID',
    item_type       VARCHAR(32) NOT NULL COMMENT '道具类型: bomb/refresh/time/hint/rainbow',
    quantity        INT NOT NULL DEFAULT 0 COMMENT '道具数量',
    
    -- 获取来源统计
    total_acquired  INT UNSIGNED DEFAULT 0 COMMENT '历史获取总数',
    total_used      INT UNSIGNED DEFAULT 0 COMMENT '历史使用总数',
    
    -- 时间戳
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- 唯一约束: 每个用户的每种道具只有一条记录
    UNIQUE KEY uk_user_item (user_id, item_type),
    INDEX idx_user_id (user_id),
    INDEX idx_item_type (item_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户道具库存表';

-- 道具变更日志表 (Item Change Log)
CREATE TABLE IF NOT EXISTS item_change_logs (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         VARCHAR(64) NOT NULL COMMENT '用户ID',
    item_type       VARCHAR(32) NOT NULL COMMENT '道具类型',
    change_amount   INT NOT NULL COMMENT '变更数量(正数=增加,负数=减少)',
    balance_after   INT NOT NULL COMMENT '变更后余额',
    
    -- 变更来源
    source_type     VARCHAR(32) NOT NULL COMMENT '来源类型: purchase/reward/use/compensation',
    source_id       VARCHAR(128) COMMENT '来源ID: 订单号/奖励ID等',
    
    -- 备注
    remark          VARCHAR(256) COMMENT '备注说明',
    
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_user_id (user_id),
    INDEX idx_source (source_type, source_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='道具变更日志表';

-- 支付回调日志表 (Payment Callback Logs)
CREATE TABLE IF NOT EXISTS payment_callback_logs (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_no        VARCHAR(64) NOT NULL COMMENT '订单号',
    channel         VARCHAR(32) NOT NULL COMMENT '支付渠道',
    callback_type   VARCHAR(32) NOT NULL COMMENT '回调类型: notify/return',
    
    -- 原始数据
    raw_data        TEXT NOT NULL COMMENT '原始回调数据(JSON或XML)',
    
    -- 处理结果
    processed       TINYINT DEFAULT 0 COMMENT '是否已处理: 0=未处理, 1=已处理',
    process_result  VARCHAR(32) COMMENT '处理结果: success/failed',
    error_msg       VARCHAR(512) COMMENT '错误信息',
    
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_order_no (order_no),
    INDEX idx_channel (channel),
    INDEX idx_processed (processed)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='支付回调日志表';

-- 商品配置表 (Product Config)
CREATE TABLE IF NOT EXISTS products (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    product_id      VARCHAR(64) NOT NULL UNIQUE COMMENT '商品ID',
    product_type    VARCHAR(32) NOT NULL COMMENT '商品类型: item/gold/vip/package',
    
    -- 商品信息
    name            VARCHAR(128) NOT NULL COMMENT '商品名称',
    description     VARCHAR(512) COMMENT '商品描述',
    icon_url        VARCHAR(512) COMMENT '商品图标URL',
    
    -- 价格 (分)
    price           INT UNSIGNED NOT NULL COMMENT '售价(分)',
    original_price  INT UNSIGNED COMMENT '原价(分)',
    
    -- 商品内容
    item_type       VARCHAR(32) COMMENT '道具类型(如果是道具)',
    item_quantity   INT UNSIGNED COMMENT '道具数量',
    gold_amount     INT UNSIGNED COMMENT '金币数量(如果是金币)',
    vip_days        INT UNSIGNED COMMENT 'VIP天数(如果是VIP)',
    
    -- 状态
    status          VARCHAR(32) DEFAULT 'active' COMMENT '状态: active/inactive',
    sort_order      INT DEFAULT 0 COMMENT '排序权重',
    
    -- 时间戳
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_product_type (product_type),
    INDEX idx_status (status),
    INDEX idx_sort_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='商品配置表';

-- ============================================
-- 初始化商品数据
-- ============================================

-- 道具商品
INSERT INTO products (product_id, product_type, name, description, price, original_price, item_type, item_quantity, sort_order) VALUES
('item_bomb_5', 'item', '炸弹 x5', '炸毁3x3区域的强力道具', 500, 600, 'bomb', 5, 1),
('item_bomb_10', 'item', '炸弹 x10', '炸毁3x3区域的强力道具', 900, 1200, 'bomb', 10, 2),
('item_refresh_5', 'item', '刷新 x5', '重新排列棋盘上的宝石', 400, 500, 'refresh', 5, 3),
('item_refresh_10', 'item', '刷新 x10', '重新排列棋盘上的宝石', 700, 1000, 'refresh', 10, 4),
('item_time_5', 'item', '时间延长 x5', '增加30秒游戏时间', 300, 400, 'time', 5, 5),
('item_hint_10', 'item', '提示 x10', '显示一个可能的移动', 400, 500, 'hint', 10, 6),
('item_rainbow_3', 'item', '彩虹球 x3', '消除棋盘上所有指定颜色的宝石', 450, 600, 'rainbow', 3, 7),
('item_starter_pack', 'package', '新手礼包', '超值新手道具包，包含多种道具', 1000, 2000, NULL, NULL, 0);

-- 新手礼包的子项配置存储在extra_data字段
UPDATE products SET 
    extra_data = '{"items":[{"type":"bomb","count":5},{"type":"refresh","count":5},{"type":"time","count":5},{"type":"hint","count":10},{"type":"rainbow","count":2}]}'
WHERE product_id = 'item_starter_pack';

-- ============================================
-- 初始化用户道具视图 (可选)
-- ============================================

-- 创建用户道具库存视图，方便查询
CREATE OR REPLACE VIEW user_items_view AS
SELECT 
    ui.user_id,
    ui.item_type,
    ui.quantity,
    ui.total_acquired,
    ui.total_used,
    p.name as item_name,
    p.price as unit_price,
    ui.updated_at
FROM user_items ui
LEFT JOIN products p ON ui.item_type = p.item_type AND p.product_type = 'item'
WHERE ui.quantity > 0;
