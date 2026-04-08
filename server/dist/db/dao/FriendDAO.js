"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FriendDAO = void 0;
const DatabaseManager_1 = require("../DatabaseManager");
const prisma_1 = require("../generated/prisma");
/**
 * 好友数据访问对象
 */
class FriendDAO {
    constructor() {
        this.CACHE_PREFIX = 'friends:';
        this.CACHE_TTL = 1800; // 30分钟
    }
    getCacheKey(userId) {
        return `${this.CACHE_PREFIX}${userId}`;
    }
    getCacheKeyPending(userId) {
        return `${this.CACHE_PREFIX}${userId}:pending`;
    }
    /**
     * 发送好友请求
     */
    async sendRequest(requesterId, addresseeId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const friend = await prisma.friend.create({
            data: {
                requesterId,
                addresseeId,
                status: prisma_1.FriendStatus.PENDING,
            },
        });
        // 清除缓存
        await redis.del(this.getCacheKey(requesterId));
        await redis.del(this.getCacheKey(addresseeId));
        await redis.del(this.getCacheKeyPending(addresseeId));
        return friend;
    }
    /**
     * 接受好友请求
     */
    async acceptRequest(requesterId, addresseeId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const friend = await prisma.friend.update({
            where: {
                requesterId_addresseeId: {
                    requesterId,
                    addresseeId,
                },
            },
            data: {
                status: prisma_1.FriendStatus.ACCEPTED,
            },
        });
        // 清除缓存
        await redis.del(this.getCacheKey(requesterId));
        await redis.del(this.getCacheKey(addresseeId));
        await redis.del(this.getCacheKeyPending(addresseeId));
        return friend;
    }
    /**
     * 拒绝/删除好友
     */
    async removeFriend(userId1, userId2) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        // 删除双向关系
        await prisma.friend.deleteMany({
            where: {
                OR: [
                    {
                        requesterId: userId1,
                        addresseeId: userId2,
                    },
                    {
                        requesterId: userId2,
                        addresseeId: userId1,
                    },
                ],
            },
        });
        // 清除缓存
        await redis.del(this.getCacheKey(userId1));
        await redis.del(this.getCacheKey(userId2));
        await redis.del(this.getCacheKeyPending(userId1));
        await redis.del(this.getCacheKeyPending(userId2));
    }
    /**
     * 拉黑用户
     */
    async blockUser(requesterId, addresseeId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const friend = await prisma.friend.upsert({
            where: {
                requesterId_addresseeId: {
                    requesterId,
                    addresseeId,
                },
            },
            update: {
                status: prisma_1.FriendStatus.BLOCKED,
            },
            create: {
                requesterId,
                addresseeId,
                status: prisma_1.FriendStatus.BLOCKED,
            },
        });
        // 清除缓存
        await redis.del(this.getCacheKey(requesterId));
        await redis.del(this.getCacheKey(addresseeId));
        return friend;
    }
    /**
     * 获取好友列表
     */
    async getFriends(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const cacheKey = this.getCacheKey(userId);
        // 尝试从缓存获取
        const cached = await redis.get(cacheKey);
        if (cached) {
            return JSON.parse(cached);
        }
        const friends = await prisma.friend.findMany({
            where: {
                OR: [
                    { requesterId: userId, status: prisma_1.FriendStatus.ACCEPTED },
                    { addresseeId: userId, status: prisma_1.FriendStatus.ACCEPTED },
                ],
            },
            include: {
                requester: {
                    select: {
                        id: true,
                        nickname: true,
                        avatar: true,
                        region: true,
                    },
                },
                addressee: {
                    select: {
                        id: true,
                        nickname: true,
                        avatar: true,
                        region: true,
                    },
                },
            },
        });
        // 缓存结果
        await redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(friends));
        return friends;
    }
    /**
     * 获取待处理请求
     */
    async getPendingRequests(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const cacheKey = this.getCacheKeyPending(userId);
        // 尝试从缓存获取
        const cached = await redis.get(cacheKey);
        if (cached) {
            return JSON.parse(cached);
        }
        const requests = await prisma.friend.findMany({
            where: {
                addresseeId: userId,
                status: prisma_1.FriendStatus.PENDING,
            },
            include: {
                requester: {
                    select: {
                        id: true,
                        nickname: true,
                        avatar: true,
                        region: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
        // 缓存结果
        await redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(requests));
        return requests;
    }
    /**
     * 检查好友关系
     */
    async checkFriendship(userId1, userId2) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const relation = await prisma.friend.findFirst({
            where: {
                OR: [
                    {
                        requesterId: userId1,
                        addresseeId: userId2,
                    },
                    {
                        requesterId: userId2,
                        addresseeId: userId1,
                    },
                ],
            },
        });
        if (!relation) {
            return {
                isFriend: false,
                isBlocked: false,
                hasPendingRequest: false,
            };
        }
        return {
            isFriend: relation.status === prisma_1.FriendStatus.ACCEPTED,
            isBlocked: relation.status === prisma_1.FriendStatus.BLOCKED,
            hasPendingRequest: relation.status === prisma_1.FriendStatus.PENDING,
        };
    }
    /**
     * 获取好友数量
     */
    async getFriendCount(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.friend.count({
            where: {
                OR: [
                    { requesterId: userId, status: prisma_1.FriendStatus.ACCEPTED },
                    { addresseeId: userId, status: prisma_1.FriendStatus.ACCEPTED },
                ],
            },
        });
    }
}
exports.FriendDAO = FriendDAO;
//# sourceMappingURL=FriendDAO.js.map