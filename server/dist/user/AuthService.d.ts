/**
 * 认证服务 - 处理注册、登录、Token生成验证
 */
import { Pool } from 'pg';
import { User, JwtPayload, RegisterRequest, LoginRequest, AuthResponse, SafeUserInfo, UpdateUserRequest, ChangePasswordRequest } from './types';
export declare class AuthService {
    private userDAO;
    constructor(pool: Pool);
    /**
     * 用户注册
     */
    register(request: RegisterRequest): Promise<AuthResponse>;
    /**
     * 用户登录
     */
    login(request: LoginRequest): Promise<AuthResponse>;
    /**
     * 生成JWT Token
     */
    generateToken(user: User): string;
    /**
     * 验证JWT Token
     */
    verifyToken(token: string): JwtPayload | null;
    /**
     * 获取用户信息
     */
    getUserInfo(userId: string): Promise<SafeUserInfo | null>;
    /**
     * 更新用户信息
     */
    updateUser(userId: string, request: UpdateUserRequest): Promise<AuthResponse>;
    /**
     * 修改密码
     */
    changePassword(userId: string, request: ChangePasswordRequest): Promise<AuthResponse>;
    /**
     * 删除用户
     */
    deleteUser(userId: string): Promise<boolean>;
}
