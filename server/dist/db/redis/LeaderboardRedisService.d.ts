/**
 * 排行榜Redis服务
 * 基于Sorted Set实现
 */
export declare class LeaderboardRedisService {
    private readonly KEY_PREFIX;
    private readonly TTL_DAYS;
    private redis;
    constructor();
    private getLevelKey;
    private getTotalKey;
    private getRegionKey;
    private getDailyKey;
    private getWeeklyKey;
    /**
     * 更新单关排行榜
     */
    updateLevelScore(levelId: number, userId: string, score: number, username: string): Promise<void>;
    /**
     * 更新总排行榜
     */
    updateTotalScore(userId: string, totalScore: number, username: string): Promise<void>;
    /**
     * 更新地区排行榜
     */
    updateRegionScore(region: string, userId: string, score: number, username: string): Promise<void>;
    /**
     * 更新日榜
     */
    private updateDailyScore;
    /**
     * 更新周榜
     */
    private updateWeeklyScore;
    /**
     * 获取单关排行榜
     */
    getLevelLeaderboard(levelId: number, topN?: number): Promise<{
        rank: number;
        userId: string;
        username: string;
        score: number;
    }[]>;
    /**
     * 获取总排行榜
     */
    getTotalLeaderboard(topN?: number): Promise<{
        rank: number;
        userId: string;
        username: string;
        score: number;
    }[]>;
    /**
     * 获取地区排行榜
     */
    getRegionLeaderboard(region: string, topN?: number): Promise<{
        rank: number;
        userId: string;
        username: string;
        score: number;
    }[]>;
    /**
     * 获取玩家在某关的排名
     */
    getPlayerLevelRank(levelId: number, userId: string): Promise<{
        rank: number;
        score: number;
        totalPlayers: number;
    } | null>;
    /**
     * 获取玩家总排名
     */
    getPlayerTotalRank(userId: string): Promise<{
        rank: number;
        score: number;
        totalPlayers: number;
    } | null>;
    /**
     * 获取玩家附近排名
     */
    getPlayerNearbyRanks(userId: string, range?: number): Promise<{
        rank: number;
        userId: string;
        username: string;
        score: number;
    }[]>;
    private parseResults;
    /**
     * 重置排行榜
     */
    resetLeaderboard(type: 'all' | 'daily' | 'weekly' | 'level', levelId?: number): Promise<void>;
    /**
     * 清理过期数据
     */
    cleanup(): Promise<void>;
}
