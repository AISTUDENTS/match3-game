import { db } from '../DatabaseManager';

export class DistributedLockService {
  private readonly LOCK_PREFIX = 'match3:lock';
  private readonly MATCHING_QUEUE = 'match3:matching:queue';
  private readonly MATCHING_LOCK = 'match3:matching:lock';

  async acquireLock(resource: string, ttl: number = 30): Promise<string | null> {
    const key = `${this.LOCK_PREFIX}:${resource}`;
    const token = `${Date.now()}-${Math.random().toString(36).substring(2)}`;
    const acquired = await db.redis.set(key, token, 'EX', ttl, 'NX');
    return acquired === 'OK' ? token : null;
  }

  async releaseLock(resource: string, token: string): Promise<boolean> {
    const key = `${this.LOCK_PREFIX}:${resource}`;
    const luaScript = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    `;
    const result = await db.redis.eval(luaScript, 1, key, token);
    return result === 1;
  }

  async joinMatchingQueue(userId: string, rating: number = 0, region: string = 'global'): Promise<boolean> {
    const score = Date.now();
    const member = JSON.stringify({ userId, rating, region });
    await db.redis.zadd(this.MATCHING_QUEUE, score, member);
    return true;
  }

  async leaveMatchingQueue(userId: string): Promise<boolean> {
    const members = await db.redis.zrange(this.MATCHING_QUEUE, 0, -1);
    for (const member of members) {
      try {
        const data = JSON.parse(member);
        if (data.userId === userId) {
          await db.redis.zrem(this.MATCHING_QUEUE, member);
          return true;
        }
      } catch (e) {}
    }
    return false;
  }

  async getMatchingUsers(limit: number = 10) {
    const now = Date.now();
    const members = await db.redis.zrange(this.MATCHING_QUEUE, 0, limit - 1, 'WITHSCORES');
    
    const users: any[] = [];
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
      } catch (e) {}
    }
    return users;
  }

  async acquireMatchingLock(ttl: number = 10): Promise<string | null> {
    const token = `${Date.now()}-${Math.random().toString(36).substring(2)}`;
    const acquired = await db.redis.set(this.MATCHING_LOCK, token, 'EX', ttl, 'NX');
    return acquired === 'OK' ? token : null;
  }

  async releaseMatchingLock(token: string): Promise<boolean> {
    const luaScript = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    `;
    const result = await db.redis.eval(luaScript, 1, this.MATCHING_LOCK, token);
    return result === 1;
  }
}
