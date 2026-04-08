import { Order, OrderStatus, OrderType, PaymentMethod } from '../generated/prisma';
/**
 * 订单数据访问对象
 */
export declare class OrderDAO {
    private readonly CACHE_PREFIX;
    private readonly CACHE_TTL;
    private getCacheKey;
    /**
     * 生成订单号
     */
    private generateOrderNo;
    /**
     * 创建订单
     */
    create(data: {
        userId: string;
        orderType: OrderType;
        amount: number;
        currency?: string;
        metadata?: any;
    }): Promise<Order>;
    /**
     * 通过订单号查找
     */
    findByOrderNo(orderNo: string): Promise<Order | null>;
    /**
     * 通过ID查找
     */
    findById(id: string): Promise<Order | null>;
    /**
     * 获取用户订单
     */
    getUserOrders(userId: string, options?: {
        status?: OrderStatus;
        type?: OrderType;
        limit?: number;
        offset?: number;
    }): Promise<{
        orders: Order[];
        total: number;
    }>;
    /**
     * 支付订单
     */
    payOrder(orderNo: string, paymentMethod: PaymentMethod): Promise<Order | null>;
    /**
     * 完成订单
     */
    completeOrder(orderNo: string): Promise<Order | null>;
    /**
     * 失败订单
     */
    failOrder(orderNo: string): Promise<Order | null>;
    /**
     * 退款订单
     */
    refundOrder(orderNo: string): Promise<Order | null>;
    /**
     * 获取用户充值统计
     */
    getUserRechargeStats(userId: string): Promise<{
        totalRecharge: number;
        orderCount: number;
    }>;
    /**
     * 获取每日收入统计
     */
    getDailyRevenue(date?: Date): Promise<{
        totalRevenue: number;
        orderCount: number;
    }>;
}
