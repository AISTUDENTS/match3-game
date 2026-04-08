/**
 * 消消乐游戏类型定义
 */
/** 宝石颜色类型 */
export declare enum GemColor {
    RED = 0,
    BLUE = 1,
    GREEN = 2,
    YELLOW = 3,
    PURPLE = 4,
    ORANGE = 5,
    RAINBOW = 99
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
    timeLimit?: number;
    obstacles?: Position[];
    specialGems?: boolean;
    difficulty: number;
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
export declare enum ItemType {
    BOMB = "bomb",// 炸弹 - 炸3x3
    REFRESH = "refresh",// 刷新 - 重排
    TIME_EXTEND = "time",// 时间延长
    HINT = "hint",// 提示
    RAINBOW = "rainbow"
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
export declare enum GameState {
    IDLE = "idle",
    PLAYING = "playing",
    PAUSED = "paused",
    GAME_OVER = "game_over",
    VICTORY = "victory"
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
export declare enum WsMessageType {
    ROOM_CREATE = "room:create",
    ROOM_JOIN = "room:join",
    ROOM_LEAVE = "room:leave",
    ROOM_UPDATE = "room:update",
    GAME_START = "game:start",
    GAME_MOVE = "game:move",
    GAME_SYNC = "game:sync",
    GAME_END = "game:end",
    TURN_START = "turn:start",
    TURN_END = "turn:end",
    TURN_TIMEOUT = "turn:timeout",
    PING = "ping",
    PONG = "pong",
    ERROR = "error"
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
    currentTurn: number;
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
