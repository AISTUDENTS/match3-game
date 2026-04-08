/**
 * 实时对战系统（简化版 - 使用内存存储）
 * - WebSocket房间管理
 * - 10秒轮询计时器
 * - 玩家轮换逻辑
 */
import { WebSocket } from 'ws';
import { BattleRoom, Player, Board, WsMessage, Position } from '../types';
import { GameEngine } from '../engine/GameEngine';
export declare class BattleSystem {
    private rooms;
    private playerRooms;
    private engine;
    private turnTimers;
    private readonly TURN_DURATION;
    private readonly MAX_PLAYERS;
    private connections;
    constructor(engine: GameEngine);
    /**
     * 注册WebSocket连接
     */
    registerConnection(userId: string, ws: WebSocket): void;
    /**
     * 处理断开连接
     */
    private handleDisconnect;
    /**
     * 创建房间
     */
    createRoom(hostId: string, hostName: string): BattleRoom;
    /**
     * 加入房间
     */
    joinRoom(userId: string, username: string, roomId: string): {
        success: boolean;
        room?: BattleRoom;
        error?: string;
    };
    /**
     * 离开房间
     */
    leaveRoom(userId: string, roomId: string): boolean;
    /**
     * 获取房间信息
     */
    getRoom(roomId: string): BattleRoom | null;
    /**
     * 获取玩家所在房间
     */
    getPlayerRoom(userId: string): BattleRoom | null;
    /**
     * 获取所有房间列表
     */
    getAllRooms(): BattleRoom[];
    /**
     * 开始游戏
     */
    startGame(roomId: string): boolean;
    /**
     * 处理玩家移动
     */
    handleMove(userId: string, roomId: string, from: Position, to: Position): {
        success: boolean;
        error?: string;
        result?: {
            board: Board;
            score: number;
            matches: any[];
            chainCount: number;
        };
    };
    /**
     * 切换到下一回合
     */
    private nextTurn;
    /**
     * 启动回合计时器
     */
    private startTurnTimer;
    /**
     * 清除回合计时器
     */
    private clearTurnTimer;
    /**
     * 处理回合超时
     */
    private handleTurnTimeout;
    /**
     * 同步棋盘状态
     */
    syncBoard(userId: string, roomId: string): {
        board: Board;
        score: number;
        currentTurn: string;
        timeLeft: number;
    } | null;
    /**
     * 结束游戏
     */
    endGame(roomId: string, reason: 'complete' | 'player_leave' | 'timeout'): {
        winner?: Player;
        rankings: {
            userId: string;
            username: string;
            score: number;
        }[];
    } | null;
    /**
     * 广播消息到房间所有玩家
     */
    private broadcastToRoom;
    /**
     * 发送消息给指定玩家
     */
    sendToPlayer(userId: string, message: WsMessage): boolean;
    /**
     * 处理WebSocket消息
     */
    handleMessage(userId: string, message: WsMessage): void;
    /**
     * 清理过期房间
     */
    cleanupRooms(maxIdleMinutes?: number): void;
}
