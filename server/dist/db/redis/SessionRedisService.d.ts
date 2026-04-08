/**
 * 会话缓存Redis服务
 */
export declare class SessionRedisService {
    private readonly KEY_PREFIX;
    private readonly DEFAULT_TTL;
    private redis;
    constructor();
    private getKey;
    private getActiveKey;
    /**
     * 保存会话
     */
    saveSession(userId: string, data: {
        nickname: string;
        region: string;
        lastActivity: number;
        currentLevel?: number;
        isPlaying?: boolean;
    }, ttl?: number): Promise<void>;
    /**
     * 获取会话
     */
    getSession(userId: string): Promise<{
        nickname: string;
        region: string;
        lastActivity: number;
        currentLevel?: number;
        isPlaying?: boolean;
    } | null>;
    /**
     * 更新会话字段
     */
    updateSession(userId: string, updates: Partial<{
        nickname: string;
        region: string;
        currentLevel: number;
        isPlaying: boolean;
    }>): Promise<void>;
    /**
     * 删除会话
     */
    deleteSession(userId: string): Promise<void>;
    /**
     * 检查用户是否在线
     */
    isOnline(userId: string): Promise<boolean>;
    /**
     * 获取在线用户列表
     */
    getOnlineUsers(limit?: number): Promise<string[]>;
    /**
     * 获取在线用户数量
     */
    getOnlineCount(): Promise<number>;
    /**
     * 清理过期会话
     */
    cleanup(): Promise<number>;
}
