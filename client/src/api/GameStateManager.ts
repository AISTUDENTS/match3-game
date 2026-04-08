/**
 * 游戏状态同步管理器
 * Game State Sync Manager
 * 
 * 功能:
 * - 游戏开始/结束调用服务端API
 * - 分数提交
 * - 关卡进度保存
 * - 道具使用同步
 * - 离线支持
 */

import { EventEmitter } from '../utils/EventEmitter';
import { GameAPI, LevelAPI, ScoreAPI, ItemsAPI } from '../api';
import { cacheManager } from '../api/cache';
import { ApiError } from '../api/client';
import {
  GameSession,
  MoveResult,
  ItemUseResult,
  Position,
  LevelProgress,
} from '../api/types';

// 游戏状态
interface GameStatus {
    isPlaying: boolean;
    sessionId: string | null;
    userId: string;
    levelId: number;
    score: number;
    movesLeft: number;
    combo: number;
    itemsUsed: string[];
    startTime: number;
}

// 待同步的操作
interface PendingOperation {
    type: 'move' | 'item' | 'game_end';
    data: any;
    timestamp: number;
}

export class GameStateManager extends EventEmitter {
    private status: GameStatus;
    private userId: string;
    private pendingOps: PendingOperation[] = [];
    private session: GameSession | null = null;

    constructor(userId: string = '') {
        super();
        this.userId = userId;
        this.status = {
            isPlaying: false,
            sessionId: null,
            userId,
            levelId: 0,
            score: 0,
            movesLeft: 0,
            combo: 0,
            itemsUsed: [],
            startTime: 0,
        };

        // 尝试恢复未完成的游戏
        this.restoreGameState();
    }

    setUserId(userId: string): void {
        this.userId = userId;
        this.status.userId = userId;
    }

    // ==================== 游戏生命周期 ====================

    /**
     * 开始新游戏
     * @param levelId 关卡ID
     * @returns 游戏会话
     */
    async startGame(levelId: number): Promise<GameSession> {
        if (!this.userId) {
            throw new Error('User ID not set');
        }

        // 如果有进行中的游戏，先结束
        if (this.status.isPlaying) {
            await this.forfeitGame();
        }

        try {
            // 调用API开始游戏
            this.session = await GameAPI.startGame(this.userId, levelId);
            
            this.status = {
                isPlaying: true,
                sessionId: this.session.sessionId,
                userId: this.userId,
                levelId,
                score: 0,
                movesLeft: this.session.config.maxMoves,
                combo: 0,
                itemsUsed: [],
                startTime: Date.now(),
            };

            // 保存游戏状态到本地
            this.saveGameState();

            this.emit('gameStarted', {
                session: this.session,
                status: this.status,
            });

            return this.session;
        } catch (error) {
            // 离线模式下使用本地游戏
            if (error instanceof ApiError && !navigator.onLine) {
                return this.startOfflineGame(levelId);
            }
            throw error;
        }
    }

    /**
     * 开始离线游戏
     */
    private startOfflineGame(levelId: number): GameSession {
        // 生成本地会话
        const sessionId = `offline_${Date.now()}`;
        const board = this.generateOfflineBoard();

        this.session = {
            sessionId,
            board,
            config: {
                targetScore: 1000 * levelId,
                maxMoves: 20 + levelId * 2,
                timeLimit: 120,
            },
        };

        this.status = {
            isPlaying: true,
            sessionId,
            userId: this.userId,
            levelId,
            score: 0,
            movesLeft: this.session.config.maxMoves,
            combo: 0,
            itemsUsed: [],
            startTime: Date.now(),
        };

        this.saveGameState();

        this.emit('gameStarted', {
            session: this.session,
            status: this.status,
            offline: true,
        });

        return this.session;
    }

    /**
     * 生成离线游戏棋盘
     */
    private generateOfflineBoard(): any {
        // 简化的棋盘生成
        const size = 8;
        const gems = [];
        const colors = [0, 1, 2, 3, 4, 5];

        for (let row = 0; row < size; row++) {
            gems[row] = [];
            for (let col = 0; col < size; col++) {
                gems[row][col] = {
                    color: colors[Math.floor(Math.random() * colors.length)],
                    id: `gem_${row}_${col}`,
                };
            }
        }

        return { gems, size };
    }

