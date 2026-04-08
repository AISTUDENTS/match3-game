"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScoreDAO = void 0;
const DatabaseManager_1 = require("../DatabaseManager");
/**
 * 分数数据访问对象
 */
class ScoreDAO {
    constructor() {
        this.CACHE_PREFIX = 'score:';
        this.CACHE_TTL = 1800; // 30分钟
    }
    getCacheKey(userId, levelId) {
        return `${this.CACHE_PREFIX}${userId}:${levelId}:best`;
    }
    getCacheKeyTotal(userId) {
        return `${this.CACHE_PREFIX}${userId}:total`;
    }
    /**
     * 记录分数
     */
    async record(data) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const score = await prisma.score.create({
            data: {
                userId: data.userId,
                levelId: data.levelId,
                score: data.score,
                moves: data.moves,
                combo: data.combo,
                itemsUsed: data.itemsUsed,
            },
        });
        // 清除缓存
        await redis.del(this.getCacheKey(data.userId, data.levelId));
        await redis.del(this.getCacheKeyTotal(data.userId));
        return score;
    }
    /**
     * 获取用户某关最佳分数
     */
    async getBestScore(userId, levelId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const cacheKey = this.getCacheKey(userId, levelId);
        // 尝试从缓存获取
        const cached = await redis.get(cacheKey);
        if (cached) {
            return parseInt(cached, 10);
        }
        const result = await prisma.score.findFirst({
            where: {
                userId,
                levelId,
            },
            orderBy: {
                score: 'desc',
            },
            select: {
                score: true,
            },
        });
        const bestScore = result?.score || 0;
        // 缓存结果
        await redis.setex(cacheKey, this.CACHE_TTL, bestScore.toString());
        return bestScore;
    }
    /**
     * 获取用户所有关卡分数
     */
    async getUserScores(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const results = await prisma.score.groupBy({
            by: ['levelId'],
            where: { userId },
            _max: {
                score: true,
            },
            orderBy: {
                levelId: 'asc',
            },
        });
        return results.map((r) => ({
            levelId: r.levelId,
            bestScore: r._max.score || 0,
        }));
    }
    /**
     * 获取用户总分数
     */
    async getTotalScore(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const cacheKey = this.getCacheKeyTotal(userId);
        // 尝试从缓存获取
        const cached = await redis.get(cacheKey);
        if (cached) {
            return parseInt(cached, 10);
        }
        const result = await prisma.score.groupBy({
            by: ['levelId'],
            where: { userId },
            _max: {
                score: true,
            },
        });
        const totalScore = result.reduce((sum, r) => sum + (r._max.score || 0), 0);
        // 缓存结果
        await redis.setex(cacheKey, this.CACHE_TTL, totalScore.toString());
        return totalScore;
    }
    /**
     * 获取用户最近记录
     */
    async getRecentRecords(userId, limit = 20) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.score.findMany({
            where: { userId },
            orderBy: {
                timestamp: 'desc',
            },
            take: limit,
        });
    }
    /**
     * 获取用户在某关的历史记录
     */
    async getLevelRecords(userId, levelId, limit = 20) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.score.findMany({
            where: {
                userId,
                levelId,
            },
            orderBy: {
                timestamp: 'desc',
            },
            take: limit,
        });
    }
    /**
     * 获取关卡排行榜（从数据库）
     */
    async getLevelLeaderboard(levelId, topN = 100) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        // 使用子查询获取每个用户的最高分
        const results = await prisma.$queryRaw `
      SELECT DISTINCT ON (user_id) 
        user_id, 
        score as max_score, 
        timestamp
      FROM scores
      WHERE level_id = ${levelId}
      ORDER BY user_id, score DESC, timestamp DESC
      LIMIT ${topN}
    `;
        return results.map((r) => ({
            userId: r.user_id,
            score: Number(r.max_score),
            timestamp: r.timestamp,
        }));
    }
}
exports.ScoreDAO = ScoreDAO;
//# sourceMappingURL=ScoreDAO.js.map