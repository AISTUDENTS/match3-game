/**
 * 支付系统主类
 * 整合微信支付、支付宝支付、数据库操作和道具发放
 */
import { PaymentConfig } from '../config/payment';
import { PaymentChannel, OrderStatus, ChangeSourceType, Order, CreateOrderRequest, CreateOrderResponse, OrderHistoryResponse, Product, UserItemPack } from './types';
export declare class PaymentSystem {
    private config;
    private wechatPay;
    private alipay;
    private db;
    private redis;
    private initialized;
    private memoryMode;
    private memoryOrders;
    private memoryUserItems;
    private memoryProducts;
    constructor(config?: PaymentConfig);
    /**
     * 初始化支付系统
     */
    initialize(): Promise<void>;
    /**
     * 关闭支付系统
     */
    shutdown(): Promise<void>;
    /**
     * 初始化内存商品数据
     */
    private initMemoryProducts;
    /**
     * 获取所有商品
     */
    getAllProducts(): Promise<Product[]>;
    /**
     * 获取单个商品
     */
    getProduct(productId: string): Promise<Product | null>;
    /**
     * 创建支付订单
     */
    createOrder(request: CreateOrderRequest): Promise<{
        success: boolean;
        data?: CreateOrderResponse;
        errorMsg?: string;
    }>;
    /**
     * 查询订单状态
     */
    queryOrder(orderNo: string): Promise<{
        order: Order | null;
        errorMsg?: string;
    }>;
    /**
     * 处理支付回调通知
     */
    handleNotify(channel: PaymentChannel, headers: Record<string, string>, body: string | Record<string, string>): Promise<{
        success: boolean;
        message: string;
    }>;
    /**
     * 发放道具
     */
    private deliverItems;
    /**
     * 获取用户道具
     */
    getUserItems(userId: string): Promise<UserItemPack>;
    /**
     * 获取用户道具数量
     */
    getUserItemQuantity(userId: string, itemType: string): Promise<number>;
    /**
     * 消耗用户道具
     */
    consumeItems(userId: string, itemType: string, quantity: number): Promise<{
        success: boolean;
        remaining?: number;
        errorMsg?: string;
    }>;
    /**
     * 赠送道具 (奖励/补偿)
     */
    giveItems(userId: string, items: {
        itemType: string;
        quantity: number;
    }[], sourceType: ChangeSourceType, sourceId?: string, remark?: string): Promise<{
        success: boolean;
        errorMsg?: string;
    }>;
    /**
     * 获取用户订单历史
     */
    getOrderHistory(userId: string, options?: {
        page?: number;
        pageSize?: number;
        startDate?: Date;
        endDate?: Date;
        status?: OrderStatus;
    }): Promise<OrderHistoryResponse>;
    /**
     * 关闭过期订单
     */
    closeExpiredOrders(): Promise<number>;
}
