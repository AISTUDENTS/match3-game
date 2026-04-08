"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BattleRecordDAO = void 0;
const DatabaseManager_1 = require("../DatabaseManager");
/**
 * 对战记录数据访问对象
 */
class BattleRecordDAO {
    constructor() {
        this.CACHE_PREFIX = 'battle:';
        this.CACHE_TTL = 3600; // 1小时
    }
    getCacheKeyUser(userId) {
        return `${this.CACHE_PREFIX}${userId}:history`;
    }
    getCacheKeyStats(userId) {
        return `${this.CACHE_PREFIX}${userId}:stats`;
    }
    /**
     * 创建对战记录
     */
    async create(data) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const record = await prisma.battleRecord.create({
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
        // 清除缓存
        await redis.del(this.getCacheKeyUser(data.player1Id));
        await redis.del(this.getCacheKeyUser(data.player2Id));
        await redis.del(this.getCacheKeyStats(data.player1Id));
        await redis.del(this.getCacheKeyStats(data.player2Id));
        return record;
    }
    /**
     * 获取用户对战历史
     */
    async getUserHistory(userId, options) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const where = {
            OR: [
                { player1Id: userId },
                { player2Id: userId },
            ],
        };
        const [records, total] = await Promise.all([
            prisma.battleRecord.findMany({
                where,
                orderBy: {
                    createdAt: 'desc',
                },
                skip: options?.offset || 0,
                take: options?.limit || 20,
                include: {
                    player1: {
                        select: {
                            id: true,
                            nickname: true,
                            avatar: true,
                        },
                    },
                    player2: {
                        select: {
                            id: true,
                            nickname: true,
                            avatar: true,
                        },
                    },
                    winner: {
                        select: {
                            id: true,
                            nickname: true,
                        },
                    },
                },
            }),
            prisma.battleRecord.count({ where }),
        ]);
        return { records, total };
    }
    /**
     * 获取对战统计
     */
    async getUserStats(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const [totalGames, wins] = await Promise.all([
            prisma.battleRecord.count({
                where: {
                    OR: [
                        { player1Id: userId },
                        { player2Id: userId },
                    ],
                },
            }),
            prisma.battleRecord.count({
                where: {
                    winnerId: userId,
                },
            }),
        ]);
        const losses = await prisma.battleRecord.count({
            where: {
                OR: [
                    { player1Id: userId },
                    { player2Id: userId },
                ],
                winnerId: {
                    not: null,
                    notIn: [userId],
                },
            },
        });
        const draws = totalGames - wins - losses;
        const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;
        return {
            totalGames,
            wins,
            losses,
            draws,
            winRate,
        };
    }
    /**
     * 获取房间对战记录
     */
    async getByRoomId(roomId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.battleRecord.findFirst({
            where: { roomId },
            include: {
                player1: {
                    select: {
                        id: true,
                        nickname: true,
                        avatar: true,
                    },
                },
                player2: {
                    select: {
                        id: true,
                        nickname: true,
                        avatar: true,
                    },
                },
                winner: {
                    select: {
                        id: true,
                        nickname: true,
                    },
                },
            },
        });
    }
    /**
     * 获取用户最近对战
     */
    async getRecentBattle(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.battleRecord.findFirst({
            where: {
                OR: [
                    { player1Id: userId },
                    { player2Id: userId },
                ],
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
    }
}
exports.BattleRecordDAO = BattleRecordDAO;
//# sourceMappingURL=BattleRecordDAO.js.map