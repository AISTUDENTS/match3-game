"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Match3Server = void 0;
const express_1 = __importDefault(require("express"));
const http_1 = require("http");
const pg_1 = require("pg");
const index_1 = require("./index");
/**
 * Match3 Game Server
 * 消消乐游戏服务端主入口
 */
class Match3Server {
    constructor(port = 3000) {
        // 游戏会话
        this.sessions = new Map();
        this.app = (0, express_1.default)();
        this.server = (0, http_1.createServer)(this.app);
        // 初始化数据库连接池
        this.dbPool = new pg_1.Pool({
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '5432'),
            database: process.env.DB_NAME || 'match3_db',
            user: process.env.DB_USER || 'match3_user',
            password: process.env.DB_PASSWORD || 'match3_password',
            max: 20,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 2000,
        });
        // 初始化核心系统
        this.engine = new index_1.GameEngine();
        this.levels = new index_1.LevelSystem();
        this.items = new index_1.ItemSystem(this.engine);
        this.setupMiddleware();
        this.setupRoutes();
        this.server.listen(port, () => {
            console.log(`🎮 Match3 Server running on port ${port}`);
        });
        // 处理数据库连接错误
        this.dbPool.on('error', (err) => {
            console.error('Unexpected database error:', err);
        });
    }
    setupMiddleware() {
        this.app.use(express_1.default.json());
        this.app.use((req, res, next) => {
            res.header('Access-Control-Allow-Origin', '*');
            res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
            res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
            next();
        });
    }
    setupRoutes() {
        // 健康检查
        this.app.get('/health', (req, res) => {
            res.json({
                status: 'ok',
                timestamp: new Date().toISOString(),
                auth: 'enabled'
            });
        });
        // ========== 认证路由 ==========
        this.app.use('/api/auth', (0, index_1.createAuthRouter)(this.dbPool));
        // ========== 关卡相关 ==========
        // 获取所有关卡（无需登录）
        this.app.get('/api/levels', (req, res) => {
            const levels = this.levels.getAllLevels();
            res.json({ levels });
        });
        // 获取单个关卡配置（无需登录）
        this.app.get('/api/levels/:id', (req, res) => {
            const levelId = parseInt(req.params.id);
            const config = this.levels.getLevelConfig(levelId);
            if (!config) {
                return res.status(404).json({ error: 'Level not found' });
            }
            res.json(config);
        });
        // 获取玩家关卡进度（需要登录）
        this.app.get('/api/levels/progress', index_1.authenticate, (req, res) => {
            const userId = req.user.userId;
            const progress = this.levels.getPlayerAllProgress(userId);
            res.json({ progress });
        });
        // 获取难度曲线（无需登录）
        this.app.get('/api/levels/difficulty-curve', (req, res) => {
            const curve = this.levels.getDifficultyCurve();
            res.json({ curve });
        });
        // ========== 游戏会话（需要登录）==========
        // 开始新游戏
        this.app.post('/api/game/start', index_1.authenticate, (req, res) => {
            const userId = req.user.userId;
            const levelId = parseInt(req.body.levelId);
            // 检查关卡是否解锁
            if (!this.levels.isLevelUnlocked(userId, levelId)) {
                return res.status(403).json({ error: 'Level not unlocked' });
            }
            const config = this.levels.getLevelConfig(levelId);
            if (!config) {
                return res.status(404).json({ error: 'Level not found' });
            }
            const sessionId = `${userId}_${Date.now()}`;
            const board = this.engine.createBoard(config.obstacles);
            const session = {
                sessionId,
                userId,
                levelId,
                board,
                score: 0,
                movesLeft: config.maxMoves,
                state: index_1.GameState.PLAYING,
                combo: 0,
                itemsUsed: [],
                createdAt: new Date(),
                timeLeft: config.timeLimit,
            };
            this.sessions.set(sessionId, session);
            res.json({
                sessionId,
                board,
                config: {
                    targetScore: config.targetScore,
                    maxMoves: config.maxMoves,
                    timeLimit: config.timeLimit,
                },
            });
        });
        // 执行移动（需要登录）
        this.app.post('/api/game/move', index_1.authenticate, (req, res) => {
            const { sessionId, from, to } = req.body;
            const session = this.sessions.get(sessionId);
            const userId = req.user.userId;
            if (!session) {
                return res.status(404).json({ error: 'Session not found' });
            }
            // 验证会话属于当前用户
            if (session.userId !== userId) {
                return res.status(403).json({ error: 'Access denied' });
            }
            if (session.state !== index_1.GameState.PLAYING) {
                return res.status(400).json({ error: 'Game not in playing state' });
            }
            if (session.movesLeft <= 0) {
                return res.status(400).json({ error: 'No moves left' });
            }
            // 执行交换
            const moveSuccess = this.engine.swapGems(session.board, { from, to });
            if (!moveSuccess) {
                return res.status(400).json({ error: 'Invalid move' });
            }
            // 处理匹配
            const { board, matches, chainCount } = this.engine.processMatches(session.board);
            session.board = board;
            session.movesLeft--;
            session.combo = chainCount > 1 ? session.combo + 1 : 0;
            // 计算得分
            const moveScore = matches.length * 10 * (session.combo + 1);
            session.score += moveScore;
            // 检查游戏结束条件
            const config = this.levels.getLevelConfig(session.levelId);
            let gameOver = false;
            let victory = false;
            if (session.score >= config.targetScore) {
                gameOver = true;
                victory = true;
                session.state = index_1.GameState.VICTORY;
                // 完成关卡
                const stars = this.levels.calculateStars(session.levelId, session.score);
                const unlockedLevels = this.levels.completeLevel(session.userId, session.levelId, session.score, stars);
                res.json({
                    success: true,
                    board,
                    score: session.score,
                    movesLeft: session.movesLeft,
                    matches,
                    chainCount,
                    combo: session.combo,
                    gameOver,
                    victory,
                    stars,
                    unlockedLevels,
                });
                return;
            }
            if (session.movesLeft <= 0) {
                gameOver = true;
                session.state = index_1.GameState.GAME_OVER;
            }
            res.json({
                success: true,
                board,
                score: session.score,
                movesLeft: session.movesLeft,
                matches,
                chainCount,
                combo: session.combo,
                gameOver,
                victory,
            });
        });
        // 获取提示（需要登录）
        this.app.post('/api/game/hint', index_1.authenticate, (req, res) => {
            const { sessionId } = req.body;
            const userId = req.user.userId;
            const session = this.sessions.get(sessionId);
            if (!session) {
                return res.status(404).json({ error: 'Session not found' });
            }
            // 验证会话属于当前用户
            if (session.userId !== userId) {
                return res.status(403).json({ error: 'Access denied' });
            }
            const hints = this.engine.findPossibleMoves(session.board);
            res.json({ hints: hints.length > 0 ? [hints[0].from, hints[0].to] : null });
        });
        // ========== 道具（需要登录）==========
        // 获取玩家道具
        this.app.get('/api/items', index_1.authenticate, (req, res) => {
            const userId = req.user.userId;
            const items = this.items.getPlayerItems(userId);
            res.json({ items });
        });
        // 使用道具
        this.app.post('/api/items/use', index_1.authenticate, (req, res) => {
            const { sessionId, itemType, params } = req.body;
            const userId = req.user.userId;
            const session = this.sessions.get(sessionId);
            if (!session) {
                return res.status(404).json({ error: 'Session not found' });
            }
            // 验证会话属于当前用户
            if (session.userId !== userId) {
                return res.status(403).json({ error: 'Access denied' });
            }
            let result;
            switch (itemType) {
                case 'bomb':
                    result = this.items.useBomb(userId, session.board, params.position);
                    break;
                case 'refresh':
                    const config = this.levels.getLevelConfig(session.levelId);
                    result = this.items.useRefresh(userId, session.board, config?.obstacles);
                    break;
                case 'time_extend':
                    result = this.items.useTimeExtend(userId, session.timeLeft || 0);
                    if (result.success) {
                        session.timeLeft = result.newTimeLeft;
                    }
                    break;
                case 'hint':
                    result = this.items.useHint(userId, session.board);
                    break;
                case 'rainbow':
                    result = this.items.useRainbow(userId, session.board, params.color);
                    break;
                default:
                    return res.status(400).json({ error: 'Unknown item type' });
            }
            if (result.success) {
                session.itemsUsed.push(itemType);
                if (result.newBoard) {
                    session.board = result.newBoard;
                }
            }
            res.json(result);
        });
        // ========== 404处理 ==========
        this.app.use((req, res) => {
            res.status(404).json({ error: 'Not found' });
        });
    }
    /**
     * 获取数据库连接池
     */
    getDbPool() {
        return this.dbPool;
    }
    /**
     * 清理资源
     */
    async cleanup() {
        await this.dbPool.end();
        this.server.close();
    }
}
exports.Match3Server = Match3Server;
// 启动服务器
if (require.main === module) {
    const port = parseInt(process.env.PORT || '3000');
    new Match3Server(port);
}
//# sourceMappingURL=server.js.map