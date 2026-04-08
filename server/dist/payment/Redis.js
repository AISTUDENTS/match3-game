"use strict";
/**
 * Redis工具类
 * 用于分布式锁和幂等性控制
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentRedis = void 0;
const ioredis_1 = __importDefault(require("ioredis"));
class PaymentRedis {
    constructor(config) {
        this.redis = null;
        this.connectionPromise = null;
        this.config = config;
    }
    /**
     * 获取Redis连接
     */
    async getRedis() {
        if (this.redis) {
            return this.redis;
        }
        if (this.connectionPromise) {
            return this.connectionPromise;
        }
        this.connectionPromise = Promise.resolve().then(() => {
            const redis = new ioredis_1.default({
                host: this.config.redis.host,
                port: this.config.redis.port,
                password: this.config.redis.password,
                db: this.config.redis.db || 0,
                retryStrategy: (times) => {
                    const delay = Math.min(times * 50, 2000);
                    return delay;
                },
            });
            return new Promise((resolve, reject) => {
                redis.once('ready', () => {
                    console.log('[PaymentRedis] Redis connected');
                    resolve(redis);
                });
                redis.once('error', (err) => {
                    console.error('[PaymentRedis] Redis connection error:', err);
                    reject(err);
                });
            });
        });
        this.redis = await this.connectionPromise;
        return this.redis;
    }
    /**
     * 关闭连接
     */
    async close() {
        if (this.redis) {
            await this.redis.quit();
            this.redis = null;
            this.connectionPromise = null;
            console.log('[PaymentRedis] Redis disconnected');
        }
    }
    /**
     * 获取分布式锁
     * @param lockKey 锁的key
     * @param ttlSeconds 锁的过期时间(秒)
     * @returns 锁标识，解锁时需要
     */
    async acquireLock(lockKey, ttlSeconds = 30) {
        try {
            const redis = await this.getRedis();
            const lockValue = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
            const result = await redis.set(`payment:lock:${lockKey}`, lockValue, 'EX', ttlSeconds, 'NX');
            return result === 'OK' ? lockValue : null;
        }
        catch (error) {
            console.error('[PaymentRedis] Acquire lock failed:', error);
            return null;
        }
    }
    /**
     * 释放分布式锁
     * @param lockKey 锁的key
     * @param lockValue 锁标识
     */
    async releaseLock(lockKey, lockValue) {
        try {
            const redis = await this.getRedis();
            const fullKey = `payment:lock:${lockKey}`;
            // 使用Lua脚本确保原子性
            const script = `
        if redis.call("get", KEYS[1]) == ARGV[1] then
          return redis.call("del", KEYS[1])
        else
          return 0
        end
      `;
            const result = await redis.eval(script, 1, fullKey, lockValue);
            return result === 1;
        }
        catch (error) {
            console.error('[PaymentRedis] Release lock failed:', error);
            return false;
        }
    }
    /**
     * 延长锁的过期时间
     */
    async extendLock(lockKey, lockValue, ttlSeconds) {
        try {
            const redis = await this.getRedis();
            const fullKey = `payment:lock:${lockKey}`;
            // 先验证锁是否属于自己
            const currentValue = await redis.get(fullKey);
            if (currentValue !== lockValue) {
                return false;
            }
            const result = await redis.expire(fullKey, ttlSeconds);
            return result === 1;
        }
        catch (error) {
            console.error('[PaymentRedis] Extend lock failed:', error);
            return false;
        }
    }
    /**
     * 检查幂等性 - 检查操作是否已执行
     * @param idempotencyKey 幂等性key
     * @returns 是否已执行
     */
    async checkIdempotency(idempotencyKey) {
        try {
            const redis = await this.getRedis();
            const exists = await redis.exists(`payment:idempotency:${idempotencyKey}`);
            return exists === 1;
        }
        catch (error) {
            console.error('[PaymentRedis] Check idempotency failed:', error);
            return false; // 出错时默认未执行，让业务层处理
        }
    }
    /**
     * 标记幂等性 - 标记操作已执行
     * @param idempotencyKey 幂等性key
     * @param ttlHours 过期时间(小时)，默认24小时
     */
    async markIdempotency(idempotencyKey, ttlHours = 24) {
        try {
            const redis = await this.getRedis();
            await redis.setex(`payment:idempotency:${idempotencyKey}`, ttlHours * 3600, Date.now().toString());
        }
        catch (error) {
            console.error('[PaymentRedis] Mark idempotency failed:', error);
        }
    }
    /**
     * 获取幂等性数据
     */
    async getIdempotencyData(idempotencyKey) {
        try {
            const redis = await this.getRedis();
            return await redis.get(`payment:idempotency:${idempotencyKey}`);
        }
        catch (error) {
            console.error('[PaymentRedis] Get idempotency data failed:', error);
            return null;
        }
    }
    /**
     * 设置订单处理状态 (用于防止重复处理回调)
     */
    async setOrderProcessing(orderNo, status, ttlMinutes = 30) {
        try {
            const redis = await this.getRedis();
            await redis.setex(`payment:order:${orderNo}`, ttlMinutes * 60, status);
        }
        catch (error) {
            console.error('[PaymentRedis] Set order status failed:', error);
        }
    }
    /**
     * 获取订单处理状态
     */
    async getOrderProcessingStatus(orderNo) {
        try {
            const redis = await this.getRedis();
            return await redis.get(`payment:order:${orderNo}`);
        }
        catch (error) {
            console.error('[PaymentRedis] Get order status failed:', error);
            return null;
        }
    }
    /**
     * 删除订单处理状态
     */
    async deleteOrderProcessing(orderNo) {
        try {
            const redis = await this.getRedis();
            await redis.del(`payment:order:${orderNo}`);
        }
        catch (error) {
            console.error('[PaymentRedis] Delete order status failed:', error);
        }
    }
    /**
     * 获取订单号对应的渠道订单号 (缓存)
     */
    async cacheChannelOrderNo(orderNo, channelOrderNo, ttlHours = 24) {
        try {
            const redis = await this.getRedis();
            await redis.setex(`payment:channel_order:${orderNo}`, ttlHours * 3600, channelOrderNo);
        }
        catch (error) {
            console.error('[PaymentRedis] Cache channel order no failed:', error);
        }
    }
    /**
     * 获取缓存的渠道订单号
     */
    async getCachedChannelOrderNo(orderNo) {
        try {
            const redis = await this.getRedis();
            return await redis.get(`payment:channel_order:${orderNo}`);
        }
        catch (error) {
            console.error('[PaymentRedis] Get cached channel order no failed:', error);
            return null;
        }
    }
    /**
     * 增加计数器
     */
    async incrementCounter(key, ttlSeconds) {
        try {
            const redis = await this.getRedis();
            const result = await redis.incr(`payment:counter:${key}`);
            if (ttlSeconds && result === 1) {
                await redis.expire(`payment:counter:${key}`, ttlSeconds);
            }
            return result;
        }
        catch (error) {
            console.error('[PaymentRedis] Increment counter failed:', error);
            return 0;
        }
    }
    /**
     * 设置用户道具缓存
     */
    async setUserItemsCache(userId, items, ttlMinutes = 5) {
        try {
            const redis = await this.getRedis();
            await redis.setex(`payment:user_items:${userId}`, ttlMinutes * 60, JSON.stringify(items));
        }
        catch (error) {
            console.error('[PaymentRedis] Set user items cache failed:', error);
        }
    }
    /**
     * 获取用户道具缓存
     */
    async getUserItemsCache(userId) {
        try {
            const redis = await this.getRedis();
            const data = await redis.get(`payment:user_items:${userId}`);
            return data ? JSON.parse(data) : null;
        }
        catch (error) {
            console.error('[PaymentRedis] Get user items cache failed:', error);
            return null;
        }
    }
    /**
     * 清除用户道具缓存
     */
    async clearUserItemsCache(userId) {
        try {
            const redis = await this.getRedis();
            await redis.del(`payment:user_items:${userId}`);
        }
        catch (error) {
            console.error('[PaymentRedis] Clear user items cache failed:', error);
        }
    }
}
exports.PaymentRedis = PaymentRedis;
//# sourceMappingURL=Redis.js.map