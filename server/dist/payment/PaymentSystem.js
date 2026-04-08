"use strict";
/**
 * 支付系统主类
 * 整合微信支付、支付宝支付、数据库操作和道具发放
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentSystem = void 0;
const payment_1 = require("../config/payment");
const WechatPay_1 = require("./WechatPay");
const Alipay_1 = require("./Alipay");
const Database_1 = require("./Database");
const Redis_1 = require("./Redis");
const types_1 = require("./types");
class PaymentSystem {
    constructor(config) {
        this.initialized = false;
        // 内存存储模式 (当数据库不可用时使用)
        this.memoryMode = false;
        this.memoryOrders = new Map();
        this.memoryUserItems = new Map();
        this.memoryProducts = new Map();
        this.config = config || (0, payment_1.getPaymentConfig)();
        this.wechatPay = new WechatPay_1.WechatPayService(this.config.wechat);
        this.alipay = new Alipay_1.AlipayService(this.config.alipay);
        this.db = new Database_1.PaymentDatabase(this.config);
        this.redis = new Redis_1.PaymentRedis(this.config);
    }
    /**
     * 初始化支付系统
     */
    async initialize() {
        if (this.initialized)
            return;
        try {
            // 尝试连接数据库
            await this.db.getConnection();
            console.log('[PaymentSystem] Database connected');
            // 尝试连接Redis
            await this.redis.getRedis();
            console.log('[PaymentSystem] Redis connected');
        }
        catch (error) {
            console.warn('[PaymentSystem] Failed to connect to database/redis, using memory mode:', error);
            this.memoryMode = true;
            this.initMemoryProducts();
        }
        this.initialized = true;
        console.log(`[PaymentSystem] Initialized (mode: ${this.memoryMode ? 'memory' : 'database'})`);
    }
    /**
     * 关闭支付系统
     */
    async shutdown() {
        await this.db.close();
        await this.redis.close();
        this.initialized = false;
        console.log('[PaymentSystem] Shutdown');
    }
    /**
     * 初始化内存商品数据
     */
    initMemoryProducts() {
        const products = [
            {
                productId: 'item_bomb_5',
                productType: types_1.ProductType.ITEM,
                name: '炸弹 x5',
                description: '炸毁3x3区域的强力道具',
                price: 500,
                originalPrice: 600,
                itemType: 'bomb',
                itemQuantity: 5,
                status: 'active',
                sortOrder: 1,
            },
            {
                productId: 'item_bomb_10',
                productType: types_1.ProductType.ITEM,
                name: '炸弹 x10',
                description: '炸毁3x3区域的强力道具',
                price: 900,
                originalPrice: 1200,
                itemType: 'bomb',
                itemQuantity: 10,
                status: 'active',
                sortOrder: 2,
            },
            {
                productId: 'item_refresh_5',
                productType: types_1.ProductType.ITEM,
                name: '刷新 x5',
                description: '重新排列棋盘上的宝石',
                price: 400,
                originalPrice: 500,
                itemType: 'refresh',
                itemQuantity: 5,
                status: 'active',
                sortOrder: 3,
            },
            {
                productId: 'item_refresh_10',
                productType: types_1.ProductType.ITEM,
                name: '刷新 x10',
                description: '重新排列棋盘上的宝石',
                price: 700,
                originalPrice: 1000,
                itemType: 'refresh',
                itemQuantity: 10,
                status: 'active',
                sortOrder: 4,
            },
            {
                productId: 'item_time_5',
                productType: types_1.ProductType.ITEM,
                name: '时间延长 x5',
                description: '增加30秒游戏时间',
                price: 300,
                originalPrice: 400,
                itemType: 'time',
                itemQuantity: 5,
                status: 'active',
                sortOrder: 5,
            },
            {
                productId: 'item_hint_10',
                productType: types_1.ProductType.ITEM,
                name: '提示 x10',
                description: '显示一个可能的移动',
                price: 400,
                originalPrice: 500,
                itemType: 'hint',
                itemQuantity: 10,
                status: 'active',
                sortOrder: 6,
            },
            {
                productId: 'item_rainbow_3',
                productType: types_1.ProductType.ITEM,
                name: '彩虹球 x3',
                description: '消除棋盘上所有指定颜色的宝石',
                price: 450,
                originalPrice: 600,
                itemType: 'rainbow',
                itemQuantity: 3,
                status: 'active',
                sortOrder: 7,
            },
            {
                productId: 'item_starter_pack',
                productType: types_1.ProductType.PACKAGE,
                name: '新手礼包',
                description: '超值新手道具包，包含多种道具',
                price: 1000,
                originalPrice: 2000,
                extraData: {
                    items: [
                        { type: 'bomb', count: 5 },
                        { type: 'refresh', count: 5 },
                        { type: 'time', count: 5 },
                        { type: 'hint', count: 10 },
                        { type: 'rainbow', count: 2 },
                    ],
                },
                status: 'active',
                sortOrder: 0,
            },
        ];
        for (const product of products) {
            this.memoryProducts.set(product.productId, product);
        }
    }
    // ==================== 商品相关 ====================
    /**
     * 获取所有商品
     */
    async getAllProducts() {
        await this.initialize();
        if (this.memoryMode) {
            return Array.from(this.memoryProducts.values())
                .filter(p => p.status === 'active')
                .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
        }
        return this.db.getAllProducts();
    }
    /**
     * 获取单个商品
     */
    async getProduct(productId) {
        await this.initialize();
        if (this.memoryMode) {
            return this.memoryProducts.get(productId) || null;
        }
        return this.db.getProductById(productId);
    }
    // ==================== 订单相关 ====================
    /**
     * 创建支付订单
     */
    async createOrder(request) {
        await this.initialize();
        // 获取商品信息
        const product = await this.getProduct(request.productId);
        if (!product) {
            return { success: false, errorMsg: 'Product not found' };
        }
        // 生成订单号
        const orderNo = this.wechatPay.generateOrderNo();
        const quantity = request.quantity || 1;
        const amount = product.price * quantity;
        const expireAt = new Date(Date.now() + this.config.orderExpireMinutes * 60 * 1000);
        // 创建订单对象
        const order = {
            orderNo,
            userId: request.userId,
            channel: request.channel,
            productType: product.productType,
            productId: product.productId,
            productName: product.name,
            productDesc: product.description,
            quantity,
            amountTotal: amount,
            amountDiscount: 0,
            amountActual: amount,
            currency: 'CNY',
            status: types_1.OrderStatus.PENDING,
            expiredAt: expireAt,
            clientIp: request.clientIp,
            deviceInfo: request.deviceInfo,
            itemDelivered: types_1.DeliveryStatus.PENDING,
        };
        // 保存订单
        if (this.memoryMode) {
            this.memoryOrders.set(orderNo, order);
        }
        else {
            await this.db.createOrder(order);
        }
        // 根据渠道创建支付参数
        let response = {
            orderNo,
            amount,
            currency: 'CNY',
            expiredAt: expireAt,
        };
        if (request.channel === types_1.PaymentChannel.WECHAT) {
            // 微信支付
            if (!request.openId) {
                return { success: false, errorMsg: 'OpenId is required for WeChat Pay' };
            }
            const result = await this.wechatPay.createOrder({
                orderNo,
                description: product.name,
                amount,
                openId: request.openId,
                notifyUrl: this.config.wechat.notifyUrl,
                expireMinutes: this.config.orderExpireMinutes,
            });
            if (!result.success) {
                return { success: false, errorMsg: result.errorMsg };
            }
            // 生成JSAPI调起支付参数
            response.wechatPayParams = this.wechatPay.buildJsapiParams(result.prepayId);
        }
        else if (request.channel === types_1.PaymentChannel.ALIPAY) {
            // 支付宝支付
            const result = await this.alipay.createWapOrder({
                orderNo,
                subject: product.name,
                body: product.description || product.name,
                amount,
                returnUrl: request.returnUrl || this.config.alipay.returnUrl,
                notifyUrl: this.config.alipay.notifyUrl,
            });
            if (!result.success) {
                return { success: false, errorMsg: result.errorMsg };
            }
            response.alipayParams = { orderInfo: result.orderInfo };
        }
        return { success: true, data: response };
    }
    /**
     * 查询订单状态
     */
    async queryOrder(orderNo) {
        await this.initialize();
        let order;
        if (this.memoryMode) {
            order = this.memoryOrders.get(orderNo) || null;
        }
        else {
            order = await this.db.getOrderByNo(orderNo);
        }
        if (!order) {
            return { order: null, errorMsg: 'Order not found' };
        }
        // 如果订单是待支付状态，查询渠道状态
        if (order.status === types_1.OrderStatus.PENDING) {
            let queryResult;
            if (order.channel === types_1.PaymentChannel.WECHAT) {
                queryResult = await this.wechatPay.queryOrder(orderNo);
            }
            else {
                queryResult = await this.alipay.queryOrder(orderNo);
            }
            // 如果渠道状态已更新，同步更新订单
            if (queryResult.status !== types_1.OrderStatus.PENDING) {
                order.status = queryResult.status;
                order.channelOrderNo = queryResult.channelOrderNo;
                order.paidAt = queryResult.paidAt;
                if (this.memoryMode) {
                    this.memoryOrders.set(orderNo, order);
                }
                else if (queryResult.status === types_1.OrderStatus.PAID) {
                    await this.db.markOrderPaid(orderNo, queryResult.channelOrderNo || '');
                }
                else {
                    await this.db.updateOrderStatus(orderNo, queryResult.status);
                }
                // 如果已支付，发放道具
                if (queryResult.status === types_1.OrderStatus.PAID) {
                    await this.deliverItems(order);
                }
            }
        }
        return { order };
    }
    /**
     * 处理支付回调通知
     */
    async handleNotify(channel, headers, body) {
        await this.initialize();
        let notifyData;
        // 解析通知数据
        if (channel === types_1.PaymentChannel.WECHAT) {
            notifyData = await this.wechatPay.handleNotify(headers, typeof body === 'string' ? body : JSON.stringify(body));
        }
        else {
            notifyData = await this.alipay.handleNotify(typeof body === 'string' ? {} : body);
        }
        if (!notifyData) {
            return { success: false, message: 'Invalid notify data' };
        }
        // 记录回调日志
        if (!this.memoryMode) {
            await this.db.logCallback(notifyData.orderNo, channel, 'notify', notifyData.rawData);
        }
        // 检查幂等性
        const idempotencyKey = `notify_${channel}_${notifyData.orderNo}_${notifyData.channelOrderNo}`;
        if (!this.memoryMode) {
            const isProcessed = await this.redis.checkIdempotency(idempotencyKey);
            if (isProcessed) {
                console.log(`[PaymentSystem] Notify already processed: ${notifyData.orderNo}`);
                return { success: true, message: 'Already processed' };
            }
        }
        // 获取订单
        let order;
        if (this.memoryMode) {
            order = this.memoryOrders.get(notifyData.orderNo) || null;
        }
        else {
            order = await this.db.getOrderByNo(notifyData.orderNo);
        }
        if (!order) {
            return { success: false, message: 'Order not found' };
        }
        // 验证金额
        if (notifyData.amount !== order.amountActual) {
            console.error(`[PaymentSystem] Amount mismatch: expected ${order.amountActual}, got ${notifyData.amount}`);
            return { success: false, message: 'Amount mismatch' };
        }
        // 获取分布式锁
        const lockKey = `deliver_${notifyData.orderNo}`;
        const lockValue = !this.memoryMode ? await this.redis.acquireLock(lockKey, 60) : 'memory_lock';
        if (!lockValue) {
            return { success: false, message: 'Failed to acquire lock' };
        }
        try {
            // 检查订单是否已处理
            if (order.status === types_1.OrderStatus.PAID && order.itemDelivered === types_1.DeliveryStatus.DELIVERED) {
                return { success: true, message: 'Already paid and delivered' };
            }
            // 更新订单状态
            if (order.status !== types_1.OrderStatus.PAID) {
                if (this.memoryMode) {
                    order.status = types_1.OrderStatus.PAID;
                    order.channelOrderNo = notifyData.channelOrderNo;
                    order.paidAt = notifyData.paidAt;
                    this.memoryOrders.set(order.orderNo, order);
                }
                else {
                    const updated = await this.db.markOrderPaid(notifyData.orderNo, notifyData.channelOrderNo, {
                        wechatOpenId: notifyData.wechatOpenId,
                        alipayBuyerId: notifyData.alipayBuyerId,
                    });
                    if (!updated) {
                        return { success: false, message: 'Failed to update order status' };
                    }
                }
            }
            // 发放道具
            const deliveryResult = await this.deliverItems(order);
            if (!deliveryResult.success) {
                return { success: false, message: `Item delivery failed: ${deliveryResult.errorMsg}` };
            }
            // 标记幂等性
            if (!this.memoryMode) {
                await this.redis.markIdempotency(idempotencyKey, 24);
            }
            return { success: true, message: 'Success' };
        }
        finally {
            if (!this.memoryMode) {
                await this.redis.releaseLock(lockKey, lockValue);
            }
        }
    }
    /**
     * 发放道具
     */
    async deliverItems(order) {
        // 检查是否已发放
        if (order.itemDelivered === types_1.DeliveryStatus.DELIVERED) {
            return { success: true, orderNo: order.orderNo, deliveredItems: [] };
        }
        // 获取商品信息
        const product = await this.getProduct(order.productId);
        if (!product) {
            return { success: false, orderNo: order.orderNo, deliveredItems: [], errorMsg: 'Product not found' };
        }
        // 准备道具列表
        const itemsToDeliver = [];
        if (product.productType === types_1.ProductType.PACKAGE && product.extraData?.items) {
            // 礼包类型
            for (const item of product.extraData.items) {
                itemsToDeliver.push({ itemType: item.type, quantity: item.count * order.quantity });
            }
        }
        else if (product.itemType && product.itemQuantity) {
            // 单一道具
            itemsToDeliver.push({
                itemType: product.itemType,
                quantity: product.itemQuantity * order.quantity,
            });
        }
        if (itemsToDeliver.length === 0) {
            return { success: false, orderNo: order.orderNo, deliveredItems: [], errorMsg: 'No items to deliver' };
        }
        // 发放道具
        if (this.memoryMode) {
            // 内存模式
            let userItems = this.memoryUserItems.get(order.userId);
            if (!userItems) {
                userItems = new Map();
                this.memoryUserItems.set(order.userId, userItems);
            }
            for (const item of itemsToDeliver) {
                const current = userItems.get(item.itemType) || 0;
                userItems.set(item.itemType, current + item.quantity);
            }
            order.itemDelivered = types_1.DeliveryStatus.DELIVERED;
            this.memoryOrders.set(order.orderNo, order);
        }
        else {
            // 数据库模式
            const success = await this.db.addUserItems(order.userId, itemsToDeliver, types_1.ChangeSourceType.PURCHASE, order.orderNo, `购买商品: ${product.name}`);
            if (!success) {
                return { success: false, orderNo: order.orderNo, deliveredItems: [], errorMsg: 'Database update failed' };
            }
            // 标记订单已发放
            await this.db.markItemsDelivered(order.orderNo);
            // 清除缓存
            await this.redis.clearUserItemsCache(order.userId);
        }
        return {
            success: true,
            orderNo: order.orderNo,
            deliveredItems: itemsToDeliver,
        };
    }
    // ==================== 用户道具相关 ====================
    /**
     * 获取用户道具
     */
    async getUserItems(userId) {
        await this.initialize();
        // 尝试从缓存获取
        if (!this.memoryMode) {
            const cached = await this.redis.getUserItemsCache(userId);
            if (cached) {
                return { userId, items: cached, updatedAt: new Date() };
            }
        }
        let items;
        if (this.memoryMode) {
            const userItems = this.memoryUserItems.get(userId);
            items = [];
            if (userItems) {
                for (const [itemType, quantity] of userItems.entries()) {
                    if (quantity > 0) {
                        items.push({ userId, itemType, quantity });
                    }
                }
            }
        }
        else {
            items = await this.db.getUserItems(userId);
        }
        // 获取商品信息用于名称和图标
        const products = await this.getAllProducts();
        const productMap = new Map(products.map(p => [p.itemType, p]));
        const result = items
            .filter(item => item.quantity > 0)
            .map(item => {
            const product = productMap.get(item.itemType);
            return {
                type: item.itemType,
                name: product?.name.split(' ')[0] || item.itemType,
                quantity: item.quantity,
                iconUrl: product?.iconUrl,
            };
        });
        // 缓存结果
        if (!this.memoryMode) {
            await this.redis.setUserItemsCache(userId, result);
        }
        return {
            userId,
            items: result,
            updatedAt: new Date(),
        };
    }
    /**
     * 获取用户道具数量
     */
    async getUserItemQuantity(userId, itemType) {
        await this.initialize();
        if (this.memoryMode) {
            return this.memoryUserItems.get(userId)?.get(itemType) || 0;
        }
        return this.db.getUserItemQuantity(userId, itemType);
    }
    /**
     * 消耗用户道具
     */
    async consumeItems(userId, itemType, quantity) {
        await this.initialize();
        if (this.memoryMode) {
            const userItems = this.memoryUserItems.get(userId);
            if (!userItems) {
                return { success: false, errorMsg: 'No items found' };
            }
            const current = userItems.get(itemType) || 0;
            if (current < quantity) {
                return { success: false, errorMsg: 'Insufficient items' };
            }
            userItems.set(itemType, current - quantity);
            // 清除缓存
            await this.redis.clearUserItemsCache(userId);
            return { success: true, remaining: current - quantity };
        }
        const result = await this.db.consumeUserItems(userId, itemType, quantity, types_1.ChangeSourceType.USE, undefined, '游戏内使用');
        if (result.success) {
            await this.redis.clearUserItemsCache(userId);
        }
        return result;
    }
    /**
     * 赠送道具 (奖励/补偿)
     */
    async giveItems(userId, items, sourceType, sourceId, remark) {
        await this.initialize();
        if (this.memoryMode) {
            let userItems = this.memoryUserItems.get(userId);
            if (!userItems) {
                userItems = new Map();
                this.memoryUserItems.set(userId, userItems);
            }
            for (const item of items) {
                const current = userItems.get(item.itemType) || 0;
                userItems.set(item.itemType, current + item.quantity);
            }
            return { success: true };
        }
        const success = await this.db.addUserItems(userId, items, sourceType, sourceId, remark);
        if (success) {
            await this.redis.clearUserItemsCache(userId);
        }
        return { success };
    }
    // ==================== 订单历史 ====================
    /**
     * 获取用户订单历史
     */
    async getOrderHistory(userId, options = {}) {
        await this.initialize();
        const { page = 1, pageSize = 20 } = options;
        if (this.memoryMode) {
            // 内存模式：过滤并分页
            let orders = Array.from(this.memoryOrders.values()).filter(o => o.userId === userId);
            if (options.status) {
                orders = orders.filter(o => o.status === options.status);
            }
            if (options.startDate) {
                orders = orders.filter(o => o.createdAt && o.createdAt >= options.startDate);
            }
            if (options.endDate) {
                orders = orders.filter(o => o.createdAt && o.createdAt <= options.endDate);
            }
            orders.sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
            const total = orders.length;
            const start = (page - 1) * pageSize;
            const paginatedOrders = orders.slice(start, start + pageSize);
            return {
                orders: paginatedOrders,
                total,
                page,
                pageSize,
            };
        }
        const { orders, total } = await this.db.getUserOrders(userId, options);
        return {
            orders,
            total,
            page,
            pageSize,
        };
    }
    /**
     * 关闭过期订单
     */
    async closeExpiredOrders() {
        await this.initialize();
        if (this.memoryMode) {
            let count = 0;
            const now = new Date();
            for (const [orderNo, order] of this.memoryOrders.entries()) {
                if (order.status === types_1.OrderStatus.PENDING && order.expiredAt < now) {
                    order.status = types_1.OrderStatus.EXPIRED;
                    this.memoryOrders.set(orderNo, order);
                    count++;
                }
            }
            return count;
        }
        // 数据库模式：可以定期执行清理任务
        // 这里仅返回0，实际清理可以通过定时任务完成
        return 0;
    }
}
exports.PaymentSystem = PaymentSystem;
//# sourceMappingURL=PaymentSystem.js.map