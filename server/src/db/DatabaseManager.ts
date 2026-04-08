import { PrismaClient, Prisma } from '@prisma/client';
import Redis from 'ioredis';

/**
 * 数据库管理类
 * 统一管理Prisma和Redis连接
 */
export class DatabaseManager {
  private static instance: DatabaseManager;
  private _prisma: PrismaClient;
  private _redis: Redis;
  private isConnected: boolean = false;

  private constructor() {
    this._prisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' 
        ? ['query', 'info', 'warn', 'error']
        : ['error'],
    });

    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    this._redis = new Redis(redisUrl, {
      retryStrategy: (times: number): number => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
    });
  }

  static getInstance(): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager();
    }
    return DatabaseManager.instance;
  }

  get prisma(): PrismaClient {
    return this._prisma;
  }

  get redis(): Redis {
    return this._redis;
  }

  async connect(): Promise<void> {
    if (this.isConnected) return;

    try {
      await this._prisma.$connect();
      await this._redis.ping();
      this.isConnected = true;
      console.log('Database connected');
    } catch (error) {
      console.error('Database connection failed:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (!this.isConnected) return;

    await this._prisma.$disconnect();
    await this._redis.quit();
    this.isConnected = false;
    console.log('Database disconnected');
  }

  async healthCheck(): Promise<{ prisma: boolean; redis: boolean }> {
    const results = { prisma: false, redis: false };

    try {
      await this._prisma.$queryRaw`SELECT 1`;
      results.prisma = true;
    } catch (error) {
      console.error('Prisma health check failed:', error);
    }

    try {
      await this._redis.ping();
      results.redis = true;
    } catch (error) {
      console.error('Redis health check failed:', error);
    }

    return results;
  }

  async transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this._prisma.$transaction(fn);
  }
}

export const db = DatabaseManager.getInstance();
export const getPrisma = (): PrismaClient => db.prisma;
export const getRedis = (): Redis => db.redis;
