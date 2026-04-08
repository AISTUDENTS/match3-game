"use strict";
/**
 * 认证服务 - 处理注册、登录、Token生成验证
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const UserDAO_1 = require("./UserDAO");
const JWT_SECRET = process.env.JWT_SECRET || 'match3-game-secret-key-change-in-production';
const JWT_EXPIRES_IN = '7d';
const SALT_ROUNDS = 10;
class AuthService {
    constructor(pool) {
        this.userDAO = new UserDAO_1.UserDAO(pool);
    }
    /**
     * 用户注册
     */
    async register(request) {
        const { nickname, email, password, region = 'CN' } = request;
        // 验证输入
        if (!nickname || !email || !password) {
            return { success: false, message: '昵称、邮箱和密码不能为空' };
        }
        // 验证昵称格式
        const nicknameRegex = /^[\u4e00-\u9fa5a-zA-Z0-9_]{2,32}$/;
        if (!nicknameRegex.test(nickname)) {
            return { success: false, message: '昵称格式不正确（2-32位，支持中文、字母、数字、下划线）' };
        }
        // 验证邮箱格式
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return { success: false, message: '邮箱格式不正确' };
        }
        // 验证密码长度
        if (password.length < 6) {
            return { success: false, message: '密码长度不能少于6位' };
        }
        // 检查邮箱是否已存在
        const existingEmail = await this.userDAO.findByEmail(email);
        if (existingEmail) {
            return { success: false, message: '该邮箱已被注册' };
        }
        // 检查昵称是否已存在
        const existingNickname = await this.userDAO.findByNickname(nickname);
        if (existingNickname) {
            return { success: false, message: '该昵称已被使用' };
        }
        // 加密密码
        const hashedPassword = await bcrypt_1.default.hash(password, SALT_ROUNDS);
        // 创建用户
        const user = await this.userDAO.create({
            nickname,
            email,
            password: hashedPassword,
            region
        });
        // 生成Token
        const token = this.generateToken(user);
        return {
            success: true,
            message: '注册成功',
            token,
            user: this.userDAO.toSafeUser(user)
        };
    }
    /**
     * 用户登录
     */
    async login(request) {
        const { email, password } = request;
        if (!email || !password) {
            return { success: false, message: '邮箱和密码不能为空' };
        }
        // 查找用户
        const user = await this.userDAO.findByEmail(email);
        if (!user) {
            return { success: false, message: '邮箱或密码错误' };
        }
        // 验证密码
        const isPasswordValid = await bcrypt_1.default.compare(password, user.password);
        if (!isPasswordValid) {
            return { success: false, message: '邮箱或密码错误' };
        }
        // 更新最后登录时间
        await this.userDAO.updateLastLogin(user.id);
        // 生成Token
        const token = this.generateToken(user);
        return {
            success: true,
            message: '登录成功',
            token,
            user: this.userDAO.toSafeUser(user)
        };
    }
    /**
     * 生成JWT Token
     */
    generateToken(user) {
        const payload = {
            userId: user.id,
            nickname: user.nickname,
            email: user.email
        };
        return jsonwebtoken_1.default.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    }
    /**
     * 验证JWT Token
     */
    verifyToken(token) {
        try {
            const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
            return decoded;
        }
        catch (error) {
            return null;
        }
    }
    /**
     * 获取用户信息
     */
    async getUserInfo(userId) {
        const user = await this.userDAO.findById(userId);
        if (!user) {
            return null;
        }
        return this.userDAO.toSafeUser(user);
    }
    /**
     * 更新用户信息
     */
    async updateUser(userId, request) {
        const updates = {};
        if (request.nickname !== undefined) {
            // 验证昵称格式
            const nicknameRegex = /^[\u4e00-\u9fa5a-zA-Z0-9_]{2,32}$/;
            if (!nicknameRegex.test(request.nickname)) {
                return { success: false, message: '昵称格式不正确' };
            }
            // 检查昵称是否已被其他用户使用
            const existing = await this.userDAO.findByNickname(request.nickname);
            if (existing && existing.id !== userId) {
                return { success: false, message: '该昵称已被使用' };
            }
            updates.nickname = request.nickname;
        }
        if (request.email !== undefined) {
            // 验证邮箱格式
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(request.email)) {
                return { success: false, message: '邮箱格式不正确' };
            }
            // 检查邮箱是否已被其他用户使用
            const existing = await this.userDAO.findByEmail(request.email);
            if (existing && existing.id !== userId) {
                return { success: false, message: '该邮箱已被使用' };
            }
            updates.email = request.email;
        }
        if (request.region !== undefined) {
            updates.region = request.region;
        }
        const updatedUser = await this.userDAO.update(userId, updates);
        if (!updatedUser) {
            return { success: false, message: '用户不存在' };
        }
        return {
            success: true,
            message: '更新成功',
            user: this.userDAO.toSafeUser(updatedUser)
        };
    }
    /**
     * 修改密码
     */
    async changePassword(userId, request) {
        const { oldPassword, newPassword } = request;
        if (!oldPassword || !newPassword) {
            return { success: false, message: '旧密码和新密码不能为空' };
        }
        if (newPassword.length < 6) {
            return { success: false, message: '新密码长度不能少于6位' };
        }
        const user = await this.userDAO.findById(userId);
        if (!user) {
            return { success: false, message: '用户不存在' };
        }
        // 验证旧密码
        const isOldPasswordValid = await bcrypt_1.default.compare(oldPassword, user.password);
        if (!isOldPasswordValid) {
            return { success: false, message: '旧密码错误' };
        }
        // 加密新密码
        const hashedNewPassword = await bcrypt_1.default.hash(newPassword, SALT_ROUNDS);
        // 更新密码
        await this.userDAO.update(userId, { password: hashedNewPassword });
        return {
            success: true,
            message: '密码修改成功'
        };
    }
    /**
     * 删除用户
     */
    async deleteUser(userId) {
        return await this.userDAO.delete(userId);
    }
}
exports.AuthService = AuthService;
//# sourceMappingURL=AuthService.js.map