/**
 * 更新的对战模式管理器
 * Updated Multiplayer Manager
 * 
 * 基于BattleClient的新WebSocket协议
 * 兼容原有接口
 */

import { EventEmitter } from '../utils/EventEmitter';
import { BattleClient } from '../api/BattleClient';
import { Player, Room } from '../types';
import { BattleRoom, BattleState, Position } from '../api/types';

interface MultiplayerState {
    currentRoom: Room | null;
    opponent: Player | null;
    isHost: boolean;
    matchStatus: 'idle' | 'waiting' | 'playing' | 'ended';
    countdown: number;
    opponentScore: number;
    isConnected: boolean;
    isMyTurn: boolean;
    timeLeft: number;
}

export class MultiplayerManager extends EventEmitter {
    private client: BattleClient | null = null;
    private state: MultiplayerState;
    private userId: string;
    private username: string;
    private serverUrl: string = 'ws://localhost:3000';

    constructor(userId?: string, username?: string) {
        super();
        this.userId = userId || this.generateGuestId();
        this.username = username || `Guest_${Math.floor(Math.random() * 10000)}`;
        
        this.state = {
            currentRoom: null,
            opponent: null,
            isHost: false,
            matchStatus: 'idle',
            countdown: 60,
            opponentScore: 0,
            isConnected: false,
            isMyTurn: false,
            timeLeft: 10,
        };
    }

