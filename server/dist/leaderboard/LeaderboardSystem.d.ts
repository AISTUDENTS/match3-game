/**
 * 排行榜系统（简化版 - 使用内存存储）
 * - 单关排行榜
 * - 总闯关排行榜
 * - 地区排行榜
 */
import { LeaderboardEntry } from '../types';
export declare class LeaderboardSystem {
    private levelLeaderboards;
    private totalLeaderboard;
    private regionLeaderboards;
    constructor();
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
     * 获取单关排行榜
     */
    getLevelLeaderboard(levelId: number, topN?: number): Promise<LeaderboardEntry[]>;
    /**
     * 获取总排行榜
     */
    getTotalLeaderboard(topN?: number): Promise<LeaderboardEntry[]>;
    /**
     * 获取地区排行榜
     */
    getRegionLeaderboard(region: string, topN?: number): Promise<LeaderboardEntry[]>;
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
     * 获取所有支持的地区列表
     */
    getAvailableRegions(): Promise<string[]>;
    /**
     * 清理资源
     */
    cleanup(): Promise<void>;
    /**
     * 关闭连接
     */
    close(): Promise<void>;
}
