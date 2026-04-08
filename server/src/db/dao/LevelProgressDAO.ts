import { db } from '../DatabaseManager';
import type { LevelProgress, Prisma } from '@prisma/client';

export interface LevelProgressInput {
  userId: string;
  levelId: number;
  bestScore?: number;
  stars?: number;
  unlocked?: boolean;
}

export class LevelProgressDAO {
  async initializeUserProgress(userId: string): Promise<void> {
    const existing = await db.prisma.levelProgress.findFirst({ 
      where: { userId } 
    });
    if (existing) return;

    const data: Prisma.LevelProgressCreateManyInput[] = Array.from({ length: 99 }, (_, i) => ({
      userId,
      levelId: i + 1,
      bestScore: 0,
      stars: 0,
      unlocked: i === 0,
    }));

    await db.prisma.levelProgress.createMany({ 
      data, 
      skipDuplicates: true 
    });
  }

  async findByUserAndLevel(
    userId: string, 
    levelId: number
  ): Promise<LevelProgress | null> {
    return db.prisma.levelProgress.findUnique({
      where: { 
        userId_levelId: { userId, levelId } 
      },
    });
  }

  async findByUser(userId: string): Promise<LevelProgress[]> {
    return db.prisma.levelProgress.findMany({
      where: { userId },
      orderBy: { levelId: 'asc' },
    });
  }

  async updateBestScore(
    userId: string, 
    levelId: number, 
    score: number, 
    stars: number
  ): Promise<LevelProgress> {
    return db.prisma.levelProgress.update({
      where: { userId_levelId: { userId, levelId } },
      data: {
        bestScore: score,
        stars,
        completedAt: new Date(),
        playCount: { increment: 1 },
      },
    });
  }

  async unlockLevel(userId: string, levelId: number): Promise<LevelProgress> {
    return db.prisma.levelProgress.upsert({
      where: { userId_levelId: { userId, levelId } },
      update: { unlocked: true },
      create: {
        userId,
        levelId,
        bestScore: 0,
        stars: 0,
        unlocked: true,
      },
    });
  }

  async getTotalStars(userId: string): Promise<number> {
    const result = await db.prisma.levelProgress.aggregate({
      where: { userId },
      _sum: { stars: true },
    });
    return result._sum.stars || 0;
  }

  async getMaxCompletedLevel(userId: string): Promise<number> {
    const result = await db.prisma.levelProgress.findFirst({
      where: { userId, completedAt: { not: null } },
      orderBy: { levelId: 'desc' },
      select: { levelId: true },
    });
    return result?.levelId || 0;
  }

  async getUnlockedCount(userId: string): Promise<number> {
    return db.prisma.levelProgress.count({
      where: { userId, unlocked: true },
    });
  }
}
