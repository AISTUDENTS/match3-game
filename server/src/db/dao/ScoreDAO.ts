import { db } from '../DatabaseManager';

export class ScoreDAO {
  async record(data: {
    userId: string;
    levelId: number;
    score: number;
    moves: number;
    combo: number;
    itemsUsed: string[];
  }) {
    return db.prisma.score.create({
      data: {
        userId: data.userId,
        levelId: data.levelId,
        score: data.score,
        moves: data.moves,
        combo: data.combo,
        itemsUsed: data.itemsUsed,
      },
    });
  }

  async getBestScore(userId: string, levelId: number): Promise<number> {
    const result = await db.prisma.score.findFirst({
      where: { userId, levelId },
      orderBy: { score: 'desc' },
      select: { score: true },
    });
    return result?.score || 0;
  }

  async getTotalScore(userId: string): Promise<number> {
    const result = await db.prisma.score.groupBy({
      by: ['levelId'],
      where: { userId },
      _max: { score: true },
    });
    return result.reduce((sum, r) => sum + (r._max.score || 0), 0);
  }

  async getRecentRecords(userId: string, limit: number = 20) {
    return db.prisma.score.findMany({
      where: { userId },
      orderBy: { timestamp: 'desc' },
      take: limit,
    });
  }
}
