/**
 * 消消乐游戏类型定义
 */

/** 宝石颜色类型 */
export enum GemColor {
  RED = 0,
  BLUE = 1,
  GREEN = 2,
  YELLOW = 3,
  PURPLE = 4,
  ORANGE = 5,
  RAINBOW = 99, // 彩虹球通配符
}

/** 宝石类型 */
export interface Gem {
  color: GemColor;
  id: string;
  isObstacle?: boolean;
  isSpecial?: boolean;
}

/** 位置坐标 */
export interface Position {
  row: number;
  col: number;
}

/** 匹配结果 */
export interface MatchResult {
  positions: Position[];
  color: GemColor;
  length: number;
  isSpecial?: boolean;
}

/** 移动操作 */
export interface Move {
  from: Position;
  to: Position;
}

/** 游戏板状态 */
export interface Board {
  gems: (Gem | null)[][];
  size: number;
}

/** 关卡配置 */
export interface LevelConfig {
  levelId: number;
  targetScore: number;
  maxMoves: number;
  timeLimit?: number; // 秒，可选
  obstacles?: Position[];
  specialGems?: boolean;
  difficulty: number; // 1-10
}

/** 关卡进度 */
export interface LevelProgress {
  levelId: number;
  stars: number;
  bestScore: number;
  unlocked: boolean;
  completedAt?: Date;
}

/** 道具类型 */
export enum ItemType {
  BOMB = 'bomb',           // 炸弹 - 炸3x3
  REFRESH = 'refresh',     // 刷新 - 重排
  TIME_EXTEND = 'time',    // 时间延长
  HINT = 'hint',           // 提示
  RAINBOW = 'rainbow',     // 彩虹球
}

/** 道具定义 */
export interface Item {
  type: ItemType;
  count: number;
  cost?: number;
}

/** 得分记录 */
export interface ScoreRecord {
  userId: string;
  levelId: number;
  score: number;
  moves: number;
  timestamp: Date;
  combo: number;
  itemsUsed: ItemType[];
}

/** 排行榜条目 */
export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  score: number;
  timestamp: Date;
  region?: string;
}

/** 玩家状态 */
export interface Player {
  userId: string;
  username: string;
  score: number;
  items: Map<ItemType, number>;
  currentLevel: number;
  region?: string;
}

/** 游戏状态 */
export enum GameState {
  IDLE = 'idle',
  PLAYING = 'playing',
  PAUSED = 'paused',
  GAME_OVER = 'game_over',
  VICTORY = 'victory',
}

/** 游戏会话 */
export interface GameSession {
  sessionId: string;
  userId: string;
  levelId: number;
  board: Board;
  score: number;
  movesLeft: number;
  state: GameState;
  combo: number;
  createdAt: Date;
}

/** WebSocket消息类型 */
export enum WsMessageType {
  // 房间管理
  ROOM_CREATE = 'room:create',
  ROOM_JOIN = 'room:join',
  ROOM_LEAVE = 'room:leave',
  ROOM_UPDATE = 'room:update',
  
  // 游戏操作
  GAME_START = 'game:start',
  GAME_MOVE = 'game:move',
  GAME_SYNC = 'game:sync',
  GAME_END = 'game:end',
  
  // 实时对战
  TURN_START = 'turn:start',
  TURN_END = 'turn:end',
  TURN_TIMEOUT = 'turn:timeout',
  
  // 系统
  PING = 'ping',
  PONG = 'pong',
  ERROR = 'error',
}

/** WebSocket消息 */
export interface WsMessage {
  type: WsMessageType;
  payload: any;
  timestamp: number;
  roomId?: string;
}

/** 对战房间 */
export interface BattleRoom {
  roomId: string;
  hostId: string;
  players: Player[];
  state: GameState;
  currentTurn: number; // 当前轮到哪个玩家
  turnTimeLeft: number;
  boards: Map<string, Board>;
  scores: Map<string, number>;
  createdAt: Date;
  maxPlayers: number;
}

/** 难度参数 */
export interface DifficultyParams {
  targetScoreBase: number;
  targetScoreMultiplier: number;
  maxMovesBase: number;
  obstacleChance: number;
  specialGemChance: number;
}
