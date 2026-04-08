/**
 * ScoreSystem 单元测试
 * 测试内容：
 * - 基础得分计算
 * - 连击和连锁反应奖励
 * - 关卡完成奖励
 * - 星级计算
 * - 玩家分数记录和查询
 * - 重复刷分机制
 */

import { ScoreSystem } from '../../src/score/ScoreSystem';
import { MatchResult, ItemType, Position } from '../../src/types';
import { createMockMatchResult, createPosition } from '../fixtures';

describe('ScoreSystem', () => {
  let scoreSystem: ScoreSystem;
  const testUserId = 'user-123';

  beforeEach(() => {
    scoreSystem = new ScoreSystem();
  });

  describe('基础得分计算', () => {
    it('三连基础分应该是30分', () => {
      const match = createMockMatchResult([
        createPosition(0, 0),
        createPosition(0, 1),
        createPosition(0, 2),
      ], 0);
      
      const score = scoreSystem.calculateMatchScore([match], 1, 1);
      expect(score).toBe(30); // 3 * 10
    });

    it('四连应该有额外奖励', () => {
      const match = createMockMatchResult([
        createPosition(0, 0),
        createPosition(0, 1),
        createPosition(0, 2),
        createPosition(0, 3),
      ], 0);
      
      const score = scoreSystem.calculateMatchScore([match], 1, 1);
      expect(score).toBe(60); // 4 * 10 + 20
    });

    it('五连应该有更高奖励', () => {
      const match = createMockMatchResult([
        createPosition(0, 0),
        createPosition(0, 1),
        createPosition(0, 2),
        createPosition(0, 3),
        createPosition(0, 4),
      ], 0);
      
      const score = scoreSystem.calculateMatchScore([match], 1, 1);
      expect(score).toBe(100); // 5 * 10 + 50
    });

    it('多个匹配得分应该累加', () => {
      const match1 = createMockMatchResult([
        createPosition(0, 0),
        createPosition(0, 1),
        createPosition(0, 2),
      ], 0);
      const match2 = createMockMatchResult([
        createPosition(1, 0),
        createPosition(1, 1),
        createPosition(1, 2),
      ], 1);
      
      const score = scoreSystem.calculateMatchScore([match1, match2], 1, 1);
      expect(score).toBe(60); // 30 + 30
    });
  });

  describe('连击倍数', () => {
    it('第一次移动应该有1.0倍率', () => {
      const match = createMockMatchResult([
        createPosition(0, 0),
        createPosition(0, 1),
        createPosition(0, 2),
      ], 0);
      
      const score = scoreSystem.calculateMatchScore([match], 1, 1);
      expect(score).toBe(30); // 30 * 1.0
    });

    it('第二次连击应该有1.5倍率', () => {
      const match = createMockMatchResult([
        createPosition(0, 0),
        createPosition(0, 1),
        createPosition(0, 2),
      ], 0);
      
      const score = scoreSystem.calculateMatchScore([match], 2, 1);
      expect(score).toBe(45); // 30 * 1.5
    });

    it('第三次连击应该有2.0倍率', () => {
      const match = createMockMatchResult([
        createPosition(0, 0),
        createPosition(0, 1),
        createPosition(0, 2),
      ], 0);
      
      const score = scoreSystem.calculateMatchScore([match], 3, 1);
      expect(score).toBe(60); // 30 * 2.0
    });
  });

  describe('连锁反应奖励', () => {
    it('单次匹配没有连锁奖励', () => {
      const match = createMockMatchResult([
        createPosition(0, 0),
        createPosition(0, 1),
        createPosition(0, 2),
      ], 0);
      
      const score = scoreSystem.calculateMatchScore([match], 1, 1);
      expect(score).toBe(30);
    });

    it('2次连锁应该有100分奖励', () => {
      const match = createMockMatchResult([
        createPosition(0, 0),
        createPosition(0, 1),
        createPosition(0, 2),
      ], 0);
      
      const score = scoreSystem.calculateMatchScore([match], 1, 2);
      expect(score).toBe(130); // 30 + 100
    });

    it('3次连锁应该有200分奖励', () => {
      const match = createMockMatchResult([
        createPosition(0, 0),
        createPosition(0, 1),
        createPosition(0, 2),
      ], 0);
      
      const score = scoreSystem.calculateMatchScore([match], 1, 3);
      expect(score).toBe(230); // 30 + 200
    });
  });

  describe('特殊宝石奖励', () => {
    it('包含特殊宝石的匹配应该有额外50分', () => {
      const match = createMockMatchResult([
        createPosition(0, 0),
        createPosition(0, 1),
        createPosition(0, 2),
      ], 0);
      match.isSpecial = true;
      
      const score = scoreSystem.calculateMatchScore([match], 1, 1);
      expect(score).toBe(80); // 30 + 50
    });
  });

  describe('关卡完成奖励', () => {
    it('基础通关奖励应该是500分', () => {
      const bonus = scoreSystem.calculateLevelCompleteBonus(
        0, 0, [], 20, undefined
      );
      expect(bonus).toBe(500);
    });

    it('剩余步数应该有额外奖励', () => {
      const bonus = scoreSystem.calculateLevelCompleteBonus(
        5, 0, [], 20, undefined
      );
      expect(bonus).toBe(750); // 500 + 5 * 50
    });

    it('剩余时间应该有额外奖励', () => {
      const bonus = scoreSystem.calculateLevelCompleteBonus(
        0, 60, [], 20, 120
      );
      expect(bonus).toBe(600); // 500 + (60/120)*200
    });

    it('无道具通关应该有完美奖励', () => {
      const bonus = scoreSystem.calculateLevelCompleteBonus(
        0, 0, [], 20, undefined
      );
      expect(bonus).toBe(500);
    });

    it('使用道具后不应该有完美奖励的额外计算', () => {
      const bonus = scoreSystem.calculateLevelCompleteBonus(
        0, 0, [ItemType.BOMB], 20, undefined
      );
      expect(bonus).toBe(500);
    });
  });

  describe('分数记录', () => {
    it('应该记录玩家关卡分数', () => {
      const result = scoreSystem.recordLevelScore(
        testUserId,
        1,
        1000, // matchScore
        500,  // bonusScore
        10,   // moves
        2,    // combo
        []    // itemsUsed
      );

      expect(result.score).toBe(1500);
      expect(result.totalScore).toBe(1500);
      expect(result.delta).toBe(1500);
    });

    it('重复游戏应该只记录差值', () => {
      // 第一次游戏
      scoreSystem.recordLevelScore(testUserId, 1, 1000, 500, 10, 2, []);
      
      // 第二次游戏得分更高
      const result = scoreSystem.recordLevelScore(testUserId, 1, 1500, 500, 10, 2, []);
      
      expect(result.score).toBe(2000);
      expect(result.delta).toBe(500); // 只增加差值
      expect(result.totalScore).toBe(2000);
    });

    it('得分更低时不应该减少分数', () => {
      // 第一次游戏
      scoreSystem.recordLevelScore(testUserId, 1, 2000, 500, 10, 2, []);
      
      // 第二次游戏得分更低
      const result = scoreSystem.recordLevelScore(testUserId, 1, 500, 500, 10, 2, []);
      
      expect(result.delta).toBe(0);
      expect(result.totalScore).toBe(2500); // 保持不变
    });
  });

  describe('分数查询', () => {
    beforeEach(() => {
      // 设置一些测试数据
      scoreSystem.recordLevelScore('user-1', 1, 1000, 500, 10, 2, []);
      scoreSystem.recordLevelScore('user-1', 2, 2000, 500, 10, 2, []);
      scoreSystem.recordLevelScore('user-1', 3, 1500, 500, 10, 2, []);
      
      scoreSystem.recordLevelScore('user-2', 1, 3000, 500, 10, 2, []);
      scoreSystem.recordLevelScore('user-2', 2, 1000, 500, 10, 2, []);
    });

    it('应该获取玩家总积分', () => {
      expect(scoreSystem.getPlayerTotalScore('user-1')).toBe(6000);
      expect(scoreSystem.getPlayerTotalScore('user-2')).toBe(5000);
    });

    it('应该获取玩家某关累计得分', () => {
      expect(scoreSystem.getPlayerLevelScore('user-1', 1)).toBe(1500);
      expect(scoreSystem.getPlayerLevelScore('user-1', 2)).toBe(2500);
    });

    it('应该获取玩家某关最佳单次得分', () => {
      expect(scoreSystem.getPlayerLevelBestScore('user-1', 1)).toBe(1500);
    });

    it('应该获取玩家所有关卡得分', () => {
      const scores = scoreSystem.getPlayerAllLevelScores('user-1');
      expect(scores).toHaveLength(3);
      expect(scores[0].levelId).toBe(1);
      expect(scores[1].levelId).toBe(2);
      expect(scores[2].levelId).toBe(3);
    });

    it('不存在的玩家应该返回0分', () => {
      expect(scoreSystem.getPlayerTotalScore('non-existent')).toBe(0);
      expect(scoreSystem.getPlayerLevelScore('non-existent', 1)).toBe(0);
    });
  });

  describe('星级计算', () => {
    it('未达到目标分数应该返回0星', () => {
      expect(scoreSystem.calculateStars(500, 1000)).toBe(0);
      expect(scoreSystem.calculateStars(999, 1000)).toBe(0);
    });

    it('达到目标分数应该返回1星', () => {
      expect(scoreSystem.calculateStars(1000, 1000)).toBe(1);
      expect(scoreSystem.calculateStars(1499, 1000)).toBe(1);
    });

    it('达到1.8倍目标应该返回2星', () => {
      expect(scoreSystem.calculateStars(1800, 1000)).toBe(2);
      expect(scoreSystem.calculateStars(2499, 1000)).toBe(2);
    });

    it('达到2.5倍目标应该返回3星', () => {
      expect(scoreSystem.calculateStars(2500, 1000)).toBe(3);
      expect(scoreSystem.calculateStars(5000, 1000)).toBe(3);
    });
  });

  describe('数据导入导出', () => {
    it('应该正确导出玩家数据', () => {
      scoreSystem.recordLevelScore(testUserId, 1, 1000, 500, 10, 2, []);
      scoreSystem.recordLevelScore(testUserId, 2, 2000, 500, 10, 2, []);
      
      const data = scoreSystem.exportPlayerData(testUserId);
      
      expect(data.totalScore).toBe(4500);
      expect(data.levelScores['1']).toBe(1500);
      expect(data.levelScores['2']).toBe(3000);
      expect(data.levelBestScores['1']).toBe(1500);
      expect(data.levelBestScores['2']).toBe(2500);
    });

    it('应该正确导入玩家数据', () => {
      const data = {
        totalScore: 5000,
        levelScores: { '1': 2000, '2': 3000 },
        levelBestScores: { '1': 2000, '2': 3000 },
      };
      
      scoreSystem.importPlayerData(testUserId, data);
      
      expect(scoreSystem.getPlayerTotalScore(testUserId)).toBe(5000);
      expect(scoreSystem.getPlayerLevelScore(testUserId, 1)).toBe(2000);
    });
  });

  describe('分数重置', () => {
    beforeEach(() => {
      scoreSystem.recordLevelScore(testUserId, 1, 1000, 500, 10, 2, []);
      scoreSystem.recordLevelScore(testUserId, 2, 2000, 500, 10, 2, []);
    });

    it('应该重置玩家某关数据', () => {
      scoreSystem.resetLevelScore(testUserId, 1);
      
      expect(scoreSystem.getPlayerLevelScore(testUserId, 1)).toBe(0);
      expect(scoreSystem.getPlayerLevelScore(testUserId, 2)).toBe(2500); // 保持不变
    });

    it('重置关卡应该更新总积分', () => {
      const before = scoreSystem.getPlayerTotalScore(testUserId);
      scoreSystem.resetLevelScore(testUserId, 1);
      const after = scoreSystem.getPlayerTotalScore(testUserId);
      
      expect(after).toBe(before - 1500);
    });

    it('应该重置玩家所有数据', () => {
      scoreSystem.resetAllScores(testUserId);
      
      expect(scoreSystem.getPlayerTotalScore(testUserId)).toBe(0);
      expect(scoreSystem.getPlayerAllLevelScores(testUserId)).toHaveLength(0);
    });
  });

  describe('排行榜数据', () => {
    beforeEach(() => {
      scoreSystem.recordLevelScore('user-1', 1, 1000, 0, 10, 1, []);
      scoreSystem.recordLevelScore('user-2', 1, 2000, 0, 10, 1, []);
      scoreSystem.recordLevelScore('user-3', 1, 1500, 0, 10, 1, []);
    });

    it('应该获取关卡排行榜数据', () => {
      const leaderboard = scoreSystem.getLevelLeaderboardData(1);
      
      expect(leaderboard).toHaveLength(3);
      expect(leaderboard[0].userId).toBe('user-2'); // 最高分
      expect(leaderboard[1].userId).toBe('user-3');
      expect(leaderboard[2].userId).toBe('user-1');
    });

    it('排行榜应该按分数降序排列', () => {
      const leaderboard = scoreSystem.getLevelLeaderboardData(1);
      
      expect(leaderboard[0].score).toBeGreaterThanOrEqual(leaderboard[1].score);
      expect(leaderboard[1].score).toBeGreaterThanOrEqual(leaderboard[2].score);
    });
  });

  describe('排名百分比', () => {
    beforeEach(() => {
      // 创建5个玩家，分数不同
      for (let i = 1; i <= 5; i++) {
        scoreSystem.recordLevelScore(`user-${i}`, 1, i * 1000, 0, 10, 1, []);
      }
    });

    it('应该计算正确的排名百分比', () => {
      // user-5 是第一名，应该在前20%
      const percentile = scoreSystem.getPlayerRankPercentile('user-5', 
        ['user-1', 'user-2', 'user-3', 'user-4', 'user-5']);
      expect(percentile).toBe(0);
    });
  });

  describe('得分记录查询', () => {
    beforeEach(() => {
      for (let i = 0; i < 5; i++) {
        scoreSystem.recordLevelScore(testUserId, 1, 1000 + i * 100, 0, 10, 1, []);
      }
    });

    it('应该获取玩家得分记录', () => {
      const records = scoreSystem.getPlayerRecords(testUserId);
      expect(records.length).toBeGreaterThan(0);
    });

    it('应该限制返回的记录数量', () => {
      const records = scoreSystem.getPlayerRecords(testUserId, 3);
      expect(records.length).toBeLessThanOrEqual(3);
    });

    it('记录应该按时间倒序排列', () => {
      const records = scoreSystem.getPlayerRecords(testUserId);
      for (let i = 1; i < records.length; i++) {
        expect(records[i - 1].timestamp.getTime()).toBeGreaterThanOrEqual(
          records[i].timestamp.getTime()
        );
      }
    });
  });
});
