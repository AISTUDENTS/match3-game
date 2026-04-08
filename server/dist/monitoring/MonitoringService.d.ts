import { Pool } from 'pg';
import Redis from 'ioredis';
/**
 * 系统指标数据接口
 */
interface SystemMetricsData {
    uptime: number;
    memory: {
        used: number;
        total: number;
        percentage: number;
    };
    cpu: {
        loadavg: number[];
    };
}
/**
 * 数据库指标数据接口
 */
interface DatabaseMetricsData {
    total: number;
    idle: number;
    waiting: number;
}
/**
 * 应用指标数据接口
 */
interface ApplicationMetricsData {
    requests_total: number;
    requests_duration_ms: number;
    active_sessions: number;
    ws_connections: number;
    games_started: number;
    games_completed: number;
    matches_made: number;
    items_used: number;
}
/**
 * 完整指标响应接口
 */
interface MetricsResponse {
    system: SystemMetricsData;
    database: DatabaseMetricsData;
    application: ApplicationMetricsData;
    timestamp: string;
}
/**
 * 监控服务类
 * 负责收集和报告系统指标
 */
export declare class MonitoringService {
    private dbPool;
    private redis?;
    private metrics;
    private startTime;
    constructor(dbPool: Pool, redis?: Redis);
    private initializeMetrics;
    /**
     * 获取指标值（带默认值）
     */
    private getMetricValue;
    /**
     * 增加指标值
     */
    private incrementMetric;
    /**
     * 记录请求
     */
    recordRequest(duration: number): void;
    /**
     * 记录会话开始
     */
    recordSessionStarted(): void;
    /**
     * 记录会话结束
     */
    recordSessionEnded(): void;
    /**
     * 记录游戏开始
     */
    recordGameStarted(): void;
    /**
     * 记录游戏完成
     */
    recordGameCompleted(): void;
    /**
     * 记录匹配
     */
    recordMatch(count: number): void;
    /**
     * 记录道具使用
     */
    recordItemUsed(): void;
    /**
     * 记录WebSocket连接
     */
    recordWsConnection(): void;
    /**
     * 记录WebSocket断开
     */
    recordWsDisconnection(): void;
    /**
     * 获取系统指标数据
     */
    private getSystemMetrics;
    /**
     * 获取数据库指标数据
     */
    private getDatabaseMetrics;
    /**
     * 获取应用指标数据
     */
    private getApplicationMetrics;
    /**
     * 获取完整指标
     */
    getMetrics(): Promise<MetricsResponse>;
    /**
     * 生成Prometheus格式指标
     */
    getPrometheusMetrics(): Promise<string>;
}
export default MonitoringService;
