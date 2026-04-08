/**
 * 支付宝对接实现
 */

import crypto from 'crypto';
import { AlipayConfig } from '../config/payment';
import { PaymentChannel, PaymentNotifyData, PaymentQueryResult, OrderStatus } from './types';

interface AlipayResponse {
  code: string;
  msg?: string;
  sub_msg?: string;
  trade_no?: string;
  out_trade_no?: string;
  trade_status?: string;
  total_amount?: string;
  buyer_id?: string;
  gmt_payment?: string;
  refund_fee?: string;
}

export class AlipayService {
  private config: AlipayConfig;
  
  constructor(config: AlipayConfig) {
    this.config = config;
  }
  
  private generateNonceStr(length: number = 16): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }
  
  generateOrderNo(): string {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const timeStr = now.toTimeString().slice(0, 8).replace(/:/g, '');
    const random = Math.floor(Math.random() * 900000 + 100000);
    return `PAY${dateStr}${timeStr}${random}`;
  }
  
  private buildSortedParams(params: Record<string, string | number | boolean | undefined>): string {
    const sortedKeys = Object.keys(params).sort();
    const pairs: string[] = [];
    
    for (const key of sortedKeys) {
      const value = params[key];
      if (value !== null && value !== undefined && value !== '' && key !== 'sign') {
        pairs.push(`${key}=${encodeURIComponent(String(value))}`);
      }
    }
    return pairs.join('&');
  }
  
  private sign(data: string): string {
    const sign = crypto.createSign('RSA-SHA256');
    sign.update(data, 'utf8');
    return sign.sign(this.config.privateKey, 'base64');
  }
  
  private verify(data: string, signature: string): boolean {
    const verify = crypto.createVerify('RSA-SHA256');
    verify.update(data, 'utf8');
    return verify.verify(this.config.alipayPublicKey, signature, 'base64');
  }
  
  private buildRequestParams(method: string, bizContent: Record<string, unknown>): Record<string, string> {
    const params: Record<string, string> = {
      app_id: this.config.appId,
      method: method,
      charset: this.config.charset,
      sign_type: this.config.signType,
      timestamp: new Date().toISOString().slice(0, 19).replace('T', ' '),
      version: '1.0',
      biz_content: JSON.stringify(bizContent),
    };
    
    const signContent = this.buildSortedParams(params);
    params.sign = this.sign(signContent);
    return params;
  }
  
  async createWapOrder(params: {
    orderNo: string;
    subject: string;
    body: string;
    amount: number;
    returnUrl: string;
    notifyUrl: string;
    quitUrl?: string;
  }): Promise<{ orderInfo: string; success: boolean; errorMsg?: string }> {
    if (!this.config.appId) {
      return { orderInfo: `_mock_alipay_${params.orderNo}`, success: true };
    }
    
    try {
      const bizContent = {
        out_trade_no: params.orderNo,
        total_amount: (params.amount / 100).toFixed(2),
        subject: params.subject,
        body: params.body,
        product_code: 'QUICK_WAP_WAY',
        quit_url: params.quitUrl || params.returnUrl,
      };
      
      const requestParams = this.buildRequestParams('alipay.trade.wap.pay', bizContent);
      
      let formHtml = `<form id='alipaysubmit' name='alipaysubmit' action='${this.config.gatewayUrl}?charset=${this.config.charset}' method='POST'>`;
      for (const [key, value] of Object.entries(requestParams)) {
        formHtml += `<input type='hidden' name='${key}' value='${this.escapeHtml(String(value))}'/>`;
      }
      formHtml += `<input type='submit' value='立即支付' style='display:none;'></form>`;
      formHtml += `<script>document.forms['alipaysubmit'].submit();</script>`;
      
      return { orderInfo: formHtml, success: true };
    } catch (error) {
      return { orderInfo: '', success: false, errorMsg: String(error) };
    }
  }
  
  async queryOrder(orderNo: string): Promise<PaymentQueryResult> {
    if (!this.config.appId) {
      return { orderNo, status: OrderStatus.PENDING, amount: 0 };
    }
    
    try {
      const bizContent = { out_trade_no: orderNo };
      const requestParams = this.buildRequestParams('alipay.trade.query', bizContent);
      
      const response = await fetch(this.config.gatewayUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
        body: new URLSearchParams(requestParams).toString(),
      });
      
      if (!response.ok) {
        return { orderNo, status: OrderStatus.FAILED, amount: 0, errorMsg: await response.text() };
      }
      
      const data = await response.json() as Record<string, { response: AlipayResponse }>;
      const responseData = data.alipay_trade_query_response;
      
      if (responseData.code !== '10000') {
        return { orderNo, status: OrderStatus.FAILED, amount: 0, errorMsg: responseData.msg || responseData.sub_msg };
      }
      
      let status = OrderStatus.PENDING;
      switch (responseData.trade_status) {
        case 'TRADE_SUCCESS':
        case 'TRADE_FINISHED': status = OrderStatus.PAID; break;
        case 'TRADE_CLOSED': status = OrderStatus.CANCELLED; break;
      }
      
      const amount = Math.round(parseFloat(responseData.total_amount || '0') * 100);
      
      return {
        orderNo,
        channelOrderNo: responseData.trade_no,
        status,
        amount,
        paidAt: responseData.gmt_payment ? new Date(responseData.gmt_payment) : undefined,
      };
    } catch (error) {
      return { orderNo, status: OrderStatus.FAILED, amount: 0, errorMsg: String(error) };
    }
  }
  
  async closeOrder(orderNo: string): Promise<{ success: boolean; errorMsg?: string }> {
    if (!this.config.appId) return { success: true };
    
    try {
      const bizContent = { out_trade_no: orderNo };
      const requestParams = this.buildRequestParams('alipay.trade.close', bizContent);
      
      const response = await fetch(this.config.gatewayUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
        body: new URLSearchParams(requestParams).toString(),
      });
      
      if (!response.ok) return { success: false, errorMsg: await response.text() };
      
      const data = await response.json() as Record<string, { response: { code: string } }>;
      const responseData = data.alipay_trade_close_response;
      
      if (responseData.code === '10000' || responseData.code === 'ACQ.TRADE_NOT_EXIST') {
        return { success: true };
      }
      return { success: false };
    } catch (error) {
      return { success: false, errorMsg: String(error) };
    }
  }
  
  async handleNotify(params: Record<string, string>): Promise<PaymentNotifyData | null> {
    if (!this.config.appId) {
      return {
        channel: PaymentChannel.ALIPAY,
        orderNo: params.out_trade_no || 'mock_order',
        channelOrderNo: params.trade_no || `mock_${Date.now()}`,
        amount: params.total_amount ? Math.round(parseFloat(params.total_amount) * 100) : 0,
        currency: 'CNY',
        paidAt: new Date(),
        rawData: JSON.stringify(params),
        alipayBuyerId: params.buyer_id,
        alipayTradeNo: params.trade_no,
      };
    }
    
    try {
      const sign = params.sign;
      if (!sign) return null;
      
      const signContent = this.buildSortedParams(params);
      if (!this.verify(signContent, sign)) return null;
      if (params.app_id !== this.config.appId) return null;
      
      if (params.trade_status !== 'TRADE_SUCCESS' && params.trade_status !== 'TRADE_FINISHED') {
        return null;
      }
      
      const amount = Math.round(parseFloat(params.total_amount || '0') * 100);
      
      return {
        channel: PaymentChannel.ALIPAY,
        orderNo: params.out_trade_no,
        channelOrderNo: params.trade_no,
        amount,
        currency: 'CNY',
        paidAt: new Date(params.gmt_payment || Date.now()),
        rawData: JSON.stringify(params),
        alipayBuyerId: params.buyer_id,
        alipayTradeNo: params.trade_no,
      };
    } catch (error) {
      return null;
    }
  }
  
  private escapeHtml(text: string): string {
    const htmlEscapes: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return text.replace(/[&<>"']/g, (char) => htmlEscapes[char]);
  }
}
