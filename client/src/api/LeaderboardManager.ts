/**
 * 排行榜集成管理器
 * Leaderboard Integration Manager
 * 
 * 功能:
 * - 客户端排行榜界面数据获取
 * - 实时排名更新
 * - 自动刷新
 * - 离线缓存
 */

import { EventEmitter } from '../utils/EventEmitter';
import { LeaderboardAPI } from '../api/leaderboard';
import { cacheManager } from '../api/cache';
import { LeaderboardEntry, PlayerRank } from '../api/types';

interface LeaderboardCache {
    total: LeaderboardEntry[];
    level: Map<number, LeaderboardEntry[]>;
    region: Map<string, LeaderboardEntry[]>;
    myRank: PlayerRank | null;
}

interface LeaderboardOptions {
    autoRefresh?: boolean;
    refreshInterval?: number;
    cacheDuration?: number;
}

export class LeaderboardManager extends EventEmitter {
    private userId: string;
    private cache: LeaderboardCache;
    private options: LeaderboardOptions;
    private refreshTimer: NodeJS.Timeout | null = null;
    private isLoading: boolean = false;

    constructor(userId: string, options: LeaderboardOptions = {}) {
        super();
        this.userId = userId;
        this.options = {
            autoRefresh: false,
            refreshInterval: 60000, // 1分钟
            cacheDuration: 300000, // 5分钟
            ...options,
        };

        this.cache = {
            total: [],
            level: new Map(),
            region: new Map(),
            myRank: null,
        };

        this.loadFromCache();
    }

    setUserId(userId: string): void {
        this.userId = userId;
        this.loadFromCache();
    }

    // ==================== 自动刷新 ====================

    startAutoRefresh(): void {
        this.stopAutoRefresh();
        if (this.options.autoRefresh) {
            this.refreshTimer = setInterval(() => {
                this.refreshAll();
            }, this.options.refreshInterval);
        }
    }

    stopAutoRefresh(): void {
        if (this.refreshTimer) {
            clearInterval(this.refreshTimer);
            this.refreshTimer = null;
        }
    }

    // ==================== 数据获取 ====================

    /**
     * 获取总排行榜
     */
    async getTotalLeaderboard(topN: number = 100, forceRefresh: boolean = false): Promise<LeaderboardEntry[]> {
        // 检查缓存
        if (!forceRefresh && this.cache.total.length > 0) {
            const cached = cacheManager.get<LeaderboardEntry[]>(
                cacheManager.Keys.LEADERBOARD_TOTAL
            );
            if (cached) {
                this.cache.total = cached;
                return cached;
            }
        }

        if (this.isLoading) return this.cache.total;

        try {
            this.isLoading = true;
            this.emit('loading', { type: 'total' });

            const leaderboard = await LeaderboardAPI.getTotalLeaderboard(topN);
            this.cache.total = leaderboard;

            // 更新缓存
            cacheManager.set(
                cacheManager.Keys.LEADERBOARD_TOTAL,
                leaderboard,
                this.options.cacheDuration
            );

            this.emit('loaded', { type: 'total', data: leaderboard });
            return leaderboard;
        } catch (error) {
            this.emit('error', { type: 'total', error });
            // 返回缓存数据
            return this.cache.total;
        } finally {
            this.isLoading = false;
        }
    }

    /**
     * 获取关卡排行榜
     */
    async getLevelLeaderboard(
        levelId: number,
        topN: number = 100,
        forceRefresh: boolean = false
    ): Promise<LeaderboardEntry[]> {
        // 检查缓存
        if (!forceRefresh && this.cache.level.has(levelId)) {
            const cached = cacheManager.get<LeaderboardEntry[]>(
                cacheManager.Keys.LEADERBOARD_LEVEL(levelId)
            );
            if (cached) {
                this.cache.level.set(levelId, cached);
                return cached;
            }
        }

        try {
            this.emit('loading', { type: 'level', levelId });

            const leaderboard = await LeaderboardAPI.getLevelLeaderboard(levelId, topN);
            this.cache.level.set(levelId, leaderboard);

            cacheManager.set(
                cacheManager.Keys.LEADERBOARD_LEVEL(levelId),
                leaderboard,
                this.options.cacheDuration
            );

            this.emit('loaded', { type: 'level', levelId, data: leaderboard });
            return leaderboard;
        } catch (error) {
            this.emit('error', { type: 'level', levelId, error });
            return this.cache.level.get(levelId) || [];
        }
    }

