"use strict";
/**
 * 用户数据访问对象 - 处理数据库操作
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserDAO = void 0;
class UserDAO {
    constructor(pool) {
        this.pool = pool;
    }
    /**
     * 根据ID查找用户
     */
    async findById(id) {
        const query = `
      SELECT 
        id, nickname, email, password, region,
        points_balance as "pointsBalance",
        recharge_total as "rechargeTotal",
        created_at as "createdAt",
        updated_at as "updatedAt",
        last_login_at as "lastLoginAt"
      FROM users 
      WHERE id = $1
    `;
        const result = await this.pool.query(query, [id]);
        return result.rows[0] || null;
    }
    /**
     * 根据邮箱查找用户
     */
    async findByEmail(email) {
        const query = `
      SELECT 
        id, nickname, email, password, region,
        points_balance as "pointsBalance",
        recharge_total as "rechargeTotal",
        created_at as "createdAt",
        updated_at as "updatedAt",
        last_login_at as "lastLoginAt"
      FROM users 
      WHERE email = $1
    `;
        const result = await this.pool.query(query, [email]);
        return result.rows[0] || null;
    }
    /**
     * 根据昵称查找用户
     */
    async findByNickname(nickname) {
        const query = `
      SELECT 
        id, nickname, email, password, region,
        points_balance as "pointsBalance",
        recharge_total as "rechargeTotal",
        created_at as "createdAt",
        updated_at as "updatedAt",
        last_login_at as "lastLoginAt"
      FROM users 
      WHERE nickname = $1
    `;
        const result = await this.pool.query(query, [nickname]);
        return result.rows[0] || null;
    }
    /**
     * 创建新用户
     */
    async create(user) {
        const query = `
      INSERT INTO users (nickname, email, password, region)
      VALUES ($1, $2, $3, $4)
      RETURNING 
        id, nickname, email, password, region,
        points_balance as "pointsBalance",
        recharge_total as "rechargeTotal",
        created_at as "createdAt",
        updated_at as "updatedAt",
        last_login_at as "lastLoginAt"
    `;
        const result = await this.pool.query(query, [
            user.nickname,
            user.email,
            user.password,
            user.region
        ]);
        return result.rows[0];
    }
    /**
     * 更新用户信息
     */
    async update(id, updates) {
        const fields = [];
        const values = [];
        let paramIndex = 1;
        if (updates.nickname !== undefined) {
            fields.push(`nickname = $${paramIndex++}`);
            values.push(updates.nickname);
        }
        if (updates.email !== undefined) {
            fields.push(`email = $${paramIndex++}`);
            values.push(updates.email);
        }
        if (updates.password !== undefined) {
            fields.push(`password = $${paramIndex++}`);
            values.push(updates.password);
        }
        if (updates.region !== undefined) {
            fields.push(`region = $${paramIndex++}`);
            values.push(updates.region);
        }
        if (updates.pointsBalance !== undefined) {
            fields.push(`points_balance = $${paramIndex++}`);
            values.push(updates.pointsBalance);
        }
        if (updates.rechargeTotal !== undefined) {
            fields.push(`recharge_total = $${paramIndex++}`);
            values.push(updates.rechargeTotal);
        }
        if (fields.length === 0) {
            return this.findById(id);
        }
        values.push(id);
        const query = `
      UPDATE users 
      SET ${fields.join(', ')}, updated_at = NOW()
      WHERE id = $${paramIndex}
      RETURNING 
        id, nickname, email, password, region,
        points_balance as "pointsBalance",
        recharge_total as "rechargeTotal",
        created_at as "createdAt",
        updated_at as "updatedAt",
        last_login_at as "lastLoginAt"
    `;
        const result = await this.pool.query(query, values);
        return result.rows[0] || null;
    }
    /**
     * 更新最后登录时间
     */
    async updateLastLogin(id) {
        const query = 'UPDATE users SET last_login_at = NOW() WHERE id = $1';
        await this.pool.query(query, [id]);
    }
    /**
     * 删除用户
     */
    async delete(id) {
        const query = 'DELETE FROM users WHERE id = $1';
        const result = await this.pool.query(query, [id]);
        return (result.rowCount ?? 0) > 0;
    }
    /**
     * 转换为安全的用户信息（不包含密码）
     */
    toSafeUser(user) {
        const { password, rechargeTotal, updatedAt, ...safeUser } = user;
        return safeUser;
    }
}
exports.UserDAO = UserDAO;
//# sourceMappingURL=UserDAO.js.map