"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRedis = exports.getPrisma = exports.db = exports.DatabaseManager = void 0;
const prisma_1 = require("./generated/prisma");
const ioredis_1 = __importDefault(require("ioredis"));
/**
 * 数据库管理类
 * 统一管理Prisma和Redis连接
 */
class DatabaseManager {
    constructor() {
        this.isConnected = false;
        // Prisma配置 - 带连接池
        this._prisma = new prisma_1.PrismaClient({
            log: process.env.NODE_ENV === 'development'
                ? ['query', 'info', 'warn', 'error']
                : ['error'],
            datasources: {
                db: {
                    url: process.env.DATABASE_URL,
                },
            },
        });
        // Redis配置
        const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
        this._redis = new ioredis_1.default(redisUrl, {
            retryStrategy: (times) => {
                const delay = Math.min(times * 50, 2000);
                return delay;
            },
            maxRetriesPerRequest: 3,
            enableReadyCheck: true,
        });
    }
    static getInstance() {
        if (!DatabaseManager.instance) {
            DatabaseManager.instance = new DatabaseManager();
        }
        return DatabaseManager.instance;
    }
    get prisma() {
        return this._prisma;
    }
    get redis() {
        return this._redis;
    }
    /**
     * 连接数据库
     */
    async connect() {
        if (this.isConnected)
            return;
        try {
            await this._prisma.$connect();
            await this._redis.ping();
            this.isConnected = true;
            console.log('✅ Database connected');
        }
        catch (error) {
            console.error('❌ Database connection failed:', error);
            throw error;
        }
    }
    /**
     * 断开数据库连接
     */
    async disconnect() {
        if (!this.isConnected)
            return;
        await this._prisma.$disconnect();
        await this._redis.quit();
        this.isConnected = false;
        console.log('✅ Database disconnected');
    }
    /**
     * 健康检查
     */
    async healthCheck() {
        const results = { prisma: false, redis: false };
        try {
            await this._prisma.$queryRaw `SELECT 1`;
            results.prisma = true;
        }
        catch (error) {
            console.error('Prisma health check failed:', error);
        }
        try {
            await this._redis.ping();
            results.redis = true;
        }
        catch (error) {
            console.error('Redis health check failed:', error);
        }
        return results;
    }
    /**
     * 执行事务
     */
    async transaction(fn) {
        return this._prisma.$transaction(fn);
    }
}
exports.DatabaseManager = DatabaseManager;
// 导出便捷访问方法
exports.db = DatabaseManager.getInstance();
const getPrisma = () => exports.db.prisma;
exports.getPrisma = getPrisma;
const getRedis = () => exports.db.redis;
exports.getRedis = getRedis;
//# sourceMappingURL=DatabaseManager.js.map