    /**
     * 获取地区排行榜
     */
    async getRegionLeaderboard(
        region: string,
        topN: number = 100,
        forceRefresh: boolean = false
    ): Promise<LeaderboardEntry[]> {
        if (!forceRefresh && this.cache.region.has(region)) {
            return this.cache.region.get(region)!;
        }

        try {
            this.emit('loading', { type: 'region', region });

            const leaderboard = await LeaderboardAPI.getRegionLeaderboard(region, topN);
            this.cache.region.set(region, leaderboard);

            this.emit('loaded', { type: 'region', region, data: leaderboard });
            return leaderboard;
        } catch (error) {
            this.emit('error', { type: 'region', region, error });
            return this.cache.region.get(region) || [];
        }
    }

    /**
     * 获取玩家排名
     */
    async getMyRank(levelId?: number, forceRefresh: boolean = false): Promise<PlayerRank | null> {
        if (!this.userId) return null;

        if (!forceRefresh && this.cache.myRank) {
            return this.cache.myRank;
        }

        try {
            this.emit('loading', { type: 'rank', levelId });

            const rank = await LeaderboardAPI.getPlayerRank(this.userId, levelId);
            this.cache.myRank = rank;

            this.emit('loaded', { type: 'rank', levelId, data: rank });
            return rank;
        } catch (error) {
            this.emit('error', { type: 'rank', levelId, error });
            return this.cache.myRank;
        }
    }

    /**
     * 获取玩家附近排名
     */
    async getNearbyRanks(levelId?: number): Promise<LeaderboardEntry[]> {
        if (!this.userId) return [];

        try {
            return await LeaderboardAPI.getNearbyRanks(this.userId, levelId);
        } catch (error) {
            // 从缓存计算
            const leaderboard = levelId
                ? this.cache.level.get(levelId) || []
                : this.cache.total;
            
            const myRank = this.cache.myRank?.rank || 0;
            const start = Math.max(0, myRank - 6);
            const end = Math.min(leaderboard.length, myRank + 5);
            return leaderboard.slice(start, end);
        }
    }

    // ==================== 批量刷新 ====================

    /**
     * 刷新所有数据
     */
    async refreshAll(): Promise<void> {
        await Promise.all([
            this.getTotalLeaderboard(100, true),
            this.getMyRank(undefined, true),
        ]);
        this.emit('refreshed');
    }

    // ==================== 本地存储 ====================

    private loadFromCache(): void {
        // 总排行榜
        const total = cacheManager.get<LeaderboardEntry[]>(
            cacheManager.Keys.LEADERBOARD_TOTAL
        );
        if (total) this.cache.total = total;

        // 我的排名
        const myRank = cacheManager.get<PlayerRank>('my_rank');
        if (myRank) this.cache.myRank = myRank;
    }

    // ==================== 工具方法 ====================

    /**
     * 查找玩家排名位置
     */
    findPlayerPosition(userId: string, leaderboard: LeaderboardEntry[]): number {
        return leaderboard.findIndex(entry => entry.userId === userId);
    }

    /**
     * 获取排行榜统计
     */
    getStats(leaderboard: LeaderboardEntry[]): {
        totalPlayers: number;
        highestScore: number;
        averageScore: number;
    } {
        if (leaderboard.length === 0) {
            return { totalPlayers: 0, highestScore: 0, averageScore: 0 };
        }

        const scores = leaderboard.map(e => e.score);
        const highestScore = Math.max(...scores);
        const averageScore = scores.reduce((a, b) => a + b, 0) / scores.length;

        return {
            totalPlayers: leaderboard.length,
            highestScore,
            averageScore: Math.round(averageScore),
        };
    }

    /**
     * 清理缓存
     */
    clearCache(): void {
        this.cache = {
            total: [],
            level: new Map(),
            region: new Map(),
            myRank: null,
        };
        cacheManager.remove(cacheManager.Keys.LEADERBOARD_TOTAL);
    }

    destroy(): void {
        this.stopAutoRefresh();
        this.removeAllListeners();
    }
}

export default LeaderboardManager;
