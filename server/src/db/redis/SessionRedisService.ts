import { db } from '../DatabaseManager';

export class SessionRedisService {
  private readonly KEY_PREFIX = 'match3:session';

  async saveSession(userId: string, data: any, ttl: number = 86400): Promise<void> {
    const key = `${this.KEY_PREFIX}:${userId}`;
    await db.redis.hset(key, data);
    await db.redis.expire(key, ttl);
  }

  async getSession(userId: string) {
    const key = `${this.KEY_PREFIX}:${userId}`;
    return db.redis.hgetall(key);
  }

  async deleteSession(userId: string): Promise<void> {
    const key = `${this.KEY_PREFIX}:${userId}`;
    await db.redis.del(key);
  }

  async isOnline(userId: string): Promise<boolean> {
    const key = `${this.KEY_PREFIX}:${userId}`;
    const exists = await db.redis.exists(key);
    return exists === 1;
  }
}