    private generateGuestId(): string {
        return `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    // ==================== 连接管理 ====================

    /**
     * 连接到对战服务器
     */
    async connect(userId?: string, username?: string): Promise<void> {
        if (userId) this.userId = userId;
        if (username) this.username = username;

        // 如果已有连接，先断开
        if (this.client) {
            this.client.disconnect();
        }

        this.client = new BattleClient(this.userId, this.username);
        this.setupEventListeners();

        try {
            await this.client.connect();
            this.state.isConnected = true;
            this.emit('connected');
        } catch (error) {
            this.state.isConnected = false;
            throw error;
        }
    }

    private setupEventListeners(): void {
        if (!this.client) return;

        this.client.on('connected', () => {
            this.state.isConnected = true;
            this.emit('connected');
        });

        this.client.on('disconnected', () => {
            this.state.isConnected = false;
            this.state.matchStatus = 'idle';
            this.emit('disconnected');
        });

        this.client.on('reconnecting', (data) => {
            this.emit('reconnecting', data);
        });

        this.client.on('roomCreated', (room: BattleRoom) => {
            this.state.isHost = true;
            this.state.currentRoom = this.convertRoom(room);
            this.state.matchStatus = 'waiting';
            this.emit('roomCreated', { room: this.state.currentRoom });
        });

        this.client.on('roomJoined', (data: { room: BattleRoom; players: any[] }) => {
            this.state.isHost = data.room.hostId === this.userId;
            this.state.currentRoom = this.convertRoom(data.room);
            
            // 设置对手
            const opponent = data.players.find(p => p.userId !== this.userId);
            if (opponent) {
                this.state.opponent = {
                    id: opponent.userId,
                    name: opponent.username,
                    avatar: '',
                    score: 0,
                    rank: 0,
                };
            }
            
            this.state.matchStatus = 'waiting';
            this.emit('roomJoined', { room: this.state.currentRoom, opponent: this.state.opponent });
        });

        this.client.on('playerJoined', (player: { userId: string; username: string }) => {
            this.state.opponent = {
                id: player.userId,
                name: player.username,
                avatar: '',
                score: 0,
                rank: 0,
            };
            this.emit('playerJoined', this.state.opponent);
        });

        this.client.on('playerLeft', (data: { userId: string }) => {
            if (this.state.opponent?.id === data.userId) {
                this.state.opponent = null;
            }
            this.emit('playerLeft', data);
        });

        this.client.on('gameStart', (data: any) => {
            this.state.matchStatus = 'playing';
            this.state.countdown = data.turnDuration || 60;
            this.state.isMyTurn = data.currentTurn === this.userId;
            this.emit('matchStart', data);
        });

        this.client.on('turnStart', (data: { userId: string; username: string; turnDuration: number; isMyTurn: boolean }) => {
            this.state.isMyTurn = data.isMyTurn;
            this.state.timeLeft = data.turnDuration;
            this.emit('turnStart', data);
        });

        this.client.on('opponentMove', (data: any) => {
            this.state.opponentScore = data.score;
            this.emit('opponentMove', data);
        });

        this.client.on('gameEnd', (data: any) => {
            this.state.matchStatus = 'ended';
            this.emit('matchEnd', data);
        });

        this.client.on('error', (error: any) => {
            this.emit('error', error);
        });
    }

    private convertRoom(battleRoom: BattleRoom): Room {
        return {
            id: battleRoom.roomId,
            name: `Room_${battleRoom.roomId.substr(0, 8)}`,
            host: { id: battleRoom.hostId, name: '', avatar: '', score: 0, rank: 0 },
            players: battleRoom.players.map(p => ({
                id: p.userId,
                name: p.username,
                avatar: '',
                score: 0,
                rank: 0,
            })),
            status: this.convertStatus(battleRoom.state),
            maxPlayers: battleRoom.maxPlayers,
        };
    }

    private convertStatus(state: string): 'waiting' | 'playing' | 'ended' {
        switch (state) {
            case 'playing': return 'playing';
            case 'game_over':
            case 'victory': return 'ended';
            default: return 'waiting';
        }
    }

    // ==================== 房间操作 ====================

    /**
     * 创建房间
     */
    createRoom(roomName?: string): void {
        if (!this.client) {
            throw new Error('Not connected to server');
        }
        this.client.createRoom();
    }

    /**
     * 加入房间
     */
    joinRoom(roomId: string): void {
        if (!this.client) {
            throw new Error('Not connected to server');
        }
        this.client.joinRoom(roomId);
    }

    /**
     * 快速匹配 (暂未实现，使用创建房间)
     */
    quickMatch(): void {
        this.createRoom();
    }

    /**
     * 离开房间
     */
    leaveRoom(): void {
        if (this.client) {
            this.client.leaveRoom();
        }
        this.state.currentRoom = null;
        this.state.opponent = null;
        this.state.matchStatus = 'idle';
        this.state.isHost = false;
    }

    /**
     * 准备开始 (房主调用开始游戏)
     */
    ready(): void {
        if (this.client && this.state.isHost) {
            this.client.startGame();
        }
    }

    // ==================== 游戏操作 ====================

    /**
     * 同步分数
     */
    syncScore(score: number, combo: number): void {
        // 分数通过move自动同步
        this.emit('scoreSync', { score, combo });
    }

    /**
     * 同步棋盘移动
     */
    syncBoardMove(from: { row: number; col: number }, to: { row: number; col: number }): void {
        if (this.client && this.state.isMyTurn) {
            this.client.makeMove(from as Position, to as Position);
        }
    }

    /**
     * 游戏结束
     */
    gameEnd(finalScore: number): void {
        // 游戏结束由服务器判断
        this.emit('gameEnd', { score: finalScore });
    }

    /**
     * 发送聊天消息
     */
    sendChat(message: string): void {
        // 聊天功能暂未实现
        console.log('Chat:', message);
    }

    // ==================== 状态获取 ====================

    getState(): MultiplayerState {
        return { ...this.state };
    }

    isConnected(): boolean {
        return this.state.isConnected && this.client?.isConnected() || false;
    }

    isMyTurn(): boolean {
        return this.state.isMyTurn;
    }

    getTimeLeft(): number {
        return this.state.timeLeft;
    }

    /**
     * 获取房间列表 (暂未实现)
     */
    requestRoomList(): void {
        // 服务器暂未提供房间列表接口
        this.emit('roomList', { rooms: [] });
    }

    /**
     * 断开连接
     */
    disconnect(): void {
        if (this.client) {
            this.client.disconnect();
            this.client = null;
        }
        this.state.isConnected = false;
        this.state.matchStatus = 'idle';
    }
}

export default MultiplayerManager;
