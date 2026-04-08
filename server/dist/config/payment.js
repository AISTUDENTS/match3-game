"use strict";
/**
 * 支付系统配置管理
 * 从环境变量读取配置，支持沙箱/生产环境切换
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadPaymentConfig = loadPaymentConfig;
exports.validatePaymentConfig = validatePaymentConfig;
exports.getPaymentConfig = getPaymentConfig;
/**
 * 从环境变量加载配置
 */
function loadPaymentConfig() {
    const isSandbox = process.env.PAYMENT_SANDBOX === 'true';
    return {
        wechat: {
            mchId: process.env.WECHAT_MCH_ID || '',
            appId: process.env.WECHAT_APP_ID || '',
            apiV3Key: process.env.WECHAT_API_V3_KEY || '',
            privateKey: process.env.WECHAT_PRIVATE_KEY || '',
            certificateSerialNo: process.env.WECHAT_CERT_SERIAL_NO || '',
            baseUrl: isSandbox
                ? 'https://api.mch.weixin.qq.com/sandboxnew'
                : 'https://api.mch.weixin.qq.com',
            notifyUrl: process.env.WECHAT_NOTIFY_URL || 'http://localhost:3000/api/payment/wechat/notify',
            sandbox: isSandbox,
        },
        alipay: {
            appId: process.env.ALIPAY_APP_ID || '',
            privateKey: process.env.ALIPAY_PRIVATE_KEY || '',
            alipayPublicKey: process.env.ALIPAY_PUBLIC_KEY || '',
            signType: process.env.ALIPAY_SIGN_TYPE || 'RSA2',
            charset: 'utf-8',
            format: 'JSON',
            gatewayUrl: isSandbox
                ? 'https://openapi-sandbox.dl.alipaydev.com/gateway.do'
                : 'https://openapi.alipay.com/gateway.do',
            notifyUrl: process.env.ALIPAY_NOTIFY_URL || 'http://localhost:3000/api/payment/alipay/notify',
            returnUrl: process.env.ALIPAY_RETURN_URL || 'http://localhost:3000/payment/return',
            sandbox: isSandbox,
        },
        orderExpireMinutes: parseInt(process.env.ORDER_EXPIRE_MINUTES || '30'),
        database: {
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '3306'),
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'match3_game',
        },
        redis: {
            host: process.env.REDIS_HOST || 'localhost',
            port: parseInt(process.env.REDIS_PORT || '6379'),
            password: process.env.REDIS_PASSWORD,
            db: parseInt(process.env.REDIS_DB || '0'),
        },
    };
}
/**
 * 验证配置是否完整
 */
function validatePaymentConfig(config) {
    const errors = [];
    // 验证微信支付配置
    if (config.wechat.mchId && !config.wechat.apiV3Key) {
        errors.push('WeChat Pay: API v3 key is required when mchId is set');
    }
    if (config.wechat.mchId && !config.wechat.privateKey) {
        errors.push('WeChat Pay: Private key is required when mchId is set');
    }
    // 验证支付宝配置
    if (config.alipay.appId && !config.alipay.privateKey) {
        errors.push('Alipay: Private key is required when appId is set');
    }
    if (config.alipay.appId && !config.alipay.alipayPublicKey) {
        errors.push('Alipay: Alipay public key is required when appId is set');
    }
    // 验证数据库配置
    if (!config.database.host || !config.database.user) {
        errors.push('Database: Host and user are required');
    }
    return {
        valid: errors.length === 0,
        errors,
    };
}
/**
 * 获取配置对象 (单例)
 */
let configInstance = null;
function getPaymentConfig() {
    if (!configInstance) {
        configInstance = loadPaymentConfig();
    }
    return configInstance;
}
//# sourceMappingURL=payment.js.map