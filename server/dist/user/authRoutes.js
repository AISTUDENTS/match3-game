"use strict";
/**
 * 认证路由 - 处理注册、登录、用户信息等API
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAuthRouter = createAuthRouter;
const express_1 = require("express");
const AuthService_1 = require("./AuthService");
const auth_1 = require("../middleware/auth");
function createAuthRouter(pool) {
    const router = (0, express_1.Router)();
    const authService = new AuthService_1.AuthService(pool);
    /**
     * POST /api/auth/register
     * 用户注册
     */
    router.post('/register', async (req, res) => {
        try {
            const result = await authService.register(req.body);
            if (result.success) {
                res.status(201).json(result);
            }
            else {
                res.status(400).json(result);
            }
        }
        catch (error) {
            console.error('Register error:', error);
            res.status(500).json({ success: false, message: '服务器内部错误' });
        }
    });
    /**
     * POST /api/auth/login
     * 用户登录
     */
    router.post('/login', async (req, res) => {
        try {
            const result = await authService.login(req.body);
            if (result.success) {
                res.json(result);
            }
            else {
                res.status(401).json(result);
            }
        }
        catch (error) {
            console.error('Login error:', error);
            res.status(500).json({ success: false, message: '服务器内部错误' });
        }
    });
    /**
     * GET /api/auth/me
     * 获取当前登录用户信息
     */
    router.get('/me', auth_1.authenticate, async (req, res) => {
        try {
            const userId = req.user.userId;
            const user = await authService.getUserInfo(userId);
            if (user) {
                res.json({ success: true, user });
            }
            else {
                res.status(404).json({ success: false, message: '用户不存在' });
            }
        }
        catch (error) {
            console.error('Get user info error:', error);
            res.status(500).json({ success: false, message: '服务器内部错误' });
        }
    });
    /**
     * PUT /api/auth/me
     * 更新当前用户信息
     */
    router.put('/me', auth_1.authenticate, async (req, res) => {
        try {
            const userId = req.user.userId;
            const result = await authService.updateUser(userId, req.body);
            if (result.success) {
                res.json(result);
            }
            else {
                res.status(400).json(result);
            }
        }
        catch (error) {
            console.error('Update user error:', error);
            res.status(500).json({ success: false, message: '服务器内部错误' });
        }
    });
    /**
     * POST /api/auth/change-password
     * 修改密码
     */
    router.post('/change-password', auth_1.authenticate, async (req, res) => {
        try {
            const userId = req.user.userId;
            const result = await authService.changePassword(userId, req.body);
            if (result.success) {
                res.json(result);
            }
            else {
                res.status(400).json(result);
            }
        }
        catch (error) {
            console.error('Change password error:', error);
            res.status(500).json({ success: false, message: '服务器内部错误' });
        }
    });
    /**
     * POST /api/auth/logout
     * 登出（客户端清除token即可，服务端可以添加黑名单逻辑）
     */
    router.post('/logout', auth_1.authenticate, async (req, res) => {
        // 如果需要实现token黑名单，可以在这里处理
        res.json({ success: true, message: '登出成功' });
    });
    /**
     * DELETE /api/auth/me
     * 注销账户
     */
    router.delete('/me', auth_1.authenticate, async (req, res) => {
        try {
            const userId = req.user.userId;
            const success = await authService.deleteUser(userId);
            if (success) {
                res.json({ success: true, message: '账户已注销' });
            }
            else {
                res.status(404).json({ success: false, message: '用户不存在' });
            }
        }
        catch (error) {
            console.error('Delete user error:', error);
            res.status(500).json({ success: false, message: '服务器内部错误' });
        }
    });
    return router;
}
//# sourceMappingURL=authRoutes.js.map