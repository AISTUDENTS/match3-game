"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderDAO = void 0;
const DatabaseManager_1 = require("../DatabaseManager");
const prisma_1 = require("../generated/prisma");
/**
 * 订单数据访问对象
 */
class OrderDAO {
    constructor() {
        this.CACHE_PREFIX = 'order:';
        this.CACHE_TTL = 3600; // 1小时
    }
    getCacheKey(orderNo) {
        return `${this.CACHE_PREFIX}${orderNo}`;
    }
    /**
     * 生成订单号
     */
    generateOrderNo() {
        const timestamp = Date.now().toString(36).toUpperCase();
        const random = Math.random().toString(36).substring(2, 8).toUpperCase();
        return `ORD${timestamp}${random}`;
    }
    /**
     * 创建订单
     */
    async create(data) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.order.create({
            data: {
                orderNo: this.generateOrderNo(),
                userId: data.userId,
                orderType: data.orderType,
                amount: data.amount,
                currency: data.currency || 'CNY',
                status: prisma_1.OrderStatus.PENDING,
                metadata: data.metadata,
            },
        });
    }
    /**
     * 通过订单号查找
     */
    async findByOrderNo(orderNo) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const cacheKey = this.getCacheKey(orderNo);
        // 尝试从缓存获取
        const cached = await redis.get(cacheKey);
        if (cached) {
            return JSON.parse(cached);
        }
        const order = await prisma.order.findUnique({
            where: { orderNo },
        });
        if (order) {
            await redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(order));
        }
        return order;
    }
    /**
     * 通过ID查找
     */
    async findById(id) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.order.findUnique({
            where: { id },
        });
    }
    /**
     * 获取用户订单
     */
    async getUserOrders(userId, options) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const where = { userId };
        if (options?.status)
            where.status = options.status;
        if (options?.type)
            where.orderType = options.type;
        const [orders, total] = await Promise.all([
            prisma.order.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip: options?.offset || 0,
                take: options?.limit || 20,
            }),
            prisma.order.count({ where }),
        ]);
        return { orders, total };
    }
    /**
     * 支付订单
     */
    async payOrder(orderNo, paymentMethod) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const order = await prisma.order.update({
            where: { orderNo },
            data: {
                status: prisma_1.OrderStatus.PAID,
                paymentMethod,
                paidAt: new Date(),
            },
        });
        // 清除缓存
        await redis.del(this.getCacheKey(orderNo));
        return order;
    }
    /**
     * 完成订单
     */
    async completeOrder(orderNo) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const order = await prisma.order.update({
            where: { orderNo },
            data: {
                status: prisma_1.OrderStatus.COMPLETED,
                completedAt: new Date(),
            },
        });
        // 清除缓存
        await redis.del(this.getCacheKey(orderNo));
        return order;
    }
    /**
     * 失败订单
     */
    async failOrder(orderNo) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const order = await prisma.order.update({
            where: { orderNo },
            data: {
                status: prisma_1.OrderStatus.FAILED,
            },
        });
        // 清除缓存
        await redis.del(this.getCacheKey(orderNo));
        return order;
    }
    /**
     * 退款订单
     */
    async refundOrder(orderNo) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const redis = (0, DatabaseManager_1.getRedis)();
        const order = await prisma.order.update({
            where: { orderNo },
            data: {
                status: prisma_1.OrderStatus.REFUNDED,
            },
        });
        // 清除缓存
        await redis.del(this.getCacheKey(orderNo));
        return order;
    }
    /**
     * 获取用户充值统计
     */
    async getUserRechargeStats(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const result = await prisma.order.aggregate({
            where: {
                userId,
                orderType: prisma_1.OrderType.RECHARGE,
                status: prisma_1.OrderStatus.COMPLETED,
            },
            _sum: {
                amount: true,
            },
            _count: {
                id: true,
            },
        });
        return {
            totalRecharge: result._sum.amount || 0,
            orderCount: result._count.id || 0,
        };
    }
    /**
     * 获取每日收入统计
     */
    async getDailyRevenue(date) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const targetDate = date || new Date();
        const startOfDay = new Date(targetDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(targetDate);
        endOfDay.setHours(23, 59, 59, 999);
        const result = await prisma.order.aggregate({
            where: {
                orderType: prisma_1.OrderType.RECHARGE,
                status: {
                    in: [prisma_1.OrderStatus.PAID, prisma_1.OrderStatus.COMPLETED],
                },
                paidAt: {
                    gte: startOfDay,
                    lte: endOfDay,
                },
            },
            _sum: {
                amount: true,
            },
            _count: {
                id: true,
            },
        });
        return {
            totalRevenue: result._sum.amount || 0,
            orderCount: result._count.id || 0,
        };
    }
}
exports.OrderDAO = OrderDAO;
//# sourceMappingURL=OrderDAO.js.map