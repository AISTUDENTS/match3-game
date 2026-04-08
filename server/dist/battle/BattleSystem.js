"use strict";
/**
 * 实时对战系统（简化版 - 使用内存存储）
 * - WebSocket房间管理
 * - 10秒轮询计时器
 * - 玩家轮换逻辑
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BattleSystem = void 0;
const ws_1 = require("ws");
const types_1 = require("../types");
class BattleSystem {
    constructor(engine) {
        this.rooms = new Map();
        this.playerRooms = new Map();
        this.turnTimers = new Map();
        this.TURN_DURATION = 10000;
        this.MAX_PLAYERS = 2;
        // WebSocket连接映射
        this.connections = new Map();
        this.engine = engine;
    }
    /**
     * 注册WebSocket连接
     */
    registerConnection(userId, ws) {
        this.connections.set(userId, ws);
        ws.on('close', () => {
            this.handleDisconnect(userId);
        });
    }
    /**
     * 处理断开连接
     */
    handleDisconnect(userId) {
        this.connections.delete(userId);
        const roomId = this.playerRooms.get(userId);
        if (roomId) {
            this.leaveRoom(userId, roomId);
        }
    }
    // ==================== 房间管理 ====================
    /**
     * 创建房间
     */
    createRoom(hostId, hostName) {
        // 检查玩家是否已在其他房间
        const existingRoom = this.playerRooms.get(hostId);
        if (existingRoom) {
            this.leaveRoom(hostId, existingRoom);
        }
        const roomId = `room_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const host = {
            userId: hostId,
            username: hostName,
            score: 0,
            items: new Map(),
            currentLevel: 1,
        };
        const room = {
            roomId,
            hostId,
            players: [host],
            state: types_1.GameState.IDLE,
            currentTurn: 0,
            turnTimeLeft: this.TURN_DURATION / 1000,
            boards: new Map(),
            scores: new Map(),
            createdAt: new Date(),
            maxPlayers: this.MAX_PLAYERS,
        };
        this.rooms.set(roomId, room);
        this.playerRooms.set(hostId, roomId);
        // 为房主创建棋盘
        const board = this.engine.createBoard();
        room.boards.set(hostId, board);
        room.scores.set(hostId, 0);
        this.broadcastToRoom(roomId, {
            type: types_1.WsMessageType.ROOM_CREATE,
            payload: { roomId, hostId },
            timestamp: Date.now(),
            roomId,
        });
        return room;
    }
    /**
     * 加入房间
     */
    joinRoom(userId, username, roomId) {
        const room = this.rooms.get(roomId);
        if (!room) {
            return { success: false, error: '房间不存在' };
        }
        if (room.players.length >= room.maxPlayers) {
            return { success: false, error: '房间已满' };
        }
        if (room.state !== types_1.GameState.IDLE) {
            return { success: false, error: '游戏已开始' };
        }
        // 检查玩家是否已在其他房间
        const existingRoom = this.playerRooms.get(userId);
        if (existingRoom && existingRoom !== roomId) {
            this.leaveRoom(userId, existingRoom);
        }
        const player = {
            userId,
            username,
            score: 0,
            items: new Map(),
            currentLevel: 1,
        };
        room.players.push(player);
        this.playerRooms.set(userId, roomId);
        // 为新玩家创建棋盘
        const board = this.engine.createBoard();
        room.boards.set(userId, board);
        room.scores.set(userId, 0);
        this.broadcastToRoom(roomId, {
            type: types_1.WsMessageType.ROOM_JOIN,
            payload: {
                roomId,
                userId,
                username,
                players: room.players.map((p) => ({ userId: p.userId, username: p.username })),
            },
            timestamp: Date.now(),
            roomId,
        });
        return { success: true, room };
    }
    /**
     * 离开房间
     */
    leaveRoom(userId, roomId) {
        const room = this.rooms.get(roomId);
        if (!room)
            return false;
        // 清除计时器
        this.clearTurnTimer(roomId);
        // 移除玩家
        room.players = room.players.filter((p) => p.userId !== userId);
        this.playerRooms.delete(userId);
        room.boards.delete(userId);
        room.scores.delete(userId);
        // 如果是房主且还有其他玩家，转移房主
        if (room.hostId === userId && room.players.length > 0) {
            room.hostId = room.players[0].userId;
        }
        // 广播离开消息
        if (room.players.length > 0) {
            this.broadcastToRoom(roomId, {
                type: types_1.WsMessageType.ROOM_LEAVE,
                payload: { userId, roomId },
                timestamp: Date.now(),
                roomId,
            });
            // 如果游戏已经开始，结束游戏
            if (room.state === types_1.GameState.PLAYING) {
                this.endGame(roomId, 'player_leave');
            }
        }
        else {
            // 房间空了，删除房间
            this.clearTurnTimer(roomId);
            this.rooms.delete(roomId);
        }
        return true;
    }
    /**
     * 获取房间信息
     */
    getRoom(roomId) {
        return this.rooms.get(roomId) || null;
    }
    /**
     * 获取玩家所在房间
     */
    getPlayerRoom(userId) {
        const roomId = this.playerRooms.get(userId);
        if (!roomId)
            return null;
        return this.rooms.get(roomId) || null;
    }
    /**
     * 获取所有房间列表
     */
    getAllRooms() {
        return Array.from(this.rooms.values());
    }
    // ==================== 游戏逻辑 ====================
    /**
     * 开始游戏
     */
    startGame(roomId) {
        const room = this.rooms.get(roomId);
        if (!room)
            return false;
        if (room.players.length < 2) {
            return false;
        }
        room.state = types_1.GameState.PLAYING;
        room.currentTurn = 0;
        room.turnTimeLeft = this.TURN_DURATION / 1000;
        // 重置所有玩家棋盘和分数
        for (const player of room.players) {
            const board = this.engine.createBoard();
            room.boards.set(player.userId, board);
            room.scores.set(player.userId, 0);
            player.score = 0;
        }
        this.broadcastToRoom(roomId, {
            type: types_1.WsMessageType.GAME_START,
            payload: {
                roomId,
                players: room.players.map((p) => ({
                    userId: p.userId,
                    username: p.username,
                })),
                boards: Object.fromEntries(room.boards),
                currentTurn: room.players[0].userId,
                turnDuration: this.TURN_DURATION / 1000,
            },
            timestamp: Date.now(),
            roomId,
        });
        // 启动第一个玩家的计时器
        this.startTurnTimer(roomId);
        return true;
    }
    /**
     * 处理玩家移动
     */
    handleMove(userId, roomId, from, to) {
        const room = this.rooms.get(roomId);
        if (!room) {
            return { success: false, error: '房间不存在' };
        }
        if (room.state !== types_1.GameState.PLAYING) {
            return { success: false, error: '游戏未开始' };
        }
        // 检查是否轮到该玩家
        const currentPlayer = room.players[room.currentTurn];
        if (currentPlayer.userId !== userId) {
            return { success: false, error: '未轮到你的回合' };
        }
        const board = room.boards.get(userId);
        if (!board) {
            return { success: false, error: '棋盘不存在' };
        }
        // 执行移动
        const moveSuccess = this.engine.swapGems(board, { from, to });
        if (!moveSuccess) {
            return { success: false, error: '无效的移动' };
        }
        // 处理匹配
        const { board: newBoard, matches, chainCount } = this.engine.processMatches(board);
        // 计算得分
        const matchScore = matches.reduce((sum, m) => sum + m.length * 10 * chainCount, 0);
        const currentScore = room.scores.get(userId) || 0;
        const newScore = currentScore + matchScore;
        room.boards.set(userId, newBoard);
        room.scores.set(userId, newScore);
        currentPlayer.score = newScore;
        // 广播移动结果
        this.broadcastToRoom(roomId, {
            type: types_1.WsMessageType.GAME_MOVE,
            payload: {
                userId,
                from,
                to,
                board: newBoard,
                score: newScore,
                matches,
                chainCount,
            },
            timestamp: Date.now(),
            roomId,
        });
        // 清除当前计时器并切换到下一回合
        this.clearTurnTimer(roomId);
        this.nextTurn(roomId);
        return {
            success: true,
            result: {
                board: newBoard,
                score: newScore,
                matches,
                chainCount,
            },
        };
    }
    /**
     * 切换到下一回合
     */
    nextTurn(roomId) {
        const room = this.rooms.get(roomId);
        if (!room || room.state !== types_1.GameState.PLAYING)
            return;
        room.currentTurn = (room.currentTurn + 1) % room.players.length;
        room.turnTimeLeft = this.TURN_DURATION / 1000;
        const nextPlayer = room.players[room.currentTurn];
        this.broadcastToRoom(roomId, {
            type: types_1.WsMessageType.TURN_START,
            payload: {
                userId: nextPlayer.userId,
                username: nextPlayer.username,
                turnDuration: this.TURN_DURATION / 1000,
            },
            timestamp: Date.now(),
            roomId,
        });
        this.startTurnTimer(roomId);
    }
    /**
     * 启动回合计时器
     */
    startTurnTimer(roomId) {
        this.clearTurnTimer(roomId);
        const startTime = Date.now();
        const timer = setInterval(() => {
            const room = this.rooms.get(roomId);
            if (!room || room.state !== types_1.GameState.PLAYING) {
                this.clearTurnTimer(roomId);
                return;
            }
            const elapsed = (Date.now() - startTime) / 1000;
            room.turnTimeLeft = Math.max(0, (this.TURN_DURATION / 1000) - elapsed);
            if (room.turnTimeLeft <= 0) {
                this.handleTurnTimeout(roomId);
            }
        }, 1000);
        this.turnTimers.set(roomId, timer);
    }
    /**
     * 清除回合计时器
     */
    clearTurnTimer(roomId) {
        const timer = this.turnTimers.get(roomId);
        if (timer) {
            clearInterval(timer);
            this.turnTimers.delete(roomId);
        }
    }
    /**
     * 处理回合超时
     */
    handleTurnTimeout(roomId) {
        const room = this.rooms.get(roomId);
        if (!room || room.state !== types_1.GameState.PLAYING)
            return;
        const currentPlayer = room.players[room.currentTurn];
        this.broadcastToRoom(roomId, {
            type: types_1.WsMessageType.TURN_TIMEOUT,
            payload: {
                userId: currentPlayer.userId,
                username: currentPlayer.username,
            },
            timestamp: Date.now(),
            roomId,
        });
        this.nextTurn(roomId);
    }
    /**
     * 同步棋盘状态
     */
    syncBoard(userId, roomId) {
        const room = this.rooms.get(roomId);
        if (!room)
            return null;
        const board = room.boards.get(userId);
        if (!board)
            return null;
        const currentPlayer = room.players[room.currentTurn];
        return {
            board,
            score: room.scores.get(userId) || 0,
            currentTurn: currentPlayer.userId,
            timeLeft: room.turnTimeLeft,
        };
    }
    /**
     * 结束游戏
     */
    endGame(roomId, reason) {
        const room = this.rooms.get(roomId);
        if (!room)
            return null;
        room.state = types_1.GameState.GAME_OVER;
        this.clearTurnTimer(roomId);
        // 计算排名
        const rankings = room.players
            .map((p) => ({
            userId: p.userId,
            username: p.username,
            score: room.scores.get(p.userId) || 0,
        }))
            .sort((a, b) => b.score - a.score);
        const winner = rankings.length > 0
            ? room.players.find((p) => p.userId === rankings[0].userId)
            : undefined;
        this.broadcastToRoom(roomId, {
            type: types_1.WsMessageType.GAME_END,
            payload: {
                roomId,
                reason,
                winner: winner ? { userId: winner.userId, username: winner.username } : null,
                rankings,
            },
            timestamp: Date.now(),
            roomId,
        });
        return {
            winner,
            rankings,
        };
    }
    // ==================== WebSocket通信 ====================
    /**
     * 广播消息到房间所有玩家
     */
    broadcastToRoom(roomId, message) {
        const room = this.rooms.get(roomId);
        if (!room)
            return;
        const data = JSON.stringify(message);
        for (const player of room.players) {
            const ws = this.connections.get(player.userId);
            if (ws && ws.readyState === ws_1.WebSocket.OPEN) {
                ws.send(data);
            }
        }
    }
    /**
     * 发送消息给指定玩家
     */
    sendToPlayer(userId, message) {
        const ws = this.connections.get(userId);
        if (ws && ws.readyState === ws_1.WebSocket.OPEN) {
            ws.send(JSON.stringify(message));
            return true;
        }
        return false;
    }
    /**
     * 处理WebSocket消息
     */
    handleMessage(userId, message) {
        const { type, payload } = message;
        switch (type) {
            case types_1.WsMessageType.ROOM_CREATE:
                this.createRoom(userId, payload.username);
                break;
            case types_1.WsMessageType.ROOM_JOIN:
                this.joinRoom(userId, payload.username, payload.roomId);
                break;
            case types_1.WsMessageType.ROOM_LEAVE:
                if (payload.roomId) {
                    this.leaveRoom(userId, payload.roomId);
                }
                break;
            case types_1.WsMessageType.GAME_START:
                if (payload.roomId) {
                    this.startGame(payload.roomId);
                }
                break;
            case types_1.WsMessageType.GAME_MOVE:
                if (payload.roomId) {
                    this.handleMove(userId, payload.roomId, payload.from, payload.to);
                }
                break;
            case types_1.WsMessageType.GAME_SYNC:
                if (payload.roomId) {
                    const sync = this.syncBoard(userId, payload.roomId);
                    if (sync) {
                        this.sendToPlayer(userId, {
                            type: types_1.WsMessageType.GAME_SYNC,
                            payload: sync,
                            timestamp: Date.now(),
                            roomId: payload.roomId,
                        });
                    }
                }
                break;
            case types_1.WsMessageType.PING:
                this.sendToPlayer(userId, {
                    type: types_1.WsMessageType.PONG,
                    payload: { timestamp: Date.now() },
                    timestamp: Date.now(),
                });
                break;
        }
    }
    /**
     * 清理过期房间
     */
    cleanupRooms(maxIdleMinutes = 30) {
        const now = Date.now();
        const maxIdleMs = maxIdleMinutes * 60 * 1000;
        for (const [roomId, room] of this.rooms) {
            const idleTime = now - room.createdAt.getTime();
            if (idleTime > maxIdleMs && room.players.length === 0) {
                this.clearTurnTimer(roomId);
                this.rooms.delete(roomId);
            }
        }
    }
}
exports.BattleSystem = BattleSystem;
//# sourceMappingURL=BattleSystem.js.map