    /**
     * 执行移动
     * @param from 起始位置
     * @param to 目标位置
     */
    async makeMove(from: Position, to: Position): Promise<MoveResult | null> {
        if (!this.status.isPlaying || !this.status.sessionId) {
            return null;
        }

        try {
            const result = await GameAPI.makeMove(this.status.sessionId, from, to);
            
            // 更新本地状态
            this.status.score = result.score;
            this.status.movesLeft = result.movesLeft;
            this.status.combo = result.combo;

            // 游戏结束处理
            if (result.gameOver || result.victory) {
                await this.handleGameEnd(result);
            } else {
                this.saveGameState();
            }

            this.emit('moveCompleted', result);
            return result;
        } catch (error) {
            // 离线模式处理
            if (!navigator.onLine) {
                return this.handleOfflineMove(from, to);
            }
            throw error;
        }
    }

    /**
     * 处理离线移动
     */
    private handleOfflineMove(from: Position, to: Position): MoveResult {
        // 简化处理，实际应该调用本地游戏引擎
        this.status.movesLeft--;
        this.status.score += 100;

        const result: MoveResult = {
            success: true,
            board: this.session!.board,
            score: this.status.score,
            movesLeft: this.status.movesLeft,
            matches: [],
            chainCount: 1,
            combo: 0,
            gameOver: this.status.movesLeft <= 0,
            victory: this.status.score >= this.session!.config.targetScore,
        };

        // 检查游戏结束
        if (result.gameOver || result.victory) {
            this.handleOfflineGameEnd(result);
        }

        this.saveGameState();
        this.emit('moveCompleted', result);
        return result;
    }

    /**
     * 获取提示
     */
    async getHint(): Promise<[Position, Position] | null> {
        if (!this.status.isPlaying || !this.status.sessionId) {
            return null;
        }

        try {
            const result = await GameAPI.getHint(this.status.sessionId);
            return result.hints;
        } catch (error) {
            // 离线模式返回空
            return null;
        }
    }

    /**
     * 放弃游戏
     */
    async forfeitGame(): Promise<void> {
        if (!this.status.isPlaying || !this.status.sessionId) {
            return;
        }

        try {
            await GameAPI.forfeitGame(this.status.sessionId);
        } catch (error) {
            // 忽略错误
        }

        this.resetGame();
        this.emit('gameForfeited');
    }

    /**
     * 处理游戏结束
     */
    private async handleGameEnd(result: MoveResult): Promise<void> {
        this.status.isPlaying = false;

        // 保存游戏结果
        const gameResult = {
            userId: this.userId,
            levelId: this.status.levelId,
            score: result.score,
            stars: result.stars || 0,
            victory: result.victory,
            movesUsed: this.session!.config.maxMoves - result.movesLeft,
            itemsUsed: this.status.itemsUsed,
            timestamp: Date.now(),
        };

        // 保存到本地历史
        this.saveGameHistory(gameResult);

        // 清除当前游戏状态
        this.clearGameState();

        this.emit('gameEnded', {
            result: gameResult,
            moveResult: result,
        });
    }

    /**
     * 处理离线游戏结束
     */
    private handleOfflineGameEnd(result: MoveResult): void {
        this.status.isPlaying = false;

        const gameResult = {
            userId: this.userId,
            levelId: this.status.levelId,
            score: result.score,
            stars: result.victory ? Math.min(3, Math.floor(result.score / 1000) + 1) : 0,
            victory: result.victory,
            movesUsed: this.session!.config.maxMoves - result.movesLeft,
            itemsUsed: this.status.itemsUsed,
            timestamp: Date.now(),
            offline: true,
        };

        this.saveGameHistory(gameResult);

        // 排队同步
        if (result.victory) {
            cacheManager.queueAction('gameComplete', '/api/game/complete', gameResult);
        }

        this.clearGameState();

        this.emit('gameEnded', {
            result: gameResult,
            moveResult: result,
            offline: true,
        });
    }

