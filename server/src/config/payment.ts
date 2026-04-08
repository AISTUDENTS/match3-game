/**
 * 支付系统配置管理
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

export function loadPaymentConfig(): PaymentConfig {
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
      signType: (process.env.ALIPAY_SIGN_TYPE as 'RSA2' | 'RSA') || 'RSA2',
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

let configInstance: PaymentConfig | null = null;

export function getPaymentConfig(): PaymentConfig {
  if (!configInstance) {
    configInstance = loadPaymentConfig();
  }
  return configInstance;
}
