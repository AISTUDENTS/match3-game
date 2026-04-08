"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LeaderboardRedisService = void 0;
const DatabaseManager_1 = require("../DatabaseManager");
/**
 * 排行榜Redis服务
 * 基于Sorted Set实现
 */
class LeaderboardRedisService {
    constructor() {
        this.KEY_PREFIX = 'match3:leaderboard';
        this.TTL_DAYS = 30;
        this.redis = DatabaseManager_1.db.redis;
    }
    // ==================== Key生成器 ====================
    getLevelKey(levelId) {
        return `${this.KEY_PREFIX}:level:${levelId}`;
    }
    getTotalKey() {
        return `${this.KEY_PREFIX}:total`;
    }
    getRegionKey(region) {
        return `${this.KEY_PREFIX}:region:${region}`;
    }
    getDailyKey(date) {
        const d = date || new Date().toISOString().split('T')[0];
        return `${this.KEY_PREFIX}:daily:${d}`;
    }
    getWeeklyKey(date) {
        const d = date || new Date();
        const weekStart = new Date(d.setDate(d.getDate() - d.getDay()));
        const weekKey = weekStart.toISOString().split('T')[0];
        return `${this.KEY_PREFIX}:weekly:${weekKey}`;
    }
    // ==================== 分数更新 ====================
    /**
     * 更新单关排行榜
     */
    async updateLevelScore(levelId, userId, score, username) {
        const key = this.getLevelKey(levelId);
        const member = JSON.stringify({ userId, username });
        // 只更新更高分
        const currentScore = await this.redis.zscore(key, member);
        if (currentScore === null || score > parseInt(currentScore)) {
            await this.redis.zadd(key, score, member);
            await this.redis.expire(key, this.TTL_DAYS * 24 * 60 * 60);
        }
    }
    /**
     * 更新总排行榜
     */
    async updateTotalScore(userId, totalScore, username) {
        const key = this.getTotalKey();
        const member = JSON.stringify({ userId, username });
        await this.redis.zadd(key, totalScore, member);
        await this.redis.expire(key, this.TTL_DAYS * 24 * 60 * 60);
        // 同时更新日榜和周榜
        await this.updateDailyScore(userId, totalScore, username);
        await this.updateWeeklyScore(userId, totalScore, username);
    }
    /**
     * 更新地区排行榜
     */
    async updateRegionScore(region, userId, score, username) {
        const key = this.getRegionKey(region);
        const member = JSON.stringify({ userId, username, region });
        await this.redis.zadd(key, score, member);
        await this.redis.expire(key, this.TTL_DAYS * 24 * 60 * 60);
    }
    /**
     * 更新日榜
     */
    async updateDailyScore(userId, score, username) {
        const key = this.getDailyKey();
        const member = JSON.stringify({ userId, username });
        await this.redis.zadd(key, score, member);
        await this.redis.expire(key, 48 * 60 * 60); // 2天后过期
    }
    /**
     * 更新周榜
     */
    async updateWeeklyScore(userId, score, username) {
        const key = this.getWeeklyKey();
        const member = JSON.stringify({ userId, username });
        await this.redis.zadd(key, score, member);
        await this.redis.expire(key, 14 * 24 * 60 * 60); // 14天后过期
    }
    // ==================== 查询接口 ====================
    /**
     * 获取单关排行榜
     */
    async getLevelLeaderboard(levelId, topN = 100) {
        const key = this.getLevelKey(levelId);
        const results = await this.redis.zrevrange(key, 0, topN - 1, 'WITHSCORES');
        return this.parseResults(results);
    }
    /**
     * 获取总排行榜
     */
    async getTotalLeaderboard(topN = 100) {
        const key = this.getTotalKey();
        const results = await this.redis.zrevrange(key, 0, topN - 1, 'WITHSCORES');
        return this.parseResults(results);
    }
    /**
     * 获取地区排行榜
     */
    async getRegionLeaderboard(region, topN = 100) {
        const key = this.getRegionKey(region);
        const results = await this.redis.zrevrange(key, 0, topN - 1, 'WITHSCORES');
        return this.parseResults(results);
    }
    /**
     * 获取玩家在某关的排名
     */
    async getPlayerLevelRank(levelId, userId) {
        const key = this.getLevelKey(levelId);
        // 查找用户member
        const members = await this.redis.zrevrange(key, 0, -1);
        let targetMember = null;
        for (const member of members) {
            const data = JSON.parse(member);
            if (data.userId === userId) {
                targetMember = member;
                break;
            }
        }
        if (!targetMember)
            return null;
        const rank = await this.redis.zrevrank(key, targetMember);
        const score = await this.redis.zscore(key, targetMember);
        const totalPlayers = await this.redis.zcard(key);
        return {
            rank: rank !== null ? rank + 1 : -1,
            score: score ? parseInt(score) : 0,
            totalPlayers: totalPlayers || 0,
        };
    }
    /**
     * 获取玩家总排名
     */
    async getPlayerTotalRank(userId) {
        const key = this.getTotalKey();
        const members = await this.redis.zrevrange(key, 0, -1);
        let targetMember = null;
        for (const member of members) {
            const data = JSON.parse(member);
            if (data.userId === userId) {
                targetMember = member;
                break;
            }
        }
        if (!targetMember)
            return null;
        const rank = await this.redis.zrevrank(key, targetMember);
        const score = await this.redis.zscore(key, targetMember);
        const totalPlayers = await this.redis.zcard(key);
        return {
            rank: rank !== null ? rank + 1 : -1,
            score: score ? parseInt(score) : 0,
            totalPlayers: totalPlayers || 0,
        };
    }
    /**
     * 获取玩家附近排名
     */
    async getPlayerNearbyRanks(userId, range = 5) {
        const key = this.getTotalKey();
        const members = await this.redis.zrevrange(key, 0, -1);
        let targetIndex = -1;
        for (let i = 0; i < members.length; i++) {
            const data = JSON.parse(members[i]);
            if (data.userId === userId) {
                targetIndex = i;
                break;
            }
        }
        if (targetIndex === -1)
            return [];
        const start = Math.max(0, targetIndex - range);
        const end = Math.min(members.length - 1, targetIndex + range);
        const results = await this.redis.zrevrange(key, start, end, 'WITHSCORES');
        const entries = this.parseResults(results);
        // 重新计算rank
        entries.forEach((entry, idx) => {
            entry.rank = start + idx + 1;
        });
        return entries;
    }
    // ==================== 辅助方法 ====================
    parseResults(results) {
        const entries = [];
        for (let i = 0; i < results.length; i += 2) {
            const member = results[i];
            const score = parseInt(results[i + 1]);
            try {
                const data = JSON.parse(member);
                entries.push({
                    rank: Math.floor(i / 2) + 1,
                    userId: data.userId,
                    username: data.username,
                    score,
                });
            }
            catch (e) {
                // 跳过解析失败的条目
            }
        }
        return entries;
    }
    /**
     * 重置排行榜
     */
    async resetLeaderboard(type, levelId) {
        switch (type) {
            case 'daily':
                const dailyKeys = await this.redis.keys(`${this.KEY_PREFIX}:daily:*`);
                if (dailyKeys.length > 0)
                    await this.redis.del(...dailyKeys);
                break;
            case 'weekly':
                const weeklyKeys = await this.redis.keys(`${this.KEY_PREFIX}:weekly:*`);
                if (weeklyKeys.length > 0)
                    await this.redis.del(...weeklyKeys);
                break;
            case 'level':
                if (levelId) {
                    await this.redis.del(this.getLevelKey(levelId));
                }
                break;
            case 'all':
                const allKeys = await this.redis.keys(`${this.KEY_PREFIX}:*`);
                if (allKeys.length > 0)
                    await this.redis.del(...allKeys);
                break;
        }
    }
    /**
     * 清理过期数据
     */
    async cleanup() {
        // 删除7天前的日榜
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        for (let i = 0; i < 7; i++) {
            const date = new Date(sevenDaysAgo);
            date.setDate(date.getDate() - i);
            const key = this.getDailyKey(date.toISOString().split('T')[0]);
            await this.redis.del(key);
        }
        // 删除4周前的周榜
        const fourWeeksAgo = new Date();
        fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);
        for (let i = 0; i < 4; i++) {
            const date = new Date(fourWeeksAgo);
            date.setDate(date.getDate() - i * 7);
            const key = this.getWeeklyKey(date);
            await this.redis.del(key);
        }
    }
}
exports.LeaderboardRedisService = LeaderboardRedisService;
//# sourceMappingURL=LeaderboardRedisService.js.map