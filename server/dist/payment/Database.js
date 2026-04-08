"use strict";
/**
 * 数据库连接和订单数据访问层
 * 使用MySQL作为数据库
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentDatabase = void 0;
const promise_1 = require("mysql2/promise");
const types_1 = require("./types");
class PaymentDatabase {
    constructor(config) {
        this.connection = null;
        this.connectionPromise = null;
        this.config = config;
    }
    /**
     * 获取数据库连接
     */
    async getConnection() {
        if (this.connection) {
            return this.connection;
        }
        if (this.connectionPromise) {
            return this.connectionPromise;
        }
        this.connectionPromise = (0, promise_1.createConnection)({
            host: this.config.database.host,
            port: this.config.database.port,
            user: this.config.database.user,
            password: this.config.database.password,
            database: this.config.database.database,
            charset: 'utf8mb4',
        });
        this.connection = await this.connectionPromise;
        console.log('[PaymentDB] Database connected');
        return this.connection;
    }
    /**
     * 关闭连接
     */
    async close() {
        if (this.connection) {
            await this.connection.end();
            this.connection = null;
            this.connectionPromise = null;
            console.log('[PaymentDB] Database disconnected');
        }
    }
    // ==================== 订单操作 ====================
    /**
     * 创建订单
     */
    async createOrder(order) {
        const conn = await this.getConnection();
        const [result] = await conn.execute(`INSERT INTO orders (
        order_no, user_id, channel, product_type, product_id, product_name,
        product_desc, quantity, amount_total, amount_discount, amount_actual,
        currency, status, expired_at, client_ip, device_info, extra_data
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
            order.orderNo,
            order.userId,
            order.channel,
            order.productType,
            order.productId,
            order.productName,
            order.productDesc || null,
            order.quantity,
            order.amountTotal,
            order.amountDiscount,
            order.amountActual,
            order.currency,
            order.status,
            order.expiredAt,
            order.clientIp || null,
            order.deviceInfo || null,
            order.extraData ? JSON.stringify(order.extraData) : null,
        ]);
        order.id = result.insertId;
        return order;
    }
    /**
     * 根据订单号查询订单
     */
    async getOrderByNo(orderNo) {
        const conn = await this.getConnection();
        const [rows] = await conn.execute(`SELECT * FROM orders WHERE order_no = ?`, [orderNo]);
        if (rows.length === 0) {
            return null;
        }
        return this.rowToOrder(rows[0]);
    }
    /**
     * 更新订单状态为已支付
     */
    async markOrderPaid(orderNo, channelOrderNo, extraData) {
        const conn = await this.getConnection();
        const [result] = await conn.execute(`UPDATE orders SET 
        status = ?, 
        channel_order_no = ?, 
        paid_at = NOW(),
        extra_data = JSON_MERGE_PATCH(IFNULL(extra_data, '{}'), ?)
      WHERE order_no = ? AND status = ?`, [
            types_1.OrderStatus.PAID,
            channelOrderNo,
            JSON.stringify(extraData || {}),
            orderNo,
            types_1.OrderStatus.PENDING,
        ]);
        return result.affectedRows > 0;
    }
    /**
     * 更新订单状态
     */
    async updateOrderStatus(orderNo, status) {
        const conn = await this.getConnection();
        const [result] = await conn.execute(`UPDATE orders SET status = ? WHERE order_no = ?`, [status, orderNo]);
        return result.affectedRows > 0;
    }
    /**
     * 标记道具已发放
     */
    async markItemsDelivered(orderNo) {
        const conn = await this.getConnection();
        const [result] = await conn.execute(`UPDATE orders SET item_delivered = ?, delivered_at = NOW() WHERE order_no = ?`, [types_1.DeliveryStatus.DELIVERED, orderNo]);
        return result.affectedRows > 0;
    }
    /**
     * 获取用户订单历史
     */
    async getUserOrders(userId, options = {}) {
        const conn = await this.getConnection();
        const { page = 1, pageSize = 20, status, startDate, endDate } = options;
        let whereClause = 'WHERE user_id = ?';
        const params = [userId];
        if (status) {
            whereClause += ' AND status = ?';
            params.push(status);
        }
        if (startDate) {
            whereClause += ' AND created_at >= ?';
            params.push(startDate);
        }
        if (endDate) {
            whereClause += ' AND created_at <= ?';
            params.push(endDate);
        }
        // 查询总数
        const [countRows] = await conn.execute(`SELECT COUNT(*) as total FROM orders ${whereClause}`, params);
        const total = countRows[0].total;
        // 查询订单列表
        const [rows] = await conn.execute(`SELECT * FROM orders ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize]);
        const orders = rows.map(row => this.rowToOrder(row));
        return { orders, total };
    }
    // ==================== 商品操作 ====================
    /**
     * 获取所有商品
     */
    async getAllProducts() {
        const conn = await this.getConnection();
        const [rows] = await conn.execute(`SELECT * FROM products WHERE status = 'active' ORDER BY sort_order ASC, id ASC`);
        return rows.map(row => this.rowToProduct(row));
    }
    /**
     * 根据ID获取商品
     */
    async getProductById(productId) {
        const conn = await this.getConnection();
        const [rows] = await conn.execute(`SELECT * FROM products WHERE product_id = ? AND status = 'active'`, [productId]);
        if (rows.length === 0) {
            return null;
        }
        return this.rowToProduct(rows[0]);
    }
    // ==================== 用户道具操作 ====================
    /**
     * 获取用户道具库存
     */
    async getUserItems(userId) {
        const conn = await this.getConnection();
        const [rows] = await conn.execute(`SELECT * FROM user_items WHERE user_id = ?`, [userId]);
        return rows.map(row => this.rowToUserItem(row));
    }
    /**
     * 获取用户特定道具数量
     */
    async getUserItemQuantity(userId, itemType) {
        const conn = await this.getConnection();
        const [rows] = await conn.execute(`SELECT quantity FROM user_items WHERE user_id = ? AND item_type = ?`, [userId, itemType]);
        return rows.length > 0 ? rows[0].quantity : 0;
    }
    /**
     * 增加用户道具 (带事务)
     */
    async addUserItems(userId, items, sourceType, sourceId, remark) {
        const conn = await this.getConnection();
        try {
            await conn.beginTransaction();
            for (const item of items) {
                // 更新或插入道具记录
                await conn.execute(`INSERT INTO user_items (user_id, item_type, quantity, total_acquired)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
           quantity = quantity + ?,
           total_acquired = total_acquired + ?`, [userId, item.itemType, item.quantity, item.quantity, item.quantity, item.quantity]);
                // 获取更新后的数量
                const [rows] = await conn.execute(`SELECT quantity FROM user_items WHERE user_id = ? AND item_type = ?`, [userId, item.itemType]);
                const balanceAfter = rows[0]?.quantity || 0;
                // 记录变更日志
                await conn.execute(`INSERT INTO item_change_logs 
           (user_id, item_type, change_amount, balance_after, source_type, source_id, remark)
           VALUES (?, ?, ?, ?, ?, ?, ?)`, [userId, item.itemType, item.quantity, balanceAfter, sourceType, sourceId || null, remark || null]);
            }
            await conn.commit();
            return true;
        }
        catch (error) {
            await conn.rollback();
            console.error('[PaymentDB] Add user items failed:', error);
            return false;
        }
    }
    /**
     * 消耗用户道具
     */
    async consumeUserItems(userId, itemType, quantity, sourceType, sourceId, remark) {
        const conn = await this.getConnection();
        try {
            await conn.beginTransaction();
            // 检查库存
            const currentQty = await this.getUserItemQuantity(userId, itemType);
            if (currentQty < quantity) {
                await conn.rollback();
                return { success: false, errorMsg: 'Insufficient items' };
            }
            // 更新道具数量
            const [result] = await conn.execute(`UPDATE user_items SET 
          quantity = quantity - ?,
          total_used = total_used + ?
         WHERE user_id = ? AND item_type = ? AND quantity >= ?`, [quantity, quantity, userId, itemType, quantity]);
            if (result.affectedRows === 0) {
                await conn.rollback();
                return { success: false, errorMsg: 'Update failed' };
            }
            const balanceAfter = currentQty - quantity;
            // 记录变更日志
            await conn.execute(`INSERT INTO item_change_logs 
         (user_id, item_type, change_amount, balance_after, source_type, source_id, remark)
         VALUES (?, ?, ?, ?, ?, ?, ?)`, [userId, itemType, -quantity, balanceAfter, sourceType, sourceId || null, remark || null]);
            await conn.commit();
            return { success: true, balanceAfter };
        }
        catch (error) {
            await conn.rollback();
            console.error('[PaymentDB] Consume user items failed:', error);
            return { success: false, errorMsg: String(error) };
        }
    }
    // ==================== 回调日志 ====================
    /**
     * 记录回调日志
     */
    async logCallback(orderNo, channel, callbackType, rawData) {
        const conn = await this.getConnection();
        const [result] = await conn.execute(`INSERT INTO payment_callback_logs (order_no, channel, callback_type, raw_data)
       VALUES (?, ?, ?, ?)`, [orderNo, channel, callbackType, rawData]);
        return result.insertId;
    }
    /**
     * 更新回调处理状态
     */
    async updateCallbackStatus(logId, processed, result, errorMsg) {
        const conn = await this.getConnection();
        await conn.execute(`UPDATE payment_callback_logs 
       SET processed = ?, process_result = ?, error_msg = ?
       WHERE id = ?`, [processed ? 1 : 0, result, errorMsg || null, logId]);
    }
    // ==================== 辅助方法 ====================
    rowToOrder(row) {
        return {
            id: row.id,
            orderNo: row.order_no,
            userId: row.user_id,
            channel: row.channel,
            channelOrderNo: row.channel_order_no,
            productType: row.product_type,
            productId: row.product_id,
            productName: row.product_name,
            productDesc: row.product_desc,
            quantity: row.quantity,
            amountTotal: row.amount_total,
            amountDiscount: row.amount_discount,
            amountActual: row.amount_actual,
            currency: row.currency,
            status: row.status,
            paidAt: row.paid_at,
            expiredAt: row.expired_at,
            clientIp: row.client_ip,
            deviceInfo: row.device_info,
            extraData: row.extra_data ? JSON.parse(row.extra_data) : undefined,
            itemDelivered: row.item_delivered,
            deliveredAt: row.delivered_at,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        };
    }
    rowToProduct(row) {
        return {
            id: row.id,
            productId: row.product_id,
            productType: row.product_type,
            name: row.name,
            description: row.description,
            iconUrl: row.icon_url,
            price: row.price,
            originalPrice: row.original_price,
            itemType: row.item_type,
            itemQuantity: row.item_quantity,
            goldAmount: row.gold_amount,
            vipDays: row.vip_days,
            extraData: row.extra_data ? JSON.parse(row.extra_data) : undefined,
            status: row.status,
            sortOrder: row.sort_order,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        };
    }
    rowToUserItem(row) {
        return {
            id: row.id,
            userId: row.user_id,
            itemType: row.item_type,
            quantity: row.quantity,
            totalAcquired: row.total_acquired,
            totalUsed: row.total_used,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        };
    }
}
exports.PaymentDatabase = PaymentDatabase;
//# sourceMappingURL=Database.js.map