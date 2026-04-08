import { db } from '../DatabaseManager';

export class GameSessionDAO {
  async create(data: {
    userId: string;
    levelId: number;
    boardState: any;
    movesLeft: number;
    timeLeft?: number;
  }) {
    return db.prisma.gameSession.create({
      data: {
        userId: data.userId,
        levelId: data.levelId,
        boardState: data.boardState,
        movesLeft: data.movesLeft,
        timeLeft: data.timeLeft,
      },
    });
  }

  async findById(sessionId: string) {
    return db.prisma.gameSession.findUnique({ where: { id: sessionId } });
  }

  async update(sessionId: string, data: any) {
    return db.prisma.gameSession.update({
      where: { id: sessionId },
      data,
    });
  }

  async complete(sessionId: string, finalScore: number, victory: boolean) {
    return db.prisma.gameSession.update({
      where: { id: sessionId },
      data: {
        score: finalScore,
        state: victory ? 'COMPLETED' : 'ABANDONED',
        endedAt: new Date(),
      },
    });
  }
}
