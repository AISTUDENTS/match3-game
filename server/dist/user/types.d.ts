/**
 * 用户类型定义
 */
/** 用户实体 */
export interface User {
    id: string;
    nickname: string;
    email: string;
    password: string;
    region: string;
    pointsBalance: number;
    rechargeTotal: number;
    createdAt: Date;
    updatedAt: Date;
    lastLoginAt?: Date;
}
/** JWT Payload */
export interface JwtPayload {
    userId: string;
    nickname: string;
    email: string;
    iat: number;
    exp: number;
}
/** 注册用户请求 */
export interface RegisterRequest {
    nickname: string;
    email: string;
    password: string;
    region?: string;
}
/** 登录用户请求 */
export interface LoginRequest {
    email: string;
    password: string;
}
/** 认证响应 */
export interface AuthResponse {
    success: boolean;
    message: string;
    token?: string;
    user?: SafeUserInfo;
}
/** 安全的用户信息（不包含密码） */
export interface SafeUserInfo {
    id: string;
    nickname: string;
    email: string;
    region: string;
    pointsBalance: number;
    createdAt: Date;
    lastLoginAt?: Date;
}
/** 更新用户信息请求 */
export interface UpdateUserRequest {
    nickname?: string;
    email?: string;
    region?: string;
}
/** 修改密码请求 */
export interface ChangePasswordRequest {
    oldPassword: string;
    newPassword: string;
}
/** 扩展Express Request类型 */
declare global {
    namespace Express {
        interface Request {
            user?: JwtPayload;
        }
    }
}
