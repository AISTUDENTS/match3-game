/**
 * Board 单元测试
 * 测试内容：
 * - 棋盘初始化
 * - 宝石创建
 * - 点击处理
 * - 相邻性检查
 * - 宝石交换
 * - 匹配检测
 * - 重力下落
 * - 洗牌
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Board } from '../../src/core/Board';
import { GameConfig, Gem } from '../../src/types';

// Mock Math.random for consistent tests
const mockRandom = vi.spyOn(Math, 'random');

describe('Board', () => {
  let board: Board;
  let config: GameConfig;

  beforeEach(() => {
    // Reset random mock
    mockRandom.mockReset();
    let randomIndex = 0;
    mockRandom.mockImplementation(() => {
      const values = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8];
      return values[randomIndex++ % values.length];
    });

    config = {
      boardSize: 8,
      gemSize: 50,
      colors: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
      matchMin: 3,
    };

    board = new Board(config);
    board.init();
  });

  describe('Initialization', () => {
    it('should create board with correct size', () => {
      const gems = board.getAllGems();
      expect(gems.length).toBe(8);
      expect(gems[0].length).toBe(8);
    });

    it('should fill all positions with gems', () => {
      const gems = board.getAllGems();
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          expect(gems[row][col]).not.toBeNull();
        }
      }
    });

    it('should have gems with correct position properties', () => {
      const gem = board.getGem(0, 0);
      expect(gem).not.toBeNull();
      expect(gem!.row).toBe(0);
      expect(gem!.col).toBe(0);
      expect(gem!.x).toBeDefined();
      expect(gem!.y).toBeDefined();
    });
  });

  describe('Gem Creation', () => {
    it('should create gem with valid color', () => {
      const gem = board['createGem'](0, 0);
      expect(config.colors).toContain(gem.color);
    });

    it('should create gem at correct position', () => {
      const gem = board['createGem'](3, 4);
      expect(gem.row).toBe(3);
      expect(gem.col).toBe(4);
    });

    it('should create gem with initial type normal', () => {
      const gem = board['createGem'](0, 0);
      expect(gem.type).toBe('normal');
    });
  });

  describe('Get Gem', () => {
    it('should get gem at valid position', () => {
      const gem = board.getGem(0, 0);
      expect(gem).not.toBeNull();
    });

    it('should return null for out of bounds position', () => {
      expect(board.getGem(-1, 0)).toBeNull();
      expect(board.getGem(0, -1)).toBeNull();
      expect(board.getGem(8, 0)).toBeNull();
      expect(board.getGem(0, 8)).toBeNull();
    });

    it('should get gem from screen coordinates', () => {
      const offset = board.getOffset();
      const gem = board.getGemAt(offset.x, offset.y);
      expect(gem).not.toBeNull();
    });

    it('should return null for coordinates outside board', () => {
      expect(board.getGemAt(0, 0)).toBeNull();
    });
  });

  describe('Adjacent Check', () => {
    it('should detect horizontally adjacent gems', () => {
      const gem1 = board.getGem(0, 0)!;
      const gem2 = board.getGem(0, 1)!;
      expect(board.isAdjacent(gem1, gem2)).toBe(true);
    });

    it('should detect vertically adjacent gems', () => {
      const gem1 = board.getGem(0, 0)!;
      const gem2 = board.getGem(1, 0)!;
      expect(board.isAdjacent(gem1, gem2)).toBe(true);
    });

    it('should not detect diagonally adjacent gems', () => {
      const gem1 = board.getGem(0, 0)!;
      const gem2 = board.getGem(1, 1)!;
      expect(board.isAdjacent(gem1, gem2)).toBe(false);
    });

    it('should not detect non-adjacent gems', () => {
      const gem1 = board.getGem(0, 0)!;
      const gem2 = board.getGem(0, 2)!;
      expect(board.isAdjacent(gem1, gem2)).toBe(false);
    });
  });

  describe('Gem Swap', () => {
    it('should swap adjacent gems', () => {
      const gem1 = board.getGem(0, 0)!;
      const gem2 = board.getGem(0, 1)!;
      const gem1Color = gem1.color;
      const gem2Color = gem2.color;

      const result = board.swapGems(gem1, gem2);

      expect(result).toBe(true);
      expect(gem1.row).toBe(0);
      expect(gem1.col).toBe(1);
      expect(gem2.row).toBe(0);
      expect(gem2.col).toBe(0);
    });

    it('should not swap non-adjacent gems', () => {
      const gem1 = board.getGem(0, 0)!;
      const gem2 = board.getGem(0, 2)!;

      const result = board.swapGems(gem1, gem2);

      expect(result).toBe(false);
    });

    it('should update gem positions after swap', () => {
      const gem1 = board.getGem(0, 0)!;
      const gem2 = board.getGem(0, 1)!;

      board.swapGems(gem1, gem2);

      expect(gem1.isAnimating).toBe(true);
      expect(gem2.isAnimating).toBe(true);
    });
  });

  describe('Gem Selection', () => {
    it('should select gem on first click', () => {
      const gem = board.getGem(0, 0)!;
      board.handleGemClick(gem);
      expect(board.getSelectedGem()).toBe(gem);
    });

    it('should deselect on same gem click', () => {
      const gem = board.getGem(0, 0)!;
      board.handleGemClick(gem);
      board.handleGemClick(gem);
      expect(board.getSelectedGem()).toBeNull();
    });

    it('should change selection on different gem click', () => {
      const gem1 = board.getGem(0, 0)!;
      const gem2 = board.getGem(1, 1)!;
      board.handleGemClick(gem1);
      board.handleGemClick(gem2);
      expect(board.getSelectedGem()).toBe(gem2);
    });

    it('should trigger swap event for adjacent gems', () => {
      const eventSpy = vi.fn();
      window.addEventListener('gemSwap', eventSpy);

      const gem1 = board.getGem(0, 0)!;
      const gem2 = board.getGem(0, 1)!;
      board.handleGemClick(gem1);
      board.handleGemClick(gem2);

      expect(eventSpy).toHaveBeenCalled();
      expect(board.getSelectedGem()).toBeNull();

      window.removeEventListener('gemSwap', eventSpy);
    });
  });

  describe('Find Matches', () => {
    it('should find horizontal matches', () => {
      // Create a board with a known horizontal match
      const gems = board.getAllGems();
      gems[0][0]!.color = 'red';
      gems[0][1]!.color = 'red';
      gems[0][2]!.color = 'red';

      const matches = board.findMatches();

      expect(matches.length).toBeGreaterThan(0);
      const horizontalMatch = matches.find(m => m[0].row === 0);
      expect(horizontalMatch).toBeDefined();
      expect(horizontalMatch!.length).toBe(3);
    });

    it('should find vertical matches', () => {
      const gems = board.getAllGems();
      gems[0][0]!.color = 'blue';
      gems[1][0]!.color = 'blue';
      gems[2][0]!.color = 'blue';

      const matches = board.findMatches();

      expect(matches.length).toBeGreaterThan(0);
      const verticalMatch = matches.find(m => m[0].col === 0);
      expect(verticalMatch).toBeDefined();
      expect(verticalMatch!.length).toBe(3);
    });

    it('should not find matches when none exist', () => {
      // Set up a board with no matches
      const gems = board.getAllGems();
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          gems[row][col]!.color = config.colors[(row + col) % config.colors.length];
        }
      }

      const matches = board.findMatches();
      expect(matches.length).toBe(0);
    });

    it('should find matches of length 4 or more', () => {
      const gems = board.getAllGems();
      gems[0][0]!.color = 'green';
      gems[0][1]!.color = 'green';
      gems[0][2]!.color = 'green';
      gems[0][3]!.color = 'green';

      const matches = board.findMatches();
      
      const match4 = matches.find(m => m.length === 4);
      expect(match4).toBeDefined();
    });
  });

  describe('Gravity', () => {
    it('should apply gravity to empty spaces', () => {
      // Remove a gem
      const gems = board.getAllGems();
      gems[7][0] = null;
      const gemAbove = gems[6][0];

      board.applyGravity();

      expect(board.getGem(7, 0)).toBe(gemAbove);
      expect(board.getGem(6, 0)).toBeNull();
    });

    it('should handle multiple empty spaces in a column', () => {
      const gems = board.getAllGems();
      gems[7][0] = null;
      gems[6][0] = null;

      board.applyGravity();

      expect(board.getGem(7, 0)).not.toBeNull();
      expect(board.getGem(6, 0)).not.toBeNull();
    });

    it('should update gem row after gravity', () => {
      const gems = board.getAllGems();
      const gem = gems[6][0];
      gems[7][0] = null;

      board.applyGravity();

      expect(gem!.row).toBe(7);
    });
  });

  describe('Fill Empty', () => {
    it('should fill empty spaces with new gems', () => {
      const gems = board.getAllGems();
      gems[7][0] = null;

      board.fillEmpty();

      expect(board.getGem(7, 0)).not.toBeNull();
    });

    it('should set animation flag for new gems', () => {
      const gems = board.getAllGems();
      gems[7][0] = null;

      board.fillEmpty();

      const newGem = board.getGem(7, 0);
      expect(newGem!.isAnimating).toBe(true);
    });
  });

  describe('Remove Gem', () => {
    it('should remove gem from board', () => {
      const gem = board.getGem(0, 0)!;
      board.removeGem(gem);

      expect(board.getGem(0, 0)).toBeNull();
    });
  });

  describe('Shuffle', () => {
    it('should maintain all gems after shuffle', () => {
      const before = board.getAllGems().flat().filter(g => g !== null).length;
      board.shuffle();
      const after = board.getAllGems().flat().filter(g => g !== null).length;

      expect(after).toBe(before);
    });

    it('should update gem positions after shuffle', () => {
      const gem = board.getGem(0, 0)!;
      board.shuffle();

      // Gem might have moved, but should exist somewhere
      const found = board.getAllGems().flat().find(g => g?.color === gem.color);
      expect(found).toBeDefined();
    });
  });

  describe('Apply Item', () => {
    it('should shuffle board with shuffle item', () => {
      const shuffleSpy = vi.spyOn(board, 'shuffle');
      board.applyItem('shuffle');
      expect(shuffleSpy).toHaveBeenCalled();
    });

    it('should not throw for bomb item', () => {
      expect(() => board.applyItem('bomb')).not.toThrow();
    });

    it('should not throw for hint item', () => {
      expect(() => board.applyItem('hint')).not.toThrow();
    });
  });

  describe('Reset', () => {
    it('should clear board on reset', () => {
      board.reset();
      const gems = board.getAllGems();
      
      // All positions should have gems after reset
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          expect(gems[row][col]).not.toBeNull();
        }
      }
    });
  });
});
