"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createHealthCheckHandler = createHealthCheckHandler;
exports.getSystemMetrics = getSystemMetrics;
exports.createMetricsHandler = createMetricsHandler;
exports.requestLogger = requestLogger;
const os_1 = __importDefault(require("os"));
// 启动时间
const startTime = Date.now();
/**
 * 判断是否为带message属性的错误
 */
function isErrorWithMessage(error) {
    return (typeof error === 'object' &&
        error !== null &&
        'message' in error &&
        typeof error.message === 'string');
}
/**
 * 获取错误消息
 */
function getErrorMessage(error) {
    if (isErrorWithMessage(error)) {
        return error.message;
    }
    return String(error);
}
/**
 * 创建健康检查处理器
 */
function createHealthCheckHandler(dbPool, redis) {
    return async (_req, res) => {
        const checks = {
            database: { status: 'ok', responseTime: 0 },
            redis: { status: 'ok', responseTime: 0 },
            memory: { status: 'ok', usage: 0 },
        };
        let overallStatus = 'healthy';
        // 数据库检查
        const dbStart = Date.now();
        try {
            const client = await dbPool.connect();
            await client.query('SELECT 1');
            client.release();
            checks.database.responseTime = Date.now() - dbStart;
        }
        catch (error) {
            checks.database.status = 'error';
            checks.database.message = getErrorMessage(error);
            checks.database.responseTime = Date.now() - dbStart;
            overallStatus = 'unhealthy';
        }
        // Redis检查
        if (redis) {
            const redisStart = Date.now();
            try {
                await redis.ping();
                checks.redis.responseTime = Date.now() - redisStart;
            }
            catch (error) {
                checks.redis.status = 'error';
                checks.redis.message = getErrorMessage(error);
                checks.redis.responseTime = Date.now() - redisStart;
                overallStatus = 'degraded';
            }
        }
        else {
            checks.redis.status = 'ok';
            checks.redis.message = 'Redis not configured';
        }
        // 内存检查
        const memoryUsage = process.memoryUsage();
        const totalMemory = os_1.default.totalmem();
        const memoryPercent = (memoryUsage.heapUsed / totalMemory) * 100;
        checks.memory.usage = Math.round(memoryPercent * 100) / 100;
        if (memoryPercent > 90) {
            checks.memory.status = 'error';
            overallStatus = 'unhealthy';
        }
        else if (memoryPercent > 70) {
            checks.memory.status = 'warning';
            if (overallStatus === 'healthy') {
                overallStatus = 'degraded';
            }
        }
        const response = {
            status: overallStatus,
            timestamp: new Date().toISOString(),
            version: process.env.npm_package_version || '1.0.0',
            uptime: Math.floor((Date.now() - startTime) / 1000),
            checks,
        };
        const statusCode = overallStatus === 'healthy' ? 200 : overallStatus === 'degraded' ? 200 : 503;
        res.status(statusCode).json(response);
    };
}
/**
 * 获取系统指标
 */
function getSystemMetrics() {
    const usage = process.memoryUsage();
    const total = os_1.default.totalmem();
    return {
        uptime: Math.floor((Date.now() - startTime) / 1000),
        memory: {
            used: Math.round(usage.heapUsed / 1024 / 1024),
            total: Math.round(total / 1024 / 1024),
            percentage: Math.round((usage.heapUsed / total) * 10000) / 100,
        },
        cpu: {
            loadavg: os_1.default.loadavg(),
        },
        timestamp: new Date().toISOString(),
    };
}
/**
 * 创建指标端点处理器 (Prometheus格式)
 */
function createMetricsHandler(dbPool) {
    return async (_req, res) => {
        const systemMetrics = getSystemMetrics();
        const poolStatus = {
            total: dbPool.totalCount,
            idle: dbPool.idleCount,
            waiting: dbPool.waitingCount,
        };
        const prometheusMetrics = `
# HELP match3_uptime_seconds Server uptime in seconds
# TYPE match3_uptime_seconds gauge
match3_uptime_seconds ${systemMetrics.uptime}

# HELP match3_memory_used_mb Memory usage in MB
# TYPE match3_memory_used_mb gauge
match3_memory_used_mb ${systemMetrics.memory.used}

# HELP match3_memory_percentage Memory usage percentage
# TYPE match3_memory_percentage gauge
match3_memory_percentage ${systemMetrics.memory.percentage}

# HELP match3_db_pool_total Total database connections
# TYPE match3_db_pool_total gauge
match3_db_pool_total ${poolStatus.total}

# HELP match3_db_pool_idle Idle database connections
# TYPE match3_db_pool_idle gauge
match3_db_pool_idle ${poolStatus.idle}

# HELP match3_db_pool_waiting Waiting database connections
# TYPE match3_db_pool_waiting gauge
match3_db_pool_waiting ${poolStatus.waiting}

# HELP match3_cpu_load_1m CPU load average (1m)
# TYPE match3_cpu_load_1m gauge
match3_cpu_load_1m ${systemMetrics.cpu.loadavg[0] || 0}
`.trim();
        res.set('Content-Type', 'text/plain');
        res.send(prometheusMetrics);
    };
}
/**
 * 请求日志中间件
 */
function requestLogger() {
    return (req, res, next) => {
        const start = Date.now();
        res.on('finish', () => {
            const duration = Date.now() - start;
            const logData = {
                method: req.method,
                path: req.path,
                status: res.statusCode,
                duration: `${duration}ms`,
                ip: req.ip,
                userAgent: req.get('user-agent'),
                timestamp: new Date().toISOString(),
            };
            // 慢请求警告
            if (duration > 1000) {
                console.warn('[SLOW REQUEST]', JSON.stringify(logData));
            }
            else {
                console.log('[REQUEST]', JSON.stringify(logData));
            }
        });
        next();
    };
}
//# sourceMappingURL=health.js.map