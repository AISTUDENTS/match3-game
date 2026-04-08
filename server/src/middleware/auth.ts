/**
 * 认证中间件 - JWT验证
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'match3-game-secret-key-change-in-production';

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
export function authenticate(req: Request, res: Response, next: NextFunction): void {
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
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ success: false, message: '登录已过期，请重新登录' });
    } else {
      res.status(401).json({ success: false, message: '无效的认证令牌' });
    }
  }
}

/**
 * 可选认证中间件
 * 如果提供了token则验证并设置req.user，否则继续执行
 */
export function optionalAuth(req: Request, res: Response, next: NextFunction): void {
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
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    req.user = decoded;
  } catch (error) {
    // 验证失败但不阻止请求
  }
  
  next();
}

/**
 * 创建路由保护装饰器（工厂函数）
 * 返回一个Express中间件，用于保护特定路由
 */
export function requireAuth() {
  return authenticate;
}
