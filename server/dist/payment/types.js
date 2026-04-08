"use strict";
/**
 * 支付系统类型定义和模型
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChangeSourceType = exports.DeliveryStatus = exports.ProductType = exports.OrderStatus = exports.PaymentChannel = void 0;
/** 支付渠道 */
var PaymentChannel;
(function (PaymentChannel) {
    PaymentChannel["WECHAT"] = "wechat";
    PaymentChannel["ALIPAY"] = "alipay";
})(PaymentChannel || (exports.PaymentChannel = PaymentChannel = {}));
/** 订单状态 */
var OrderStatus;
(function (OrderStatus) {
    OrderStatus["PENDING"] = "pending";
    OrderStatus["PAID"] = "paid";
    OrderStatus["FAILED"] = "failed";
    OrderStatus["CANCELLED"] = "cancelled";
    OrderStatus["REFUNDED"] = "refunded";
    OrderStatus["EXPIRED"] = "expired";
})(OrderStatus || (exports.OrderStatus = OrderStatus = {}));
/** 商品类型 */
var ProductType;
(function (ProductType) {
    ProductType["ITEM"] = "item";
    ProductType["GOLD"] = "gold";
    ProductType["VIP"] = "vip";
    ProductType["PACKAGE"] = "package";
})(ProductType || (exports.ProductType = ProductType = {}));
/** 道具发放状态 */
var DeliveryStatus;
(function (DeliveryStatus) {
    DeliveryStatus[DeliveryStatus["PENDING"] = 0] = "PENDING";
    DeliveryStatus[DeliveryStatus["DELIVERED"] = 1] = "DELIVERED";
    DeliveryStatus[DeliveryStatus["FAILED"] = 2] = "FAILED";
})(DeliveryStatus || (exports.DeliveryStatus = DeliveryStatus = {}));
/** 变更来源类型 */
var ChangeSourceType;
(function (ChangeSourceType) {
    ChangeSourceType["PURCHASE"] = "purchase";
    ChangeSourceType["REWARD"] = "reward";
    ChangeSourceType["USE"] = "use";
    ChangeSourceType["COMPENSATION"] = "compensation";
    ChangeSourceType["ADMIN"] = "admin";
})(ChangeSourceType || (exports.ChangeSourceType = ChangeSourceType = {}));
//# sourceMappingURL=types.js.map