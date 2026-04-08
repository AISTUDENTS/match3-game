-- =============================================
-- 用户认证系统迁移 - 添加邮箱和密码字段
-- 版本: 1.1.0
-- =============================================

-- 为用户表添加邮箱和密码字段
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS email VARCHAR(255) UNIQUE,
ADD COLUMN IF NOT EXISTS password VARCHAR(255) NOT NULL DEFAULT '';

-- 添加邮箱索引
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- 更新邮箱注释
COMMENT ON COLUMN users.email IS '用户邮箱，用于登录';
COMMENT ON COLUMN users.password IS '加密后的密码（bcrypt）';

-- =============================================
-- 可选：为现有用户生成默认邮箱和密码
-- 注意：这仅用于开发环境，生产环境应该要求用户设置
-- =============================================

-- 为没有邮箱的用户生成默认邮箱（基于UUID）
-- UPDATE users 
-- SET email = CONCAT('user_', SUBSTRING(id::text, 1, 8), '@example.com')
-- WHERE email IS NULL;

-- 注意：如果users表已有数据，需要手动处理email字段
-- 建议方案：
-- 1. 先清空表（如果是新部署）
-- 2. 或为每个用户生成唯一的临时邮箱
