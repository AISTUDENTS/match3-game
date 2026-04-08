/**
 * 数据库模块存根 (完整版本)
 * 用于让编译通过，实际功能在PaymentSystem中实现
 */
import Redis from 'ioredis';
export declare const db: {
    query: (sql: string, params?: any[]) => Promise<{
        rows: any[];
    }>;
    transaction: (callback: any) => Promise<any>;
    connect: () => Promise<void>;
    disconnect: () => Promise<void>;
    healthCheck: () => Promise<{
        prisma: boolean;
        redis: boolean;
    }>;
    prisma: {
        score: {
            findMany: (opts?: any) => Promise<any[]>;
            findFirst: (opts?: any) => Promise<any>;
            findUnique: (opts?: any) => Promise<any>;
            upsert: (opts?: any) => Promise<any>;
            create: (opts?: any) => Promise<any>;
            update: (opts?: any) => Promise<any>;
            count: (opts?: any) => Promise<number>;
            aggregate: (opts?: any) => Promise<any>;
            groupBy: (opts?: any) => Promise<any[]>;
        };
        levelProgress: {
            findMany: (opts?: any) => Promise<any[]>;
            findFirst: (opts?: any) => Promise<any>;
            findUnique: (opts?: any) => Promise<any>;
            upsert: (opts?: any) => Promise<any>;
            create: (opts?: any) => Promise<any>;
            update: (opts?: any) => Promise<any>;
            count: (opts?: any) => Promise<number>;
        };
        userItem: {
            findMany: (opts?: any) => Promise<any[]>;
            findFirst: (opts?: any) => Promise<any>;
            findUnique: (opts?: any) => Promise<any>;
            upsert: (opts?: any) => Promise<any>;
            create: (opts?: any) => Promise<any>;
            update: (opts?: any) => Promise<any>;
        };
        user: {
            findMany: (opts?: any) => Promise<any[]>;
            findFirst: (opts?: any) => Promise<any>;
            findUnique: (opts?: any) => Promise<any>;
            create: (opts?: any) => Promise<any>;
            update: (opts?: any) => Promise<any>;
        };
        $transaction: (callback: any) => Promise<any>;
    };
    readonly redis: Redis;
};
export declare class UserDAO {
    findById(userId: string): Promise<any>;
    findByUsername(username: string): Promise<any>;
    create(user: any): Promise<any>;
    update(userId: string, data: any): Promise<boolean>;
    getUserProfile(userId: string): Promise<any>;
}
export declare class LevelProgressDAO {
    findByUser(userId: string): Promise<any[]>;
    findByUserAndLevel(userId: string, levelId: number): Promise<any>;
    create(data: any): Promise<any>;
    update(userId: string, levelId: number, data: any): Promise<boolean>;
    updateBestScore(userId: string, levelId: number, score: number, stars: number): Promise<boolean>;
    unlockLevel(userId: string, levelId: number): Promise<boolean>;
    getTotalStars(userId: string): Promise<number>;
    getMaxCompletedLevel(userId: string): Promise<number>;
    getUnlockedCount(userId: string): Promise<number>;
    initializeUserProgress(userId: string): Promise<void>;
}
export declare class UserItemDAO {
    findByUser(userId: string): Promise<any[]>;
    getItemQuantity(userId: string, itemType: string): Promise<number>;
    addItem(userId: string, itemType: string, quantity: number): Promise<any>;
    consumeItem(userId: string, itemType: string, quantity: number): Promise<{
        success: boolean;
        remaining: number;
        item?: any;
    }>;
    initializeStarterPack(userId: string): Promise<void>;
    addItems(userId: string, items: {
        itemType: string;
        quantity: number;
    }[]): Promise<void>;
}
export declare class ScoreDAO {
    getPlayerLevelScores(userId: string): Promise<any[]>;
    getPlayerTotalScore(userId: string): Promise<number>;
    record(data: any): Promise<any>;
    getBestScore(userId: string, levelId: number): Promise<number>;
    recordScore(data: any): Promise<any>;
    getTotalScore(userId: string): Promise<number>;
    getUserScores(userId: string, limit?: number): Promise<any[]>;
    getRecentRecords(userId: string, limit?: number): Promise<any[]>;
}
export declare class GameSessionDAO {
    create(session: any): Promise<any>;
    findById(sessionId: string): Promise<any>;
    update(sessionId: string, data: any): Promise<boolean>;
    complete(sessionId: string, data?: any, tx?: any): Promise<any>;
}
export declare class OrderDAO {
    create(order: any): Promise<any>;
    findByOrderNo(orderNo: string): Promise<any>;
    updateStatus(orderNo: string, status: string): Promise<boolean>;
}
export declare class FriendDAO {
    getFriends(userId: string): Promise<any[]>;
    addFriend(userId: string, friendId: string): Promise<boolean>;
}
export declare class BattleRecordDAO {
    create(record: any): Promise<any>;
    getByUser(userId: string): Promise<any[]>;
    getUserHistory(userId: string, options?: {
        limit?: number;
        offset?: number;
    }): Promise<{
        records: any[];
        total: number;
    }>;
    getUserStats(userId: string): Promise<any>;
}
export declare class LeaderboardRedisService {
    getLeaderboard(key: string, topN: number): Promise<{
        userId: string;
        score: number;
        rank: number;
    }[]>;
    updateScore(key: string, userId: string, score: number): Promise<boolean>;
    updateLevelScore(levelId: number, userId: string, score: number, region?: string): Promise<boolean>;
    updateTotalScore(userId: string, score: number, region?: string): Promise<boolean>;
    updateRegionScore(region: string, userId: string, score: number): Promise<boolean>;
    addEntry(key: string, userId: string, score: number): Promise<boolean>;
    getUserRank(key: string, userId: string): Promise<number | null>;
    getUserScore(key: string, userId: string): Promise<number | null>;
    clearLeaderboard(key: string): Promise<void>;
    getKeysByPattern(pattern: string): Promise<string[]>;
    getLevelLeaderboard(levelId: number, topN: number): Promise<{
        userId: string;
        score: number;
        rank: number;
    }[]>;
    getTotalLeaderboard(topN: number): Promise<{
        userId: string;
        score: number;
        rank: number;
    }[]>;
    getRegionLeaderboard(region: string, topN: number): Promise<{
        userId: string;
        score: number;
        rank: number;
    }[]>;
    getPlayerLevelRank(levelId: number, userId: string): Promise<{
        rank: number;
        score: number;
        totalPlayers: number;
    } | null>;
    getPlayerTotalRank(userId: string): Promise<{
        rank: number;
        score: number;
        totalPlayers: number;
    } | null>;
    getPlayerNearbyRanks(userId: string, range?: number): Promise<any[]>;
    cleanup(): Promise<void>;
    resetLeaderboard(key: string, region?: string): Promise<void>;
    close(): Promise<void>;
}
export declare class SessionRedisService {
    getSession(sessionId: string): Promise<any>;
    setSession(sessionId: string, data: any, ttl?: number): Promise<boolean>;
    deleteSession(sessionId: string): Promise<void>;
    refreshTTL(sessionId: string, ttl: number): Promise<void>;
}
export declare class DistributedLockService {
    acquireLock(key: string, ttl?: number): Promise<string | null>;
    releaseLock(key: string, lockValue: string): Promise<boolean>;
    extendLock(key: string, lockValue: string, ttl: number): Promise<boolean>;
    joinMatchingQueue(userId: string, rating: number): Promise<boolean>;
    leaveMatchingQueue(userId: string): Promise<boolean>;
    acquireMatchingLock(timeout?: number): Promise<string | null>;
    releaseMatchingLock(lockValue: string): Promise<void>;
    getMatchingUsers(limit: number): Promise<{
        userId: string;
        rating: number;
    }[]>;
    removeFromMatchingQueue(userIds: string[]): Promise<void>;
}
export declare function getPrisma(): any;
export declare function getRedis(): Redis;
export default db;