    // ==================== 道具管理 ====================

    /**
     * 使用道具
     */
    async useItem(itemType: string, params?: any): Promise<ItemUseResult> {
        if (!this.status.isPlaying || !this.status.sessionId) {
            return { success: false, message: 'No active game' };
        }

        try {
            let result: ItemUseResult;

            switch (itemType) {
                case 'bomb':
                    result = await ItemsAPI.useBomb(
                        this.status.sessionId,
                        this.userId,
                        params?.position
                    );
                    break;
                case 'refresh':
                    result = await ItemsAPI.useRefresh(this.status.sessionId, this.userId);
                    break;
                case 'time':
                    result = await ItemsAPI.useTimeExtend(this.status.sessionId, this.userId);
                    break;
                case 'hint':
                    result = await ItemsAPI.useHint(this.status.sessionId, this.userId);
                    break;
                case 'rainbow':
                    result = await ItemsAPI.useRainbow(
                        this.status.sessionId,
                        this.userId,
                        params?.color
                    );
                    break;
                default:
                    return { success: false, message: 'Unknown item type' };
            }

            if (result.success) {
                this.status.itemsUsed.push(itemType);
                this.saveGameState();
                this.emit('itemUsed', { type: itemType, result });
            }

            return result;
        } catch (error) {
            // 离线模式
            if (!navigator.onLine) {
                return { success: true, message: 'Offline mode' };
            }
            throw error;
        }
    }

    // ==================== 进度管理 ====================

    /**
     * 获取玩家关卡进度
     */
    async getLevelProgress(): Promise<LevelProgress[]> {
        if (!this.userId) return [];

        try {
            const progress = await LevelAPI.getPlayerProgress(this.userId);
            // 缓存进度
            cacheManager.set(`progress_${this.userId}`, progress, 300000);
            return progress;
        } catch (error) {
            // 使用缓存
            return cacheManager.get<LevelProgress[]>(`progress_${this.userId}`) || [];
        }
    }

    /**
     * 获取玩家分数
     */
    async getPlayerScore(): Promise<{ totalScore: number; levelScores: any[] }> {
        if (!this.userId) return { totalScore: 0, levelScores: [] };

        try {
            return await ScoreAPI.getPlayerScores(this.userId);
        } catch (error) {
            return { totalScore: 0, levelScores: [] };
        }
    }

    // ==================== 本地存储 ====================

    private saveGameState(): void {
        if (this.status.isPlaying) {
            cacheManager.set(cacheManager.Keys.GAME_STATE, {
                status: this.status,
                session: this.session,
            }, 86400000); // 24小时
        }
    }

    private restoreGameState(): void {
        const saved = cacheManager.get<{ status: GameStatus; session: GameSession }>(cacheManager.Keys.GAME_STATE);
        if (saved && saved.status.isPlaying) {
            this.status = saved.status;
            this.session = saved.session;
            this.emit('gameRestored', { status: this.status, session: this.session });
        }
    }

    private clearGameState(): void {
        cacheManager.remove(cacheManager.Keys.GAME_STATE);
    }

    private saveGameHistory(result: any): void {
        const key = `game_history_${this.userId}`;
        const history = cacheManager.get<any[]>( key) || [];
        history.unshift(result);
        // 只保留最近100条
        if (history.length > 100) history.pop();
        cacheManager.set(key, history, 0); // 永久保存
    }

    // ==================== 工具方法 ====================

    private resetGame(): void {
        this.status = {
            isPlaying: false,
            sessionId: null,
            userId: this.userId,
            levelId: 0,
            score: 0,
            movesLeft: 0,
            combo: 0,
            itemsUsed: [],
            startTime: 0,
        };
        this.session = null;
        this.clearGameState();
    }

    getStatus(): GameStatus {
        return { ...this.status };
    }

    getSession(): GameSession | null {
        return this.session;
    }

    isPlaying(): boolean {
        return this.status.isPlaying;
    }
}

export default GameStateManager;
