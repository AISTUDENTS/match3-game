import { PrismaClient, Prisma } from './generated/prisma';
import Redis from 'ioredis';
/**
 * 数据库管理类
 * 统一管理Prisma和Redis连接
 */
export declare class DatabaseManager {
    private static instance;
    private _prisma;
    private _redis;
    private isConnected;
    private constructor();
    static getInstance(): DatabaseManager;
    get prisma(): PrismaClient;
    get redis(): Redis;
    /**
     * 连接数据库
     */
    connect(): Promise<void>;
    /**
     * 断开数据库连接
     */
    disconnect(): Promise<void>;
    /**
     * 健康检查
     */
    healthCheck(): Promise<{
        prisma: boolean;
        redis: boolean;
    }>;
    /**
     * 执行事务
     */
    transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T>;
}
export declare const db: DatabaseManager;
export declare const getPrisma: () => PrismaClient;
export declare const getRedis: () => Redis;
