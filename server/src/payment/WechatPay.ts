/**
 * 微信支付对接实现 (JSAPI)
 */

import crypto from 'crypto';
import { WechatPayConfig } from '../config/payment';
import { PaymentChannel, PaymentNotifyData, PaymentQueryResult, OrderStatus } from './types';

interface WechatOrderResponse {
  prepay_id: string;
}

interface WechatQueryResponse {
  trade_state: string;
  transaction_id?: string;
  amount?: { total: number };
  success_time?: string;
}

export class WechatPayService {
  private config: WechatPayConfig;
  
  constructor(config: WechatPayConfig) {
    this.config = config;
  }
  
  private generateNonceStr(length: number = 32): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }
  
  private getTimestamp(): string {
    return Math.floor(Date.now() / 1000).toString();
  }
  
  generateOrderNo(): string {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const timeStr = now.toTimeString().slice(0, 8).replace(/:/g, '');
    const random = Math.floor(Math.random() * 900000 + 100000);
    return `PAY${dateStr}${timeStr}${random}`;
  }
  
  private buildAuthorization(method: string, url: string, body: string): string {
    const timestamp = this.getTimestamp();
    const nonceStr = this.generateNonceStr();
    const bodyStr = body || '';
    const message = `${method}\n${url}\n${timestamp}\n${nonceStr}\n${bodyStr}\n`;
    
    const sign = crypto.createSign('RSA-SHA256');
    sign.update(message);
    const signature = sign.sign(this.config.privateKey, 'base64');
    
    return `WECHATPAY2-SHA256-RSA2048 mchid="${this.config.mchId}",`
      + `nonce_str="${nonceStr}",timestamp="${timestamp}",`
      + `serial_no="${this.config.certificateSerialNo}",signature="${signature}"`;
  }
  
  buildJsapiParams(prepayId: string): {
    appId: string;
    timeStamp: string;
    nonceStr: string;
    package: string;
    signType: string;
    paySign: string;
  } {
    const timeStamp = this.getTimestamp();
    const nonceStr = this.generateNonceStr();
    const packageStr = `prepay_id=${prepayId}`;
    const message = `${this.config.appId}\n${timeStamp}\n${nonceStr}\n${packageStr}\n`;
    
    const sign = crypto.createSign('RSA-SHA256');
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
  
  async createOrder(params: {
    orderNo: string;
    description: string;
    amount: number;
    openId: string;
    notifyUrl: string;
    expireMinutes: number;
  }): Promise<{ prepayId: string; success: boolean; errorMsg?: string }> {
    if (!this.config.mchId) {
      console.log('[WechatPay] Mock mode');
      return { prepayId: `mock_${params.orderNo}`, success: true };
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
        amount: { total: params.amount, currency: 'CNY' },
        payer: { openid: params.openId },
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
        return { prepayId: '', success: false, errorMsg: errorText };
      }
      
      const data = await response.json() as WechatOrderResponse;
      return { prepayId: data.prepay_id, success: true };
    } catch (error) {
      return { prepayId: '', success: false, errorMsg: String(error) };
    }
  }
  
  async queryOrder(orderNo: string): Promise<PaymentQueryResult> {
    if (!this.config.mchId) {
      return { orderNo, status: OrderStatus.PENDING, amount: 0 };
    }
    
    try {
      const url = `/v3/pay/transactions/out-trade-no/${orderNo}?mchid=${this.config.mchId}`;
      const authorization = this.buildAuthorization('GET', url, '');
      
      const response = await fetch(`${this.config.baseUrl}${url}`, {
        method: 'GET',
        headers: { 'Authorization': authorization, 'Accept': 'application/json' },
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        return { orderNo, status: OrderStatus.FAILED, amount: 0, errorMsg: errorText };
      }
      
      const data = await response.json() as WechatQueryResponse;
      
      let status = OrderStatus.PENDING;
      switch (data.trade_state) {
        case 'SUCCESS': status = OrderStatus.PAID; break;
        case 'CLOSED':
        case 'REVOKED': status = OrderStatus.CANCELLED; break;
        case 'PAYERROR': status = OrderStatus.FAILED; break;
      }
      
      return {
        orderNo,
        channelOrderNo: data.transaction_id,
        status,
        amount: data.amount?.total || 0,
        paidAt: status === OrderStatus.PAID ? new Date(data.success_time!) : undefined,
      };
    } catch (error) {
      return { orderNo, status: OrderStatus.FAILED, amount: 0, errorMsg: String(error) };
    }
  }
  
  async closeOrder(orderNo: string): Promise<{ success: boolean; errorMsg?: string }> {
    if (!this.config.mchId) return { success: true };
    
    try {
      const url = `/v3/pay/transactions/out-trade-no/${orderNo}/close`;
      const body = JSON.stringify({ mchid: this.config.mchId });
      const authorization = this.buildAuthorization('POST', url, body);
      
      const response = await fetch(`${this.config.baseUrl}${url}`, {
        method: 'POST',
        headers: { 'Authorization': authorization, 'Content-Type': 'application/json' },
        body,
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        return { success: false, errorMsg: errorText };
      }
      return { success: true };
    } catch (error) {
      return { success: false, errorMsg: String(error) };
    }
  }
  
  async handleNotify(headers: Record<string, string>, body: string): Promise<PaymentNotifyData | null> {
    if (!this.config.mchId) {
      try {
        const mockData = JSON.parse(body) as { out_trade_no?: string; orderNo?: string; amount?: { total?: number } };
        return {
          channel: PaymentChannel.WECHAT,
          orderNo: mockData.out_trade_no || String(mockData.orderNo),
          channelOrderNo: `mock_tx_${Date.now()}`,
          amount: mockData.amount?.total || 0,
          currency: 'CNY',
          paidAt: new Date(),
          rawData: body,
        };
      } catch { return null; }
    }
    
    try {
      const notifyData = JSON.parse(body) as { resource?: { algorithm: string; ciphertext: string; associated_data: string; nonce: string } };
      const resource = notifyData.resource;
      if (!resource) return null;
      
      const decryptedData = this.decryptCallback(resource);
      const data = JSON.parse(decryptedData) as { out_trade_no: string; transaction_id: string; amount: { total: number }; success_time: string; payer?: { openid?: string } };
      
      return {
        channel: PaymentChannel.WECHAT,
        orderNo: data.out_trade_no,
        channelOrderNo: data.transaction_id,
        amount: data.amount.total,
        currency: 'CNY',
        paidAt: new Date(data.success_time),
        rawData: body,
        wechatOpenId: data.payer?.openid,
      };
    } catch (error) {
      return null;
    }
  }
  
  private decryptCallback(resource: {
    algorithm: string;
    ciphertext: string;
    associated_data: string;
    nonce: string;
  }): string {
    if (resource.algorithm !== 'AEAD_AES_256_GCM') {
      throw new Error(`Unsupported algorithm: ${resource.algorithm}`);
    }
    
    const key = Buffer.from(this.config.apiV3Key, 'utf8');
    const nonce = Buffer.from(resource.nonce, 'utf8');
    const associatedData = Buffer.from(resource.associated_data, 'utf8');
    const ciphertext = Buffer.from(resource.ciphertext, 'base64');
    const authTag = ciphertext.slice(-16);
    const encryptedData = ciphertext.slice(0, -16);
    
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, nonce);
    decipher.setAAD(associatedData);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encryptedData, undefined, 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }
}
