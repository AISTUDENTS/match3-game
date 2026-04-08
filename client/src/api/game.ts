/**
 * 游戏API
 * Game API
 * 
 * 功能:
 * - 游戏开始/结束
 * - 执行移动
 * - 获取提示
 * - 关卡进度
 */

import { apiClient } from './client';
import {
  GameSession,
  MoveResult,
  HintResult,
  LevelConfig,
  LevelProgress,
} from './types';

export class GameAPI {
  /**
   * 开始新游戏
   * @param userId 用户ID
   * @param levelId 关卡ID
   * @returns 游戏会话信息
   */
  static async startGame(userId: string, levelId: number): Promise<GameSession> {
    return apiClient.post<GameSession>('/api/game/start', { userId, levelId });
  }

  /**
   * 执行移动
   * @param sessionId 会话ID
   * @param from 起始位置
   * @param to 目标位置
   * @returns 移动结果
   */
  static async makeMove(
    sessionId: string,
    from: { row: number; col: number },
    to: { row: number; col: number }
  ): Promise<MoveResult> {
    return apiClient.post<MoveResult>('/api/game/move', { sessionId, from, to });
  }

  /**
   * 获取提示
   * @param sessionId 会话ID
   * @returns 提示位置
   */
  static async getHint(sessionId: string): Promise<HintResult> {
    return apiClient.post<HintResult>('/api/game/hint', { sessionId });
  }

  /**
   * 放弃游戏
   * @param sessionId 会话ID
   */
  static async forfeitGame(sessionId: string): Promise<void> {
    return apiClient.post<void>('/api/game/forfeit', { sessionId });
  }
}

export class LevelAPI {
  /**
   * 获取所有关卡
   * @returns 关卡列表
   */
  static async getAllLevels(): Promise<LevelConfig[]> {
    const response = await apiClient.get<{ levels: LevelConfig[] }>('/api/levels');
    return response.levels;
  }

  /**
   * 获取单个关卡配置
   * @param levelId 关卡ID
   * @returns 关卡配置
   */
  static async getLevelConfig(levelId: number): Promise<LevelConfig> {
    return apiClient.get<LevelConfig>(`/api/levels/${levelId}`);
  }

  /**
   * 获取玩家关卡进度
   * @param userId 用户ID
   * @returns 所有关卡进度
   */
  static async getPlayerProgress(userId: string): Promise<LevelProgress[]> {
    const response = await apiClient.get<{ progress: LevelProgress[] }>(`/api/levels/progress/${userId}`);
    return response.progress;
  }

  /**
   * 获取难度曲线
   * @returns 难度曲线数据
   */
  static async getDifficultyCurve(): Promise<Array<{ level: number; difficulty: number }>> {
    const response = await apiClient.get<{ curve: Array<{ level: number; difficulty: number }> }>('/api/levels/difficulty-curve');
    return response.curve;
  }

  /**
   * 检查关卡是否解锁
   * @param userId 用户ID
   * @param levelId 关卡ID
   */
  static async isLevelUnlocked(userId: string, levelId: number): Promise<boolean> {
    const progress = await this.getPlayerProgress(userId);
    const levelProgress = progress.find(p => p.levelId === levelId);
    return levelProgress?.unlocked ?? levelId === 1;
  }
}

export { GameAPI as default };
