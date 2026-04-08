"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionRedisService = void 0;
const DatabaseManager_1 = require("../DatabaseManager");
/**
 * 会话缓存Redis服务
 */
class SessionRedisService {
    constructor() {
        this.KEY_PREFIX = 'match3:session';
        this.DEFAULT_TTL = 86400; // 24小时
        this.redis = DatabaseManager_1.db.redis;
    }
    getKey(userId) {
        return `${this.KEY_PREFIX}:${userId}`;
    }
    getActiveKey() {
        return `${this.KEY_PREFIX}:active`;
    }
    /**
     * 保存会话
     */
    async saveSession(userId, data, ttl = this.DEFAULT_TTL) {
        const key = this.getKey(userId);
        await this.redis.hset(key, {
            ...data,
            lastActivity: data.lastActivity.toString(),
        });
        await this.redis.expire(key, ttl);
        // 添加到活跃集合
        await this.redis.zadd(this.getActiveKey(), data.lastActivity, userId);
    }
    /**
     * 获取会话
     */
    async getSession(userId) {
        const key = this.getKey(userId);
        const data = await this.redis.hgetall(key);
        if (!data || Object.keys(data).length === 0) {
            return null;
        }
        return {
            nickname: data.nickname,
            region: data.region,
            lastActivity: parseInt(data.lastActivity),
            currentLevel: data.currentLevel ? parseInt(data.currentLevel) : undefined,
            isPlaying: data.isPlaying === 'true',
        };
    }
    /**
     * 更新会话字段
     */
    async updateSession(userId, updates) {
        const key = this.getKey(userId);
        const updateData = {};
        for (const [k, v] of Object.entries(updates)) {
            if (v !== undefined) {
                updateData[k] = String(v);
            }
        }
        if (Object.keys(updateData).length > 0) {
            await this.redis.hset(key, updateData);
        }
        // 更新活跃时间
        const now = Date.now();
        await this.redis.hset(key, 'lastActivity', now.toString());
        await this.redis.zadd(this.getActiveKey(), now, userId);
    }
    /**
     * 删除会话
     */
    async deleteSession(userId) {
        const key = this.getKey(userId);
        await this.redis.del(key);
        await this.redis.zrem(this.getActiveKey(), userId);
    }
    /**
     * 检查用户是否在线
     */
    async isOnline(userId) {
        const key = this.getKey(userId);
        const exists = await this.redis.exists(key);
        return exists === 1;
    }
    /**
     * 获取在线用户列表
     */
    async getOnlineUsers(limit = 100) {
        const now = Date.now();
        const fiveMinutesAgo = now - 5 * 60 * 1000;
        // 获取5分钟内有活动的用户
        return this.redis.zrevrangebyscore(this.getActiveKey(), now, fiveMinutesAgo, 'LIMIT', 0, limit);
    }
    /**
     * 获取在线用户数量
     */
    async getOnlineCount() {
        const now = Date.now();
        const fiveMinutesAgo = now - 5 * 60 * 1000;
        return this.redis.zcount(this.getActiveKey(), fiveMinutesAgo, now);
    }
    /**
     * 清理过期会话
     */
    async cleanup() {
        const now = Date.now();
        const oneHourAgo = now - 60 * 60 * 1000;
        // 获取1小时内无活动的用户
        const inactiveUsers = await this.redis.zrangebyscore(this.getActiveKey(), 0, oneHourAgo);
        if (inactiveUsers.length > 0) {
            const pipeline = this.redis.pipeline();
            for (const userId of inactiveUsers) {
                pipeline.del(this.getKey(userId));
                pipeline.zrem(this.getActiveKey(), userId);
            }
            await pipeline.exec();
        }
        return inactiveUsers.length;
    }
}
exports.SessionRedisService = SessionRedisService;
//# sourceMappingURL=SessionRedisService.js.map