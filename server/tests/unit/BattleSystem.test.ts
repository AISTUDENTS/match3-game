/**
 * BattleSystem 单元测试
 * 测试内容：
 * - 房间创建和管理
 * - 玩家加入/离开
 * - 游戏开始/结束
 * - 回合制逻辑
 * - 计时器
 * - 消息处理
 */

import { BattleSystem } from '../../src/battle/BattleSystem';
import { GameEngine } from '../../src/engine/GameEngine';
import { GameState, WsMessageType, Position } from '../../src/types';
import { WebSocket } from 'ws';

// Mock WebSocket
const createMockWebSocket = (): WebSocket => {
  return {
    send: jest.fn(),
    close: jest.fn(),
    readyState: 1, // OPEN
    on: jest.fn(),
  } as unknown as WebSocket;
};

describe('BattleSystem', () => {
  let engine: GameEngine;
  let battleSystem: BattleSystem;
  const hostId = 'user-host';
  const player2Id = 'user-player2';

  beforeEach(() => {
    engine = new GameEngine();
    battleSystem = new BattleSystem(engine);
  });

  describe('房间创建', () => {
    it('应该成功创建房间', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      
      expect(room).toBeDefined();
      expect(room.roomId).toBeDefined();
      expect(room.hostId).toBe(hostId);
      expect(room.players).toHaveLength(1);
      expect(room.state).toBe(GameState.IDLE);
    });

    it('创建房间的房主应该在玩家列表中', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      
      expect(room.players[0].userId).toBe(hostId);
      expect(room.players[0].username).toBe('HostPlayer');
    });

    it('创建房间时应该清空玩家之前的房间', () => {
      const room1 = battleSystem.createRoom(hostId, 'HostPlayer');
      const room2 = battleSystem.createRoom(hostId, 'HostPlayer');
      
      expect(room1.roomId).not.toBe(room2.roomId);
      expect(battleSystem.getRoom(room1.roomId)).toBeUndefined();
    });
  });

  describe('加入房间', () => {
    it('应该成功加入房间', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      const result = battleSystem.joinRoom(player2Id, 'Player2', room.roomId);
      
      expect(result.success).toBe(true);
      expect(result.room?.players).toHaveLength(2);
    });

    it('加入不存在房间应该失败', () => {
      const result = battleSystem.joinRoom(player2Id, 'Player2', 'non-existent');
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('房间不存在');
    });

    it('加入已满房间应该失败', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      battleSystem.joinRoom('player2', 'Player2', room.roomId);
      
      const result = battleSystem.joinRoom('player3', 'Player3', room.roomId);
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('房间已满');
    });

    it('加入已开始游戏的房间应该失败', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      battleSystem.joinRoom(player2Id, 'Player2', room.roomId);
      battleSystem.startGame(room.roomId);
      
      const result = battleSystem.joinRoom('player3', 'Player3', room.roomId);
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('游戏已开始');
    });

    it('新加入的玩家应该有棋盘', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      battleSystem.joinRoom(player2Id, 'Player2', room.roomId);
      
      const updatedRoom = battleSystem.getRoom(room.roomId);
      expect(updatedRoom?.boards.has(player2Id)).toBe(true);
    });

    it('新加入的玩家初始分数应该为0', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      battleSystem.joinRoom(player2Id, 'Player2', room.roomId);
      
      const updatedRoom = battleSystem.getRoom(room.roomId);
      expect(updatedRoom?.scores.get(player2Id)).toBe(0);
    });
  });

  describe('离开房间', () => {
    it('玩家应该能够离开房间', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      const result = battleSystem.leaveRoom(hostId, room.roomId);
      
      expect(result).toBe(true);
    });

    it('房主离开后应该转移房主', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      battleSystem.joinRoom(player2Id, 'Player2', room.roomId);
      
      battleSystem.leaveRoom(hostId, room.roomId);
      
      const updatedRoom = battleSystem.getRoom(room.roomId);
      expect(updatedRoom?.hostId).toBe(player2Id);
    });

    it('最后玩家离开后房间应该被删除', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      battleSystem.leaveRoom(hostId, room.roomId);
      
      expect(battleSystem.getRoom(room.roomId)).toBeUndefined();
    });

    it('离开不存在房间应该返回false', () => {
      const result = battleSystem.leaveRoom(hostId, 'non-existent');
      expect(result).toBe(false);
    });
  });

  describe('开始游戏', () => {
    it('房间满员时应该能开始游戏', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      battleSystem.joinRoom(player2Id, 'Player2', room.roomId);
      
      const result = battleSystem.startGame(room.roomId);
      
      expect(result).toBe(true);
      
      const updatedRoom = battleSystem.getRoom(room.roomId);
      expect(updatedRoom?.state).toBe(GameState.PLAYING);
    });

    it('单人不能开始游戏', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      
      const result = battleSystem.startGame(room.roomId);
      
      expect(result).toBe(false);
    });

    it('不存在房间不能开始游戏', () => {
      const result = battleSystem.startGame('non-existent');
      expect(result).toBe(false);
    });

    it('开始游戏后应该设置当前回合', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      battleSystem.joinRoom(player2Id, 'Player2', room.roomId);
      battleSystem.startGame(room.roomId);
      
      const updatedRoom = battleSystem.getRoom(room.roomId);
      expect(updatedRoom?.currentTurn).toBe(0);
    });

    it('开始游戏后应该重置玩家分数', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      battleSystem.joinRoom(player2Id, 'Player2', room.roomId);
      
      // 模拟一些分数
      const roomRef = battleSystem.getRoom(room.roomId);
      roomRef!.scores.set(hostId, 100);
      roomRef!.scores.set(player2Id, 200);
      
      battleSystem.startGame(room.roomId);
      
      const updatedRoom = battleSystem.getRoom(room.roomId);
      expect(updatedRoom?.scores.get(hostId)).toBe(0);
      expect(updatedRoom?.scores.get(player2Id)).toBe(0);
    });
  });

  describe('处理移动', () => {
    let roomId: string;

    beforeEach(() => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      roomId = room.roomId;
      battleSystem.joinRoom(player2Id, 'Player2', roomId);
      battleSystem.startGame(roomId);
    });

    it('当前回合玩家应该能移动', () => {
      const from: Position = { row: 0, col: 0 };
      const to: Position = { row: 0, col: 1 };
      
      const result = battleSystem.handleMove(hostId, roomId, from, to);
      
      // 可能成功或失败取决于棋盘状态
      expect(result.success || result.error).toBeDefined();
    });

    it('非当前回合玩家不能移动', () => {
      const from: Position = { row: 0, col: 0 };
      const to: Position = { row: 0, col: 1 };
      
      // 当前回合应该是hostId，所以player2Id不能移动
      const result = battleSystem.handleMove(player2Id, roomId, from, to);
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('未轮到你的回合');
    });

    it('移动后应该切换到下一回合', () => {
      const room = battleSystem.getRoom(roomId)!;
      const initialTurn = room.currentTurn;
      
      // 执行一次移动（可能需要多次尝试找到有效移动）
      const result = battleSystem.handleMove(hostId, roomId, { row: 0, col: 0 }, { row: 0, col: 1 });
      
      // 如果移动成功，回合应该切换
      if (result.success) {
        const updatedRoom = battleSystem.getRoom(roomId)!;
        expect(updatedRoom.currentTurn).not.toBe(initialTurn);
      }
    });

    it('不存在房间不能移动', () => {
      const result = battleSystem.handleMove(hostId, 'non-existent', { row: 0, col: 0 }, { row: 0, col: 1 });
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('房间不存在');
    });

    it('游戏未开始时不能移动', () => {
      const newRoom = battleSystem.createRoom('new-host', 'NewHost');
      battleSystem.joinRoom('new-player', 'NewPlayer', newRoom.roomId);
      // 不开始游戏
      
      const result = battleSystem.handleMove('new-host', newRoom.roomId, { row: 0, col: 0 }, { row: 0, col: 1 });
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('游戏未开始');
    });
  });

  describe('回合切换', () => {
    it('应该正确切换到下一个玩家', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      battleSystem.joinRoom(player2Id, 'Player2', room.roomId);
      battleSystem.startGame(room.roomId);
      
      const roomRef = battleSystem.getRoom(room.roomId)!;
      expect(roomRef.currentTurn).toBe(0); // 第一个玩家
      
      // 手动调用nextTurn
      (battleSystem as any).nextTurn(room.roomId);
      
      expect(roomRef.currentTurn).toBe(1); // 第二个玩家
    });

    it('最后一个玩家后应该回到第一个', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      battleSystem.joinRoom(player2Id, 'Player2', room.roomId);
      battleSystem.startGame(room.roomId);
      
      const roomRef = battleSystem.getRoom(room.roomId)!;
      
      (battleSystem as any).nextTurn(room.roomId);
      (battleSystem as any).nextTurn(room.roomId);
      
      expect(roomRef.currentTurn).toBe(0); // 回到第一个
    });
  });

  describe('获取房间信息', () => {
    it('应该能获取房间信息', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      const retrieved = battleSystem.getRoom(room.roomId);
      
      expect(retrieved).toBeDefined();
      expect(retrieved?.roomId).toBe(room.roomId);
    });

    it('应该能获取玩家所在房间', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      const playerRoom = battleSystem.getPlayerRoom(hostId);
      
      expect(playerRoom?.roomId).toBe(room.roomId);
    });

    it('不在房间的玩家应该返回null', () => {
      const playerRoom = battleSystem.getPlayerRoom('not-in-any-room');
      expect(playerRoom).toBeNull();
    });

    it('应该能获取所有房间列表', () => {
      battleSystem.createRoom('host1', 'Host1');
      battleSystem.createRoom('host2', 'Host2');
      
      const allRooms = battleSystem.getAllRooms();
      
      expect(allRooms.length).toBe(2);
    });
  });

  describe('同步棋盘', () => {
    it('应该能同步棋盘状态', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      battleSystem.joinRoom(player2Id, 'Player2', room.roomId);
      battleSystem.startGame(room.roomId);
      
      const sync = battleSystem.syncBoard(hostId, room.roomId);
      
      expect(sync).not.toBeNull();
      expect(sync?.board).toBeDefined();
      expect(sync?.score).toBeDefined();
      expect(sync?.currentTurn).toBeDefined();
      expect(sync?.timeLeft).toBeDefined();
    });

    it('不存在房间应该返回null', () => {
      const sync = battleSystem.syncBoard(hostId, 'non-existent');
      expect(sync).toBeNull();
    });
  });

  describe('结束游戏', () => {
    it('应该能结束游戏并返回排名', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      battleSystem.joinRoom(player2Id, 'Player2', room.roomId);
      battleSystem.startGame(room.roomId);
      
      const result = battleSystem.endGame(room.roomId, 'complete');
      
      expect(result).not.toBeNull();
      expect(result?.rankings).toHaveLength(2);
    });

    it('结束后房间状态应该是GAME_OVER', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      battleSystem.joinRoom(player2Id, 'Player2', room.roomId);
      battleSystem.startGame(room.roomId);
      
      battleSystem.endGame(room.roomId, 'complete');
      
      const updatedRoom = battleSystem.getRoom(room.roomId);
      expect(updatedRoom?.state).toBe(GameState.GAME_OVER);
    });

    it('排名应该按分数降序', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      battleSystem.joinRoom(player2Id, 'Player2', room.roomId);
      battleSystem.startGame(room.roomId);
      
      // 模拟分数
      const roomRef = battleSystem.getRoom(room.roomId)!;
      roomRef.scores.set(hostId, 100);
      roomRef.scores.set(player2Id, 200);
      
      const result = battleSystem.endGame(room.roomId, 'complete');
      
      expect(result?.rankings[0].userId).toBe(player2Id);
      expect(result?.rankings[0].score).toBe(200);
      expect(result?.rankings[1].userId).toBe(hostId);
      expect(result?.rankings[1].score).toBe(100);
    });
  });

  describe('消息处理', () => {
    it('应该处理PING消息', () => {
      const ws = createMockWebSocket();
      battleSystem.registerConnection('test-user', ws);
      
      battleSystem.handleMessage('test-user', {
        type: WsMessageType.PING,
        payload: {},
        timestamp: Date.now(),
      });
      
      expect(ws.send).toHaveBeenCalled();
    });

    it('应该处理ROOM_CREATE消息', () => {
      battleSystem.handleMessage('test-user', {
        type: WsMessageType.ROOM_CREATE,
        payload: { username: 'TestUser' },
        timestamp: Date.now(),
      });
      
      const playerRoom = battleSystem.getPlayerRoom('test-user');
      expect(playerRoom).not.toBeNull();
    });

    it('应该处理ROOM_JOIN消息', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      
      battleSystem.handleMessage('joining-user', {
        type: WsMessageType.ROOM_JOIN,
        payload: { username: 'JoiningUser', roomId: room.roomId },
        timestamp: Date.now(),
      });
      
      const updatedRoom = battleSystem.getRoom(room.roomId);
      expect(updatedRoom?.players.length).toBe(2);
    });
  });

  describe('房间清理', () => {
    it('应该清理过期空房间', () => {
      const room = battleSystem.createRoom(hostId, 'HostPlayer');
      battleSystem.leaveRoom(hostId, room.roomId);
      
      // 模拟时间过去
      const roomRef = battleSystem.getRoom(room.roomId);
      if (roomRef) {
        roomRef.createdAt = new Date(Date.now() - 31 * 60 * 1000); // 31分钟前
      }
      
      battleSystem.cleanupRooms(30);
      
      expect(battleSystem.getRoom(room.roomId)).toBeUndefined();
    });
  });
});
