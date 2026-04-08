/**
 * 支付宝对接实现 (手机网站支付)
 * 使用支付宝开放平台SDK规范
 */
import { AlipayConfig } from '../config/payment';
import { PaymentNotifyData, PaymentQueryResult } from './types';
export declare class AlipayService {
    private config;
    constructor(config: AlipayConfig);
    /**
     * 生成随机字符串
     */
    private generateNonceStr;
    /**
     * 生成订单号
     */
    generateOrderNo(): string;
    /**
     * 构建请求参数字符串 (按key排序)
     */
    private buildSortedParams;
    /**
     * RSA2签名
     */
    private sign;
    /**
     * 验证签名
     */
    private verify;
    /**
     * 构建请求参数 (带签名)
     */
    private buildRequestParams;
    /**
     * 创建手机网站支付订单
     * 返回HTML表单字符串或SDK调用参数
     */
    createWapOrder(params: {
        orderNo: string;
        subject: string;
        body: string;
        amount: number;
        returnUrl: string;
        notifyUrl: string;
        quitUrl?: string;
    }): Promise<{
        orderInfo: string;
        success: boolean;
        errorMsg?: string;
    }>;
    /**
     * 创建APP支付订单
     */
    createAppOrder(params: {
        orderNo: string;
        subject: string;
        body: string;
        amount: number;
        notifyUrl: string;
    }): Promise<{
        orderInfo: string;
        success: boolean;
        errorMsg?: string;
    }>;
    /**
     * 查询订单
     */
    queryOrder(orderNo: string): Promise<PaymentQueryResult>;
    /**
     * 关闭订单
     */
    closeOrder(orderNo: string): Promise<{
        success: boolean;
        errorMsg?: string;
    }>;
    /**
     * 处理异步通知
     */
    handleNotify(params: Record<string, string>): Promise<PaymentNotifyData | null>;
    /**
     * 退款
     */
    refund(orderNo: string, refundNo: string, amount: number, reason?: string): Promise<{
        success: boolean;
        refundId?: string;
        errorMsg?: string;
    }>;
    /**
     * HTML转义
     */
    private escapeHtml;
}
