/**
 * 游戏状态管理测试
 * 模拟游戏状态变化和转换
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ScreenType, GameState, Gem, Position } from '../../src/types';

// 模拟游戏状态管理器
class GameStateManager {
  private state: GameState;
  private listeners: ((state: GameState) => void)[] = [];

  constructor() {
    this.state = this.getInitialState();
  }

  private getInitialState(): GameState {
    return {
      currentScreen: ScreenType.MAIN_MENU,
      score: 0,
      moves: 0,
      timeLeft: 0,
      level: 1,
      combo: 0,
      isPlaying: false,
      coins: 100,
      selectedGems: [],
      matchedGems: [],
      items: {
        hammer: 3,
        bomb: 3,
        shuffle: 3,
        time: 3,
        hint: 5,
      },
    };
  }

  getState(): GameState {
    return { ...this.state };
  }

  subscribe(listener: (state: GameState) => void): void {
    this.listeners.push(listener);
  }

  private notify(): void {
    this.listeners.forEach(listener => listener(this.getState()));
  }

  startLevel(level: number, moves: number, timeLimit: number): void {
    this.state = {
      ...this.state,
      currentScreen: ScreenType.GAME,
      level,
      moves,
      timeLeft: timeLimit,
      score: 0,
      combo: 0,
      isPlaying: true,
      selectedGems: [],
      matchedGems: [],
    };
    this.notify();
  }

  endGame(victory: boolean): void {
    this.state = {
      ...this.state,
      currentScreen: victory ? ScreenType.VICTORY : ScreenType.GAME_OVER,
      isPlaying: false,
    };
    this.notify();
  }

  updateScore(points: number): void {
    this.state.score += points;
    this.notify();
  }

  useMove(): boolean {
    if (this.state.moves <= 0) return false;
    this.state.moves--;
    this.notify();
    return true;
  }

  updateTime(delta: number): void {
    this.state.timeLeft = Math.max(0, this.state.timeLeft + delta);
    this.notify();
  }

  incrementCombo(): void {
    this.state.combo++;
    this.notify();
  }

  resetCombo(): void {
    this.state.combo = 0;
    this.notify();
  }

  selectGem(gem: Gem): void {
    if (this.state.selectedGems.length < 2) {
      this.state.selectedGems.push(gem);
      this.notify();
    }
  }

  clearSelectedGems(): void {
    this.state.selectedGems = [];
    this.notify();
  }

  useItem(itemType: keyof GameState['items']): boolean {
    if (this.state.items[itemType] <= 0) return false;
    this.state.items[itemType]--;
    this.notify();
    return true;
  }

  addItem(itemType: keyof GameState['items'], count: number): void {
    this.state.items[itemType] += count;
    this.notify();
  }

  addCoins(amount: number): void {
    this.state.coins += amount;
    this.notify();
  }

  spendCoins(amount: number): boolean {
    if (this.state.coins < amount) return false;
    this.state.coins -= amount;
    this.notify();
    return true;
  }

  navigateTo(screen: ScreenType): void {
    this.state.currentScreen = screen;
    this.notify();
  }

  pause(): void {
    this.state.isPlaying = false;
    this.notify();
  }

  resume(): void {
    this.state.isPlaying = true;
    this.notify();
  }
}

describe('GameStateManager', () => {
  let manager: GameStateManager;

  beforeEach(() => {
    manager = new GameStateManager();
  });

  describe('Initial State', () => {
    it('should start at main menu', () => {
      expect(manager.getState().currentScreen).toBe(ScreenType.MAIN_MENU);
    });

    it('should have initial coins', () => {
      expect(manager.getState().coins).toBe(100);
    });

    it('should have initial items', () => {
      const items = manager.getState().items;
      expect(items.hammer).toBe(3);
      expect(items.bomb).toBe(3);
      expect(items.shuffle).toBe(3);
      expect(items.time).toBe(3);
      expect(items.hint).toBe(5);
    });

    it('should not be playing initially', () => {
      expect(manager.getState().isPlaying).toBe(false);
    });
  });

  describe('Level Management', () => {
    it('should start level with correct parameters', () => {
      manager.startLevel(5, 20, 120);
      const state = manager.getState();

      expect(state.currentScreen).toBe(ScreenType.GAME);
      expect(state.level).toBe(5);
      expect(state.moves).toBe(20);
      expect(state.timeLeft).toBe(120);
      expect(state.isPlaying).toBe(true);
    });

    it('should reset score when starting level', () => {
      manager.updateScore(1000);
      manager.startLevel(1, 20, 60);
      
      expect(manager.getState().score).toBe(0);
    });

    it('should reset combo when starting level', () => {
      manager.incrementCombo();
      manager.incrementCombo();
      manager.startLevel(1, 20, 60);
      
      expect(manager.getState().combo).toBe(0);
    });
  });

  describe('Score Management', () => {
    it('should update score', () => {
      manager.updateScore(100);
      expect(manager.getState().score).toBe(100);
    });

    it('should accumulate score', () => {
      manager.updateScore(100);
      manager.updateScore(50);
      manager.updateScore(25);
      expect(manager.getState().score).toBe(175);
    });
  });

  describe('Move Management', () => {
    beforeEach(() => {
      manager.startLevel(1, 10, 60);
    });

    it('should decrement moves', () => {
      manager.useMove();
      expect(manager.getState().moves).toBe(9);
    });

    it('should return true when move is available', () => {
      expect(manager.useMove()).toBe(true);
    });

    it('should return false when no moves left', () => {
      for (let i = 0; i < 10; i++) {
        manager.useMove();
      }
      expect(manager.useMove()).toBe(false);
    });

    it('should not go below zero', () => {
      for (let i = 0; i < 15; i++) {
        manager.useMove();
      }
      expect(manager.getState().moves).toBe(0);
    });
  });

  describe('Time Management', () => {
    beforeEach(() => {
      manager.startLevel(1, 20, 60);
    });

    it('should decrement time', () => {
      manager.updateTime(-5);
      expect(manager.getState().timeLeft).toBe(55);
    });

    it('should not go below zero', () => {
      manager.updateTime(-100);
      expect(manager.getState().timeLeft).toBe(0);
    });

    it('should allow adding time', () => {
      manager.updateTime(30);
      expect(manager.getState().timeLeft).toBe(90);
    });
  });

  describe('Combo Management', () => {
    it('should increment combo', () => {
      manager.incrementCombo();
      expect(manager.getState().combo).toBe(1);
    });

    it('should accumulate combo', () => {
      manager.incrementCombo();
      manager.incrementCombo();
      manager.incrementCombo();
      expect(manager.getState().combo).toBe(3);
    });

    it('should reset combo', () => {
      manager.incrementCombo();
      manager.incrementCombo();
      manager.resetCombo();
      expect(manager.getState().combo).toBe(0);
    });
  });

  describe('Gem Selection', () => {
    const mockGem: Gem = {
      row: 0,
      col: 0,
      color: 'red',
      type: 'normal',
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      isAnimating: false,
      scale: 1,
    };

    it('should select gem', () => {
      manager.selectGem(mockGem);
      expect(manager.getState().selectedGems).toHaveLength(1);
    });

    it('should select up to 2 gems', () => {
      const gem2 = { ...mockGem, row: 0, col: 1 };
      const gem3 = { ...mockGem, row: 0, col: 2 };
      
      manager.selectGem(mockGem);
      manager.selectGem(gem2);
      manager.selectGem(gem3);
      
      expect(manager.getState().selectedGems).toHaveLength(2);
    });

    it('should clear selected gems', () => {
      manager.selectGem(mockGem);
      manager.clearSelectedGems();
      expect(manager.getState().selectedGems).toHaveLength(0);
    });
  });

  describe('Item Management', () => {
    it('should use item', () => {
      const result = manager.useItem('bomb');
      expect(result).toBe(true);
      expect(manager.getState().items.bomb).toBe(2);
    });

    it('should fail when item count is zero', () => {
      manager.useItem('bomb');
      manager.useItem('bomb');
      manager.useItem('bomb');
      const result = manager.useItem('bomb');
      expect(result).toBe(false);
    });

    it('should add items', () => {
      manager.addItem('bomb', 5);
      expect(manager.getState().items.bomb).toBe(8);
    });
  });

  describe('Coin Management', () => {
    it('should add coins', () => {
      manager.addCoins(50);
      expect(manager.getState().coins).toBe(150);
    });

    it('should spend coins', () => {
      const result = manager.spendCoins(50);
      expect(result).toBe(true);
      expect(manager.getState().coins).toBe(50);
    });

    it('should fail when not enough coins', () => {
      const result = manager.spendCoins(200);
      expect(result).toBe(false);
      expect(manager.getState().coins).toBe(100);
    });
  });

  describe('Navigation', () => {
    it('should navigate to level select', () => {
      manager.navigateTo(ScreenType.LEVEL_SELECT);
      expect(manager.getState().currentScreen).toBe(ScreenType.LEVEL_SELECT);
    });

    it('should navigate to shop', () => {
      manager.navigateTo(ScreenType.SHOP);
      expect(manager.getState().currentScreen).toBe(ScreenType.SHOP);
    });

    it('should navigate to leaderboard', () => {
      manager.navigateTo(ScreenType.LEADERBOARD);
      expect(manager.getState().currentScreen).toBe(ScreenType.LEADERBOARD);
    });
  });

  describe('Pause/Resume', () => {
    beforeEach(() => {
      manager.startLevel(1, 20, 60);
    });

    it('should pause game', () => {
      manager.pause();
      expect(manager.getState().isPlaying).toBe(false);
    });

    it('should resume game', () => {
      manager.pause();
      manager.resume();
      expect(manager.getState().isPlaying).toBe(true);
    });
  });

  describe('End Game', () => {
    beforeEach(() => {
      manager.startLevel(1, 20, 60);
    });

    it('should end game with victory', () => {
      manager.endGame(true);
      const state = manager.getState();
      expect(state.currentScreen).toBe(ScreenType.VICTORY);
      expect(state.isPlaying).toBe(false);
    });

    it('should end game with defeat', () => {
      manager.endGame(false);
      const state = manager.getState();
      expect(state.currentScreen).toBe(ScreenType.GAME_OVER);
      expect(state.isPlaying).toBe(false);
    });
  });

  describe('State Subscriptions', () => {
    it('should notify subscribers on state change', () => {
      const listener = vi.fn();
      manager.subscribe(listener);
      manager.updateScore(100);
      expect(listener).toHaveBeenCalled();
    });

    it('should pass new state to subscribers', () => {
      const listener = vi.fn();
      manager.subscribe(listener);
      manager.updateScore(100);
      expect(listener).toHaveBeenCalledWith(expect.objectContaining({ score: 100 }));
    });

    it('should support multiple subscribers', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();
      manager.subscribe(listener1);
      manager.subscribe(listener2);
      manager.updateScore(100);
      expect(listener1).toHaveBeenCalled();
      expect(listener2).toHaveBeenCalled();
    });
  });

  describe('State Immutability', () => {
    it('should return a copy of state', () => {
      const state1 = manager.getState();
      manager.updateScore(100);
      const state2 = manager.getState();
      expect(state1.score).toBe(0);
      expect(state2.score).toBe(100);
    });

    it('should not allow direct state mutation', () => {
      const state = manager.getState();
      state.score = 1000;
      expect(manager.getState().score).toBe(0);
    });
  });
});
