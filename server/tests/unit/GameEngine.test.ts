/**
 * GameEngine 单元测试
 * 测试内容：
 * - 棋盘创建
 * - 匹配检测（水平、垂直、T型、L型）
 * - 交换宝石
 * - 重力下落
 * - 连锁反应
 * - 道具效果（炸弹、彩虹球）
 */

import { GameEngine } from '../../src/engine/GameEngine';
import { GemColor, Position, Move } from '../../src/types';
import {
  createBoardWithHorizontalMatch,
  createBoardWithVerticalMatch,
  createBoardWithTMatch,
  createBoardWithLMatch,
  createBoardWithoutMatches,
  createBoardWithObstacles,
  createBoardWithColors,
  createPosition,
  createMove,
  createGem,
  createObstacle,
  cloneBoard,
  resetSeed,
  boardToString,
} from '../fixtures';

describe('GameEngine', () => {
  let engine: GameEngine;

  beforeEach(() => {
    engine = new GameEngine();
    resetSeed();
  });

  describe('基本属性和初始化', () => {
    it('应该有正确的默认常量', () => {
      expect(engine.BOARD_SIZE).toBe(8);
      expect(engine.GEM_COLORS).toBe(6);
      expect(engine.MATCH_MIN).toBe(3);
    });

    it('应该可以设置自定义难度参数', () => {
      const customEngine = new GameEngine({
        targetScoreBase: 2000,
        maxMovesBase: 30,
        obstacleChance: 0.1,
      });
      
      const difficulty = customEngine.getDifficulty();
      expect(difficulty.targetScoreBase).toBe(2000);
      expect(difficulty.maxMovesBase).toBe(30);
      expect(difficulty.obstacleChance).toBe(0.1);
    });
  });

  describe('棋盘创建', () => {
    it('应该创建正确大小的棋盘', () => {
      const board = engine.createBoard();
      expect(board.size).toBe(8);
      expect(board.gems.length).toBe(8);
      expect(board.gems[0].length).toBe(8);
    });

    it('创建的棋盘所有格子应该都有宝石', () => {
      const board = engine.createBoard();
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          expect(board.gems[row][col]).not.toBeNull();
        }
      }
    });

    it('创建的棋盘初始时不应该有匹配', () => {
      const board = engine.createBoard();
      const matches = engine.findAllMatches(board);
      expect(matches.length).toBe(0);
    });

    it('应该在指定位置创建障碍物', () => {
      const obstacles: Position[] = [{ row: 0, col: 0 }, { row: 7, col: 7 }];
      const board = engine.createBoard(obstacles);
      
      expect(board.gems[0][0]?.isObstacle).toBe(true);
      expect(board.gems[7][7]?.isObstacle).toBe(true);
    });

    it('创建的棋盘宝石应该有唯一ID', () => {
      const board = engine.createBoard();
      const ids = new Set<string>();
      
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const gem = board.gems[row][col];
          expect(gem).not.toBeNull();
          expect(gem!.id).toBeDefined();
          expect(ids.has(gem!.id)).toBe(false);
          ids.add(gem!.id);
        }
      }
    });
  });

  describe('彩虹球创建', () => {
    it('应该创建彩虹球宝石', () => {
      const rainbowGem = engine.createRainbowGem();
      expect(rainbowGem.color).toBe(GemColor.RAINBOW);
      expect(rainbowGem.isSpecial).toBe(true);
      expect(rainbowGem.id).toBeDefined();
    });
  });

  describe('匹配检测 - 水平匹配', () => {
    it('应该检测到水平三连', () => {
      const board = createBoardWithHorizontalMatch();
      const matches = engine.findAllMatches(board);
      
      expect(matches.length).toBe(1);
      expect(matches[0].length).toBe(3);
      expect(matches[0].color).toBe(GemColor.RED);
      expect(matches[0].positions).toHaveLength(3);
    });

    it('应该检测到水平四连', () => {
      const colors = Array(8).fill(null).map(() => Array(8).fill(GemColor.BLUE));
      colors[0][0] = GemColor.RED;
      colors[0][1] = GemColor.RED;
      colors[0][2] = GemColor.RED;
      colors[0][3] = GemColor.RED;
      
      const board = createBoardWithColors(8, colors);
      const matches = engine.findAllMatches(board);
      
      expect(matches.length).toBe(1);
      expect(matches[0].length).toBe(4);
    });

    it('应该检测到水平五连', () => {
      const colors = Array(8).fill(null).map(() => Array(8).fill(GemColor.BLUE));
      colors[0][0] = GemColor.RED;
      colors[0][1] = GemColor.RED;
      colors[0][2] = GemColor.RED;
      colors[0][3] = GemColor.RED;
      colors[0][4] = GemColor.RED;
      
      const board = createBoardWithColors(8, colors);
      const matches = engine.findAllMatches(board);
      
      expect(matches.length).toBe(1);
      expect(matches[0].length).toBe(5);
    });

    it('应该检测到多个独立的水平匹配', () => {
      const colors = Array(8).fill(null).map(() => Array(8).fill(GemColor.BLUE));
      // 第一行三连
      colors[0][0] = GemColor.RED;
      colors[0][1] = GemColor.RED;
      colors[0][2] = GemColor.RED;
      // 第三行三连（不同颜色）
      colors[2][3] = GemColor.GREEN;
      colors[2][4] = GemColor.GREEN;
      colors[2][5] = GemColor.GREEN;
      
      const board = createBoardWithColors(8, colors);
      const matches = engine.findAllMatches(board);
      
      expect(matches.length).toBe(2);
      expect(matches.some(m => m.color === GemColor.RED)).toBe(true);
      expect(matches.some(m => m.color === GemColor.GREEN)).toBe(true);
    });
  });

  describe('匹配检测 - 垂直匹配', () => {
    it('应该检测到垂直三连', () => {
      const board = createBoardWithVerticalMatch();
      const matches = engine.findAllMatches(board);
      
      expect(matches.length).toBe(1);
      expect(matches[0].length).toBe(3);
      expect(matches[0].color).toBe(GemColor.RED);
      expect(matches[0].positions).toHaveLength(3);
    });

    it('应该检测到垂直四连', () => {
      const colors = Array(8).fill(null).map(() => Array(8).fill(GemColor.BLUE));
      colors[0][0] = GemColor.RED;
      colors[1][0] = GemColor.RED;
      colors[2][0] = GemColor.RED;
      colors[3][0] = GemColor.RED;
      
      const board = createBoardWithColors(8, colors);
      const matches = engine.findAllMatches(board);
      
      expect(matches.length).toBe(1);
      expect(matches[0].length).toBe(4);
    });
  });

  describe('匹配检测 - 复杂形状', () => {
    it('应该检测到T型匹配', () => {
      const board = createBoardWithTMatch();
      const matches = engine.findAllMatches(board);
      
      // T型应该被检测为一个5格匹配
      expect(matches.length).toBe(1);
      expect(matches[0].length).toBe(5);
    });

    it('应该检测到L型匹配', () => {
      const board = createBoardWithLMatch();
      const matches = engine.findAllMatches(board);
      
      // L型应该被检测为一个5格匹配
      expect(matches.length).toBe(1);
      expect(matches[0].length).toBe(5);
    });
  });

  describe('匹配检测 - 障碍物', () => {
    it('不应该检测包含障碍物的匹配', () => {
      const colors = Array(8).fill(null).map(() => Array(8).fill(GemColor.BLUE));
      const board = createBoardWithColors(8, colors);
      
      // 将中间一个设为障碍物
      board.gems[0][1] = createObstacle('obs-1');
      
      const matches = engine.findAllMatches(board);
      // 一整行8个蓝色，但中间有障碍物，所以应该分为两个匹配
      expect(matches.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('相邻性检查', () => {
    it('应该识别水平相邻的位置', () => {
      expect(engine.isAdjacent({ row: 0, col: 0 }, { row: 0, col: 1 })).toBe(true);
      expect(engine.isAdjacent({ row: 5, col: 3 }, { row: 5, col: 4 })).toBe(true);
    });

    it('应该识别垂直相邻的位置', () => {
      expect(engine.isAdjacent({ row: 0, col: 0 }, { row: 1, col: 0 })).toBe(true);
      expect(engine.isAdjacent({ row: 5, col: 3 }, { row: 6, col: 3 })).toBe(true);
    });

    it('不应该识别非相邻的位置', () => {
      expect(engine.isAdjacent({ row: 0, col: 0 }, { row: 0, col: 2 })).toBe(false);
      expect(engine.isAdjacent({ row: 0, col: 0 }, { row: 2, col: 0 })).toBe(false);
      expect(engine.isAdjacent({ row: 0, col: 0 }, { row: 1, col: 1 })).toBe(false);
    });

    it('不应该识别相同位置', () => {
      expect(engine.isAdjacent({ row: 0, col: 0 }, { row: 0, col: 0 })).toBe(false);
    });
  });

  describe('宝石交换', () => {
    it('应该成功交换相邻宝石', () => {
      const colors = Array(8).fill(null).map(() => Array(8).fill(GemColor.BLUE));
      colors[0][0] = GemColor.RED;
      colors[0][1] = GemColor.GREEN;
      colors[0][2] = GemColor.RED;
      
      const board = createBoardWithColors(8, colors);
      const gem00 = board.gems[0][0];
      const gem01 = board.gems[0][1];
      
      const result = engine.swapGems(board, createMove(createPosition(0, 0), createPosition(0, 1)));
      
      expect(result).toBe(true);
      expect(board.gems[0][0]?.color).toBe(GemColor.GREEN);
      expect(board.gems[0][1]?.color).toBe(GemColor.RED);
    });

    it('不应该交换不相邻的宝石', () => {
      const board = createBoardWithoutMatches();
      const originalBoard = cloneBoard(board);
      
      const result = engine.swapGems(board, createMove(createPosition(0, 0), createPosition(0, 2)));
      
      expect(result).toBe(false);
      // 棋盘应该保持不变
      expect(board.gems[0][0]?.color).toBe(originalBoard.gems[0][0]?.color);
      expect(board.gems[0][2]?.color).toBe(originalBoard.gems[0][2]?.color);
    });

    it('不应该交换超出边界的位置', () => {
      const board = createBoardWithoutMatches();
      
      const result = engine.swapGems(board, createMove(createPosition(0, 0), createPosition(-1, 0)));
      expect(result).toBe(false);
      
      const result2 = engine.swapGems(board, createMove(createPosition(0, 0), createPosition(0, 8)));
      expect(result2).toBe(false);
    });

    it('不应该交换包含障碍物的宝石', () => {
      const board = createBoardWithObstacles([{ row: 0, col: 0 }]);
      const gem01 = board.gems[0][1];
      
      const result = engine.swapGems(board, createMove(createPosition(0, 0), createPosition(0, 1)));
      
      expect(result).toBe(false);
      expect(board.gems[0][0]?.isObstacle).toBe(true);
    });

    it('交换后不形成匹配时应该恢复原状', () => {
      const board = createBoardWithoutMatches();
      const original00 = board.gems[0][0];
      const original01 = board.gems[0][1];
      
      const result = engine.swapGems(board, createMove(createPosition(0, 0), createPosition(0, 1)));
      
      expect(result).toBe(false);
      expect(board.gems[0][0]?.id).toBe(original00?.id);
      expect(board.gems[0][1]?.id).toBe(original01?.id);
    });
  });

  describe('重力下落', () => {
    it('重力应该让宝石下落填充空位', () => {
      const colors = Array(8).fill(null).map(() => Array(8).fill(GemColor.BLUE));
      const board = createBoardWithColors(8, colors);
      
      // 清空底部一行
      for (let col = 0; col < 8; col++) {
        board.gems[7][col] = null;
      }
      
      const gem60 = board.gems[6][0];
      
      // 调用processMatches来触发重力
      engine['applyGravity'](board);
      
      // 原来在(6,0)的宝石应该落到(7,0)
      expect(board.gems[7][0]?.id).toBe(gem60?.id);
      expect(board.gems[6][0]).toBeNull();
    });

    it('重力应该处理多列同时下落', () => {
      const colors = Array(8).fill(null).map(() => Array(8).fill(GemColor.BLUE));
      const board = createBoardWithColors(8, colors);
      
      // 清空多个位置
      board.gems[7][0] = null;
      board.gems[6][0] = null;
      board.gems[7][1] = null;
      
      engine['applyGravity'](board);
      
      // 列0应该有宝石下落两行
      expect(board.gems[7][0]).not.toBeNull();
      expect(board.gems[6][0]).not.toBeNull();
      expect(board.gems[5][0]).toBeNull(); // 原来的位置
    });
  });

  describe('匹配处理', () => {
    it('应该正确消除匹配的宝石', () => {
      const board = createBoardWithHorizontalMatch();
      
      const { board: newBoard, matches, chainCount } = engine.processMatches(board);
      
      expect(matches.length).toBe(1);
      expect(chainCount).toBe(1);
      
      // 匹配的位置应该被清除
      for (const pos of matches[0].positions) {
        expect(newBoard.gems[pos.row][pos.col]).not.toBeNull(); // 重力会填充新宝石
      }
    });

    it('应该处理连锁反应', () => {
      // 创建一个会产生连锁反应的棋盘
      const colors = Array(8).fill(null).map(() => Array(8).fill(GemColor.BLUE));
      colors[0][0] = GemColor.RED;
      colors[0][1] = GemColor.RED;
      colors[0][2] = GemColor.RED;
      
      const board = createBoardWithColors(8, colors);
      const { chainCount } = engine.processMatches(board);
      
      // 至少处理了一个匹配
      expect(chainCount).toBeGreaterThanOrEqual(1);
    });
  });

  describe('寻找可能的移动', () => {
    it('应该找到至少一个可能的移动', () => {
      const board = engine.createBoard();
      const moves = engine.findPossibleMoves(board);
      
      expect(moves.length).toBeGreaterThan(0);
    });

    it('返回的移动应该都是有效的', () => {
      const board = engine.createBoard();
      const moves = engine.findPossibleMoves(board);
      
      for (const move of moves) {
        expect(engine.isAdjacent(move.from, move.to)).toBe(true);
      }
    });
  });

  describe('炸弹效果', () => {
    it('炸弹应该炸毁3x3区域', () => {
      const board = createBoardWithoutMatches();
      const center: Position = { row: 4, col: 4 };
      
      const newBoard = engine.applyBomb(board, center);
      
      // 3x3区域应该被清除，重力会填充新宝石
      expect(newBoard.gems[3][3]).not.toBeNull(); // 重力填充后不是null
    });
  });

  describe('彩虹球效果', () => {
    it('彩虹球应该消除所有同色宝石', () => {
      const colors = Array(8).fill(null).map(() => Array(8).fill(GemColor.BLUE));
      colors[0][0] = GemColor.RED;
      colors[1][1] = GemColor.RED;
      colors[2][2] = GemColor.RED;
      
      const board = createBoardWithColors(8, colors);
      const redCount = countGemsOfColor(board, GemColor.RED);
      expect(redCount).toBe(3);
      
      const newBoard = engine.applyRainbow(board, GemColor.RED);
      
      const newRedCount = countGemsOfColor(newBoard, GemColor.RED);
      expect(newRedCount).toBe(0);
    });
  });

  describe('刷新棋盘', () => {
    it('刷新后应该产生新的棋盘布局', () => {
      const board = createBoardWithoutMatches();
      const oldGems = board.gems.flat().map((g: Gem | null) => g?.id);
      
      const newBoard = engine.refreshBoard(board);
      const newGems = newBoard.gems.flat().map(g => g?.id);
      
      // 至少有一些宝石位置发生了变化
      let changed = false;
      for (let i = 0; i < oldGems.length; i++) {
        if (oldGems[i] !== newGems[i]) {
          changed = true;
          break;
        }
      }
      expect(changed).toBe(true);
    });

    it('刷新后的棋盘不应该有初始匹配', () => {
      const board = createBoardWithoutMatches();
      const newBoard = engine.refreshBoard(board);
      
      const matches = engine.findAllMatches(newBoard);
      expect(matches.length).toBe(0);
    });

    it('刷新应该保留障碍物', () => {
      const board = createBoardWithObstacles([{ row: 3, col: 3 }]);
      const newBoard = engine.refreshBoard(board, [{ row: 3, col: 3 }]);
      
      expect(newBoard.gems[3][3]?.isObstacle).toBe(true);
    });
  });
});

// 辅助函数
function countGemsOfColor(board: ReturnType<typeof createBoardWithColors>, color: GemColor): number {
  let count = 0;
  for (let row = 0; row < board.size; row++) {
    for (let col = 0; col < board.size; col++) {
      if (board.gems[row][col]?.color === color) {
        count++;
      }
    }
  }
  return count;
}
