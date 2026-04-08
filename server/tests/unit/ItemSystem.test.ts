/**
 * ItemSystem 单元测试
 * 测试内容：
 * - 道具初始化和管理
 * - 炸弹效果
 * - 刷新棋盘
 * - 时间延长
 * - 提示
 * - 彩虹球
 * - 道具购买
 * - 每日奖励
 */

import { ItemSystem } from '../../src/items/ItemSystem';
import { GameEngine } from '../../src/engine/GameEngine';
import { ItemType, GemColor, Position } from '../../src/types';
import {
  createBoardWithoutMatches,
  createBoardWithColors,
  createPosition,
  resetSeed,
} from '../fixtures';

describe('ItemSystem', () => {
  let engine: GameEngine;
  let itemSystem: ItemSystem;
  const testUserId = 'user-123';

  beforeEach(() => {
    resetSeed();
    engine = new GameEngine();
    itemSystem = new ItemSystem(engine);
  });

  describe('道具初始化', () => {
    it('新玩家应该有默认道具', async () => {
      const items = await itemSystem.getPlayerItems(testUserId);
      
      expect(items.length).toBe(5);
      expect(items.some(i => i.type === ItemType.BOMB)).toBe(true);
      expect(items.some(i => i.type === ItemType.REFRESH)).toBe(true);
      expect(items.some(i => i.type === ItemType.TIME_EXTEND)).toBe(true);
      expect(items.some(i => i.type === ItemType.HINT)).toBe(true);
      expect(items.some(i => i.type === ItemType.RAINBOW)).toBe(true);
    });

    it('新玩家道具数量应该正确', async () => {
      const items = await itemSystem.getPlayerItems(testUserId);
      
      const bombItem = items.find(i => i.type === ItemType.BOMB);
      expect(bombItem?.count).toBe(3);
      
      const hintItem = items.find(i => i.type === ItemType.HINT);
      expect(hintItem?.count).toBe(5);
    });
  });

  describe('道具数量管理', () => {
    it('应该获取单个道具数量', () => {
      const count = itemSystem.getItemCount(testUserId, ItemType.BOMB);
      expect(count).toBe(3);
    });

    it('应该添加道具', () => {
      itemSystem.addItem(testUserId, ItemType.BOMB, 2);
      
      const count = itemSystem.getItemCount(testUserId, ItemType.BOMB);
      expect(count).toBe(5);
    });

    it('应该消耗道具', () => {
      const result = itemSystem.consumeItem(testUserId, ItemType.BOMB);
      
      expect(result).toBe(true);
      expect(itemSystem.getItemCount(testUserId, ItemType.BOMB)).toBe(2);
    });

    it('道具不足时应该消耗失败', () => {
      // 消耗所有炸弹
      itemSystem.consumeItem(testUserId, ItemType.BOMB);
      itemSystem.consumeItem(testUserId, ItemType.BOMB);
      itemSystem.consumeItem(testUserId, ItemType.BOMB);
      
      const result = itemSystem.consumeItem(testUserId, ItemType.BOMB);
      expect(result).toBe(false);
    });
  });

  describe('道具价格', () => {
    it('炸弹价格应该是100', () => {
      expect(itemSystem.getItemPrice(ItemType.BOMB)).toBe(100);
    });

    it('刷新价格应该是80', () => {
      expect(itemSystem.getItemPrice(ItemType.REFRESH)).toBe(80);
    });

    it('时间延长价格应该是60', () => {
      expect(itemSystem.getItemPrice(ItemType.TIME_EXTEND)).toBe(60);
    });

    it('提示价格应该是40', () => {
      expect(itemSystem.getItemPrice(ItemType.HINT)).toBe(40);
    });

    it('彩虹球价格应该是150', () => {
      expect(itemSystem.getItemPrice(ItemType.RAINBOW)).toBe(150);
    });
  });

  describe('购买道具', () => {
    it('金币足够时应该购买成功', async () => {
      const result = await itemSystem.buyItem(testUserId, ItemType.BOMB, 1, 200);
      
      expect(result.success).toBe(true);
      expect(result.cost).toBe(100);
      expect(result.remainingCoins).toBe(100);
    });

    it('金币不足时应该购买失败', async () => {
      const result = await itemSystem.buyItem(testUserId, ItemType.BOMB, 1, 50);
      
      expect(result.success).toBe(false);
      expect(result.cost).toBe(100);
      expect(result.remainingCoins).toBe(50);
    });

    it('购买后道具数量应该增加', async () => {
      await itemSystem.buyItem(testUserId, ItemType.BOMB, 2, 500);
      
      expect(itemSystem.getItemCount(testUserId, ItemType.BOMB)).toBe(5);
    });
  });

  describe('炸弹道具', () => {
    it('使用炸弹应该消耗道具', () => {
      const board = createBoardWithoutMatches();
      
      itemSystem.useBomb(testUserId, board, createPosition(4, 4));
      
      expect(itemSystem.getItemCount(testUserId, ItemType.BOMB)).toBe(2);
    });

    it('炸弹道具不足时应该失败', () => {
      const board = createBoardWithoutMatches();
      itemSystem.consumeItem(testUserId, ItemType.BOMB);
      itemSystem.consumeItem(testUserId, ItemType.BOMB);
      itemSystem.consumeItem(testUserId, ItemType.BOMB);
      
      const result = itemSystem.useBomb(testUserId, board, createPosition(4, 4));
      
      expect(result.success).toBe(false);
    });

    it('使用炸弹应该炸毁3x3区域', () => {
      const board = createBoardWithoutMatches();
      const center: Position = { row: 4, col: 4 };
      
      const result = itemSystem.useBomb(testUserId, board, center);
      
      expect(result.success).toBe(true);
      expect(result.destroyedCount).toBe(9); // 3x3
      expect(result.destroyedPositions.length).toBe(9);
    });
  });

  describe('刷新道具', () => {
    it('使用刷新应该消耗道具', () => {
      const board = createBoardWithoutMatches();
      
      itemSystem.useRefresh(testUserId, board);
      
      expect(itemSystem.getItemCount(testUserId, ItemType.REFRESH)).toBe(2);
    });

    it('刷新道具不足时应该失败', () => {
      const board = createBoardWithoutMatches();
      itemSystem.consumeItem(testUserId, ItemType.REFRESH);
      itemSystem.consumeItem(testUserId, ItemType.REFRESH);
      itemSystem.consumeItem(testUserId, ItemType.REFRESH);
      
      const result = itemSystem.useRefresh(testUserId, board);
      
      expect(result.success).toBe(false);
    });

    it('使用刷新应该改变棋盘', () => {
      const board = createBoardWithoutMatches();
      const oldGems = board.gems.flat().map(g => g?.id);
      
      const result = itemSystem.useRefresh(testUserId, board);
      
      expect(result.success).toBe(true);
      
      const newGems = result.newBoard.gems.flat().map(g => g?.id);
      let changed = false;
      for (let i = 0; i < oldGems.length; i++) {
        if (oldGems[i] !== newGems[i]) {
          changed = true;
          break;
        }
      }
      expect(changed).toBe(true);
    });

    it('刷新应该保留障碍物', () => {
      const colors = Array(8).fill(null).map(() => Array(8).fill(GemColor.BLUE));
      const board = createBoardWithColors(8, colors);
      const obstacles: Position[] = [{ row: 3, col: 3 }];
      
      const result = itemSystem.useRefresh(testUserId, board, obstacles);
      
      expect(result.newBoard.gems[3][3]?.isObstacle).toBe(true);
    });
  });

  describe('时间延长道具', () => {
    it('使用时间延长应该增加30秒', () => {
      const result = itemSystem.useTimeExtend(testUserId, 60);
      
      expect(result.success).toBe(true);
      expect(result.newTimeLeft).toBe(90);
    });

    it('时间延长道具不足时应该失败', () => {
      itemSystem.consumeItem(testUserId, ItemType.TIME_EXTEND);
      itemSystem.consumeItem(testUserId, ItemType.TIME_EXTEND);
      itemSystem.consumeItem(testUserId, ItemType.TIME_EXTEND);
      
      const result = itemSystem.useTimeExtend(testUserId, 60);
      
      expect(result.success).toBe(false);
      expect(result.newTimeLeft).toBe(60);
    });
  });

  describe('提示道具', () => {
    it('使用提示应该消耗道具', () => {
      const board = engine.createBoard();
      
      itemSystem.useHint(testUserId, board);
      
      expect(itemSystem.getItemCount(testUserId, ItemType.HINT)).toBe(4);
    });

    it('提示道具不足时应该失败', () => {
      const board = engine.createBoard();
      // 消耗所有提示
      for (let i = 0; i < 5; i++) {
        itemSystem.consumeItem(testUserId, ItemType.HINT);
      }
      
      const result = itemSystem.useHint(testUserId, board);
      
      expect(result.success).toBe(false);
      expect(result.hints.length).toBe(0);
    });

    it('应该返回可能的移动提示', () => {
      const board = engine.createBoard();
      
      const result = itemSystem.useHint(testUserId, board);
      
      expect(result.success).toBe(true);
      expect(result.hints.length).toBe(2);
    });

    it('没有可行移动时应该退还道具', () => {
      // 创建一个没有可行移动的棋盘
      const colors = Array(8).fill(null).map(() => Array(8).fill(GemColor.BLUE));
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          colors[row][col] = (row + col) % 6 as GemColor;
        }
      }
      const board = createBoardWithColors(8, colors);
      
      const beforeCount = itemSystem.getItemCount(testUserId, ItemType.HINT);
      const result = itemSystem.useHint(testUserId, board);
      const afterCount = itemSystem.getItemCount(testUserId, ItemType.HINT);
      
      expect(result.success).toBe(false);
      expect(afterCount).toBe(beforeCount); // 退还道具
    });
  });

  describe('彩虹球道具', () => {
    it('使用彩虹球应该消耗道具', () => {
      const board = createBoardWithoutMatches();
      
      itemSystem.useRainbow(testUserId, board, GemColor.RED);
      
      expect(itemSystem.getItemCount(testUserId, ItemType.RAINBOW)).toBe(0);
    });

    it('彩虹球道具不足时应该失败', () => {
      const board = createBoardWithoutMatches();
      itemSystem.consumeItem(testUserId, ItemType.RAINBOW);
      
      const result = itemSystem.useRainbow(testUserId, board, GemColor.RED);
      
      expect(result.success).toBe(false);
      expect(result.eliminatedCount).toBe(0);
    });

    it('应该消除所有指定颜色的宝石', () => {
      const colors = Array(8).fill(null).map(() => Array(8).fill(GemColor.BLUE));
      colors[0][0] = GemColor.RED;
      colors[1][1] = GemColor.RED;
      colors[2][2] = GemColor.RED;
      
      const board = createBoardWithColors(8, colors);
      
      const result = itemSystem.useRainbow(testUserId, board, GemColor.RED);
      
      expect(result.success).toBe(true);
      expect(result.eliminatedCount).toBe(3);
    });

    it('放置彩虹球应该消耗道具', () => {
      const board = createBoardWithoutMatches();
      
      itemSystem.placeRainbowGem(testUserId, board, createPosition(4, 4));
      
      expect(itemSystem.getItemCount(testUserId, ItemType.RAINBOW)).toBe(0);
    });

    it('放置彩虹球应该在指定位置创建彩虹球', () => {
      const board = createBoardWithoutMatches();
      
      const result = itemSystem.placeRainbowGem(testUserId, board, createPosition(4, 4));
      
      expect(result.success).toBe(true);
      expect(result.newBoard.gems[4][4]?.color).toBe(GemColor.RAINBOW);
      expect(result.newBoard.gems[4][4]?.isSpecial).toBe(true);
    });
  });

  describe('可用提示检查', () => {
    it('应该有可用的提示', () => {
      const board = engine.createBoard();
      
      const hints = itemSystem.checkAvailableHints(board);
      
      expect(hints.length).toBeGreaterThan(0);
    });

    it('每个提示应该是两个位置', () => {
      const board = engine.createBoard();
      
      const hints = itemSystem.checkAvailableHints(board);
      
      for (const hint of hints) {
        expect(hint.length).toBe(2);
      }
    });
  });

  describe('道具描述', () => {
    it('炸弹应该有描述', () => {
      const desc = ItemSystem.getItemDescription(ItemType.BOMB);
      expect(desc).toContain('炸弹');
    });

    it('刷新应该有描述', () => {
      const desc = ItemSystem.getItemDescription(ItemType.REFRESH);
      expect(desc).toContain('刷新');
    });

    it('时间延长应该有描述', () => {
      const desc = ItemSystem.getItemDescription(ItemType.TIME_EXTEND);
      expect(desc).toContain('时间');
    });

    it('提示应该有描述', () => {
      const desc = ItemSystem.getItemDescription(ItemType.HINT);
      expect(desc).toContain('提示');
    });

    it('彩虹球应该有描述', () => {
      const desc = ItemSystem.getItemDescription(ItemType.RAINBOW);
      expect(desc).toContain('彩虹');
    });
  });

  describe('新手礼包', () => {
    it('新手礼包应该给玩家道具', () => {
      itemSystem.giveStarterPack(testUserId);
      
      expect(itemSystem.getItemCount(testUserId, ItemType.BOMB)).toBe(8); // 3 + 5
      expect(itemSystem.getItemCount(testUserId, ItemType.REFRESH)).toBe(8); // 3 + 5
      expect(itemSystem.getItemCount(testUserId, ItemType.RAINBOW)).toBe(3); // 1 + 2
    });
  });

  describe('每日奖励', () => {
    it('基础每日奖励应该有提示', () => {
      const rewards = itemSystem.giveDailyReward(testUserId, 1);
      
      expect(rewards.some(r => r.type === ItemType.HINT)).toBe(true);
    });

    it('连续3天登录应该有额外奖励', () => {
      const rewards = itemSystem.giveDailyReward(testUserId, 3);
      
      expect(rewards.some(r => r.type === ItemType.REFRESH)).toBe(true);
    });

    it('连续7天登录应该有更多奖励', () => {
      const rewards = itemSystem.giveDailyReward(testUserId, 7);
      
      expect(rewards.some(r => r.type === ItemType.BOMB)).toBe(true);
    });

    it('连续30天登录应该有彩虹球', () => {
      const rewards = itemSystem.giveDailyReward(testUserId, 30);
      
      expect(rewards.some(r => r.type === ItemType.RAINBOW)).toBe(true);
    });
  });
});
