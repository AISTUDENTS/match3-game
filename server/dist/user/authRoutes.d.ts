/**
 * 认证路由 - 处理注册、登录、用户信息等API
 */
import { Router } from 'express';
import { Pool } from 'pg';
export declare function createAuthRouter(pool: Pool): Router;
