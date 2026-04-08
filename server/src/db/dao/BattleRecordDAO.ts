import { db } from '../DatabaseManager';

export class BattleRecordDAO {
  async create(data: {
    roomId: string;
    player1Id: string;
    player2Id: string;
    winnerId?: string;
    player1Score: number;
    player2Score: number;
    duration?: number;
  }) {
    return db.prisma.battleRecord.create({
      data: {
        roomId: data.roomId,
        player1Id: data.player1Id,
        player2Id: data.player2Id,
        winnerId: data.winnerId,
        player1Score: data.player1Score,
        player2Score: data.player2Score,
        duration: data.duration,
        endedAt: new Date(),
      },
    });
  }

  async getUserHistory(userId: string, options?: { limit?: number; offset?: number }) {
    const where = {
      OR: [{ player1Id: userId }, { player2Id: userId }],
    };

    const [records, total] = await Promise.all([
      db.prisma.battleRecord.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: options?.offset || 0,
        take: options?.limit || 20,
        include: {
          player1: { select: { id: true, nickname: true, avatar: true } },
          player2: { select: { id: true, nickname: true, avatar: true } },
          winner: { select: { id: true, nickname: true } },
        },
      }),
      db.prisma.battleRecord.count({ where }),
    ]);

    return { records, total };
  }

  async getUserStats(userId: string) {
    const [totalGames, wins] = await Promise.all([
      db.prisma.battleRecord.count({
        where: { OR: [{ player1Id: userId }, { player2Id: userId }] },
      }),
      db.prisma.battleRecord.count({ where: { winnerId: userId } }),
    ]);

    const losses = await db.prisma.battleRecord.count({
      where: {
        OR: [{ player1Id: userId }, { player2Id: userId }],
        winnerId: { not: null, notIn: [userId] },
      },
    });

    const draws = totalGames - wins - losses;
    const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

    return { totalGames, wins, losses, draws, winRate };
  }
}
