"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameSessionDAO = void 0;
const DatabaseManager_1 = require("../DatabaseManager");
const prisma_1 = require("../generated/prisma");
/**
 * 游戏会话数据访问对象
 */
class GameSessionDAO {
    constructor() {
        this.CACHE_PREFIX = 'game_session:';
        this.CACHE_TTL = 3600; // 1小时
    }
    getCacheKey(sessionId) {
        return `${this.CACHE_PREFIX}${sessionId}`;
    }
    getCacheKeyActive(userId) {
        return `${this.CACHE_PREFIX}active:${userId}`;
    }
    /**
     * 创建游戏会话
     */
    async create(data) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const session = await prisma.gameSession.create({
            data: {
                userId: data.userId,
                levelId: data.levelId,
                boardState: data.boardState,
                score: 0,
                movesLeft: data.movesLeft,
                timeLeft: data.timeLeft,
                combo: 0,
                itemsUsed: [],
                state: prisma_1.GameSessionState.PLAYING,
            },
        });
        // 缓存活跃会话
        await redis.setex(this.getCacheKeyActive(data.userId), 86400, // 24小时
        session.id);
        return session;
    }
    /**
     * 获取会话
     */
    async findById(sessionId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.gameSession.findUnique({
            where: { id: sessionId },
        });
    }
    /**
     * 获取用户活跃会话
     */
    async getActiveSession(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.gameSession.findFirst({
            where: {
                userId,
                state: prisma_1.GameSessionState.PLAYING,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
    }
    /**
     * 更新会话状态
     */
    async updateState(sessionId, state, endedAt) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.gameSession.update({
            where: { id: sessionId },
            data: {
                state,
                endedAt,
            },
        });
    }
    /**
     * 更新会话数据
     */
    async update(sessionId, data) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.gameSession.update({
            where: { id: sessionId },
            data,
        });
    }
    /**
     * 完成会话
     */
    async complete(sessionId, finalScore, victory) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const session = await prisma.gameSession.update({
            where: { id: sessionId },
            data: {
                score: finalScore,
                state: victory ? prisma_1.GameSessionState.COMPLETED : prisma_1.GameSessionState.ABANDONED,
                endedAt: new Date(),
            },
        });
        // 清除缓存
        await redis.del(this.getCacheKey(sessionId));
        await redis.del(this.getCacheKeyActive(session.userId));
        return session;
    }
    /**
     * 暂停会话
     */
    async pause(sessionId) {
        return this.updateState(sessionId, prisma_1.GameSessionState.PAUSED);
    }
    /**
     * 恢复会话
     */
    async resume(sessionId) {
        return this.updateState(sessionId, prisma_1.GameSessionState.PLAYING);
    }
    /**
     * 放弃会话
     */
    async abandon(sessionId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const session = await prisma.gameSession.update({
            where: { id: sessionId },
            data: {
                state: prisma_1.GameSessionState.ABANDONED,
                endedAt: new Date(),
            },
        });
        // 清除缓存
        await redis.del(this.getCacheKey(sessionId));
        await redis.del(this.getCacheKeyActive(session.userId));
        return session;
    }
    /**
     * 获取用户会话历史
     */
    async getUserSessions(userId, limit = 20) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.gameSession.findMany({
            where: { userId },
            orderBy: {
                createdAt: 'desc',
            },
            take: limit,
        });
    }
    /**
     * 清理过期会话（超过24小时的PLAYING会话）
     */
    async cleanupExpiredSessions() {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const result = await prisma.gameSession.updateMany({
            where: {
                state: prisma_1.GameSessionState.PLAYING,
                createdAt: {
                    lt: oneDayAgo,
                },
            },
            data: {
                state: prisma_1.GameSessionState.TIMEOUT,
                endedAt: new Date(),
            },
        });
        return result.count;
    }
}
exports.GameSessionDAO = GameSessionDAO;
//# sourceMappingURL=GameSessionDAO.js.map