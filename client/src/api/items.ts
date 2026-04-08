/**
 * 道具API
 * Items API
 * 
 * 功能:
 * - 获取玩家道具
 * - 使用道具
 */

import { apiClient } from './client';
import { Item, ItemType, ItemUseResult, Position } from './types';

export class ItemsAPI {
  /**
   * 获取玩家道具
   * @param userId 用户ID
   * @returns 道具列表
   */
  static async getPlayerItems(userId: string): Promise<Item[]> {
    const response = await apiClient.get<{ items: Item[] }>(`/api/items/${userId}`);
    return response.items;
  }

  /**
   * 使用炸弹道具
   * @param sessionId 游戏会话ID
   * @param userId 用户ID
   * @param position 炸弹位置
   * @returns 使用结果
   */
  static async useBomb(
    sessionId: string,
    userId: string,
    position: Position
  ): Promise<ItemUseResult> {
    return apiClient.post<ItemUseResult>('/api/items/use', {
      sessionId,
      userId,
      itemType: ItemType.BOMB,
      params: { position },
    });
  }

  /**
   * 使用刷新道具
   * @param sessionId 游戏会话ID
   * @param userId 用户ID
   * @returns 使用结果
   */
  static async useRefresh(sessionId: string, userId: string): Promise<ItemUseResult> {
    return apiClient.post<ItemUseResult>('/api/items/use', {
      sessionId,
      userId,
      itemType: ItemType.REFRESH,
    });
  }

  /**
   * 使用时间延长道具
   * @param sessionId 游戏会话ID
   * @param userId 用户ID
   * @returns 使用结果
   */
  static async useTimeExtend(sessionId: string, userId: string): Promise<ItemUseResult> {
    return apiClient.post<ItemUseResult>('/api/items/use', {
      sessionId,
      userId,
      itemType: ItemType.TIME_EXTEND,
    });
  }

  /**
   * 使用提示道具
   * @param sessionId 游戏会话ID
   * @param userId 用户ID
   * @returns 使用结果
   */
  static async useHint(sessionId: string, userId: string): Promise<ItemUseResult> {
    return apiClient.post<ItemUseResult>('/api/items/use', {
      sessionId,
      userId,
      itemType: ItemType.HINT,
    });
  }

  /**
   * 使用彩虹球道具
   * @param sessionId 游戏会话ID
   * @param userId 用户ID
   * @param color 目标颜色
   * @returns 使用结果
   */
  static async useRainbow(
    sessionId: string,
    userId: string,
    color: number
  ): Promise<ItemUseResult> {
    return apiClient.post<ItemUseResult>('/api/items/use', {
      sessionId,
      userId,
      itemType: ItemType.RAINBOW,
      params: { color },
    });
  }
}

export default ItemsAPI;
