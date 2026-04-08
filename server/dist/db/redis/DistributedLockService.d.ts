/**
 * 分布式锁Redis服务
 * 用于对战匹配等需要互斥的场景
 */
export declare class DistributedLockService {
    private readonly KEY_PREFIX;
    private readonly MATCHING_QUEUE_KEY;
    private readonly MATCHING_LOCK_KEY;
    private redis;
    constructor();
    private getLockKey;
    /**
     * 获取分布式锁
     * @param resource 资源标识
     * @param ttl 锁超时时间（秒）
     * @returns 锁token，解锁时需要
     */
    acquireLock(resource: string, ttl?: number): Promise<string | null>;
    /**
     * 释放分布式锁
     * @param resource 资源标识
     * @param token 获取锁时返回的token
     */
    releaseLock(resource: string, token: string): Promise<boolean>;
    /**
     * 延长锁时间
     */
    extendLock(resource: string, token: string, ttl: number): Promise<boolean>;
    /**
     * 加入匹配队列
     */
    joinMatchingQueue(userId: string, rating?: number, region?: string): Promise<boolean>;
    /**
     * 离开匹配队列
     */
    leaveMatchingQueue(userId: string): Promise<boolean>;
    /**
     * 获取匹配队列中的用户
     */
    getMatchingUsers(limit?: number): Promise<{
        userId: string;
        rating: number;
        region: string;
        waitTime: number;
    }[]>;
    /**
     * 获取匹配队列长度
     */
    getMatchingQueueLength(): Promise<number>;
    /**
     * 从匹配队列中移除多个用户
     */
    removeFromMatchingQueue(userIds: string[]): Promise<void>;
    /**
     * 获取匹配锁
     */
    acquireMatchingLock(ttl?: number): Promise<string | null>;
    /**
     * 释放匹配锁
     */
    releaseMatchingLock(token: string): Promise<boolean>;
    /**
     * 清理匹配队列
     */
    cleanupMatchingQueue(maxWaitTime?: number): Promise<number>;
}
