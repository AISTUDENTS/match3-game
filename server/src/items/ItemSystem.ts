/**
 * 道具系统（简化版 - 使用内存存储）
 * 5种道具：
 * 1. 炸弹（炸3x3）
 * 2. 刷新（重排）
 * 3. 时间延长
 * 4. 提示
 * 5. 彩虹球（通配）
 */

import {
  Item,
  ItemType,
  Board,
  Position,
  GemColor,
} from '../types';
import { GameEngine } from '../engine/GameEngine';

interface UserItems {
  userId: string;
  items: Map<ItemType, number>;
}

export class ItemSystem {
  private engine: GameEngine;
  
  // 内存存储
  private userItems: Map<string, Map<ItemType, number>> = new Map();

  // 道具价格（金币）
  private readonly ITEM_PRICES: Record<ItemType, number> = {
    [ItemType.BOMB]: 100,
    [ItemType.REFRESH]: 80,
    [ItemType.TIME_EXTEND]: 60,
    [ItemType.HINT]: 40,
    [ItemType.RAINBOW]: 150,
  };

  // 道具效果参数
  private readonly BOMB_RADIUS = 1;
  private readonly TIME_EXTENSION = 30;

  constructor(engine: GameEngine) {
    this.engine = engine;
  }

  /**
   * 初始化玩家道具（创建新用户时调用）
   */
  async initPlayerItems(userId: string): Promise<void> {
    const items = new Map<ItemType, number>();
    items.set(ItemType.BOMB, 3);
    items.set(ItemType.REFRESH, 3);
    items.set(ItemType.TIME_EXTEND, 2);
    items.set(ItemType.HINT, 5);
    items.set(ItemType.RAINBOW, 1);
    this.userItems.set(userId, items);
  }

  /**
   * 获取玩家道具数量
   */
  async getPlayerItems(userId: string): Promise<Item[]> {
    let items = this.userItems.get(userId);
    
    if (!items) {
      await this.initPlayerItems(userId);
      items = this.userItems.get(userId)!;
    }
    
    return Array.from(items.entries()).map(([type, count]) => ({
      type,
      count,
      cost: this.ITEM_PRICES[type],
    }));
  }

  /**
   * 获取单个道具数量
   */
  async getItemCount(userId: string, itemType: ItemType): Promise<number> {
    const items = this.userItems.get(userId);
    return items?.get(itemType) || 0;
  }

  /**
   * 添加道具
   */
  async addItem(userId: string, itemType: ItemType, count: number): Promise<void> {
    let items = this.userItems.get(userId);
    if (!items) {
      items = new Map<ItemType, number>();
      this.userItems.set(userId, items);
    }
    const current = items.get(itemType) || 0;
    items.set(itemType, current + count);
  }

  /**
   * 消耗道具
   */
  async consumeItem(userId: string, itemType: ItemType): Promise<boolean> {
    const items = this.userItems.get(userId);
    if (!items) return false;
    
    const current = items.get(itemType) || 0;
    if (current <= 0) return false;
    
    items.set(itemType, current - 1);
    return true;
  }

  /**
   * 获取道具价格
   */
  getItemPrice(itemType: ItemType): number {
    return this.ITEM_PRICES[itemType];
  }

  /**
   * 购买道具（简化版，不检查金币）
   */
  async buyItem(
    userId: string,
    itemType: ItemType,
    count: number
  ): Promise<{ success: boolean; cost: number; message?: string }> {
    const price = this.ITEM_PRICES[itemType] * count;
    await this.addItem(userId, itemType, count);
    return { success: true, cost: price };
  }

  // ==================== 道具效果实现 ====================

  /**
   * 1. 炸弹 - 炸毁3x3区域
   */
  async useBomb(userId: string, board: Board, center: Position): Promise<{
    success: boolean;
    newBoard: Board;
    destroyedPositions: Position[];
    destroyedCount: number;
    message?: string;
  }> {
    const hasItem = await this.consumeItem(userId, ItemType.BOMB);
    if (!hasItem) {
      return { 
        success: false, 
        newBoard: board, 
        destroyedPositions: [], 
        destroyedCount: 0,
        message: '道具不足' 
      };
    }

    const newBoard = this.engine.applyBomb(board, center);
    
    const destroyedPositions: Position[] = [];
    for (let row = center.row - this.BOMB_RADIUS; row <= center.row + this.BOMB_RADIUS; row++) {
      for (let col = center.col - this.BOMB_RADIUS; col <= center.col + this.BOMB_RADIUS; col++) {
        if (row >= 0 && row < board.size && col >= 0 && col < board.size) {
          destroyedPositions.push({ row, col });
        }
      }
    }

    return {
      success: true,
      newBoard,
      destroyedPositions,
      destroyedCount: destroyedPositions.length,
    };
  }

  /**
   * 2. 刷新 - 重新排列棋盘
   */
  async useRefresh(userId: string, board: Board, obstacles?: Position[]): Promise<{
    success: boolean;
    newBoard: Board;
    message?: string;
  }> {
    const hasItem = await this.consumeItem(userId, ItemType.REFRESH);
    if (!hasItem) {
      return { 
        success: false, 
        newBoard: board,
        message: '道具不足' 
      };
    }

    const newBoard = this.engine.refreshBoard(board, obstacles);
    
    return { success: true, newBoard };
  }

