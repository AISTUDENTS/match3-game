"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DistributedLockService = void 0;
const DatabaseManager_1 = require("../DatabaseManager");
/**
 * 分布式锁Redis服务
 * 用于对战匹配等需要互斥的场景
 */
class DistributedLockService {
    constructor() {
        this.KEY_PREFIX = 'match3:lock';
        this.MATCHING_QUEUE_KEY = 'match3:matching:queue';
        this.MATCHING_LOCK_KEY = 'match3:matching:lock';
        this.redis = DatabaseManager_1.db.redis;
    }
    getLockKey(resource) {
        return `${this.KEY_PREFIX}:${resource}`;
    }
    /**
     * 获取分布式锁
     * @param resource 资源标识
     * @param ttl 锁超时时间（秒）
     * @returns 锁token，解锁时需要
     */
    async acquireLock(resource, ttl = 30) {
        const key = this.getLockKey(resource);
        const token = `${Date.now()}-${Math.random().toString(36).substring(2)}`;
        // 使用SET NX EX原子操作
        const acquired = await this.redis.set(key, token, 'EX', ttl, 'NX');
        return acquired === 'OK' ? token : null;
    }
    /**
     * 释放分布式锁
     * @param resource 资源标识
     * @param token 获取锁时返回的token
     */
    async releaseLock(resource, token) {
        const key = this.getLockKey(resource);
        // 使用Lua脚本确保原子性
        const luaScript = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    `;
        const result = await this.redis.eval(luaScript, 1, key, token);
        return result === 1;
    }
    /**
     * 延长锁时间
     */
    async extendLock(resource, token, ttl) {
        const key = this.getLockKey(resource);
        const luaScript = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("expire", KEYS[1], ARGV[2])
      else
        return 0
      end
    `;
        const result = await this.redis.eval(luaScript, 1, key, token, ttl);
        return result === 1;
    }
    // ==================== 对战匹配专用 ====================
    /**
     * 加入匹配队列
     */
    async joinMatchingQueue(userId, rating = 0, region = 'global') {
        const score = Date.now();
        const member = JSON.stringify({ userId, rating, region });
        await this.redis.zadd(this.MATCHING_QUEUE_KEY, score, member);
        return true;
    }
    /**
     * 离开匹配队列
     */
    async leaveMatchingQueue(userId) {
        // 查找并删除用户
        const members = await this.redis.zrange(this.MATCHING_QUEUE_KEY, 0, -1);
        for (const member of members) {
            try {
                const data = JSON.parse(member);
                if (data.userId === userId) {
                    await this.redis.zrem(this.MATCHING_QUEUE_KEY, member);
                    return true;
                }
            }
            catch (e) {
                // 跳过解析失败的条目
            }
        }
        return false;
    }
    /**
     * 获取匹配队列中的用户
     */
    async getMatchingUsers(limit = 10) {
        const now = Date.now();
        const members = await this.redis.zrange(this.MATCHING_QUEUE_KEY, 0, limit - 1, 'WITHSCORES');
        const users = [];
        for (let i = 0; i < members.length; i += 2) {
            const member = members[i];
            const score = parseInt(members[i + 1]);
            try {
                const data = JSON.parse(member);
                users.push({
                    userId: data.userId,
                    rating: data.rating || 0,
                    region: data.region || 'global',
                    waitTime: now - score,
                });
            }
            catch (e) {
                // 跳过解析失败的条目
            }
        }
        return users;
    }
    /**
     * 获取匹配队列长度
     */
    async getMatchingQueueLength() {
        return this.redis.zcard(this.MATCHING_QUEUE_KEY);
    }
    /**
     * 从匹配队列中移除多个用户
     */
    async removeFromMatchingQueue(userIds) {
        const members = await this.redis.zrange(this.MATCHING_QUEUE_KEY, 0, -1);
        const toRemove = [];
        for (const member of members) {
            try {
                const data = JSON.parse(member);
                if (userIds.includes(data.userId)) {
                    toRemove.push(member);
                }
            }
            catch (e) {
                // 跳过解析失败的条目
            }
        }
        if (toRemove.length > 0) {
            await this.redis.zrem(this.MATCHING_QUEUE_KEY, ...toRemove);
        }
    }
    /**
     * 获取匹配锁
     */
    async acquireMatchingLock(ttl = 10) {
        const token = `${Date.now()}-${Math.random().toString(36).substring(2)}`;
        const acquired = await this.redis.set(this.MATCHING_LOCK_KEY, token, 'EX', ttl, 'NX');
        return acquired === 'OK' ? token : null;
    }
    /**
     * 释放匹配锁
     */
    async releaseMatchingLock(token) {
        const luaScript = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    `;
        const result = await this.redis.eval(luaScript, 1, this.MATCHING_LOCK_KEY, token);
        return result === 1;
    }
    /**
     * 清理匹配队列
     */
    async cleanupMatchingQueue(maxWaitTime = 60000) {
        const now = Date.now();
        const cutoff = now - maxWaitTime;
        // 移除等待时间过长的用户
        const removed = await this.redis.zremrangebyscore(this.MATCHING_QUEUE_KEY, 0, cutoff);
        return removed;
    }
}
exports.DistributedLockService = DistributedLockService;
//# sourceMappingURL=DistributedLockService.js.map