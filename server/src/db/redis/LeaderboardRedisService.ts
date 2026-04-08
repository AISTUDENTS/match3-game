import { db } from '../DatabaseManager';

export class LeaderboardRedisService {
  private readonly KEY_PREFIX = 'match3:leaderboard';

  private getLevelKey(levelId: number): string {
    return `${this.KEY_PREFIX}:level:${levelId}`;
  }

  private getTotalKey(): string {
    return `${this.KEY_PREFIX}:total`;
  }

  async updateLevelScore(levelId: number, userId: string, score: number, username: string): Promise<void> {
    const key = this.getLevelKey(levelId);
    const member = JSON.stringify({ userId, username });
    await db.redis.zadd(key, score, member);
    await db.redis.expire(key, 30 * 24 * 60 * 60);
  }

  async updateTotalScore(userId: string, totalScore: number, username: string): Promise<void> {
    const key = this.getTotalKey();
    const member = JSON.stringify({ userId, username });
    await db.redis.zadd(key, totalScore, member);
  }

  async getLevelLeaderboard(levelId: number, topN: number = 100) {
    const key = this.getLevelKey(levelId);
    const results = await db.redis.zrevrange(key, 0, topN - 1, 'WITHSCORES');
    return this.parseResults(results);
  }

  async getTotalLeaderboard(topN: number = 100) {
    const key = this.getTotalKey();
    const results = await db.redis.zrevrange(key, 0, topN - 1, 'WITHSCORES');
    return this.parseResults(results);
  }

  async getPlayerLevelRank(levelId: number, userId: string) {
    const key = this.getLevelKey(levelId);
    const members = await db.redis.zrevrange(key, 0, -1);
    
    let targetMember: string | null = null;
    for (const member of members) {
      const data = JSON.parse(member);
      if (data.userId === userId) {
        targetMember = member;
        break;
      }
    }

    if (!targetMember) return null;

    const rank = await db.redis.zrevrank(key, targetMember);
    const score = await db.redis.zscore(key, targetMember);
    const totalPlayers = await db.redis.zcard(key);

    return {
      rank: rank !== null ? rank + 1 : -1,
      score: score ? parseInt(score) : 0,
      totalPlayers: totalPlayers || 0,
    };
  }

  private parseResults(results: string[]) {
    const entries: any[] = [];
    for (let i = 0; i < results.length; i += 2) {
      const member = results[i];
      const score = parseInt(results[i + 1]);
      try {
        const data = JSON.parse(member);
        entries.push({
          rank: Math.floor(i / 2) + 1,
          userId: data.userId,
          username: data.username,
          score,
        });
      } catch (e) {}
    }
    return entries;
  }
}
