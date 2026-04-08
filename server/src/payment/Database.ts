/**
 * 数据库访问层
 */

import { createConnection, Connection, RowDataPacket, OkPacket } from 'mysql2/promise';
import { PaymentConfig } from '../config/payment';
import {
  Order, UserItem, ItemChangeLog, Product,
  OrderStatus, DeliveryStatus, ChangeSourceType,
} from './types';

export class PaymentDatabase {
  private config: PaymentConfig;
  private connection: Connection | null = null;
  
  constructor(config: PaymentConfig) {
    this.config = config;
  }
  
  async getConnection(): Promise<Connection> {
    if (this.connection) return this.connection;
    
    this.connection = await createConnection({
      host: this.config.database.host,
      port: this.config.database.port,
      user: this.config.database.user,
      password: this.config.database.password,
      database: this.config.database.database,
      charset: 'utf8mb4',
    });
    return this.connection;
  }
  
  async close(): Promise<void> {
    if (this.connection) {
      await this.connection.end();
      this.connection = null;
    }
  }
  
  async createOrder(order: Order): Promise<Order> {
    const conn = await this.getConnection();
    
    const [result] = await conn.execute<OkPacket>(
      `INSERT INTO orders (order_no, user_id, channel, product_type, product_id, product_name,
        product_desc, quantity, amount_total, amount_discount, amount_actual,
        currency, status, expired_at, client_ip, device_info, extra_data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        order.orderNo, order.userId, order.channel, order.productType, order.productId,
        order.productName, order.productDesc || null, order.quantity, order.amountTotal,
        order.amountDiscount, order.amountActual, order.currency, order.status,
        order.expiredAt, order.clientIp || null, order.deviceInfo || null,
        order.extraData ? JSON.stringify(order.extraData) : null,
      ]
    );
    
    order.id = result.insertId;
    return order;
  }
  
  async getOrderByNo(orderNo: string): Promise<Order | null> {
    const conn = await this.getConnection();
    const [rows] = await conn.execute<RowDataPacket[]>(`SELECT * FROM orders WHERE order_no = ?`, [orderNo]);
    return rows.length > 0 ? this.rowToOrder(rows[0]) : null;
  }
  
  async markOrderPaid(orderNo: string, channelOrderNo: string, extraData?: Record<string, unknown>): Promise<boolean> {
    const conn = await this.getConnection();
    const [result] = await conn.execute<OkPacket>(
      `UPDATE orders SET status = ?, channel_order_no = ?, paid_at = NOW(),
        extra_data = JSON_MERGE_PATCH(IFNULL(extra_data, '{}'), ?)
       WHERE order_no = ? AND status = ?`,
      [OrderStatus.PAID, channelOrderNo, JSON.stringify(extraData || {}), orderNo, OrderStatus.PENDING]
    );
    return result.affectedRows > 0;
  }
  
  async updateOrderStatus(orderNo: string, status: OrderStatus): Promise<boolean> {
    const conn = await this.getConnection();
    const [result] = await conn.execute<OkPacket>(
      `UPDATE orders SET status = ? WHERE order_no = ?`,
      [status, orderNo]
    );
    return result.affectedRows > 0;
  }
  
  async markItemsDelivered(orderNo: string): Promise<boolean> {
    const conn = await this.getConnection();
    const [result] = await conn.execute<OkPacket>(
      `UPDATE orders SET item_delivered = ?, delivered_at = NOW() WHERE order_no = ?`,
      [DeliveryStatus.DELIVERED, orderNo]
    );
    return result.affectedRows > 0;
  }
  
  async getUserOrders(userId: string, options: { page?: number; pageSize?: number; status?: OrderStatus; startDate?: Date; endDate?: Date } = {}): Promise<{ orders: Order[]; total: number }> {
    const conn = await this.getConnection();
    const { page = 1, pageSize = 20, status, startDate, endDate } = options;
    
    let whereClause = 'WHERE user_id = ?';
    const params: (string | Date)[] = [userId];
    
    if (status) { whereClause += ' AND status = ?'; params.push(status); }
    if (startDate) { whereClause += ' AND created_at >= ?'; params.push(startDate); }
    if (endDate) { whereClause += ' AND created_at <= ?'; params.push(endDate); }
    
    const [countRows] = await conn.execute<RowDataPacket[]>(`SELECT COUNT(*) as total FROM orders ${whereClause}`, params);
    const total = countRows[0].total as number;
    
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT * FROM orders ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize]
    );
    
    return { orders: rows.map(row => this.rowToOrder(row)), total };
  }
  
  async getAllProducts(): Promise<Product[]> {
    const conn = await this.getConnection();
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT * FROM products WHERE status = 'active' ORDER BY sort_order ASC, id ASC`
    );
    return rows.map(row => this.rowToProduct(row));
  }
  
