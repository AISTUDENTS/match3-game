/**
 * 支付系统配置管理
 * 从环境变量读取配置，支持沙箱/生产环境切换
 */
export interface WechatPayConfig {
    mchId: string;
    appId: string;
    apiV3Key: string;
    privateKey: string;
    certificateSerialNo: string;
    baseUrl: string;
    notifyUrl: string;
    sandbox: boolean;
}
export interface AlipayConfig {
    appId: string;
    privateKey: string;
    alipayPublicKey: string;
    signType: 'RSA2' | 'RSA';
    charset: string;
    format: string;
    gatewayUrl: string;
    notifyUrl: string;
    returnUrl: string;
    sandbox: boolean;
}
export interface PaymentConfig {
    wechat: WechatPayConfig;
    alipay: AlipayConfig;
    orderExpireMinutes: number;
    database: {
        host: string;
        port: number;
        user: string;
        password: string;
        database: string;
    };
    redis: {
        host: string;
        port: number;
        password?: string;
        db?: number;
    };
}
/**
 * 从环境变量加载配置
 */
export declare function loadPaymentConfig(): PaymentConfig;
/**
 * 验证配置是否完整
 */
export declare function validatePaymentConfig(config: PaymentConfig): {
    valid: boolean;
    errors: string[];
};
export declare function getPaymentConfig(): PaymentConfig;
