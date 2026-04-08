/**
 * WebSocket对战客户端
 * Battle WebSocket Client
 * 
 * 功能:
 * - WebSocket连接管理和重连
 * - 房间创建/加入/离开
 * - 对战状态同步
 * - 对手棋盘显示
 * - 基于服务端WsMessageType协议
 */

import { EventEmitter } from '../utils/EventEmitter';
import {
  WsMessage,
  WsMessageType,
  WsPayload,
  BattleRoom,
  Board,
  Position,
  BattleState,
  GameState,
} from './types';

// WebSocket配置
const WS_CONFIG = {
  baseURL: import.meta.env.VITE_WS_BASE_URL || 'ws://localhost:3000',
  reconnectAttempts: 5,
  reconnectDelay: 1000,
  pingInterval: 30000,
  connectionTimeout: 5000,
};

// 连接断开事件
interface DisconnectEvent {
  code: number;
  reason: string;
}

// 重连事件
interface ReconnectEvent {
  attempt: number;
  delay: number;
}

// 游戏开始数据
interface GameStartData {
  roomId: string;
  players: Array<{ userId: string; username: string }>;
  board: Board;
  currentTurn: string;
  turnDuration: number;
}

// 移动数据
interface MoveData {
  userId: string;
  from: Position;
  to: Position;
  board: Board;
  score: number;
  matches: Array<{ positions: Position[]; color: number; length: number }>;
  chainCount: number;
}

// 回合开始数据
interface TurnStartData {
  userId: string;
  username: string;
  turnDuration: number;
  isMyTurn: boolean;
}

// 游戏结束数据
interface GameEndData {
  roomId: string;
  reason: 'complete' | 'player_leave' | 'timeout';
  winner: { userId: string; username: string } | null;
  rankings: Array<{ userId: string; username: string; score: number }>;
}

export class BattleClient extends EventEmitter {
  private ws: WebSocket | null = null;
  private userId: string;
  private username: string;
  private reconnectCount: number = 0;
  private pingTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private connectionTimeoutTimer: number | null = null;
  private pendingMessages: WsMessage[] = [];
  private isConnecting: boolean = false;

  // 对战状态
  private state: BattleState = {
    room: null,
    board: null,
    score: 0,
    opponentBoard: null,
    opponentScore: 0,
    currentTurn: null,
    timeLeft: 10,
    isMyTurn: false,
    status: 'idle',
  };

  constructor(userId: string, username: string) {
    super();
    this.userId = userId;
    this.username = username;
  }

  // ==================== 连接管理 ====================

  /**
   * 连接到WebSocket服务器
   */
  async connect(): Promise<void> {
    if (this.isConnected() || this.isConnecting) {
      return;
    }

    this.isConnecting = true;

    return new Promise((resolve, reject) => {
      try {
        const url = `${WS_CONFIG.baseURL}?userId=${encodeURIComponent(this.userId)}`;
        this.ws = new WebSocket(url);

        // 连接超时处理
        this.connectionTimeoutTimer = window.setTimeout(() => {
          this.ws?.close();
          reject(new Error('Connection timeout'));
        }, WS_CONFIG.connectionTimeout);

        this.ws.onopen = () => {
          this.clearConnectionTimeout();
          this.isConnecting = false;
          this.reconnectCount = 0;
          console.log('[BattleClient] Connected');
          this.startPing();
          this.flushPendingMessages();
          this.emit('connected');
          resolve();
        };

        this.ws.onmessage = (event: MessageEvent) => {
          try {
            const message: WsMessage = JSON.parse(event.data);
            this.handleMessage(message);
          } catch (error) {
            console.error('[BattleClient] Failed to parse message:', error);
          }
        };

        this.ws.onclose = (event: CloseEvent) => {
          this.clearConnectionTimeout();
          this.isConnecting = false;
          console.log('[BattleClient] Disconnected:', event.code, event.reason);
          this.emit('disconnected', { code: event.code, reason: event.reason } as DisconnectEvent);
          this.attemptReconnect();
        };

        this.ws.onerror = (error: Event) => {
          this.clearConnectionTimeout();
          this.isConnecting = false;
          console.error('[BattleClient] Error:', error);
          this.emit('error', error);
          reject(error);
        };
      } catch (error) {
        this.isConnecting = false;
        reject(error);
      }
    });
  }

  /**
   * 断开连接
   */
  disconnect(): void {
    this.stopReconnect();
    this.stopPing();
    if (this.ws) {
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }
    this.resetState();
  }

  /**
   * 尝试重连
   */
  private attemptReconnect(): void {
    if (this.reconnectCount >= WS_CONFIG.reconnectAttempts) {
      console.log('[BattleClient] Max reconnection attempts reached');
      this.emit('reconnectFailed');
      return;
    }

    this.reconnectCount++;
    const delay = WS_CONFIG.reconnectDelay * Math.pow(2, this.reconnectCount - 1);
    
    console.log(`[BattleClient] Reconnecting in ${delay}ms (attempt ${this.reconnectCount})`);
    this.emit('reconnecting', { attempt: this.reconnectCount, delay } as ReconnectEvent);

    this.reconnectTimer = window.setTimeout(() => {
      this.connect().catch(() => {
        // 连接失败，会继续尝试重连
      });
    }, delay);
  }

