import { db } from '../DatabaseManager';
import type { User, Prisma } from '@prisma/client';

export interface CreateUserInput {
  nickname: string;
  avatar?: string;
  region?: string;
}

export interface UserProfile {
  user: User;
  levelProgress: Prisma.LevelProgressGetPayload<{ include: { user: false } }>[];
  items: Prisma.UserItemGetPayload<{ include: { user: false } }>[];
}

export class UserDAO {
  async create(data: CreateUserInput): Promise<User> {
    return db.prisma.user.create({
      data: {
        nickname: data.nickname,
        avatar: data.avatar,
        region: data.region || 'global',
      },
    });
  }

  async findById(id: string): Promise<User | null> {
    return db.prisma.user.findUnique({ where: { id } });
  }

  async findByNickname(nickname: string): Promise<User | null> {
    return db.prisma.user.findFirst({ where: { nickname } });
  }

  async updateCoins(userId: string, delta: number): Promise<User> {
    return db.prisma.user.update({
      where: { id: userId },
      data: { coins: { increment: delta } },
    });
  }

  async updatePoints(userId: string, delta: number): Promise<User> {
    return db.prisma.user.update({
      where: { id: userId },
      data: { pointsBalance: { increment: delta } },
    });
  }

  async updateLastLogin(userId: string): Promise<User> {
    return db.prisma.user.update({
      where: { id: userId },
      data: { lastLoginAt: new Date() },
    });
  }

  async getUserProfile(userId: string): Promise<UserProfile | null> {
    const user = await db.prisma.user.findUnique({
      where: { id: userId },
      include: {
        levelProgress: true,
        items: true,
      },
    });

    if (!user) return null;

    const { levelProgress, items, ...userData } = user;
    return {
      user: userData as User,
      levelProgress,
      items,
    };
  }
}
