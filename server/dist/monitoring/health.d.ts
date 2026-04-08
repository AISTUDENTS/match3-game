import { Request, Response, NextFunction } from 'express';
import { Pool } from 'pg';
import Redis from 'ioredis';
/**
 * 系统指标收集
 */
interface SystemMetrics {
    uptime: number;
    memory: {
        used: number;
        total: number;
        percentage: number;
    };
    cpu: {
        loadavg: number[];
    };
    timestamp: string;
}
/**
 * 创建健康检查处理器
 */
export declare function createHealthCheckHandler(dbPool: Pool, redis?: Redis): (req: Request, res: Response) => Promise<void>;
/**
 * 获取系统指标
 */
export declare function getSystemMetrics(): SystemMetrics;
/**
 * 创建指标端点处理器 (Prometheus格式)
 */
export declare function createMetricsHandler(dbPool: Pool): (req: Request, res: Response) => Promise<void>;
/**
 * 请求日志中间件
 */
export declare function requestLogger(): (req: Request, res: Response, next: NextFunction) => void;
export {};
