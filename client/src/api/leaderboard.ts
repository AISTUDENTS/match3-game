/**
 * 排行榜API
 * Leaderboard API
 * 
 * 功能:
 * - 获取单关排行榜
 * - 获取总排行榜
 * - 获取地区排行榜
 * - 获取玩家排名
 */

import { apiClient } from './client';
import { LeaderboardEntry, PlayerRank } from './types';

export class LeaderboardAPI {
  /**
   * 获取单关排行榜
   * @param levelId 关卡ID
   * @param topN 前N名 (默认100)
   * @returns 排行榜条目
   */
  static async getLevelLeaderboard(
    levelId: number,
    topN: number = 100
  ): Promise<LeaderboardEntry[]> {
    const response = await apiClient.get<{ leaderboard: LeaderboardEntry[] }>(`/api/leaderboard/level/${levelId}?top=${topN}`);
    return response.leaderboard;
  }

  /**
   * 获取总排行榜
   * @param topN 前N名 (默认100)
   * @returns 排行榜条目
   */
  static async getTotalLeaderboard(topN: number = 100): Promise<LeaderboardEntry[]> {
    const response = await apiClient.get<{ leaderboard: LeaderboardEntry[] }>(`/api/leaderboard/total?top=${topN}`);
    return response.leaderboard;
  }

  /**
   * 获取地区排行榜
   * @param region 地区代码
   * @param topN 前N名 (默认100)
   * @returns 排行榜条目
   */
  static async getRegionLeaderboard(
    region: string,
    topN: number = 100
  ): Promise<LeaderboardEntry[]> {
    const response = await apiClient.get<{ leaderboard: LeaderboardEntry[] }>(`/api/leaderboard/region/${region}?top=${topN}`);
    return response.leaderboard;
  }

  /**
   * 获取玩家排名
   * @param userId 用户ID
   * @param levelId 关卡ID (可选，不传则查总排名)
   * @returns 玩家排名
   */
  static async getPlayerRank(userId: string, levelId?: number): Promise<PlayerRank> {
    const query = levelId ? `?level=${levelId}` : '';
    const response = await apiClient.get<{ rank: PlayerRank }>(`/api/leaderboard/rank/${userId}${query}`);
    return response.rank;
  }

  /**
   * 获取玩家附近排名 (前后各5名)
   * @param userId 用户ID
   * @param levelId 关卡ID (可选)
   * @returns 附近排行榜条目
   */
  static async getNearbyRanks(
    userId: string,
    levelId?: number
  ): Promise<LeaderboardEntry[]> {
    const rank = await this.getPlayerRank(userId, levelId);
    const leaderboard = levelId
      ? await this.getLevelLeaderboard(levelId, 100)
      : await this.getTotalLeaderboard(100);
    
    // 找到玩家位置并返回前后各5名
    const playerIndex = leaderboard.findIndex(entry => entry.userId === userId);
    if (playerIndex === -1) return leaderboard.slice(0, 11);
    
    const start = Math.max(0, playerIndex - 5);
    const end = Math.min(leaderboard.length, playerIndex + 6);
    return leaderboard.slice(start, end);
  }
}

export default LeaderboardAPI;
