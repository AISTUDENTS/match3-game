/**
 * 认证中间件 - JWT验证
 */
import { Request, Response, NextFunction } from 'express';
export interface JwtPayload {
    userId: string;
    nickname: string;
    email: string;
    iat: number;
    exp: number;
}
/**
 * JWT验证中间件
 * 验证请求头中的Authorization Bearer Token
 */
export declare function authenticate(req: Request, res: Response, next: NextFunction): void;
/**
 * 可选认证中间件
 * 如果提供了token则验证并设置req.user，否则继续执行
 */
export declare function optionalAuth(req: Request, res: Response, next: NextFunction): void;
/**
 * 创建路由保护装饰器（工厂函数）
 * 返回一个Express中间件，用于保护特定路由
 */
export declare function requireAuth(): typeof authenticate;
