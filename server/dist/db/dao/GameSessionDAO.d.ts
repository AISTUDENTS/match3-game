import { GameSession, GameSessionState } from '../generated/prisma';
/**
 * 游戏会话数据访问对象
 */
export declare class GameSessionDAO {
    private readonly CACHE_PREFIX;
    private readonly CACHE_TTL;
    private getCacheKey;
    private getCacheKeyActive;
    /**
     * 创建游戏会话
     */
    create(data: {
        userId: string;
        levelId: number;
        boardState: any;
        movesLeft: number;
        timeLeft?: number;
    }): Promise<GameSession>;
    /**
     * 获取会话
     */
    findById(sessionId: string): Promise<GameSession | null>;
    /**
     * 获取用户活跃会话
     */
    getActiveSession(userId: string): Promise<GameSession | null>;
    /**
     * 更新会话状态
     */
    updateState(sessionId: string, state: GameSessionState, endedAt?: Date): Promise<GameSession>;
    /**
     * 更新会话数据
     */
    update(sessionId: string, data: {
        boardState?: any;
        score?: number;
        movesLeft?: number;
        timeLeft?: number;
        combo?: number;
        itemsUsed?: string[];
    }): Promise<GameSession>;
    /**
     * 完成会话
     */
    complete(sessionId: string, finalScore: number, victory: boolean): Promise<GameSession>;
    /**
     * 暂停会话
     */
    pause(sessionId: string): Promise<GameSession>;
    /**
     * 恢复会话
     */
    resume(sessionId: string): Promise<GameSession>;
    /**
     * 放弃会话
     */
    abandon(sessionId: string): Promise<GameSession>;
    /**
     * 获取用户会话历史
     */
    getUserSessions(userId: string, limit?: number): Promise<GameSession[]>;
    /**
     * 清理过期会话（超过24小时的PLAYING会话）
     */
    cleanupExpiredSessions(): Promise<number>;
}
