"use strict";
/**
 * 认证中间件 - JWT验证
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = authenticate;
exports.optionalAuth = optionalAuth;
exports.requireAuth = requireAuth;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const JWT_SECRET = process.env.JWT_SECRET || 'match3-game-secret-key-change-in-production';
/**
 * JWT验证中间件
 * 验证请求头中的Authorization Bearer Token
 */
function authenticate(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        res.status(401).json({ success: false, message: '缺少认证令牌' });
        return;
    }
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
        res.status(401).json({ success: false, message: '认证格式错误，请使用Bearer Token' });
        return;
    }
    const token = parts[1];
    try {
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    }
    catch (error) {
        if (error instanceof jsonwebtoken_1.default.TokenExpiredError) {
            res.status(401).json({ success: false, message: '登录已过期，请重新登录' });
        }
        else {
            res.status(401).json({ success: false, message: '无效的认证令牌' });
        }
    }
}
/**
 * 可选认证中间件
 * 如果提供了token则验证并设置req.user，否则继续执行
 */
function optionalAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        next();
        return;
    }
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
        next();
        return;
    }
    const token = parts[1];
    try {
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        req.user = decoded;
    }
    catch (error) {
        // 验证失败但不阻止请求
    }
    next();
}
/**
 * 创建路由保护装饰器（工厂函数）
 * 返回一个Express中间件，用于保护特定路由
 */
function requireAuth() {
    return authenticate;
}
//# sourceMappingURL=auth.js.map