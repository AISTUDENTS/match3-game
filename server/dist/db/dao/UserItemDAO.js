"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserItemDAO = void 0;
const DatabaseManager_1 = require("../DatabaseManager");
/**
 * 道具数据访问对象
 */
class UserItemDAO {
    constructor() {
        this.CACHE_PREFIX = 'user_items:';
        this.CACHE_TTL = 3600; // 1小时
    }
    getCacheKey(userId) {
        return `${this.CACHE_PREFIX}${userId}`;
    }
    /**
     * 获取用户所有道具
     */
    async findByUser(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const cacheKey = this.getCacheKey(userId);
        // 尝试从缓存获取
        const cached = await redis.get(cacheKey);
        if (cached) {
            return JSON.parse(cached);
        }
        const items = await prisma.userItem.findMany({
            where: { userId },
        });
        // 缓存结果
        await redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(items));
        return items;
    }
    /**
     * 获取特定道具数量
     */
    async getItemQuantity(userId, itemType) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const item = await prisma.userItem.findUnique({
            where: {
                userId_itemType: {
                    userId,
                    itemType,
                },
            },
        });
        return item?.quantity || 0;
    }
    /**
     * 增加道具数量
     */
    async addItem(userId, itemType, quantity) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const item = await prisma.userItem.upsert({
            where: {
                userId_itemType: {
                    userId,
                    itemType,
                },
            },
            update: {
                quantity: {
                    increment: quantity,
                },
            },
            create: {
                userId,
                itemType,
                quantity,
            },
        });
        // 清除缓存
        await redis.del(this.getCacheKey(userId));
        return item;
    }
    /**
     * 消耗道具
     */
    async consumeItem(userId, itemType, quantity = 1) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        // 使用事务确保原子性
        const result = await prisma.$transaction(async (tx) => {
            const item = await tx.userItem.findUnique({
                where: {
                    userId_itemType: {
                        userId,
                        itemType,
                    },
                },
            });
            if (!item || item.quantity < quantity) {
                return { success: false, remaining: item?.quantity || 0 };
            }
            const updated = await tx.userItem.update({
                where: {
                    userId_itemType: {
                        userId,
                        itemType,
                    },
                },
                data: {
                    quantity: {
                        decrement: quantity,
                    },
                },
            });
            return {
                success: true,
                remaining: updated.quantity,
                item: updated,
            };
        });
        if (result.success) {
            // 清除缓存
            await redis.del(this.getCacheKey(userId));
        }
        return result;
    }
    /**
     * 批量添加道具
     */
    async addItems(userId, items) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        await prisma.$transaction(items.map((item) => prisma.userItem.upsert({
            where: {
                userId_itemType: {
                    userId,
                    itemType: item.itemType,
                },
            },
            update: {
                quantity: {
                    increment: item.quantity,
                },
            },
            create: {
                userId,
                itemType: item.itemType,
                quantity: item.quantity,
            },
        })));
        // 清除缓存
        await redis.del(this.getCacheKey(userId));
    }
    /**
     * 初始化新手道具
     */
    async initializeStarterPack(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const starterItems = [
            { itemType: 'BOMB', quantity: 3 },
            { itemType: 'REFRESH', quantity: 3 },
            { itemType: 'TIME_EXTEND', quantity: 3 },
            { itemType: 'HINT', quantity: 5 },
            { itemType: 'RAINBOW', quantity: 1 },
        ];
        await prisma.$transaction(starterItems.map((item) => prisma.userItem.upsert({
            where: {
                userId_itemType: {
                    userId,
                    itemType: item.itemType,
                },
            },
            update: {
                quantity: {
                    increment: item.quantity,
                },
            },
            create: {
                userId,
                itemType: item.itemType,
                quantity: item.quantity,
            },
        })));
    }
}
exports.UserItemDAO = UserItemDAO;
//# sourceMappingURL=UserItemDAO.js.map