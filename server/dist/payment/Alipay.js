"use strict";
/**
 * 支付宝对接实现 (手机网站支付)
 * 使用支付宝开放平台SDK规范
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AlipayService = void 0;
const crypto_1 = __importDefault(require("crypto"));
const types_1 = require("./types");
class AlipayService {
    constructor(config) {
        this.config = config;
    }
    /**
     * 生成随机字符串
     */
    generateNonceStr(length = 16) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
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
     * 构建请求参数字符串 (按key排序)
     */
    buildSortedParams(params) {
        const sortedKeys = Object.keys(params).sort();
        const pairs = [];
        for (const key of sortedKeys) {
            const value = params[key];
            if (value !== null && value !== undefined && value !== '' && key !== 'sign') {
                pairs.push(`${key}=${encodeURIComponent(String(value))}`);
            }
        }
        return pairs.join('&');
    }
    /**
     * RSA2签名
     */
    sign(data) {
        const sign = crypto_1.default.createSign('RSA-SHA256');
        sign.update(data, 'utf8');
        return sign.sign(this.config.privateKey, 'base64');
    }
    /**
     * 验证签名
     */
    verify(data, signature) {
        const verify = crypto_1.default.createVerify('RSA-SHA256');
        verify.update(data, 'utf8');
        return verify.verify(this.config.alipayPublicKey, signature, 'base64');
    }
    /**
     * 构建请求参数 (带签名)
     */
    buildRequestParams(method, bizContent) {
        const params = {
            app_id: this.config.appId,
            method: method,
            charset: this.config.charset,
            sign_type: this.config.signType,
            timestamp: new Date().toISOString().slice(0, 19).replace('T', ' '),
            version: '1.0',
            biz_content: JSON.stringify(bizContent),
        };
        // 生成签名
        const signContent = this.buildSortedParams(params);
        params.sign = this.sign(signContent);
        return params;
    }
    /**
     * 创建手机网站支付订单
     * 返回HTML表单字符串或SDK调用参数
     */
    async createWapOrder(params) {
        if (!this.config.appId) {
            // 模拟模式
            console.log('[Alipay] Mock mode: returning mock orderInfo');
            return {
                orderInfo: `_mock_alipay_order_${params.orderNo}`,
                success: true,
            };
        }
        try {
            const bizContent = {
                out_trade_no: params.orderNo,
                total_amount: (params.amount / 100).toFixed(2), // 转换为元
                subject: params.subject,
                body: params.body,
                product_code: 'QUICK_WAP_WAY',
                quit_url: params.quitUrl || params.returnUrl,
            };
            const requestParams = this.buildRequestParams('alipay.trade.wap.pay', bizContent);
            // 构建HTML表单
            let formHtml = `<form id='alipaysubmit' name='alipaysubmit' action='${this.config.gatewayUrl}?charset=${this.config.charset}' method='POST'>`;
            for (const [key, value] of Object.entries(requestParams)) {
                formHtml += `<input type='hidden' name='${key}' value='${this.escapeHtml(String(value))}'/>`;
            }
            formHtml += `<input type='submit' value='立即支付' style='display:none;'></form>`;
            formHtml += `<script>document.forms['alipaysubmit'].submit();</script>`;
            return {
                orderInfo: formHtml,
                success: true,
            };
        }
        catch (error) {
            console.error('[Alipay] Create order error:', error);
            return { orderInfo: '', success: false, errorMsg: String(error) };
        }
    }
    /**
     * 创建APP支付订单
     */
    async createAppOrder(params) {
        if (!this.config.appId) {
            return {
                orderInfo: `_mock_alipay_app_${params.orderNo}`,
                success: true,
            };
        }
        try {
            const bizContent = {
                out_trade_no: params.orderNo,
                total_amount: (params.amount / 100).toFixed(2),
                subject: params.subject,
                body: params.body,
                product_code: 'QUICK_MSECURITY_PAY',
            };
            const requestParams = this.buildRequestParams('alipay.trade.app.pay', bizContent);
            // 返回URL编码的参数字符串
            const orderInfo = this.buildSortedParams(requestParams);
            return {
                orderInfo,
                success: true,
            };
        }
        catch (error) {
            console.error('[Alipay] Create app order error:', error);
            return { orderInfo: '', success: false, errorMsg: String(error) };
        }
    }
    /**
     * 查询订单
     */
    async queryOrder(orderNo) {
        if (!this.config.appId) {
            return {
                orderNo,
                status: types_1.OrderStatus.PENDING,
                amount: 0,
            };
        }
        try {
            const bizContent = {
                out_trade_no: orderNo,
            };
            const requestParams = this.buildRequestParams('alipay.trade.query', bizContent);
            const response = await fetch(this.config.gatewayUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8',
                },
                body: new URLSearchParams(requestParams).toString(),
            });
            if (!response.ok) {
                const errorText = await response.text();
                console.error('[Alipay] Query order failed:', errorText);
                return {
                    orderNo,
                    status: types_1.OrderStatus.FAILED,
                    amount: 0,
                    errorMsg: errorText,
                };
            }
            const data = await response.json();
            const responseData = data.alipay_trade_query_response;
            if (responseData.code !== '10000') {
                return {
                    orderNo,
                    status: types_1.OrderStatus.FAILED,
                    amount: 0,
                    errorMsg: responseData.msg || responseData.sub_msg,
                };
            }
            // 转换状态
            let status = types_1.OrderStatus.PENDING;
            switch (responseData.trade_status) {
                case 'TRADE_SUCCESS':
                case 'TRADE_FINISHED':
                    status = types_1.OrderStatus.PAID;
                    break;
                case 'TRADE_CLOSED':
                    status = types_1.OrderStatus.CANCELLED;
                    break;
            }
            const amount = Math.round(parseFloat(responseData.total_amount || '0') * 100);
            return {
                orderNo,
                channelOrderNo: responseData.trade_no,
                status,
                amount,
                paidAt: responseData.send_pay_date ? new Date(responseData.send_pay_date) : undefined,
            };
        }
        catch (error) {
            console.error('[Alipay] Query order error:', error);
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
        if (!this.config.appId) {
            return { success: true };
        }
        try {
            const bizContent = {
                out_trade_no: orderNo,
            };
            const requestParams = this.buildRequestParams('alipay.trade.close', bizContent);
            const response = await fetch(this.config.gatewayUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8',
                },
                body: new URLSearchParams(requestParams).toString(),
            });
            if (!response.ok) {
                const errorText = await response.text();
                return { success: false, errorMsg: errorText };
            }
            const data = await response.json();
            const responseData = data.alipay_trade_close_response;
            if (responseData.code === '10000' || responseData.code === 'ACQ.TRADE_NOT_EXIST') {
                return { success: true };
            }
            return { success: false, errorMsg: responseData.msg || responseData.sub_msg };
        }
        catch (error) {
            console.error('[Alipay] Close order error:', error);
            return { success: false, errorMsg: String(error) };
        }
    }
    /**
     * 处理异步通知
     */
    async handleNotify(params) {
        if (!this.config.appId) {
            // 模拟模式
            return {
                channel: types_1.PaymentChannel.ALIPAY,
                orderNo: params.out_trade_no || 'mock_order',
                channelOrderNo: params.trade_no || `mock_trade_${Date.now()}`,
                amount: params.total_amount ? Math.round(parseFloat(params.total_amount) * 100) : 0,
                currency: 'CNY',
                paidAt: new Date(),
                rawData: JSON.stringify(params),
                alipayBuyerId: params.buyer_id,
                alipayTradeNo: params.trade_no,
            };
        }
        try {
            // 获取签名
            const sign = params.sign;
            if (!sign) {
                console.error('[Alipay] Missing signature');
                return null;
            }
            // 验证签名
            const signContent = this.buildSortedParams(params);
            if (!this.verify(signContent, sign)) {
                console.error('[Alipay] Signature verification failed');
                return null;
            }
            // 验证app_id
            if (params.app_id !== this.config.appId) {
                console.error('[Alipay] App ID mismatch');
                return null;
            }
            // 验证交易状态
            if (params.trade_status !== 'TRADE_SUCCESS' && params.trade_status !== 'TRADE_FINISHED') {
                console.log('[Alipay] Trade status not successful:', params.trade_status);
                return null;
            }
            const amount = Math.round(parseFloat(params.total_amount || '0') * 100);
            return {
                channel: types_1.PaymentChannel.ALIPAY,
                orderNo: params.out_trade_no,
                channelOrderNo: params.trade_no,
                amount,
                currency: 'CNY',
                paidAt: new Date(params.gmt_payment || Date.now()),
                rawData: JSON.stringify(params),
                alipayBuyerId: params.buyer_id,
                alipayTradeNo: params.trade_no,
            };
        }
        catch (error) {
            console.error('[Alipay] Handle notify error:', error);
            return null;
        }
    }
    /**
     * 退款
     */
    async refund(orderNo, refundNo, amount, reason) {
        if (!this.config.appId) {
            return { success: true, refundId: `mock_refund_${refundNo}` };
        }
        try {
            const bizContent = {
                out_trade_no: orderNo,
                out_request_no: refundNo,
                refund_amount: (amount / 100).toFixed(2),
                refund_reason: reason || '用户申请退款',
            };
            const requestParams = this.buildRequestParams('alipay.trade.refund', bizContent);
            const response = await fetch(this.config.gatewayUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8',
                },
                body: new URLSearchParams(requestParams).toString(),
            });
            if (!response.ok) {
                const errorText = await response.text();
                return { success: false, errorMsg: errorText };
            }
            const data = await response.json();
            const responseData = data.alipay_trade_refund_response;
            if (responseData.code === '10000') {
                return {
                    success: true,
                    refundId: responseData.refund_fee,
                };
            }
            return {
                success: false,
                errorMsg: responseData.msg || responseData.sub_msg,
            };
        }
        catch (error) {
            console.error('[Alipay] Refund error:', error);
            return { success: false, errorMsg: String(error) };
        }
    }
    /**
     * HTML转义
     */
    escapeHtml(text) {
        const htmlEscapes = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;',
        };
        return text.replace(/[&<>"']/g, (char) => htmlEscapes[char]);
    }
}
exports.AlipayService = AlipayService;
//# sourceMappingURL=Alipay.js.map