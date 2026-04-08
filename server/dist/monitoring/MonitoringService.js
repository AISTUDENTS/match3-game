"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MonitoringService = void 0;
const os_1 = __importDefault(require("os"));
/**
 * 监控服务类
 * 负责收集和报告系统指标
 */
class MonitoringService {
    constructor(dbPool, redis) {
        this.dbPool = dbPool;
        this.redis = redis;
        this.metrics = new Map();
        this.startTime = Date.now();
        this.initializeMetrics();
    }
    initializeMetrics() {
        this.metrics.set('requests_total', 0);
        this.metrics.set('requests_duration_ms', 0);
        this.metrics.set('active_sessions', 0);
        this.metrics.set('ws_connections', 0);
        this.metrics.set('games_started', 0);
        this.metrics.set('games_completed', 0);
        this.metrics.set('matches_made', 0);
        this.metrics.set('items_used', 0);
    }
    /**
     * 获取指标值（带默认值）
     */
    getMetricValue(key) {
        return this.metrics.get(key) || 0;
    }
    /**
     * 增加指标值
     */
    incrementMetric(key, value = 1) {
        const current = this.getMetricValue(key);
        this.metrics.set(key, current + value);
    }
    /**
     * 记录请求
     */
    recordRequest(duration) {
        this.incrementMetric('requests_total');
        this.incrementMetric('requests_duration_ms', duration);
    }
    /**
     * 记录会话开始
     */
    recordSessionStarted() {
        this.incrementMetric('active_sessions');
    }
    /**
     * 记录会话结束
     */
    recordSessionEnded() {
        const current = this.getMetricValue('active_sessions');
        this.metrics.set('active_sessions', Math.max(0, current - 1));
    }
    /**
     * 记录游戏开始
     */
    recordGameStarted() {
        this.incrementMetric('games_started');
    }
    /**
     * 记录游戏完成
     */
    recordGameCompleted() {
        this.incrementMetric('games_completed');
    }
    /**
     * 记录匹配
     */
    recordMatch(count) {
        this.incrementMetric('matches_made', count);
    }
    /**
     * 记录道具使用
     */
    recordItemUsed() {
        this.incrementMetric('items_used');
    }
    /**
     * 记录WebSocket连接
     */
    recordWsConnection() {
        this.incrementMetric('ws_connections');
    }
    /**
     * 记录WebSocket断开
     */
    recordWsDisconnection() {
        const current = this.getMetricValue('ws_connections');
        this.metrics.set('ws_connections', Math.max(0, current - 1));
    }
    /**
     * 获取系统指标数据
     */
    getSystemMetrics() {
        const usage = process.memoryUsage();
        const total = os_1.default.totalmem();
        const uptime = Math.floor((Date.now() - this.startTime) / 1000);
        return {
            uptime,
            memory: {
                used: Math.round(usage.heapUsed / 1024 / 1024),
                total: Math.round(total / 1024 / 1024),
                percentage: Math.round((usage.heapUsed / total) * 10000) / 100,
            },
            cpu: {
                loadavg: os_1.default.loadavg(),
            },
        };
    }
    /**
     * 获取数据库指标数据
     */
    getDatabaseMetrics() {
        return {
            total: this.dbPool.totalCount,
            idle: this.dbPool.idleCount,
            waiting: this.dbPool.waitingCount,
        };
    }
    /**
     * 获取应用指标数据
     */
    getApplicationMetrics() {
        return {
            requests_total: this.getMetricValue('requests_total'),
            requests_duration_ms: this.getMetricValue('requests_duration_ms'),
            active_sessions: this.getMetricValue('active_sessions'),
            ws_connections: this.getMetricValue('ws_connections'),
            games_started: this.getMetricValue('games_started'),
            games_completed: this.getMetricValue('games_completed'),
            matches_made: this.getMetricValue('matches_made'),
            items_used: this.getMetricValue('items_used'),
        };
    }
    /**
     * 获取完整指标
     */
    async getMetrics() {
        return {
            system: this.getSystemMetrics(),
            database: this.getDatabaseMetrics(),
            application: this.getApplicationMetrics(),
            timestamp: new Date().toISOString(),
        };
    }
    /**
     * 生成Prometheus格式指标
     */
    async getPrometheusMetrics() {
        const metrics = await this.getMetrics();
        const lines = [
            '# HELP match3_uptime_seconds Server uptime in seconds',
            '# TYPE match3_uptime_seconds gauge',
            `match3_uptime_seconds ${metrics.system.uptime}`,
            '',
            '# HELP match3_memory_used_mb Memory usage in MB',
            '# TYPE match3_memory_used_mb gauge',
            `match3_memory_used_mb ${metrics.system.memory.used}`,
            '',
            '# HELP match3_memory_percentage Memory usage percentage',
            '# TYPE match3_memory_percentage gauge',
            `match3_memory_percentage ${metrics.system.memory.percentage}`,
            '',
            '# HELP match3_db_pool_total Total database connections',
            '# TYPE match3_db_pool_total gauge',
            `match3_db_pool_total ${metrics.database.total}`,
            '',
            '# HELP match3_db_pool_idle Idle database connections',
            '# TYPE match3_db_pool_idle gauge',
            `match3_db_pool_idle ${metrics.database.idle}`,
            '',
            '# HELP match3_db_pool_waiting Waiting database connections',
            '# TYPE match3_db_pool_waiting gauge',
            `match3_db_pool_waiting ${metrics.database.waiting}`,
            '',
            '# HELP match3_cpu_load_1m CPU load average (1m)',
            '# TYPE match3_cpu_load_1m gauge',
            `match3_cpu_load_1m ${metrics.system.cpu.loadavg[0] || 0}`,
            '',
            '# HELP match3_requests_total Total requests',
            '# TYPE match3_requests_total counter',
            `match3_requests_total ${metrics.application.requests_total}`,
            '',
            '# HELP match3_active_sessions Active game sessions',
            '# TYPE match3_active_sessions gauge',
            `match3_active_sessions ${metrics.application.active_sessions}`,
            '',
            '# HELP match3_games_started_total Total games started',
            '# TYPE match3_games_started_total counter',
            `match3_games_started_total ${metrics.application.games_started}`,
            '',
            '# HELP match3_games_completed_total Total games completed',
            '# TYPE match3_games_completed_total counter',
            `match3_games_completed_total ${metrics.application.games_completed}`,
        ];
        return lines.join('\n');
    }
}
exports.MonitoringService = MonitoringService;
exports.default = MonitoringService;
//# sourceMappingURL=MonitoringService.js.map