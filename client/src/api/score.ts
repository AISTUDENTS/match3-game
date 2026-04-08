/**
 * 分数API
 * Score API
 * 
 * 功能:
 * - 获取玩家分数
 * - 获取关卡最佳分数
 */

import { apiClient } from './client';
import { PlayerScore } from './types';

export class ScoreAPI {
  /**
   * 获取玩家所有分数
   * @param userId 用户ID
   * @returns 玩家总分和关卡分数
   */
  static async getPlayerScores(userId: string): Promise<PlayerScore> {
    return apiClient.get<PlayerScore>(`/api/scores/${userId}`);
  }

  /**
   * 获取玩家某关分数
   * @param userId 用户ID
   * @param levelId 关卡ID
   * @returns 最佳分数和总分
   */
  static async getLevelScore(
    userId: string,
    levelId: number
  ): Promise<{ bestScore: number; totalScore: number }> {
    return apiClient.get<{ bestScore: number; totalScore: number }>(
      `/api/scores/${userId}/level/${levelId}`
    );
  }

  /**
   * 获取玩家总分
   * @param userId 用户ID
   * @returns 总分
   */
  static async getTotalScore(userId: string): Promise<number> {
    const scores = await this.getPlayerScores(userId);
    return scores.totalScore;
  }
}

export default ScoreAPI;
