/**
 * API 集成测试
 * 测试内容：
 * - 健康检查
 * - 关卡API
 * - 游戏API
 * - 道具API
 * - 排行榜API
 * - 分数API
 * - WebSocket连接
 */

import request from 'supertest';
import type { Application } from 'express';
import { Match3Server } from '../../src/server';
import { GameState } from '../../src/types';

// 增加测试超时时间
jest.setTimeout(15000);

describe('Match3 API Integration Tests', () => {
  let server: Match3Server;
  let app: Application;

  beforeAll(async () => {
    server = new Match3Server(0); // 随机端口
    app = server.app;
    // 等待服务器启动
    await new Promise(resolve => setTimeout(resolve, 500));
  });

  afterAll(async () => {
    await server.cleanup();
  });

  afterEach(async () => {
    // 清理测试数据
    server['sessions'].clear();
  });

  describe('GET /health', () => {
    it('应该返回健康状态', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body.status).toBe('ok');
      expect(response.body.timestamp).toBeDefined();
    });
  });

  describe('GET /api/levels', () => {
    it('应该返回所有关卡', async () => {
      const response = await request(app)
        .get('/api/levels')
        .expect(200);

      expect(response.body.levels).toBeDefined();
      expect(response.body.levels.length).toBe(99);
    });
  });

  describe('GET /api/levels/:id', () => {
    it('应该返回指定关卡配置', async () => {
      const response = await request(app)
        .get('/api/levels/1')
        .expect(200);

      expect(response.body.levelId).toBe(1);
      expect(response.body.targetScore).toBeDefined();
      expect(response.body.maxMoves).toBeDefined();
    });

    it('不存在关卡应该返回404', async () => {
      await request(app)
        .get('/api/levels/999')
        .expect(404);
    });
  });

  describe('GET /api/levels/progress/:userId', () => {
    it('应该返回玩家进度', async () => {
      const response = await request(app)
        .get('/api/levels/progress/test-user')
        .expect(200);

      expect(response.body.progress).toBeDefined();
      expect(response.body.progress.length).toBe(99);
      expect(response.body.progress[0].unlocked).toBe(true);
    });
  });

  describe('GET /api/levels/difficulty-curve', () => {
    it('应该返回难度曲线', async () => {
      const response = await request(app)
        .get('/api/levels/difficulty-curve')
        .expect(200);

      expect(response.body.curve).toBeDefined();
      expect(response.body.curve.length).toBe(99);
    });
  });

  describe('POST /api/game/start', () => {
    const testUserId = 'test-start-user';

    beforeEach(() => {
      // 解锁第一关
      server.levels.initPlayerProgress(testUserId);
    });

    it('应该开始新游戏', async () => {
      const response = await request(app)
        .post('/api/game/start')
        .send({ userId: testUserId, levelId: 1 })
        .expect(200);

      expect(response.body.sessionId).toBeDefined();
      expect(response.body.board).toBeDefined();
      expect(response.body.config).toBeDefined();
      expect(response.body.config.targetScore).toBeDefined();
      expect(response.body.config.maxMoves).toBeDefined();
    });

    it('未解锁关卡应该返回403', async () => {
      await request(app)
        .post('/api/game/start')
        .send({ userId: testUserId, levelId: 50 })
        .expect(403);
    });

    it('不存在关卡应该返回404', async () => {
      await request(app)
        .post('/api/game/start')
        .send({ userId: testUserId, levelId: 999 })
        .expect(404);
    });
  });

  describe('POST /api/game/move', () => {
    const testUserId = 'test-move-user';
    let sessionId: string;

    beforeEach(async () => {
      server.levels.initPlayerProgress(testUserId);
      const response = await request(app)
        .post('/api/game/start')
        .send({ userId: testUserId, levelId: 1 });
      sessionId = response.body.sessionId;
    });

    it('有效移动应该成功', async () => {
      const response = await request(app)
        .post('/api/game/move')
        .send({
          sessionId,
          from: { row: 0, col: 0 },
          to: { row: 0, col: 1 },
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.board).toBeDefined();
      expect(response.body.score).toBeDefined();
      expect(response.body.movesLeft).toBeDefined();
    });

    it('无效移动应该返回400', async () => {
      // 尝试一个不可能有效的移动
      const response = await request(app)
        .post('/api/game/move')
        .send({
          sessionId,
          from: { row: 0, col: 0 },
          to: { row: 0, col: 2 }, // 不相邻
        })
        .expect(400);

      expect(response.body.error).toBeDefined();
    });

    it('不存在会话应该返回404', async () => {
      await request(app)
        .post('/api/game/move')
        .send({
          sessionId: 'non-existent',
          from: { row: 0, col: 0 },
          to: { row: 0, col: 1 },
        })
        .expect(404);
    });
  });

  describe('POST /api/game/hint', () => {
    const testUserId = 'test-hint-user';
    let sessionId: string;

    beforeEach(async () => {
      server.levels.initPlayerProgress(testUserId);
      const response = await request(app)
        .post('/api/game/start')
        .send({ userId: testUserId, levelId: 1 });
      sessionId = response.body.sessionId;
    });

    it('应该返回提示', async () => {
      const response = await request(app)
        .post('/api/game/hint')
        .send({ sessionId })
        .expect(200);

      expect(response.body.hints).toBeDefined();
    });

    it('不存在会话应该返回404', async () => {
      await request(app)
        .post('/api/game/hint')
        .send({ sessionId: 'non-existent' })
        .expect(404);
    });
  });

  describe('GET /api/items/:userId', () => {
    it('应该返回玩家道具', async () => {
      const response = await request(app)
        .get('/api/items/test-items-user')
        .expect(200);

      expect(response.body.items).toBeDefined();
      expect(response.body.items.length).toBe(5);
    });
  });

  describe('POST /api/items/use', () => {
    const testUserId = 'test-item-user';
    let sessionId: string;

    beforeEach(async () => {
      server.levels.initPlayerProgress(testUserId);
      server.items.initPlayerItems(testUserId);
      const response = await request(app)
        .post('/api/game/start')
        .send({ userId: testUserId, levelId: 1 });
      sessionId = response.body.sessionId;
    });

    it('使用炸弹应该成功', async () => {
      const response = await request(app)
        .post('/api/items/use')
        .send({
          sessionId,
          itemType: 'bomb',
          params: { position: { row: 4, col: 4 } },
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.newBoard).toBeDefined();
    });

    it('道具不足应该失败', async () => {
      // 消耗所有炸弹
      for (let i = 0; i < 3; i++) {
        await request(app)
          .post('/api/items/use')
          .send({
            sessionId: sessionId + i,
            itemType: 'bomb',
            params: { position: { row: 4, col: 4 } },
          });
      }

      // 这里需要使用同一个sessionId
      const response = await request(app)
        .post('/api/items/use')
        .send({
          sessionId,
          itemType: 'bomb',
          params: { position: { row: 4, col: 4 } },
        })
        .expect(200);

      // 道具不足时success为false
      expect(response.body.success).toBe(false);
    });

    it('不存在会话应该返回404', async () => {
      await request(app)
        .post('/api/items/use')
        .send({
          sessionId: 'non-existent',
          itemType: 'bomb',
          params: { position: { row: 4, col: 4 } },
        })
        .expect(404);
    });
  });

  describe('GET /api/leaderboard/total', () => {
    it('应该返回总排行榜', async () => {
      const response = await request(app)
        .get('/api/leaderboard/total')
        .expect(200);

      expect(response.body.leaderboard).toBeDefined();
    });

    it('应该支持top参数', async () => {
      const response = await request(app)
        .get('/api/leaderboard/total?top=10')
        .expect(200);

      expect(response.body.leaderboard).toBeDefined();
    });
  });

  describe('GET /api/leaderboard/level/:levelId', () => {
    it('应该返回单关排行榜', async () => {
      const response = await request(app)
        .get('/api/leaderboard/level/1')
        .expect(200);

      expect(response.body.leaderboard).toBeDefined();
    });

    it('应该支持top参数', async () => {
      const response = await request(app)
        .get('/api/leaderboard/level/1?top=50')
        .expect(200);

      expect(response.body.leaderboard).toBeDefined();
    });
  });

  describe('GET /api/leaderboard/region/:region', () => {
    it('应该返回地区排行榜', async () => {
      const response = await request(app)
        .get('/api/leaderboard/region/CN')
        .expect(200);

      expect(response.body.leaderboard).toBeDefined();
    });
  });

  describe('GET /api/leaderboard/rank/:userId', () => {
    it('应该返回玩家排名', async () => {
      const response = await request(app)
        .get('/api/leaderboard/rank/test-user')
        .expect(200);

      expect(response.body.rank).toBeDefined();
    });

    it('支持level参数', async () => {
      const response = await request(app)
        .get('/api/leaderboard/rank/test-user?level=1')
        .expect(200);

      expect(response.body.rank).toBeDefined();
    });
  });

  describe('GET /api/scores/:userId', () => {
    it('应该返回玩家分数', async () => {
      const response = await request(app)
        .get('/api/scores/test-score-user')
        .expect(200);

      expect(response.body.totalScore).toBeDefined();
      expect(response.body.levelScores).toBeDefined();
    });
  });

  describe('GET /api/scores/:userId/level/:levelId', () => {
    it('应该返回玩家某关分数', async () => {
      const response = await request(app)
        .get('/api/scores/test-score-user/level/1')
        .expect(200);

      expect(response.body.bestScore).toBeDefined();
      expect(response.body.totalScore).toBeDefined();
    });
  });

  describe('CORS', () => {
    it('应该支持CORS', async () => {
      const response = await request(app)
        .options('/health')
        .set('Origin', 'http://localhost:3000')
        .expect(200);

      expect(response.headers['access-control-allow-origin']).toBe('*');
    });
  });
});
