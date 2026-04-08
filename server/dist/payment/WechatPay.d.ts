/**
 * 微信支付对接实现 (JSAPI)
 * 使用微信支付v3 API
 */
import { WechatPayConfig } from '../config/payment';
import { PaymentNotifyData, PaymentQueryResult } from './types';
export declare class WechatPayService {
    private config;
    constructor(config: WechatPayConfig);
    /**
     * 生成随机字符串
     */
    private generateNonceStr;
    /**
     * 获取当前时间戳
     */
    private getTimestamp;
    /**
     * 生成订单号
     */
    generateOrderNo(): string;
    /**
     * 构建请求签名 (微信支付v3)
     */
    private buildAuthorization;
    /**
     * 生成JSAPI调起支付的参数
     */
    buildJsapiParams(prepayId: string): {
        appId: string;
        timeStamp: string;
        nonceStr: string;
        package: string;
        signType: string;
        paySign: string;
    };
    /**
     * 统一下单 (JSAPI)
     */
    createOrder(params: {
        orderNo: string;
        description: string;
        amount: number;
        openId: string;
        notifyUrl: string;
        expireMinutes: number;
    }): Promise<{
        prepayId: string;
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
     * 处理支付回调通知
     */
    handleNotify(headers: Record<string, string>, body: string): Promise<PaymentNotifyData | null>;
    /**
     * 解密回调数据 (AES-GCM)
     */
    private decryptCallback;
    /**
     * 验证通知签名 (微信支付v3)
     */
    verifyNotifySignature(timestamp: string, nonce: string, body: string, signature: string, publicKey: string): boolean;
}
