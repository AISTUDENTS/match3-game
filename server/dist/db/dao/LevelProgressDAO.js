"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LevelProgressDAO = void 0;
const DatabaseManager_1 = require("../DatabaseManager");
/**
 * 关卡进度数据访问对象
 */
class LevelProgressDAO {
    constructor() {
        this.CACHE_PREFIX = 'level_progress:';
        this.CACHE_TTL = 3600; // 1小时
    }
    getCacheKey(userId, levelId) {
        return `${this.CACHE_PREFIX}${userId}:${levelId}`;
    }
    getCacheKeyAll(userId) {
        return `${this.CACHE_PREFIX}${userId}:all`;
    }
    /**
     * 获取或创建关卡进度
     */
    async getOrCreate(userId, levelId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        let progress = await prisma.levelProgress.findUnique({
            where: {
                userId_levelId: {
                    userId,
                    levelId,
                },
            },
        });
        if (!progress) {
            progress = await prisma.levelProgress.create({
                data: {
                    userId,
                    levelId,
                    bestScore: 0,
                    stars: 0,
                    unlocked: levelId === 1, // 第一关默认解锁
                },
            });
        }
        return progress;
    }
    /**
     * 获取玩家某关进度
     */
    async findByUserAndLevel(userId, levelId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.levelProgress.findUnique({
            where: {
                userId_levelId: {
                    userId,
                    levelId,
                },
            },
        });
    }
    /**
     * 获取玩家所有关卡进度
     */
    async findByUser(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.levelProgress.findMany({
            where: { userId },
            orderBy: { levelId: 'asc' },
        });
    }
    /**
     * 更新关卡最佳分数
     */
    async updateBestScore(userId, levelId, score, stars) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const progress = await prisma.levelProgress.update({
            where: {
                userId_levelId: {
                    userId,
                    levelId,
                },
            },
            data: {
                bestScore: score,
                stars: stars,
                completedAt: new Date(),
                playCount: {
                    increment: 1,
                },
            },
        });
        // 清除缓存
        await redis.del(this.getCacheKey(userId, levelId));
        await redis.del(this.getCacheKeyAll(userId));
        return progress;
    }
    /**
     * 解锁关卡
     */
    async unlockLevel(userId, levelId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const progress = await prisma.levelProgress.upsert({
            where: {
                userId_levelId: {
                    userId,
                    levelId,
                },
            },
            update: {
                unlocked: true,
            },
            create: {
                userId,
                levelId,
                bestScore: 0,
                stars: 0,
                unlocked: true,
            },
        });
        // 清除缓存
        await redis.del(this.getCacheKey(userId, levelId));
        await redis.del(this.getCacheKeyAll(userId));
        return progress;
    }
    /**
     * 批量解锁关卡
     */
    async unlockLevels(userId, levelIds) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        await prisma.$transaction(levelIds.map((levelId) => prisma.levelProgress.upsert({
            where: {
                userId_levelId: {
                    userId,
                    levelId,
                },
            },
            update: {
                unlocked: true,
            },
            create: {
                userId,
                levelId,
                bestScore: 0,
                stars: 0,
                unlocked: true,
            },
        })));
        // 清除缓存
        await redis.del(this.getCacheKeyAll(userId));
    }
    /**
     * 获取玩家总星星数
     */
    async getTotalStars(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const result = await prisma.levelProgress.aggregate({
            where: { userId },
            _sum: {
                stars: true,
            },
        });
        return result._sum.stars || 0;
    }
    /**
     * 获取玩家解锁的关卡数
     */
    async getUnlockedCount(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.levelProgress.count({
            where: {
                userId,
                unlocked: true,
            },
        });
    }
    /**
     * 获取玩家最高通关关卡
     */
    async getMaxCompletedLevel(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const result = await prisma.levelProgress.findFirst({
            where: {
                userId,
                completedAt: {
                    not: null,
                },
            },
            orderBy: {
                levelId: 'desc',
            },
            select: {
                levelId: true,
            },
        });
        return result?.levelId || 0;
    }
    /**
     * 初始化玩家进度（创建99个关卡记录）
     */
    async initializeUserProgress(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        // 检查是否已初始化
        const existing = await prisma.levelProgress.findFirst({
            where: { userId },
        });
        if (existing)
            return;
        // 批量创建99个关卡
        const MAX_LEVELS = 99;
        const data = [];
        for (let i = 1; i <= MAX_LEVELS; i++) {
            data.push({
                userId,
                levelId: i,
                bestScore: 0,
                stars: 0,
                unlocked: i === 1,
            });
        }
        await prisma.levelProgress.createMany({
            data,
            skipDuplicates: true,
        });
    }
}
exports.LevelProgressDAO = LevelProgressDAO;
//# sourceMappingURL=LevelProgressDAO.js.map