  async getProductById(productId: string): Promise<Product | null> {
    const conn = await this.getConnection();
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT * FROM products WHERE product_id = ? AND status = 'active'`,
      [productId]
    );
    return rows.length > 0 ? this.rowToProduct(rows[0]) : null;
  }
  
  async getUserItems(userId: string): Promise<UserItem[]> {
    const conn = await this.getConnection();
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT * FROM user_items WHERE user_id = ?`, [userId]
    );
    return rows.map(row => this.rowToUserItem(row));
  }
  
  async getUserItemQuantity(userId: string, itemType: string): Promise<number> {
    const conn = await this.getConnection();
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT quantity FROM user_items WHERE user_id = ? AND item_type = ?`,
      [userId, itemType]
    );
    return rows.length > 0 ? (rows[0].quantity as number) : 0;
  }
  
  async addUserItems(
    userId: string,
    items: { itemType: string; quantity: number }[],
    sourceType: ChangeSourceType,
    sourceId?: string,
    remark?: string
  ): Promise<boolean> {
    const conn = await this.getConnection();
    
    try {
      await conn.beginTransaction();
      
      for (const item of items) {
        await conn.execute(
          `INSERT INTO user_items (user_id, item_type, quantity, total_acquired)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
           quantity = quantity + ?, total_acquired = total_acquired + ?`,
          [userId, item.itemType, item.quantity, item.quantity, item.quantity, item.quantity]
        );
        
        const [rows] = await conn.execute<RowDataPacket[]>(
          `SELECT quantity FROM user_items WHERE user_id = ? AND item_type = ?`,
          [userId, item.itemType]
        );
        
        const balanceAfter = rows[0]?.quantity as number || 0;
        
        await conn.execute(
          `INSERT INTO item_change_logs (user_id, item_type, change_amount, balance_after, source_type, source_id, remark)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [userId, item.itemType, item.quantity, balanceAfter, sourceType, sourceId || null, remark || null]
        );
      }
      
      await conn.commit();
      return true;
    } catch (error) {
      await conn.rollback();
      return false;
    }
  }
  
  async logCallback(orderNo: string, channel: string, callbackType: string, rawData: string): Promise<number> {
    const conn = await this.getConnection();
    const [result] = await conn.execute<OkPacket>(
      `INSERT INTO payment_callback_logs (order_no, channel, callback_type, raw_data) VALUES (?, ?, ?, ?)`,
      [orderNo, channel, callbackType, rawData]
    );
    return result.insertId;
  }
  
  private rowToOrder(row: RowDataPacket): Order {
    return {
      id: row.id as number,
      orderNo: row.order_no as string,
      userId: row.user_id as string,
      channel: row.channel as string as PaymentChannel,
      channelOrderNo: row.channel_order_no as string,
      productType: row.product_type as string as ProductType,
      productId: row.product_id as string,
      productName: row.product_name as string,
      productDesc: row.product_desc as string,
      quantity: row.quantity as number,
      amountTotal: row.amount_total as number,
      amountDiscount: row.amount_discount as number,
      amountActual: row.amount_actual as number,
      currency: row.currency as string,
      status: row.status as string as OrderStatus,
      paidAt: row.paid_at as Date,
      expiredAt: row.expired_at as Date,
      clientIp: row.client_ip as string,
      deviceInfo: row.device_info as string,
      extraData: row.extra_data ? JSON.parse(row.extra_data as string) : undefined,
      itemDelivered: row.item_delivered as number as DeliveryStatus,
      deliveredAt: row.delivered_at as Date,
      createdAt: row.created_at as Date,
      updatedAt: row.updated_at as Date,
    };
  }
  
  private rowToProduct(row: RowDataPacket): Product {
    return {
      id: row.id as number,
      productId: row.product_id as string,
      productType: row.product_type as string as ProductType,
      name: row.name as string,
      description: row.description as string,
      iconUrl: row.icon_url as string,
      price: row.price as number,
      originalPrice: row.original_price as number,
      itemType: row.item_type as string,
      itemQuantity: row.item_quantity as number,
      goldAmount: row.gold_amount as number,
      vipDays: row.vip_days as number,
      extraData: row.extra_data ? JSON.parse(row.extra_data as string) : undefined,
      status: row.status as 'active' | 'inactive',
      sortOrder: row.sort_order as number,
      createdAt: row.created_at as Date,
      updatedAt: row.updated_at as Date,
    };
  }
  
  private rowToUserItem(row: RowDataPacket): UserItem {
    return {
      id: row.id as number,
      userId: row.user_id as string,
      itemType: row.item_type as string,
      quantity: row.quantity as number,
      totalAcquired: row.total_acquired as number,
      totalUsed: row.total_used as number,
      createdAt: row.created_at as Date,
      updatedAt: row.updated_at as Date,
    };
  }
}
