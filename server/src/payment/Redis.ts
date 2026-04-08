/**
 * Redis工具类
 */

import Redis from 'ioredis';
import { PaymentConfig } from '../config/payment';

export class PaymentRedis {
  private config: PaymentConfig;
  private redis: Redis | null = null;
  private connectionPromise: Promise<Redis> | null = null;
  
  constructor(config: PaymentConfig) {
    this.config = config;
  }
  
  async getRedis(): Promise<Redis> {
    if (this.redis) return this.redis;
    if (this.connectionPromise) return this.connectionPromise;
    
    this.connectionPromise = Promise.resolve().then(() => {
      const redis = new Redis({
        host: this.config.redis.host,
        port: this.config.redis.port,
        password: this.config.redis.password,
        db: this.config.redis.db || 0,
        retryStrategy: (times) => Math.min(times * 50, 2000),
      });
      
      return new Promise<Redis>((resolve, reject) => {
        redis.once('ready', () => resolve(redis));
        redis.once('error', (err) => reject(err));
      });
    });
    
    this.redis = await this.connectionPromise;
    return this.redis;
  }
  
  async close(): Promise<void> {
    if (this.redis) {
      await this.redis.quit();
      this.redis = null;
      this.connectionPromise = null;
    }
  }
  
  async acquireLock(lockKey: string, ttlSeconds: number = 30): Promise<string | null> {
    try {
      const redis = await this.getRedis();
      const lockValue = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const result = await redis.set(`payment:lock:${lockKey}`, lockValue, 'EX', ttlSeconds, 'NX');
      return result === 'OK' ? lockValue : null;
    } catch { return null; }
  }
  
  async releaseLock(lockKey: string, lockValue: string): Promise<boolean> {
    try {
      const redis = await this.getRedis();
      const fullKey = `payment:lock:${lockKey}`;
      const script = `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end`;
      const result = await redis.eval(script, 1, fullKey, lockValue);
      return result === 1;
    } catch { return false; }
  }
  
  async checkIdempotency(idempotencyKey: string): Promise<boolean> {
    try {
      const redis = await this.getRedis();
      const exists = await redis.exists(`payment:idempotency:${idempotencyKey}`);
      return exists === 1;
    } catch { return false; }
  }
  
  async markIdempotency(idempotencyKey: string, ttlHours: number = 24): Promise<void> {
    try {
      const redis = await this.getRedis();
      await redis.setex(`payment:idempotency:${idempotencyKey}`, ttlHours * 3600, Date.now().toString());
    } catch {}
  }
  
  async setUserItemsCache(userId: string, items: unknown[], ttlMinutes: number = 5): Promise<void> {
    try {
      const redis = await this.getRedis();
      await redis.setex(`payment:user_items:${userId}`, ttlMinutes * 60, JSON.stringify(items));
    } catch {}
  }
  
  async getUserItemsCache(userId: string): Promise<unknown[] | null> {
    try {
      const redis = await this.getRedis();
      const data = await redis.get(`payment:user_items:${userId}`);
      return data ? JSON.parse(data) : null;
    } catch { return null; }
  }
  
  async clearUserItemsCache(userId: string): Promise<void> {
    try {
      const redis = await this.getRedis();
      await redis.del(`payment:user_items:${userId}`);
    } catch {}
  }
}