  /**
   * 停止重连
   */
  private stopReconnect(): void {
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  // ==================== 心跳检测 ====================

  private startPing(): void {
    this.stopPing();
    this.pingTimer = window.setInterval(() => {
      this.send({
        type: WsMessageType.PING,
        payload: {},
        timestamp: Date.now(),
      });
    }, WS_CONFIG.pingInterval);
  }

  private stopPing(): void {
    if (this.pingTimer) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private clearConnectionTimeout(): void {
    if (this.connectionTimeoutTimer) {
      window.clearTimeout(this.connectionTimeoutTimer);
      this.connectionTimeoutTimer = null;
    }
  }

  // ==================== 消息处理 ====================

  /**
   * 发送消息
   */
  private send(message: WsMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      // 缓存消息等待连接恢复
      this.pendingMessages.push(message);
    }
  }

  /**
   * 刷新待发送消息
   */
  private flushPendingMessages(): void {
    while (this.pendingMessages.length > 0) {
      const message = this.pendingMessages.shift();
      if (message) this.send(message);
    }
  }

  /**
   * 处理收到的消息
   */
  private handleMessage(message: WsMessage): void {
    console.log('[BattleClient] Received:', message.type, message.payload);

    switch (message.type) {
      case WsMessageType.PONG:
        this.emit('pong', message.payload);
        break;

      case WsMessageType.ROOM_CREATE:
        this.handleRoomCreated(message.payload);
        break;

      case WsMessageType.ROOM_JOIN:
        this.handleRoomJoined(message.payload);
        break;

      case WsMessageType.ROOM_UPDATE:
        this.handleRoomUpdate(message.payload);
        break;

      case WsMessageType.ROOM_LEAVE:
        this.handleRoomLeave(message.payload);
        break;

      case WsMessageType.GAME_START:
        this.handleGameStart(message.payload);
        break;

      case WsMessageType.GAME_MOVE:
        this.handleGameMove(message.payload);
        break;

      case WsMessageType.GAME_SYNC:
        this.handleGameSync(message.payload);
        break;

      case WsMessageType.GAME_END:
        this.handleGameEnd(message.payload);
        break;

      case WsMessageType.TURN_START:
        this.handleTurnStart(message.payload);
        break;

      case WsMessageType.TURN_TIMEOUT:
        this.handleTurnTimeout(message.payload);
        break;

      case WsMessageType.ERROR:
        this.emit('error', message.payload);
        break;
    }

    // 广播所有消息
    this.emit('message', message);
  }

  // ==================== 房间管理 ====================

  /**
   * 创建房间
   */
  createRoom(): void {
    this.send({
      type: WsMessageType.ROOM_CREATE,
      payload: { username: this.username },
      timestamp: Date.now(),
    });
  }

  /**
   * 加入房间
   */
  joinRoom(roomId: string): void {
    this.send({
      type: WsMessageType.ROOM_JOIN,
      payload: { roomId, username: this.username },
      timestamp: Date.now(),
    });
  }

  /**
   * 离开房间
   */
  leaveRoom(): void {
    const roomId = this.state.room?.roomId;
    if (roomId) {
      this.send({
        type: WsMessageType.ROOM_LEAVE,
        payload: { roomId },
        timestamp: Date.now(),
        roomId,
      });
    }
    this.resetState();
  }

  // ==================== 游戏操作 ====================

  /**
   * 开始游戏 (房主调用)
   */
  startGame(): void {
    const roomId = this.state.room?.roomId;
    if (roomId) {
      this.send({
        type: WsMessageType.GAME_START,
        payload: { roomId },
        timestamp: Date.now(),
        roomId,
      });
    }
  }

  /**
   * 执行移动
   */
  makeMove(from: Position, to: Position): void {
    const roomId = this.state.room?.roomId;
    if (roomId && this.state.isMyTurn) {
      this.send({
        type: WsMessageType.GAME_MOVE,
        payload: { roomId, from, to },
        timestamp: Date.now(),
        roomId,
      });
    }
  }

  /**
   * 同步棋盘状态
   */
  syncBoard(): void {
    const roomId = this.state.room?.roomId;
    if (roomId) {
      this.send({
        type: WsMessageType.GAME_SYNC,
        payload: { roomId },
        timestamp: Date.now(),
        roomId,
      });
    }
  }

  // ==================== 消息处理器 ====================

  private handleRoomCreated(payload: WsPayload): void {
    if (!payload.roomId) return;
    
    this.state.room = {
      roomId: payload.roomId,
      hostId: this.userId,
      players: [{ userId: this.userId, username: this.username }],
      state: GameState.IDLE,
      maxPlayers: 2,
    };
    this.state.status = 'waiting';
    this.emit('roomCreated', this.state.room);
  }

  private handleRoomJoined(payload: WsPayload): void {
    if (!payload.roomId || !payload.players) return;
    
    this.state.room = {
      roomId: payload.roomId,
      hostId: payload.players[0]?.userId || this.userId,
      players: payload.players,
      state: GameState.IDLE,
      maxPlayers: 2,
    };
    this.state.status = 'waiting';
    this.emit('roomJoined', {
      room: this.state.room,
      players: payload.players,
    });
  }

  private handleRoomUpdate(payload: WsPayload): void {
    if (!this.state.room || !payload.players) return;
    
    this.state.room.players = payload.players;
    this.emit('roomUpdate', this.state.room);
  }

  private handleRoomLeave(payload: WsPayload): void {
    if (payload.userId === this.userId) {
      this.resetState();
    } else if (this.state.room) {
      // 其他玩家离开
      this.state.room.players = this.state.room.players.filter(
        p => p.userId !== payload.userId
      );
    }
    this.emit('playerLeft', payload);
  }

  private handleGameStart(payload: WsPayload): void {
    if (!payload.boards || !payload.players) return;
    
    this.state.status = 'playing';
    this.state.board = payload.boards[this.userId] || null;
    this.state.score = 0;
    
    // 找到对手
    const opponent = payload.players.find((p: { userId: string; username: string }) => p.userId !== this.userId);
    if (opponent) {
      this.state.opponentBoard = payload.boards?.[opponent.userId] || null;
    }

    this.state.currentTurn = payload.currentTurn || null;
    this.state.isMyTurn = payload.currentTurn === this.userId;
    this.state.timeLeft = payload.turnDuration || 10;

    const data: GameStartData = {
      roomId: payload.roomId || '',
      players: payload.players,
      board: this.state.board,
      currentTurn: payload.currentTurn || '',
      turnDuration: payload.turnDuration || 10,
    };

    this.emit('gameStart', data);
  }

  private handleGameMove(payload: WsPayload): void {
    if (!payload.userId) return;
    
    if (payload.userId === this.userId) {
      // 自己的移动结果
      if (payload.board) {
        this.state.board = payload.board;
      }
      if (typeof payload.score === 'number') {
        this.state.score = payload.score;
      }
    } else {
      // 对手的移动
      if (payload.board) {
        this.state.opponentBoard = payload.board;
      }
      if (typeof payload.score === 'number') {
        this.state.opponentScore = payload.score;
      }
      
      const data: MoveData = {
        userId: payload.userId,
        from: payload.from || { row: 0, col: 0 },
        to: payload.to || { row: 0, col: 0 },
        board: payload.board || { gems: [], size: 8 },
        score: payload.score || 0,
        matches: payload.matches || [],
        chainCount: payload.chainCount || 1,
      };
      this.emit('opponentMove', data);
    }
  }

  private handleGameSync(payload: WsPayload): void {
    if (payload.board) {
      this.state.board = payload.board;
    }
    if (typeof payload.score === 'number') {
      this.state.score = payload.score;
    }
    this.state.currentTurn = payload.currentTurn || null;
    this.state.isMyTurn = payload.currentTurn === this.userId;
    this.state.timeLeft = payload.timeLeft || 10;
    this.emit('gameSync', payload);
  }

  private handleGameEnd(payload: WsPayload): void {
    this.state.status = 'ended';
    
    const data: GameEndData = {
      roomId: payload.roomId || '',
      reason: payload.reason || 'complete',
      winner: payload.winner || null,
      rankings: payload.rankings || [],
    };
    
    this.emit('gameEnd', data);
  }

  private handleTurnStart(payload: WsPayload): void {
    this.state.currentTurn = payload.userId || null;
    this.state.isMyTurn = payload.userId === this.userId;
    this.state.timeLeft = payload.turnDuration || 10;
    
    const data: TurnStartData = {
      userId: payload.userId || '',
      username: payload.username || '',
      turnDuration: payload.turnDuration || 10,
      isMyTurn: this.state.isMyTurn,
    };
    
    this.emit('turnStart', data);
  }

  private handleTurnTimeout(payload: WsPayload): void {
    this.emit('turnTimeout', {
      userId: payload.userId,
      username: payload.username,
    });
  }

  // ==================== 状态管理 ====================

  private resetState(): void {
    this.state = {
      room: null,
      board: null,
      score: 0,
      opponentBoard: null,
      opponentScore: 0,
      currentTurn: null,
      timeLeft: 10,
      isMyTurn: false,
      status: 'idle',
    };
  }

  // ==================== Getters ====================

  getState(): BattleState {
    return { ...this.state };
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  isInRoom(): boolean {
    return this.state.room !== null;
  }

  isHost(): boolean {
    return this.state.room?.hostId === this.userId;
  }

  getRoomId(): string | null {
    return this.state.room?.roomId || null;
  }

  getOpponent(): { userId: string; username: string } | null {
    if (!this.state.room) return null;
    return this.state.room.players.find(p => p.userId !== this.userId) || null;
  }
}

export default BattleClient;
