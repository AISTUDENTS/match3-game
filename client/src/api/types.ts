/**
 * API相关类型定义
 * API Type Definitions
 */

// 从服务端重新导出类型
export enum GemColor {
  RED = 0,
  BLUE = 1,
  GREEN = 2,
  YELLOW = 3,
  PURPLE = 4,
  ORANGE = 5,
  RAINBOW = 99,
}

export enum ItemType {
  BOMB = 'bomb',
  REFRESH = 'refresh',
  TIME_EXTEND = 'time',
  HINT = 'hint',
  RAINBOW = 'rainbow',
}

export enum GameState {
  IDLE = 'idle',
  PLAYING = 'playing',
  PAUSED = 'paused',
  GAME_OVER = 'game_over',
  VICTORY = 'victory',
}

export enum WsMessageType {
  ROOM_CREATE = 'room:create',
  ROOM_JOIN = 'room:join',
  ROOM_LEAVE = 'room:leave',
  ROOM_UPDATE = 'room:update',
  GAME_START = 'game:start',
  GAME_MOVE = 'game:move',
  GAME_SYNC = 'game:sync',
  GAME_END = 'game:end',
  TURN_START = 'turn:start',
  TURN_END = 'turn:end',
  TURN_TIMEOUT = 'turn:timeout',
  PING = 'ping',
  PONG = 'pong',
  ERROR = 'error',
  INVITE_SEND = 'invite:send',
  INVITE_ACCEPT = 'invite:accept',
  INVITE_DECLINE = 'invite:decline',
}

export interface Position {
  row: number;
  col: number;
}

export interface Gem {
  color: GemColor;
  id: string;
  isObstacle?: boolean;
  isSpecial?: boolean;
}

export interface Board {
  gems: (Gem | null)[][];
  size: number;
}

export interface LevelConfig {
  levelId: number;
  targetScore: number;
  maxMoves: number;
  timeLimit?: number;
  obstacles?: Position[];
  specialGems?: boolean;
  difficulty: number;
}

export interface LevelProgress {
  levelId: number;
  stars: number;
  bestScore: number;
  unlocked: boolean;
  completedAt?: Date;
}

export interface Item {
  type: ItemType;
  count: number;
  cost?: number;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  score: number;
  timestamp: Date;
  region?: string;
}

export interface MatchResult {
  positions: Position[];
  color: GemColor;
  length: number;
  isSpecial?: boolean;
}

export interface Move {
  from: Position;
  to: Position;
}

// API响应包装
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// 游戏会话
export interface GameSession {
  sessionId: string;
  board: Board;
  config: {
    targetScore: number;
    maxMoves: number;
    timeLimit?: number;
  };
}

// 移动结果
export interface MoveResult {
  success: boolean;
  board: Board;
  score: number;
  movesLeft: number;
  matches: MatchResult[];
  chainCount: number;
  combo: number;
  gameOver: boolean;
  victory: boolean;
  stars?: number;
  unlockedLevels?: number[];
  delta?: number;
}

// 提示结果
export interface HintResult {
  hints: [Position, Position] | null;
}

// 道具使用结果
export interface ItemUseResult {
  success: boolean;
  newBoard?: Board;
  newTimeLeft?: number;
  hints?: Array<{ from: Position; to: Position }>;
  message?: string;
}

// 玩家分数
export interface PlayerScore {
  totalScore: number;
  levelScores: Array<{
    levelId: number;
    score: number;
    bestScore: number;
    attempts: number;
  }>;
}

// 排行榜查询参数
export interface LeaderboardQuery {
  top?: number;
  levelId?: number;
  region?: string;
}

// 玩家排名
export interface PlayerRank {
  rank: number;
  score: number;
  username: string;
}

// 好友
export interface Friend {
  userId: string;
  username: string;
  avatar: string;
  status: 'online' | 'offline' | 'playing';
  lastSeen?: Date;
  currentLevel?: number;
}

// 玩家信息
export interface Player {
  userId: string;
  username: string;
  score: number;
  items: Map<ItemType, number>;
  currentLevel: number;
  region?: string;
}

// 对战房间
export interface BattleRoom {
  roomId: string;
  hostId: string;
  players: Array<{
    userId: string;
    username: string;
  }>;
  state: GameState;
  maxPlayers: number;
}

// WebSocket消息Payload类型
export interface WsPayload {
  // 房间相关
  roomId?: string;
  username?: string;
  userId?: string;
  players?: Array<{ userId: string; username: string }>;
  hostId?: string;
  
  // 游戏相关
  from?: Position;
  to?: Position;
  board?: Board;
  boards?: Record<string, Board>;
  score?: number;
  matches?: MatchResult[];
  chainCount?: number;
  currentTurn?: string;
  turnDuration?: number;
  timeLeft?: number;
  
  // 结束相关
  reason?: 'complete' | 'player_leave' | 'timeout';
  winner?: { userId: string; username: string } | null;
  rankings?: Array<{ userId: string; username: string; score: number }>;
  
  // 系统相关
  message?: string;
  timestamp?: number;
  
  // 邀请相关
  friendId?: string;
}

// WebSocket消息
export interface WsMessage {
  type: WsMessageType;
  payload: WsPayload;
  timestamp: number;
  roomId?: string;
}

// 对战状态
export interface BattleState {
  room: BattleRoom | null;
  board: Board | null;
  score: number;
  opponentBoard: Board | null;
  opponentScore: number;
  currentTurn: string | null;
  timeLeft: number;
  isMyTurn: boolean;
  status: 'idle' | 'waiting' | 'playing' | 'ended';
}

// 网络状态
export interface NetworkState {
  isOnline: boolean;
  isConnecting: boolean;
  lastSyncTime: number;
  pendingActions: number;
}

// 错误数据类型
export interface ApiErrorData {
  error?: string;
  message?: string;
  code?: string;
  details?: Record<string, unknown>;
}

// 请求数据类型
export type RequestData = Record<string, unknown> | unknown[] | undefined;
