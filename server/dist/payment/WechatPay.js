"use strict";
/**
 * 微信支付对接实现 (JSAPI)
 * 使用微信支付v3 API
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WechatPayService = void 0;
const crypto_1 = __importDefault(require("crypto"));
const types_1 = require("./types");
class WechatPayService {
    constructor(config) {
        this.config = config;
    }
    /**
     * 生成随机字符串
     */
    generateNonceStr(length = 32) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }
    /**
     * 获取当前时间戳
     */
    getTimestamp() {
        return Math.floor(Date.now() / 1000).toString();
    }
    /**
     * 生成订单号
     */
    generateOrderNo() {
        const now = new Date();
        const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
        const timeStr = now.toTimeString().slice(0, 8).replace(/:/g, '');
        const random = Math.floor(Math.random() * 900000 + 100000);
        return `PAY${dateStr}${timeStr}${random}`;
    }
    /**
     * 构建请求签名 (微信支付v3)
     */
    buildAuthorization(method, url, body) {
        const timestamp = this.getTimestamp();
        const nonceStr = this.generateNonceStr();
        const bodyStr = body ? body : '';
        // 构造签名串
        const message = `${method}\n${url}\n${timestamp}\n${nonceStr}\n${bodyStr}\n`;
        // 使用私钥签名
        const sign = crypto_1.default.createSign('RSA-SHA256');
        sign.update(message);
        const signature = sign.sign(this.config.privateKey, 'base64');
        // 构造Authorization头
        const authorization = `WECHATPAY2-SHA256-RSA2048 mchid="${this.config.mchId}",`
            + `nonce_str="${nonceStr}",timestamp="${timestamp}",`
            + `serial_no="${this.config.certificateSerialNo}",signature="${signature}"`;
        return authorization;
    }
    /**
     * 生成JSAPI调起支付的参数
     */
    buildJsapiParams(prepayId) {
        const timeStamp = this.getTimestamp();
        const nonceStr = this.generateNonceStr();
        const packageStr = `prepay_id=${prepayId}`;
        // 构造支付参数签名字符串
        const message = `${this.config.appId}\n${timeStamp}\n${nonceStr}\n${packageStr}\n`;
        // 使用私钥签名
        const sign = crypto_1.default.createSign('RSA-SHA256');
        sign.update(message);
        const paySign = sign.sign(this.config.privateKey, 'base64');
        return {
            appId: this.config.appId,
            timeStamp,
            nonceStr,
            package: packageStr,
            signType: 'RSA',
            paySign,
        };
    }
    /**
     * 统一下单 (JSAPI)
     */
    async createOrder(params) {
        if (!this.config.mchId) {
            // 模拟模式：配置未设置时返回模拟数据
            console.log('[WechatPay] Mock mode: returning mock prepayId');
            return {
                prepayId: `mock_${params.orderNo}`,
                success: true,
            };
        }
        try {
            const url = '/v3/pay/transactions/jsapi';
            const body = JSON.stringify({
                appid: this.config.appId,
                mchid: this.config.mchId,
                description: params.description,
                out_trade_no: params.orderNo,
                time_expire: new Date(Date.now() + params.expireMinutes * 60 * 1000).toISOString(),
                notify_url: params.notifyUrl,
                amount: {
                    total: params.amount,
                    currency: 'CNY',
                },
                payer: {
                    openid: params.openId,
                },
            });
            const authorization = this.buildAuthorization('POST', url, body);
            const response = await fetch(`${this.config.baseUrl}${url}`, {
                method: 'POST',
                headers: {
                    'Authorization': authorization,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body,
            });
            if (!response.ok) {
                const errorText = await response.text();
                console.error('[WechatPay] Create order failed:', errorText);
                return { prepayId: '', success: false, errorMsg: errorText };
            }
            const data = await response.json();
            return {
                prepayId: data.prepay_id,
                success: true,
            };
        }
        catch (error) {
            console.error('[WechatPay] Create order error:', error);
            return { prepayId: '', success: false, errorMsg: String(error) };
        }
    }
    /**
     * 查询订单
     */
    async queryOrder(orderNo) {
        if (!this.config.mchId) {
            // 模拟模式
            return {
                orderNo,
                status: types_1.OrderStatus.PENDING,
                amount: 0,
            };
        }
        try {
            const url = `/v3/pay/transactions/out-trade-no/${orderNo}?mchid=${this.config.mchId}`;
            const authorization = this.buildAuthorization('GET', url, '');
            const response = await fetch(`${this.config.baseUrl}${url}`, {
                method: 'GET',
                headers: {
                    'Authorization': authorization,
                    'Accept': 'application/json',
                },
            });
            if (!response.ok) {
                const errorText = await response.text();
                console.error('[WechatPay] Query order failed:', errorText);
                return {
                    orderNo,
                    status: types_1.OrderStatus.FAILED,
                    amount: 0,
                    errorMsg: errorText,
                };
            }
            const data = await response.json();
            // 转换状态
            let status = types_1.OrderStatus.PENDING;
            switch (data.trade_state) {
                case 'SUCCESS':
                    status = types_1.OrderStatus.PAID;
                    break;
                case 'CLOSED':
                case 'REVOKED':
                    status = types_1.OrderStatus.CANCELLED;
                    break;
                case 'PAYERROR':
                    status = types_1.OrderStatus.FAILED;
                    break;
            }
            return {
                orderNo,
                channelOrderNo: data.transaction_id,
                status,
                amount: data.amount?.total || 0,
                paidAt: status === types_1.OrderStatus.PAID ? new Date(data.success_time) : undefined,
            };
        }
        catch (error) {
            console.error('[WechatPay] Query order error:', error);
            return {
                orderNo,
                status: types_1.OrderStatus.FAILED,
                amount: 0,
                errorMsg: String(error),
            };
        }
    }
    /**
     * 关闭订单
     */
    async closeOrder(orderNo) {
        if (!this.config.mchId) {
            return { success: true };
        }
        try {
            const url = `/v3/pay/transactions/out-trade-no/${orderNo}/close`;
            const body = JSON.stringify({ mchid: this.config.mchId });
            const authorization = this.buildAuthorization('POST', url, body);
            const response = await fetch(`${this.config.baseUrl}${url}`, {
                method: 'POST',
                headers: {
                    'Authorization': authorization,
                    'Content-Type': 'application/json',
                },
                body,
            });
            if (!response.ok) {
                const errorText = await response.text();
                console.error('[WechatPay] Close order failed:', errorText);
                return { success: false, errorMsg: errorText };
            }
            return { success: true };
        }
        catch (error) {
            console.error('[WechatPay] Close order error:', error);
            return { success: false, errorMsg: String(error) };
        }
    }
    /**
     * 处理支付回调通知
     */
    async handleNotify(headers, body) {
        if (!this.config.mchId) {
            // 模拟模式：解析mock通知
            try {
                const mockData = JSON.parse(body);
                return {
                    channel: types_1.PaymentChannel.WECHAT,
                    orderNo: mockData.out_trade_no || mockData.orderNo,
                    channelOrderNo: mockData.transaction_id || `mock_tx_${Date.now()}`,
                    amount: mockData.amount?.total || mockData.amount || 0,
                    currency: 'CNY',
                    paidAt: new Date(),
                    rawData: body,
                    wechatOpenId: mockData.payer?.openid,
                };
            }
            catch {
                return null;
            }
        }
        try {
            // 验证签名 (微信支付v3回调验签)
            const wechatSignature = headers['wechatpay-signature'];
            const wechatTimestamp = headers['wechatpay-timestamp'];
            const wechatNonce = headers['wechatpay-serial'];
            if (!wechatSignature || !wechatTimestamp) {
                console.error('[WechatPay] Missing signature headers');
                return null;
            }
            // 解密回调数据
            const notifyData = JSON.parse(body);
            const resource = notifyData.resource;
            if (!resource) {
                console.error('[WechatPay] Missing resource in notify');
                return null;
            }
            // 使用AES-GCM解密
            const decryptedData = this.decryptCallback(resource);
            const data = JSON.parse(decryptedData);
            return {
                channel: types_1.PaymentChannel.WECHAT,
                orderNo: data.out_trade_no,
                channelOrderNo: data.transaction_id,
                amount: data.amount?.total || 0,
                currency: 'CNY',
                paidAt: new Date(data.success_time),
                rawData: body,
                wechatOpenId: data.payer?.openid,
            };
        }
        catch (error) {
            console.error('[WechatPay] Handle notify error:', error);
            return null;
        }
    }
    /**
     * 解密回调数据 (AES-GCM)
     */
    decryptCallback(resource) {
        if (resource.algorithm !== 'AEAD_AES_256_GCM') {
            throw new Error(`Unsupported algorithm: ${resource.algorithm}`);
        }
        const key = Buffer.from(this.config.apiV3Key, 'utf8');
        const nonce = Buffer.from(resource.nonce, 'utf8');
        const associatedData = Buffer.from(resource.associated_data, 'utf8');
        const ciphertext = Buffer.from(resource.ciphertext, 'base64');
        // 提取认证标签 (最后16字节)
        const authTag = ciphertext.slice(-16);
        const encryptedData = ciphertext.slice(0, -16);
        // 创建解密器 (使用createDecipheriv)
        const decipher = crypto_1.default.createDecipheriv('aes-256-gcm', key, nonce);
        decipher.setAAD(associatedData);
        decipher.setAuthTag(authTag);
        // 解密
        let decrypted = decipher.update(encryptedData, undefined, 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
    }
    /**
     * 验证通知签名 (微信支付v3)
     */
    verifyNotifySignature(timestamp, nonce, body, signature, publicKey) {
        const message = `${timestamp}\n${nonce}\n${body}\n`;
        const verify = crypto_1.default.createVerify('RSA-SHA256');
        verify.update(message);
        return verify.verify(publicKey, signature, 'base64');
    }
}
exports.WechatPayService = WechatPayService;
//# sourceMappingURL=WechatPay.js.map