import { Score } from '../generated/prisma';
/**
 * 分数数据访问对象
 */
export declare class ScoreDAO {
    private readonly CACHE_PREFIX;
    private readonly CACHE_TTL;
    private getCacheKey;
    private getCacheKeyTotal;
    /**
     * 记录分数
     */
    record(data: {
        userId: string;
        levelId: number;
        score: number;
        moves: number;
        combo: number;
        itemsUsed: string[];
    }): Promise<Score>;
    /**
     * 获取用户某关最佳分数
     */
    getBestScore(userId: string, levelId: number): Promise<number>;
    /**
     * 获取用户所有关卡分数
     */
    getUserScores(userId: string): Promise<{
        levelId: number;
        bestScore: number;
    }[]>;
    /**
     * 获取用户总分数
     */
    getTotalScore(userId: string): Promise<number>;
    /**
     * 获取用户最近记录
     */
    getRecentRecords(userId: string, limit?: number): Promise<Score[]>;
    /**
     * 获取用户在某关的历史记录
     */
    getLevelRecords(userId: string, levelId: number, limit?: number): Promise<Score[]>;
    /**
     * 获取关卡排行榜（从数据库）
     */
    getLevelLeaderboard(levelId: number, topN?: number): Promise<{
        userId: string;
        score: number;
        timestamp: Date;
    }[]>;
}
