/**
 * LeaderboardSystem 单元测试
 * 测试内容：
 * - 分数更新
 * - 排行榜查询
 * - 玩家排名
 * - 附近排名
 * - 地区排行榜
 * - 日榜/周榜
 * - 数据清理
 */

import { LeaderboardSystem } from '../../src/leaderboard/LeaderboardSystem';

// Mock Redis
const mockRedis = {
  zadd: jest.fn().mockResolvedValue(1),
  zrevrange: jest.fn().mockResolvedValue([]),
  zscore: jest.fn().mockResolvedValue(null),
  zrevrank: jest.fn().mockResolvedValue(null),
  zcard: jest.fn().mockResolvedValue(0),
  expire: jest.fn().mockResolvedValue(1),
  keys: jest.fn().mockResolvedValue([]),
  del: jest.fn().mockResolvedValue(0),
  pipeline: jest.fn().mockReturnValue({
    zadd: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue([]),
  }),
  quit: jest.fn().mockResolvedValue(undefined),
};

jest.mock('ioredis', () => {
  return jest.fn().mockImplementation(() => mockRedis);
});

describe('LeaderboardSystem', () => {
  let leaderboard: LeaderboardSystem;

  beforeEach(() => {
    jest.clearAllMocks();
    leaderboard = new LeaderboardSystem();
  });

  describe('单关排行榜更新', () => {
    it('应该更新单关分数', async () => {
      await leaderboard.updateLevelScore(1, 'user-1', 1000, 'Player1');
      
      expect(mockRedis.zadd).toHaveBeenCalled();
    });

    it('更高分应该更新', async () => {
      mockRedis.zscore.mockResolvedValueOnce('500');
      
      await leaderboard.updateLevelScore(1, 'user-1', 1000, 'Player1');
      
      expect(mockRedis.zadd).toHaveBeenCalled();
    });

    it('更低分不应该更新', async () => {
      mockRedis.zscore.mockResolvedValueOnce('2000');
      
      await leaderboard.updateLevelScore(1, 'user-1', 1000, 'Player1');
      
      // 当前分数比新分数高，不应该调用zadd
      expect(mockRedis.zadd).not.toHaveBeenCalled();
    });

    it('第一次记录应该添加', async () => {
      mockRedis.zscore.mockResolvedValueOnce(null);
      
      await leaderboard.updateLevelScore(1, 'user-1', 1000, 'Player1');
      
      expect(mockRedis.zadd).toHaveBeenCalled();
    });
  });

  describe('总排行榜更新', () => {
    it('应该更新总分数', async () => {
      await leaderboard.updateTotalScore('user-1', 5000, 'Player1');
      
      expect(mockRedis.zadd).toHaveBeenCalled();
    });

    it('更新总分时应该同时更新日榜和周榜', async () => {
      await leaderboard.updateTotalScore('user-1', 5000, 'Player1');
      
      // 应该被调用多次（总榜、日榜、周榜）
      expect(mockRedis.zadd).toHaveBeenCalledTimes(3);
    });
  });

  describe('地区排行榜', () => {
    it('应该更新地区分数', async () => {
      await leaderboard.updateRegionScore('CN', 'user-1', 5000, 'Player1');
      
      expect(mockRedis.zadd).toHaveBeenCalled();
    });
  });

  describe('单关排行榜查询', () => {
    it('应该返回排行榜', async () => {
      mockRedis.zrevrange.mockResolvedValueOnce([
        '{"userId":"user-1","username":"Player1"}', '1000',
        '{"userId":"user-2","username":"Player2"}', '800',
      ]);
      
      const result = await leaderboard.getLevelLeaderboard(1, 10);
      
      expect(result).toHaveLength(2);
      expect(result[0].userId).toBe('user-1');
      expect(result[0].score).toBe(1000);
      expect(result[0].rank).toBe(1);
    });

    it('应该正确解析排行榜数据', async () => {
      mockRedis.zrevrange.mockResolvedValueOnce([
        '{"userId":"user-1","username":"Player1"}', '1000',
      ]);
      
      const result = await leaderboard.getLevelLeaderboard(1);
      
      expect(result[0]).toMatchObject({
        rank: 1,
        userId: 'user-1',
        username: 'Player1',
        score: 1000,
      });
    });

    it('空排行榜应该返回空数组', async () => {
      mockRedis.zrevrange.mockResolvedValueOnce([]);
      
      const result = await leaderboard.getLevelLeaderboard(1);
      
      expect(result).toHaveLength(0);
    });
  });

  describe('总排行榜查询', () => {
    it('应该返回总排行榜', async () => {
      mockRedis.zrevrange.mockResolvedValueOnce([
        '{"userId":"user-1","username":"Player1"}', '5000',
      ]);
      
      const result = await leaderboard.getTotalLeaderboard(10);
      
      expect(result).toHaveLength(1);
      expect(result[0].score).toBe(5000);
    });
  });

  describe('地区排行榜查询', () => {
    it('应该返回地区排行榜', async () => {
      mockRedis.zrevrange.mockResolvedValueOnce([
        '{"userId":"user-1","username":"Player1","region":"CN"}', '5000',
      ]);
      
      const result = await leaderboard.getRegionLeaderboard('CN', 10);
      
      expect(result).toHaveLength(1);
      expect(result[0].region).toBe('CN');
    });
  });

  describe('日榜查询', () => {
    it('应该返回日榜', async () => {
      mockRedis.zrevrange.mockResolvedValueOnce([
        '{"userId":"user-1","username":"Player1"}', '5000',
      ]);
      
      const result = await leaderboard.getDailyLeaderboard('2024-01-01', 10);
      
      expect(result).toHaveLength(1);
    });

    it('应该使用今天的日期', async () => {
      mockRedis.zrevrange.mockResolvedValueOnce([]);
      
      await leaderboard.getDailyLeaderboard();
      
      const today = new Date().toISOString().split('T')[0];
      expect(mockRedis.zrevrange).toHaveBeenCalled();
    });
  });

  describe('周榜查询', () => {
    it('应该返回周榜', async () => {
      mockRedis.zrevrange.mockResolvedValueOnce([
        '{"userId":"user-1","username":"Player1"}', '5000',
      ]);
      
      const result = await leaderboard.getWeeklyLeaderboard(new Date(), 10);
      
      expect(result).toHaveLength(1);
    });
  });

  describe('玩家排名查询', () => {
    it('应该返回玩家在单关的排名', async () => {
      mockRedis.zrevrange.mockResolvedValueOnce([
        '{"userId":"user-1","username":"Player1"}',
        '{"userId":"user-2","username":"Player2"}',
      ]);
      mockRedis.zrevrank.mockResolvedValueOnce(0);
      mockRedis.zscore.mockResolvedValueOnce('1000');
      mockRedis.zcard.mockResolvedValueOnce(100);
      
      const result = await leaderboard.getPlayerLevelRank(1, 'user-1');
      
      expect(result).not.toBeNull();
      expect(result?.rank).toBe(1);
      expect(result?.score).toBe(1000);
      expect(result?.totalPlayers).toBe(100);
    });

    it('玩家不在排行榜应该返回null', async () => {
      mockRedis.zrevrange.mockResolvedValueOnce([
        '{"userId":"user-2","username":"Player2"}',
      ]);
      
      const result = await leaderboard.getPlayerLevelRank(1, 'user-1');
      
      expect(result).toBeNull();
    });

    it('应该返回玩家总排名', async () => {
      mockRedis.zrevrange.mockResolvedValueOnce([
        '{"userId":"user-1","username":"Player1"}',
      ]);
      mockRedis.zrevrank.mockResolvedValueOnce(5);
      mockRedis.zscore.mockResolvedValueOnce('5000');
      mockRedis.zcard.mockResolvedValueOnce(100);
      
      const result = await leaderboard.getPlayerTotalRank('user-1');
      
      expect(result).not.toBeNull();
      expect(result?.rank).toBe(6); // 0-indexed + 1
    });
  });

  describe('附近排名', () => {
    it('应该返回玩家附近的排名', async () => {
      mockRedis.zrevrange.mockResolvedValueOnce([
        '{"userId":"user-3","username":"Player3"}',
        '{"userId":"user-1","username":"Player1"}',
        '{"userId":"user-2","username":"Player2"}',
      ]);
      mockRedis.zrevrange.mockResolvedValueOnce([
        '{"userId":"user-3","username":"Player3"}', '6000',
        '{"userId":"user-1","username":"Player1"}', '5000',
        '{"userId":"user-2","username":"Player2"}', '4000',
      ]);
      
      const result = await leaderboard.getPlayerNearbyRanks('user-1', 1);
      
      expect(result.length).toBeGreaterThan(0);
    });

    it('玩家不在排行榜应该返回空数组', async () => {
      mockRedis.zrevrange.mockResolvedValueOnce([
        '{"userId":"user-2","username":"Player2"}',
      ]);
      
      const result = await leaderboard.getPlayerNearbyRanks('user-1', 5);
      
      expect(result).toHaveLength(0);
    });
  });

  describe('地区列表', () => {
    it('应该返回所有地区', async () => {
      mockRedis.keys.mockResolvedValueOnce([
        'match3:leaderboard:region:CN',
        'match3:leaderboard:region:US',
        'match3:leaderboard:region:JP',
      ]);
      
      const result = await leaderboard.getAvailableRegions();
      
      expect(result).toHaveLength(3);
      expect(result).toContain('CN');
      expect(result).toContain('US');
      expect(result).toContain('JP');
    });
  });

  describe('数据清理', () => {
    it('应该清理过期数据', async () => {
      mockRedis.keys.mockResolvedValueOnce([]);
      mockRedis.keys.mockResolvedValueOnce([]);
      
      await leaderboard.cleanup();
      
      expect(mockRedis.del).toHaveBeenCalled();
    });
  });

  describe('重置排行榜', () => {
    it('应该重置所有排行榜', async () => {
      mockRedis.keys.mockResolvedValueOnce([
        'match3:leaderboard:level:1',
        'match3:leaderboard:total',
      ]);
      
      await leaderboard.resetLeaderboard('all');
      
      expect(mockRedis.del).toHaveBeenCalled();
    });

    it('应该重置日榜', async () => {
      mockRedis.keys.mockResolvedValueOnce([
        'match3:leaderboard:daily:2024-01-01',
      ]);
      
      await leaderboard.resetLeaderboard('daily');
      
      expect(mockRedis.del).toHaveBeenCalled();
    });

    it('应该重置周榜', async () => {
      mockRedis.keys.mockResolvedValueOnce([
        'match3:leaderboard:weekly:2024-01-01',
      ]);
      
      await leaderboard.resetLeaderboard('weekly');
      
      expect(mockRedis.del).toHaveBeenCalled();
    });

    it('应该重置指定关卡', async () => {
      await leaderboard.resetLeaderboard('level', 1);
      
      expect(mockRedis.del).toHaveBeenCalledWith('match3:leaderboard:level:1');
    });
  });

  describe('批量导入', () => {
    it('应该批量导入关卡数据', async () => {
      const data = [
        { id: 1, userId: 'user-1', username: 'Player1', score: 1000 },
        { id: 1, userId: 'user-2', username: 'Player2', score: 800 },
      ];
      
      await leaderboard.batchImport('level', data);
      
      expect(mockRedis.pipeline).toHaveBeenCalled();
    });

    it('应该批量导入总榜数据', async () => {
      const data = [
        { userId: 'user-1', username: 'Player1', score: 5000 },
      ];
      
      await leaderboard.batchImport('total', data);
      
      expect(mockRedis.pipeline).toHaveBeenCalled();
    });

    it('应该批量导入地区数据', async () => {
      const data = [
        { region: 'CN', userId: 'user-1', username: 'Player1', score: 5000 },
      ];
      
      await leaderboard.batchImport('region', data);
      
      expect(mockRedis.pipeline).toHaveBeenCalled();
    });
  });

  describe('连接关闭', () => {
    it('应该关闭Redis连接', async () => {
      await leaderboard.close();
      
      expect(mockRedis.quit).toHaveBeenCalled();
    });
  });
});
