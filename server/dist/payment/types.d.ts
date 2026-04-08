/**
 * 支付系统类型定义和模型
 */
/** 支付渠道 */
export declare enum PaymentChannel {
    WECHAT = "wechat",
    ALIPAY = "alipay"
}
/** 订单状态 */
export declare enum OrderStatus {
    PENDING = "pending",// 待支付
    PAID = "paid",// 已支付
    FAILED = "failed",// 支付失败
    CANCELLED = "cancelled",// 已取消
    REFUNDED = "refunded",// 已退款
    EXPIRED = "expired"
}
/** 商品类型 */
export declare enum ProductType {
    ITEM = "item",// 道具
    GOLD = "gold",// 金币
    VIP = "vip",// VIP
    PACKAGE = "package"
}
/** 道具发放状态 */
export declare enum DeliveryStatus {
    PENDING = 0,// 待发放
    DELIVERED = 1,// 已发放
    FAILED = 2
}
/** 变更来源类型 */
export declare enum ChangeSourceType {
    PURCHASE = "purchase",// 购买
    REWARD = "reward",// 奖励
    USE = "use",// 使用
    COMPENSATION = "compensation",// 补偿
    ADMIN = "admin"
}
/** 订单模型 */
export interface Order {
    id?: number;
    orderNo: string;
    userId: string;
    channel: PaymentChannel;
    channelOrderNo?: string;
    productType: ProductType;
    productId: string;
    productName: string;
    productDesc?: string;
    quantity: number;
    amountTotal: number;
    amountDiscount: number;
    amountActual: number;
    currency: string;
    status: OrderStatus;
    paidAt?: Date;
    expiredAt: Date;
    clientIp?: string;
    deviceInfo?: string;
    extraData?: Record<string, any>;
    itemDelivered: DeliveryStatus;
    deliveredAt?: Date;
    createdAt?: Date;
    updatedAt?: Date;
}
/** 用户道具库存 */
export interface UserItem {
    id?: number;
    userId: string;
    itemType: string;
    quantity: number;
    totalAcquired?: number;
    totalUsed?: number;
    createdAt?: Date;
    updatedAt?: Date;
}
/** 道具变更日志 */
export interface ItemChangeLog {
    id?: number;
    userId: string;
    itemType: string;
    changeAmount: number;
    balanceAfter: number;
    sourceType: ChangeSourceType;
    sourceId?: string;
    remark?: string;
    createdAt?: Date;
}
/** 商品定义 */
export interface Product {
    id?: number;
    productId: string;
    productType: ProductType;
    name: string;
    description?: string;
    iconUrl?: string;
    price: number;
    originalPrice?: number;
    itemType?: string;
    itemQuantity?: number;
    goldAmount?: number;
    vipDays?: number;
    extraData?: Record<string, any>;
    status: 'active' | 'inactive';
    sortOrder?: number;
    createdAt?: Date;
    updatedAt?: Date;
}
/** 创建订单请求 */
export interface CreateOrderRequest {
    userId: string;
    productId: string;
    channel: PaymentChannel;
    quantity?: number;
    clientIp?: string;
    deviceInfo?: string;
    openId?: string;
    returnUrl?: string;
}
/** 创建订单响应 */
export interface CreateOrderResponse {
    orderNo: string;
    amount: number;
    currency: string;
    wechatPayParams?: {
        appId: string;
        timeStamp: string;
        nonceStr: string;
        package: string;
        signType: string;
        paySign: string;
    };
    alipayParams?: {
        orderInfo: string;
    };
    expiredAt: Date;
}
/** 支付回调数据 */
export interface PaymentNotifyData {
    channel: PaymentChannel;
    orderNo: string;
    channelOrderNo: string;
    amount: number;
    currency: string;
    paidAt: Date;
    rawData: string;
    wechatOpenId?: string;
    alipayBuyerId?: string;
    alipayTradeNo?: string;
}
/** 支付查询结果 */
export interface PaymentQueryResult {
    orderNo: string;
    channelOrderNo?: string;
    status: OrderStatus;
    amount: number;
    paidAt?: Date;
    errorMsg?: string;
}
/** 订单历史查询参数 */
export interface OrderHistoryQuery {
    userId: string;
    page?: number;
    pageSize?: number;
    startDate?: Date;
    endDate?: Date;
    status?: OrderStatus;
}
/** 订单历史响应 */
export interface OrderHistoryResponse {
    orders: Order[];
    total: number;
    page: number;
    pageSize: number;
}
/** 道具发放请求 */
export interface ItemDeliveryRequest {
    orderNo: string;
    userId: string;
    productId: string;
    productType: ProductType;
    itemType?: string;
    itemQuantity?: number;
    extraData?: Record<string, any>;
}
/** 道具发放结果 */
export interface ItemDeliveryResult {
    success: boolean;
    orderNo: string;
    deliveredItems: {
        itemType: string;
        quantity: number;
    }[];
    errorMsg?: string;
}
/** 用户道具包 (包含所有道具类型) */
export interface UserItemPack {
    userId: string;
    items: {
        type: string;
        name: string;
        quantity: number;
        iconUrl?: string;
    }[];
    updatedAt: Date;
}
