/**
 * 排行榜系统（简化版 - 使用内存存储）
 * - 单关排行榜
 * - 总闯关排行榜
 * - 地区排行榜
 */

import { LeaderboardEntry } from '../types';

interface LeaderboardRecord {
  userId: string;
  username: string;
  score: number;
  region?: string;
  timestamp: Date;
}

export class LeaderboardSystem {
  // 内存存储
  private levelLeaderboards: Map<number, LeaderboardRecord[]> = new Map();
  private totalLeaderboard: LeaderboardRecord[] = [];
  private regionLeaderboards: Map<string, LeaderboardRecord[]> = new Map();

  constructor() {}

  /**
   * 更新单关排行榜
   */
  async updateLevelScore(
    levelId: number,
    userId: string,
    score: number,
    username: string
  ): Promise<void> {
    let leaderboard = this.levelLeaderboards.get(levelId);
    if (!leaderboard) {
      leaderboard = [];
      this.levelLeaderboards.set(levelId, leaderboard);
    }

    // 查找现有记录
    const existingIndex = leaderboard.findIndex(r => r.userId === userId);
    
    if (existingIndex >= 0) {
      // 更新最高分
      if (score > leaderboard[existingIndex].score) {
        leaderboard[existingIndex].score = score;
        leaderboard[existingIndex].timestamp = new Date();
      }
    } else {
      // 添加新记录
      leaderboard.push({
        userId,
        username,
        score,
        timestamp: new Date(),
      });
    }

    // 排序
    leaderboard.sort((a, b) => b.score - a.score);
  }

  /**
   * 更新总排行榜
   */
  async updateTotalScore(
    userId: string,
    totalScore: number,
    username: string
  ): Promise<void> {
    const existingIndex = this.totalLeaderboard.findIndex(r => r.userId === userId);
    
    if (existingIndex >= 0) {
      this.totalLeaderboard[existingIndex].score = totalScore;
      this.totalLeaderboard[existingIndex].timestamp = new Date();
    } else {
      this.totalLeaderboard.push({
        userId,
        username,
        score: totalScore,
        timestamp: new Date(),
      });
    }

    this.totalLeaderboard.sort((a, b) => b.score - a.score);
  }

  /**
   * 更新地区排行榜
   */
  async updateRegionScore(
    region: string,
    userId: string,
    score: number,
    username: string
  ): Promise<void> {
    let leaderboard = this.regionLeaderboards.get(region);
    if (!leaderboard) {
      leaderboard = [];
      this.regionLeaderboards.set(region, leaderboard);
    }

    const existingIndex = leaderboard.findIndex(r => r.userId === userId);
    
    if (existingIndex >= 0) {
      if (score > leaderboard[existingIndex].score) {
        leaderboard[existingIndex].score = score;
        leaderboard[existingIndex].timestamp = new Date();
      }
    } else {
      leaderboard.push({
        userId,
        username,
        score,
        region,
        timestamp: new Date(),
      });
    }

    leaderboard.sort((a, b) => b.score - a.score);
  }

  /**
   * 获取单关排行榜
   */
  async getLevelLeaderboard(
    levelId: number,
    topN: number = 100
  ): Promise<LeaderboardEntry[]> {
    const leaderboard = this.levelLeaderboards.get(levelId) || [];
    
    return leaderboard.slice(0, topN).map((r, index) => ({
      rank: index + 1,
      userId: r.userId,
      username: r.username,
      score: r.score,
      timestamp: r.timestamp,
    }));
  }

  /**
   * 获取总排行榜
   */
  async getTotalLeaderboard(topN: number = 100): Promise<LeaderboardEntry[]> {
    return this.totalLeaderboard.slice(0, topN).map((r, index) => ({
      rank: index + 1,
      userId: r.userId,
      username: r.username,
      score: r.score,
      timestamp: r.timestamp,
    }));
  }

  /**
   * 获取地区排行榜
   */
  async getRegionLeaderboard(
    region: string,
    topN: number = 100
  ): Promise<LeaderboardEntry[]> {
    const leaderboard = this.regionLeaderboards.get(region) || [];
    
    return leaderboard.slice(0, topN).map((r, index) => ({
      rank: index + 1,
      userId: r.userId,
      username: r.username,
      score: r.score,
      timestamp: r.timestamp,
      region,
    }));
  }

  /**
   * 获取玩家在某关的排名
   */
  async getPlayerLevelRank(
    levelId: number,
    userId: string
  ): Promise<{
    rank: number;
    score: number;
    totalPlayers: number;
  } | null> {
    const leaderboard = this.levelLeaderboards.get(levelId);
    if (!leaderboard) return null;

    const index = leaderboard.findIndex(r => r.userId === userId);
    if (index < 0) return null;

    return {
      rank: index + 1,
      score: leaderboard[index].score,
      totalPlayers: leaderboard.length,
    };
  }

  /**
   * 获取玩家总排名
   */
  async getPlayerTotalRank(
    userId: string
  ): Promise<{
    rank: number;
    score: number;
    totalPlayers: number;
  } | null> {
    const index = this.totalLeaderboard.findIndex(r => r.userId === userId);
    if (index < 0) return null;

    return {
      rank: index + 1,
      score: this.totalLeaderboard[index].score,
      totalPlayers: this.totalLeaderboard.length,
    };
  }

  /**
   * 获取所有支持的地区列表
   */
  async getAvailableRegions(): Promise<string[]> {
    return Array.from(this.regionLeaderboards.keys());
  }

  /**
   * 清理资源
   */
  async cleanup(): Promise<void> {
    // 内存存储无需清理
  }

  /**
   * 关闭连接
   */
  async close(): Promise<void> {
    // 无需关闭
  }
}
