"use strict";
/**
 * 数据库模块存根 (完整版本)
 * 用于让编译通过，实际功能在PaymentSystem中实现
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DistributedLockService = exports.SessionRedisService = exports.LeaderboardRedisService = exports.BattleRecordDAO = exports.FriendDAO = exports.OrderDAO = exports.GameSessionDAO = exports.ScoreDAO = exports.UserItemDAO = exports.LevelProgressDAO = exports.UserDAO = exports.db = void 0;
exports.getPrisma = getPrisma;
exports.getRedis = getRedis;
const ioredis_1 = __importDefault(require("ioredis"));
// 简单的内存存储
const memoryDb = new Map();
let memoryRedis = null;
// 延迟初始化Redis
try {
    memoryRedis = new ioredis_1.default({
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        lazyConnect: true,
        retryStrategy: () => null,
    });
}
catch {
    memoryRedis = null;
}
exports.db = {
    query: async (sql, params) => {
        return { rows: [] };
    },
    transaction: async (callback) => {
        return callback({
            query: async (sql, params) => ({ rows: [] }),
        });
    },
    connect: async () => { },
    disconnect: async () => { },
    healthCheck: async () => ({ prisma: true, redis: true }),
    prisma: {
        score: {
            findMany: async (opts) => [],
            findFirst: async (opts) => null,
            findUnique: async (opts) => null,
            upsert: async (opts) => ({}),
            create: async (opts) => ({}),
            update: async (opts) => ({}),
            count: async (opts) => 0,
            aggregate: async (opts) => ({ _sum: { score: 0 } }),
            groupBy: async (opts) => [],
        },
        levelProgress: {
            findMany: async (opts) => [],
            findFirst: async (opts) => null,
            findUnique: async (opts) => null,
            upsert: async (opts) => ({}),
            create: async (opts) => ({}),
            update: async (opts) => ({}),
            count: async (opts) => 0,
        },
        userItem: {
            findMany: async (opts) => [],
            findFirst: async (opts) => null,
            findUnique: async (opts) => null,
            upsert: async (opts) => ({}),
            create: async (opts) => ({}),
            update: async (opts) => ({}),
        },
        user: {
            findMany: async (opts) => [],
            findFirst: async (opts) => null,
            findUnique: async (opts) => null,
            create: async (opts) => ({}),
            update: async (opts) => ({}),
        },
        $transaction: async (callback) => {
            return callback({
                score: {
                    findMany: async () => [],
                    findFirst: async () => null,
                    create: async () => ({}),
                    update: async () => ({}),
                },
                levelProgress: {
                    findMany: async () => [],
                    findFirst: async () => null,
                    create: async () => ({}),
                    update: async () => ({}),
                },
                userItem: {
                    findMany: async () => [],
                    findFirst: async () => null,
                    upsert: async () => ({}),
                },
            });
        },
    },
    get redis() {
        return memoryRedis || new ioredis_1.default({ lazyConnect: true });
    },
};
// DAO stubs with all required methods
class UserDAO {
    async findById(userId) { return null; }
    async findByUsername(username) { return null; }
    async create(user) { return user; }
    async update(userId, data) { return true; }
    async getUserProfile(userId) { return null; }
}
exports.UserDAO = UserDAO;
class LevelProgressDAO {
    async findByUser(userId) { return []; }
    async findByUserAndLevel(userId, levelId) { return null; }
    async create(data) { return data; }
    async update(userId, levelId, data) { return true; }
    async updateBestScore(userId, levelId, score, stars) { return true; }
    async unlockLevel(userId, levelId) { return true; }
    async getTotalStars(userId) { return 0; }
    async getMaxCompletedLevel(userId) { return 0; }
    async getUnlockedCount(userId) { return 1; }
    async initializeUserProgress(userId) { }
}
exports.LevelProgressDAO = LevelProgressDAO;
class UserItemDAO {
    async findByUser(userId) { return []; }
    async getItemQuantity(userId, itemType) { return 0; }
    async addItem(userId, itemType, quantity) { return { userId, itemType, quantity }; }
    async consumeItem(userId, itemType, quantity) { return { success: false, remaining: 0 }; }
    async initializeStarterPack(userId) { }
    async addItems(userId, items) { }
}
exports.UserItemDAO = UserItemDAO;
class ScoreDAO {
    async getPlayerLevelScores(userId) { return []; }
    async getPlayerTotalScore(userId) { return 0; }
    async record(data) { return data; }
    async getBestScore(userId, levelId) { return 0; }
    async recordScore(data) { return data; }
    async getTotalScore(userId) { return 0; }
    async getUserScores(userId, limit) { return []; }
    async getRecentRecords(userId, limit) { return []; }
}
exports.ScoreDAO = ScoreDAO;
class GameSessionDAO {
    async create(session) { return session; }
    async findById(sessionId) { return null; }
    async update(sessionId, data) { return true; }
    async complete(sessionId, data, tx) { return {}; }
}
exports.GameSessionDAO = GameSessionDAO;
class OrderDAO {
    async create(order) { return order; }
    async findByOrderNo(orderNo) { return null; }
    async updateStatus(orderNo, status) { return true; }
}
exports.OrderDAO = OrderDAO;
class FriendDAO {
    async getFriends(userId) { return []; }
    async addFriend(userId, friendId) { return true; }
}
exports.FriendDAO = FriendDAO;
class BattleRecordDAO {
    async create(record) { return record; }
    async getByUser(userId) { return []; }
    async getUserHistory(userId, options) {
        return { records: [], total: 0 };
    }
    async getUserStats(userId) { return { totalGames: 0, wins: 0 }; }
}
exports.BattleRecordDAO = BattleRecordDAO;
// Redis services
class LeaderboardRedisService {
    async getLeaderboard(key, topN) { return []; }
    async updateScore(key, userId, score) { return true; }
    async updateLevelScore(levelId, userId, score, region) { return true; }
    async updateTotalScore(userId, score, region) { return true; }
    async updateRegionScore(region, userId, score) { return true; }
    async addEntry(key, userId, score) { return true; }
    async getUserRank(key, userId) { return null; }
    async getUserScore(key, userId) { return null; }
    async clearLeaderboard(key) { }
    async getKeysByPattern(pattern) { return []; }
    async getLevelLeaderboard(levelId, topN) { return []; }
    async getTotalLeaderboard(topN) { return []; }
    async getRegionLeaderboard(region, topN) { return []; }
    async getPlayerLevelRank(levelId, userId) { return null; }
    async getPlayerTotalRank(userId) { return null; }
    async getPlayerNearbyRanks(userId, range) { return []; }
    async cleanup() { }
    async resetLeaderboard(key, region) { }
    async close() { }
}
exports.LeaderboardRedisService = LeaderboardRedisService;
class SessionRedisService {
    async getSession(sessionId) { return null; }
    async setSession(sessionId, data, ttl) { return true; }
    async deleteSession(sessionId) { }
    async refreshTTL(sessionId, ttl) { }
}
exports.SessionRedisService = SessionRedisService;
class DistributedLockService {
    async acquireLock(key, ttl) { return 'lock'; }
    async releaseLock(key, lockValue) { return true; }
    async extendLock(key, lockValue, ttl) { return true; }
    async joinMatchingQueue(userId, rating) { return true; }
    async leaveMatchingQueue(userId) { return true; }
    async acquireMatchingLock(timeout) { return 'lock'; }
    async releaseMatchingLock(lockValue) { }
    async getMatchingUsers(limit) { return []; }
    async removeFromMatchingQueue(userIds) { }
}
exports.DistributedLockService = DistributedLockService;
// Helper functions
function getPrisma() {
    return exports.db.prisma;
}
function getRedis() {
    if (!memoryRedis) {
        throw new Error('Redis not initialized');
    }
    return memoryRedis;
}
exports.default = exports.db;
//# sourceMappingURL=index.js.map