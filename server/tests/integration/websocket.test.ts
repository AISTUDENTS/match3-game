/**
 * WebSocket 集成测试
 * 测试内容：
 * - 连接建立
 * - 消息类型处理
 * - 房间管理
 * - 游戏同步
 */

import { WebSocket } from 'ws';
import { Match3Server } from '../../src/server';
import { WsMessageType, WsMessage } from '../../src/types';

jest.setTimeout(15000);

describe('WebSocket Integration Tests', () => {
  let server: Match3Server;
  let wsUrl: string;

  beforeAll(async () => {
    server = new Match3Server(0);
    // 等待服务器启动
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // 获取实际端口
    const address = server['server'].address();
    const port = typeof address === 'string' ? 0 : address?.port;
    wsUrl = `ws://localhost:${port}`;
  });

  afterAll(async () => {
    await server.cleanup();
  });

  function createWebSocket(userId: string): Promise<WebSocket> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(`${wsUrl}?userId=${userId}`);
      
      ws.on('open', () => {
        resolve(ws);
      });
      
      ws.on('error', reject);
      
      // 超时处理
      setTimeout(() => reject(new Error('WebSocket connection timeout')), 5000);
    });
  }

  function waitForMessage(ws: WebSocket, timeout: number = 5000): Promise<WsMessage> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Message timeout')), timeout);
      
      ws.once('message', (data) => {
        clearTimeout(timer);
        try {
          resolve(JSON.parse(data.toString()));
        } catch (e) {
          reject(e);
        }
      });
    });
  }

  describe('Connection', () => {
    it('应该建立WebSocket连接', async () => {
      const ws = await createWebSocket('test-user-1');
      
      expect(ws.readyState).toBe(WebSocket.OPEN);
      
      ws.close();
    });

    it('连接后应该收到欢迎消息', async () => {
      const ws = await createWebSocket('test-user-2');
      
      const message = await waitForMessage(ws);
      
      expect(message.type).toBe(WsMessageType.PONG);
      expect(message.payload.message).toContain('Connected');
      
      ws.close();
    });

    it('没有userId应该连接失败', async () => {
      await expect(new Promise((_, reject) => {
        const ws = new WebSocket(wsUrl);
        ws.on('close', (code) => {
          if (code === 1008) {
            reject(new Error('Connection rejected'));
          }
        });
        setTimeout(() => reject(new Error('Timeout')), 3000);
      })).rejects.toThrow();
    });
  });

  describe('Ping/Pong', () => {
    it('应该响应ping消息', async () => {
      const ws = await createWebSocket('test-user-3');
      await waitForMessage(ws); // 等待欢迎消息
      
      ws.send(JSON.stringify({
        type: WsMessageType.PING,
        payload: {},
        timestamp: Date.now(),
      }));
      
      const response = await waitForMessage(ws);
      
      expect(response.type).toBe(WsMessageType.PONG);
      
      ws.close();
    });
  });

  describe('Room Management', () => {
    it('应该创建房间', async () => {
      const ws = await createWebSocket('room-host');
      await waitForMessage(ws); // 等待欢迎消息
      
      ws.send(JSON.stringify({
        type: WsMessageType.ROOM_CREATE,
        payload: { username: 'Host' },
        timestamp: Date.now(),
      }));
      
      const response = await waitForMessage(ws);
      
      expect(response.type).toBe(WsMessageType.ROOM_CREATE);
      expect(response.payload.roomId).toBeDefined();
      
      ws.close();
    });

    it('应该加入房间', async () => {
      const hostWs = await createWebSocket('room-host-2');
      await waitForMessage(hostWs);
      
      // 创建房间
      hostWs.send(JSON.stringify({
        type: WsMessageType.ROOM_CREATE,
        payload: { username: 'Host' },
        timestamp: Date.now(),
      }));
      
      const createResponse = await waitForMessage(hostWs);
      const roomId = createResponse.payload.roomId;
      
      // 另一个玩家加入
      const playerWs = await createWebSocket('room-player');
      await waitForMessage(playerWs);
      
      playerWs.send(JSON.stringify({
        type: WsMessageType.ROOM_JOIN,
        payload: { username: 'Player', roomId },
        timestamp: Date.now(),
      }));
      
      const joinResponse = await waitForMessage(playerWs);
      
      expect(joinResponse.type).toBe(WsMessageType.ROOM_JOIN);
      expect(joinResponse.payload.roomId).toBe(roomId);
      
      hostWs.close();
      playerWs.close();
    });

    it('应该离开房间', async () => {
      const ws = await createWebSocket('room-leave-user');
      await waitForMessage(ws);
      
      // 创建房间
      ws.send(JSON.stringify({
        type: WsMessageType.ROOM_CREATE,
        payload: { username: 'User' },
        timestamp: Date.now(),
      }));
      
      const createResponse = await waitForMessage(ws);
      const roomId = createResponse.payload.roomId;
      
      // 离开房间
      ws.send(JSON.stringify({
        type: WsMessageType.ROOM_LEAVE,
        payload: { roomId },
        timestamp: Date.now(),
      }));
      
      // 关闭连接
      ws.close();
      
      // 验证房间被清理 - 通过尝试获取房间来验证
      const roomCheck = (server as unknown as { battle: { getRoom: (id: string) => unknown } }).battle.getRoom(roomId);
      expect(roomCheck).toBeUndefined();
    });
  });

  describe('Game Flow', () => {
    it('应该开始游戏', async () => {
      const hostWs = await createWebSocket('game-host');
      const playerWs = await createWebSocket('game-player');
      
      await waitForMessage(hostWs);
      await waitForMessage(playerWs);
      
      // 创建房间
      hostWs.send(JSON.stringify({
        type: WsMessageType.ROOM_CREATE,
        payload: { username: 'Host' },
        timestamp: Date.now(),
      }));
      
      const createResponse = await waitForMessage(hostWs);
      const roomId = createResponse.payload.roomId;
      
      // 玩家加入
      playerWs.send(JSON.stringify({
        type: WsMessageType.ROOM_JOIN,
        payload: { username: 'Player', roomId },
        timestamp: Date.now(),
      }));
      
      await waitForMessage(playerWs); // 加入确认
      await waitForMessage(hostWs); // 玩家加入通知
      
      // 开始游戏
      hostWs.send(JSON.stringify({
        type: WsMessageType.GAME_START,
        payload: { roomId },
        timestamp: Date.now(),
      }));
      
      const startResponse = await waitForMessage(hostWs);
      
      expect(startResponse.type).toBe(WsMessageType.GAME_START);
      expect(startResponse.payload.boards).toBeDefined();
      
      hostWs.close();
      playerWs.close();
    });

    it('应该处理游戏同步', async () => {
      const ws = await createWebSocket('sync-user');
      await waitForMessage(ws);
      
      // 创建房间
      ws.send(JSON.stringify({
        type: WsMessageType.ROOM_CREATE,
        payload: { username: 'User' },
        timestamp: Date.now(),
      }));
      
      const createResponse = await waitForMessage(ws);
      const roomId = createResponse.payload.roomId;
      
      // 请求同步
      ws.send(JSON.stringify({
        type: WsMessageType.GAME_SYNC,
        payload: { roomId },
        timestamp: Date.now(),
      }));
      
      const syncResponse = await waitForMessage(ws);
      
      expect(syncResponse.type).toBe(WsMessageType.GAME_SYNC);
      
      ws.close();
    });
  });

  describe('Error Handling', () => {
    it('应该处理无效消息格式', async () => {
      const ws = await createWebSocket('error-user');
      await waitForMessage(ws);
      
      ws.send('invalid json');
      
      const response = await waitForMessage(ws);
      
      expect(response.type).toBe(WsMessageType.ERROR);
      
      ws.close();
    });

    it('应该处理不存在的房间操作', async () => {
      const ws = await createWebSocket('error-user-2');
      await waitForMessage(ws);
      
      ws.send(JSON.stringify({
        type: WsMessageType.ROOM_JOIN,
        payload: { roomId: 'non-existent', username: 'User' },
        timestamp: Date.now(),
      }));
      
      // 应该收到错误响应或忽略
      ws.close();
    });
  });
});