  /**
   * 3. 时间延长
   */
  async useTimeExtend(userId: string, currentTimeLeft: number): Promise<{
    success: boolean;
    newTimeLeft: number;
    message?: string;
  }> {
    const hasItem = await this.consumeItem(userId, ItemType.TIME_EXTEND);
    if (!hasItem) {
      return { 
        success: false, 
        newTimeLeft: currentTimeLeft,
        message: '道具不足' 
      };
    }

    return {
      success: true,
      newTimeLeft: currentTimeLeft + this.TIME_EXTENSION,
    };
  }

  /**
   * 4. 提示 - 返回可能的移动
   */
  async useHint(userId: string, board: Board): Promise<{
    success: boolean;
    hints: Position[];
    message?: string;
  }> {
    const hasItem = await this.consumeItem(userId, ItemType.HINT);
    if (!hasItem) {
      return { 
        success: false, 
        hints: [],
        message: '道具不足' 
      };
    }

    const moves = this.engine.findPossibleMoves(board);
    
    if (moves.length === 0) {
      // 没有可行移动，退还道具
      await this.addItem(userId, ItemType.HINT, 1);
      return { success: false, hints: [], message: '没有可行的移动' };
    }

    const hintMove = moves[0];
    return {
      success: true,
      hints: [hintMove.from, hintMove.to],
    };
  }

  /**
   * 5. 彩虹球 - 消除所有同色宝石
   */
  async useRainbow(userId: string, board: Board, targetColor: GemColor): Promise<{
    success: boolean;
    newBoard: Board;
    eliminatedCount: number;
    message?: string;
  }> {
    const hasItem = await this.consumeItem(userId, ItemType.RAINBOW);
    if (!hasItem) {
      return { 
        success: false, 
        newBoard: board, 
        eliminatedCount: 0,
        message: '道具不足' 
      };
    }

    const newBoard = this.engine.applyRainbow(board, targetColor);
    
    let eliminatedCount = 0;
    for (let row = 0; row < board.size; row++) {
      for (let col = 0; col < board.size; col++) {
        const oldGem = board.gems[row][col];
        const newGem = newBoard.gems[row][col];
        if (oldGem?.color === targetColor && newGem?.id !== oldGem?.id) {
          eliminatedCount++;
        }
      }
    }

    return {
      success: true,
      newBoard,
      eliminatedCount,
    };
  }

  /**
   * 放置彩虹球到指定位置
   */
  async placeRainbowGem(userId: string, board: Board, position: Position): Promise<{
    success: boolean;
    newBoard: Board;
    message?: string;
  }> {
    const hasItem = await this.consumeItem(userId, ItemType.RAINBOW);
    if (!hasItem) {
      return { 
        success: false, 
        newBoard: board,
        message: '道具不足' 
      };
    }

    const newBoard: Board = {
      gems: board.gems.map((row) => [...row]),
      size: board.size,
    };

    newBoard.gems[position.row][position.col] = this.engine.createRainbowGem();

    return { success: true, newBoard };
  }

  /**
   * 检查可用提示
   */
  checkAvailableHints(board: Board): Position[][] {
    const moves = this.engine.findPossibleMoves(board);
    return moves.map((move) => [move.from, move.to]);
  }

  /**
   * 获取道具描述
   */
  static getItemDescription(itemType: ItemType): string {
    const descriptions: Record<ItemType, string> = {
      [ItemType.BOMB]: '炸弹：炸毁3x3区域内的所有宝石',
      [ItemType.REFRESH]: '刷新：重新排列棋盘上的所有宝石',
      [ItemType.TIME_EXTEND]: '时间延长：增加30秒游戏时间',
      [ItemType.HINT]: '提示：显示一个可能的移动',
      [ItemType.RAINBOW]: '彩虹球：消除棋盘上所有指定颜色的宝石',
    };
    return descriptions[itemType];
  }

  /**
   * 批量添加新手礼包道具
   */
  async giveStarterPack(userId: string): Promise<void> {
    await this.initPlayerItems(userId);
  }

  /**
   * 每日登录奖励
   */
  async giveDailyReward(userId: string, consecutiveDays: number): Promise<Item[]> {
    const rewards: { itemType: ItemType; quantity: number }[] = [];

    // 基础奖励
    rewards.push({ itemType: ItemType.HINT, quantity: 2 });

    // 连续登录额外奖励
    if (consecutiveDays >= 3) {
      rewards.push({ itemType: ItemType.REFRESH, quantity: 1 });
    }
    if (consecutiveDays >= 7) {
      rewards.push({ itemType: ItemType.BOMB, quantity: 2 });
    }
    if (consecutiveDays >= 30) {
      rewards.push({ itemType: ItemType.RAINBOW, quantity: 1 });
    }

    // 批量添加道具
    for (const reward of rewards) {
      await this.addItem(userId, reward.itemType, reward.quantity);
    }

    return rewards.map((r) => ({
      type: r.itemType,
      count: r.quantity,
      cost: this.ITEM_PRICES[r.itemType],
    }));
  }
}
