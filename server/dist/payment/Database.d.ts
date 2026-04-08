/**
 * 数据库连接和订单数据访问层
 * 使用MySQL作为数据库
 */
import { Connection } from 'mysql2/promise';
import { PaymentConfig } from '../config/payment';
import { Order, UserItem, Product, OrderStatus, ChangeSourceType } from './types';
export declare class PaymentDatabase {
    private config;
    private connection;
    private connectionPromise;
    constructor(config: PaymentConfig);
    /**
     * 获取数据库连接
     */
    getConnection(): Promise<Connection>;
    /**
     * 关闭连接
     */
    close(): Promise<void>;
    /**
     * 创建订单
     */
    createOrder(order: Order): Promise<Order>;
    /**
     * 根据订单号查询订单
     */
    getOrderByNo(orderNo: string): Promise<Order | null>;
    /**
     * 更新订单状态为已支付
     */
    markOrderPaid(orderNo: string, channelOrderNo: string, extraData?: Record<string, any>): Promise<boolean>;
    /**
     * 更新订单状态
     */
    updateOrderStatus(orderNo: string, status: OrderStatus): Promise<boolean>;
    /**
     * 标记道具已发放
     */
    markItemsDelivered(orderNo: string): Promise<boolean>;
    /**
     * 获取用户订单历史
     */
    getUserOrders(userId: string, options?: {
        page?: number;
        pageSize?: number;
        status?: OrderStatus;
        startDate?: Date;
        endDate?: Date;
    }): Promise<{
        orders: Order[];
        total: number;
    }>;
    /**
     * 获取所有商品
     */
    getAllProducts(): Promise<Product[]>;
    /**
     * 根据ID获取商品
     */
    getProductById(productId: string): Promise<Product | null>;
    /**
     * 获取用户道具库存
     */
    getUserItems(userId: string): Promise<UserItem[]>;
    /**
     * 获取用户特定道具数量
     */
    getUserItemQuantity(userId: string, itemType: string): Promise<number>;
    /**
     * 增加用户道具 (带事务)
     */
    addUserItems(userId: string, items: {
        itemType: string;
        quantity: number;
    }[], sourceType: ChangeSourceType, sourceId?: string, remark?: string): Promise<boolean>;
    /**
     * 消耗用户道具
     */
    consumeUserItems(userId: string, itemType: string, quantity: number, sourceType: ChangeSourceType, sourceId?: string, remark?: string): Promise<{
        success: boolean;
        balanceAfter?: number;
        errorMsg?: string;
    }>;
    /**
     * 记录回调日志
     */
    logCallback(orderNo: string, channel: string, callbackType: string, rawData: string): Promise<number>;
    /**
     * 更新回调处理状态
     */
    updateCallbackStatus(logId: number, processed: boolean, result: string, errorMsg?: string): Promise<void>;
    private rowToOrder;
    private rowToProduct;
    private rowToUserItem;
}
