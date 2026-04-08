/**
 * LevelSystem 单元测试
 * 测试内容：
 * - 关卡配置生成
 * - 难度曲线算法
 * - 玩家进度管理
 * - 关卡解锁机制
 * - 星级计算
 */

import { LevelSystem } from '../../src/levels/LevelSystem';
import { Position } from '../../src/types';

describe('LevelSystem', () => {
  let levelSystem: LevelSystem;
  const testUserId = 'user-123';

  beforeEach(() => {
    levelSystem = new LevelSystem();
  });

  describe('关卡生成', () => {
    it('应该生成99个关卡', () => {
      const levels = levelSystem.getAllLevels();
      expect(levels.length).toBe(99);
    });

    it('关卡ID应该从1到99', () => {
      const levels = levelSystem.getAllLevels();
      for (let i = 0; i < 99; i++) {
        expect(levels[i].levelId).toBe(i + 1);
      }
    });

    it('每个关卡应该都有配置', () => {
      for (let i = 1; i <= 99; i++) {
        const config = levelSystem.getLevelConfig(i);
        expect(config).not.toBeNull();
        expect(config!.levelId).toBe(i);
      }
    });

    it('所有关卡都应该有正的目标分数', () => {
      const levels = levelSystem.getAllLevels();
      for (const level of levels) {
        expect(level.targetScore).toBeGreaterThan(0);
      }
    });

    it('所有关卡都应该有正的最大步数', () => {
      const levels = levelSystem.getAllLevels();
      for (const level of levels) {
        expect(level.maxMoves).toBeGreaterThan(0);
      }
    });
  });

  describe('难度曲线', () => {
    it('目标分数应该随关卡增加而增加', () => {
      const level1 = levelSystem.getLevelConfig(1)!;
      const level10 = levelSystem.getLevelConfig(10)!;
      const level50 = levelSystem.getLevelConfig(50)!;
      
      expect(level10.targetScore).toBeGreaterThan(level1.targetScore);
      expect(level50.targetScore).toBeGreaterThan(level10.targetScore);
    });

    it('最大步数应该随关卡增加而减少', () => {
      const level1 = levelSystem.getLevelConfig(1)!;
      const level10 = levelSystem.getLevelConfig(10)!;
      
      expect(level10.maxMoves).toBeLessThanOrEqual(level1.maxMoves);
    });

    it('难度不应该超过10', () => {
      const level99 = levelSystem.getLevelConfig(99)!;
      expect(level99.difficulty).toBeLessThanOrEqual(10);
    });

    it('难度应该随关卡增加', () => {
      const level1 = levelSystem.getLevelConfig(1)!;
      const level10 = levelSystem.getLevelConfig(10)!;
      const level50 = levelSystem.getLevelConfig(50)!;
      
      expect(level10.difficulty).toBeGreaterThan(level1.difficulty);
      expect(level50.difficulty).toBeGreaterThanOrEqual(level10.difficulty);
    });
  });

  describe('障碍物生成', () => {
    it('前4关不应该有障碍物', () => {
      for (let i = 1; i <= 4; i++) {
        const config = levelSystem.getLevelConfig(i)!;
        expect(config.obstacles).toBeUndefined();
      }
    });

    it('从第5关开始应该有障碍物', () => {
      const config = levelSystem.getLevelConfig(5)!;
      expect(config.obstacles).toBeDefined();
      expect(config.obstacles!.length).toBeGreaterThan(0);
    });

    it('障碍物数量应该随关卡增加', () => {
      const level5 = levelSystem.getLevelConfig(5)!;
      const level10 = levelSystem.getLevelConfig(10)!;
      
      expect(level10.obstacles!.length).toBeGreaterThanOrEqual(level5.obstacles!.length);
    });

    it('障碍物位置应该在棋盘范围内', () => {
      const level50 = levelSystem.getLevelConfig(50)!;
      const obstacles = level50.obstacles!;
      
      for (const pos of obstacles) {
        expect(pos.row).toBeGreaterThanOrEqual(0);
        expect(pos.row).toBeLessThan(8);
        expect(pos.col).toBeGreaterThanOrEqual(0);
        expect(pos.col).toBeLessThan(8);
      }
    });

    it('障碍物位置不应该重复', () => {
      const level50 = levelSystem.getLevelConfig(50)!;
      const obstacles = level50.obstacles!;
      const uniquePositions = new Set(obstacles.map(p => `${p.row},${p.col}`));
      
      expect(uniquePositions.size).toBe(obstacles.length);
    });
  });

  describe('时间限制', () => {
    it('前19关不应该有时间限制', () => {
      for (let i = 1; i <= 19; i++) {
        const config = levelSystem.getLevelConfig(i)!;
        expect(config.timeLimit).toBeUndefined();
      }
    });

    it('从第20关开始应该有时间限制', () => {
      const config = levelSystem.getLevelConfig(20)!;
      expect(config.timeLimit).toBeDefined();
      expect(config.timeLimit).toBeGreaterThan(0);
    });

    it('时间限制应该随关卡增加而减少', () => {
      const level20 = levelSystem.getLevelConfig(20)!;
      const level50 = levelSystem.getLevelConfig(50)!;
      
      expect(level50.timeLimit!).toBeLessThanOrEqual(level20.timeLimit!);
    });

    it('时间限制不应该低于60秒', () => {
      const level99 = levelSystem.getLevelConfig(99)!;
      expect(level99.timeLimit!).toBeGreaterThanOrEqual(60);
    });
  });

  describe('特殊宝石', () => {
    it('前9关不应该有特殊宝石', () => {
      for (let i = 1; i <= 9; i++) {
        const config = levelSystem.getLevelConfig(i)!;
        expect(config.specialGems).toBe(false);
      }
    });

    it('从第10关开始应该有特殊宝石', () => {
      const config = levelSystem.getLevelConfig(10)!;
      expect(config.specialGems).toBe(true);
    });
  });

  describe('玩家进度初始化', () => {
    it('新玩家第一关应该解锁', () => {
      levelSystem.initPlayerProgress(testUserId);
      const progress = levelSystem.getPlayerLevelProgress(testUserId, 1);
      
      expect(progress).not.toBeNull();
      expect(progress!.unlocked).toBe(true);
    });

    it('新玩家其他关卡应该锁定', () => {
      levelSystem.initPlayerProgress(testUserId);
      const progress = levelSystem.getPlayerLevelProgress(testUserId, 2);
      
      expect(progress).not.toBeNull();
      expect(progress!.unlocked).toBe(false);
    });

    it('初始化后所有99关都应该有进度记录', () => {
      levelSystem.initPlayerProgress(testUserId);
      const allProgress = levelSystem.getPlayerAllProgress(testUserId);
      
      expect(allProgress.length).toBe(99);
    });
  });

  describe('关卡解锁', () => {
    beforeEach(() => {
      levelSystem.initPlayerProgress(testUserId);
    });

    it('完成关卡应该解锁下一关', () => {
      const unlocked = levelSystem.completeLevel(testUserId, 1, 1500, 3);
      
      expect(unlocked).toContain(2);
      expect(levelSystem.isLevelUnlocked(testUserId, 2)).toBe(true);
    });

    it('完成最后一关不应该解锁新关卡', () => {
      // 先解锁第99关
      levelSystem['playerProgress'].get(testUserId)!.get(99)!.unlocked = true;
      
      const unlocked = levelSystem.completeLevel(testUserId, 99, 1500, 3);
      
      expect(unlocked.length).toBe(0);
    });

    it('根据星级应该解锁额外关卡', () => {
      // 完成第1关获得3星
      levelSystem.completeLevel(testUserId, 1, 3000, 3);
      
      // 应该有更多关卡被解锁
      const progress = levelSystem.getPlayerAllProgress(testUserId);
      const unlockedCount = progress.filter(p => p.unlocked).length;
      
      expect(unlockedCount).toBeGreaterThan(2);
    });
  });

  describe('星级计算', () => {
    it('低于目标分数应该返回0星', () => {
      const config = levelSystem.getLevelConfig(1)!;
      const stars = levelSystem.calculateStars(1, config.targetScore * 0.5);
      
      expect(stars).toBe(0);
    });

    it('达到目标分数应该返回1星', () => {
      const config = levelSystem.getLevelConfig(1)!;
      const stars = levelSystem.calculateStars(1, config.targetScore);
      
      expect(stars).toBe(1);
    });

    it('达到1.5倍目标应该返回2星', () => {
      const config = levelSystem.getLevelConfig(1)!;
      const stars = levelSystem.calculateStars(1, config.targetScore * 1.5);
      
      expect(stars).toBe(2);
    });

    it('达到2倍目标应该返回3星', () => {
      const config = levelSystem.getLevelConfig(1)!;
      const stars = levelSystem.calculateStars(1, config.targetScore * 2);
      
      expect(stars).toBe(3);
    });
  });

  describe('总星级计算', () => {
    beforeEach(() => {
      levelSystem.initPlayerProgress(testUserId);
    });

    it('新玩家应该有0颗星', () => {
      const totalStars = levelSystem.getPlayerTotalStars(testUserId);
      expect(totalStars).toBe(0);
    });

    it('完成关卡后应该有相应的星级', () => {
      levelSystem.completeLevel(testUserId, 1, 1500, 2);
      
      const totalStars = levelSystem.getPlayerTotalStars(testUserId);
      expect(totalStars).toBe(2);
    });

    it('多关卡星级应该累加', () => {
      levelSystem.completeLevel(testUserId, 1, 1500, 2);
      levelSystem.completeLevel(testUserId, 2, 1500, 3);
      
      const totalStars = levelSystem.getPlayerTotalStars(testUserId);
      expect(totalStars).toBe(5);
    });
  });

  describe('解锁关卡查询', () => {
    beforeEach(() => {
      levelSystem.initPlayerProgress(testUserId);
    });

    it('应该获取正确的解锁关卡数', () => {
      expect(levelSystem.getUnlockedLevelCount(testUserId)).toBe(1);
      
      levelSystem.completeLevel(testUserId, 1, 1500, 3);
      expect(levelSystem.getUnlockedLevelCount(testUserId)).toBeGreaterThan(1);
    });

    it('跳关应该解锁指定关卡', () => {
      const result = levelSystem.unlockLevel(testUserId, 50);
      
      expect(result).toBe(true);
      expect(levelSystem.isLevelUnlocked(testUserId, 50)).toBe(true);
    });

    it('跳关无效的关卡ID应该失败', () => {
      expect(levelSystem.unlockLevel(testUserId, 0)).toBe(false);
      expect(levelSystem.unlockLevel(testUserId, 100)).toBe(false);
      expect(levelSystem.unlockLevel(testUserId, -1)).toBe(false);
    });
  });

  describe('最高通关关卡', () => {
    beforeEach(() => {
      levelSystem.initPlayerProgress(testUserId);
    });

    it('新玩家最高通关应该是0', () => {
      expect(levelSystem.getPlayerMaxCompletedLevel(testUserId)).toBe(0);
    });

    it('完成关卡后应该正确记录', () => {
      levelSystem.completeLevel(testUserId, 5, 1500, 3);
      
      expect(levelSystem.getPlayerMaxCompletedLevel(testUserId)).toBe(5);
    });

    it('多次完成应该记录最高关卡', () => {
      levelSystem.completeLevel(testUserId, 3, 1500, 3);
      levelSystem.completeLevel(testUserId, 5, 1500, 3);
      levelSystem.completeLevel(testUserId, 2, 1500, 3);
      
      expect(levelSystem.getPlayerMaxCompletedLevel(testUserId)).toBe(5);
    });
  });

  describe('难度参数', () => {
    it('应该返回难度参数', () => {
      const params = levelSystem.getDifficultyParams(1);
      
      expect(params.targetScoreBase).toBeDefined();
      expect(params.targetScoreMultiplier).toBeDefined();
      expect(params.maxMovesBase).toBeDefined();
      expect(params.obstacleChance).toBeDefined();
      expect(params.specialGemChance).toBeDefined();
    });

    it('高关卡的障碍物概率应该更高', () => {
      const params1 = levelSystem.getDifficultyParams(1);
      const params50 = levelSystem.getDifficultyParams(50);
      
      expect(params50.obstacleChance).toBeGreaterThan(params1.obstacleChance);
    });
  });

  describe('难度曲线数据', () => {
    it('应该返回所有关卡的难度曲线数据', () => {
      const curve = levelSystem.getDifficultyCurve();
      
      expect(curve.length).toBe(99);
      expect(curve[0].levelId).toBe(1);
      expect(curve[98].levelId).toBe(99);
    });

    it('难度曲线数据应该包含难度和目标分数', () => {
      const curve = levelSystem.getDifficultyCurve();
      
      for (const point of curve) {
        expect(point.difficulty).toBeDefined();
        expect(point.targetScore).toBeDefined();
      }
    });
  });

  describe('关卡锁定检查', () => {
    beforeEach(() => {
      levelSystem.initPlayerProgress(testUserId);
    });

    it('已解锁关卡应该返回true', () => {
      expect(levelSystem.isLevelUnlocked(testUserId, 1)).toBe(true);
    });

    it('未解锁关卡应该返回false', () => {
      expect(levelSystem.isLevelUnlocked(testUserId, 50)).toBe(false);
    });

    it('不存在玩家应该返回false', () => {
      expect(levelSystem.isLevelUnlocked('non-existent', 1)).toBe(false);
    });
  });
});
