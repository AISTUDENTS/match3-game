import { Friend } from '../generated/prisma';
/**
 * 好友数据访问对象
 */
export declare class FriendDAO {
    private readonly CACHE_PREFIX;
    private readonly CACHE_TTL;
    private getCacheKey;
    private getCacheKeyPending;
    /**
     * 发送好友请求
     */
    sendRequest(requesterId: string, addresseeId: string): Promise<Friend>;
    /**
     * 接受好友请求
     */
    acceptRequest(requesterId: string, addresseeId: string): Promise<Friend>;
    /**
     * 拒绝/删除好友
     */
    removeFriend(userId1: string, userId2: string): Promise<void>;
    /**
     * 拉黑用户
     */
    blockUser(requesterId: string, addresseeId: string): Promise<Friend>;
    /**
     * 获取好友列表
     */
    getFriends(userId: string): Promise<Friend[]>;
    /**
     * 获取待处理请求
     */
    getPendingRequests(userId: string): Promise<Friend[]>;
    /**
     * 检查好友关系
     */
    checkFriendship(userId1: string, userId2: string): Promise<{
        isFriend: boolean;
        isBlocked: boolean;
        hasPendingRequest: boolean;
    }>;
    /**
     * 获取好友数量
     */
    getFriendCount(userId: string): Promise<number>;
}
