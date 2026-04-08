"use strict";
/**
 * 关卡系统（简化版 - 使用内存存储）
 * - 99个关卡配置
 * - 难度曲线算法（指数增长）
 * - 关卡解锁机制
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.LevelSystem = void 0;
class LevelSystem {
    constructor() {
        this.levels = new Map();
        this.MAX_LEVELS = 99;
        // 难度曲线参数
        this.DIFFICULTY_BASE = 1.0;
        this.DIFFICULTY_EXPONENT = 1.08;
        this.SCORE_BASE = 1000;
        this.SCORE_EXPONENT = 1.15;
        this.MOVES_BASE = 25;
        this.MOVES_DECREASE_RATE = 0.15;
        // 内存存储 - 用户进度
        this.userProgress = new Map();
        this.generateAllLevels();
    }
    /**
     * 生成所有99个关卡配置
     */
    generateAllLevels() {
        for (let levelId = 1; levelId <= this.MAX_LEVELS; levelId++) {
            this.levels.set(levelId, this.generateLevelConfig(levelId));
        }
    }
    /**
     * 生成单个关卡配置
     */
    generateLevelConfig(levelId) {
        const difficulty = Math.min(10, this.DIFFICULTY_BASE * Math.pow(this.DIFFICULTY_EXPONENT, levelId - 1));
        const targetScore = Math.floor(this.SCORE_BASE * Math.pow(this.SCORE_EXPONENT, levelId - 1));
        const maxMoves = Math.max(15, Math.floor(this.MOVES_BASE - (levelId - 1) * this.MOVES_DECREASE_RATE));
        let obstacles;
        if (levelId >= 5) {
            const obstacleCount = Math.floor((levelId - 4) * 1.5);
            obstacles = this.generateObstacles(obstacleCount);
        }
        let timeLimit;
        if (levelId >= 20) {
            timeLimit = 120 - Math.min(60, (levelId - 20) * 2);
        }
        return {
            levelId,
            targetScore,
            maxMoves,
            timeLimit,
            obstacles,
            specialGems: levelId >= 10,
            difficulty,
        };
    }
    /**
     * 生成障碍物位置
     */
    generateObstacles(count) {
        const maxObstacles = 64;
        count = Math.min(count, maxObstacles);
        const obstacles = [];
        const used = new Set();
        for (let i = 0; i < count; i++) {
            let row, col, key;
            do {
                row = Math.floor(Math.random() * 8);
                col = Math.floor(Math.random() * 8);
                key = `${row},${col}`;
            } while (used.has(key));
            used.add(key);
            obstacles.push({ row, col });
        }
        return obstacles;
    }
    /**
     * 获取关卡配置
     */
    getLevelConfig(levelId) {
        return this.levels.get(levelId) || null;
    }
    /**
     * 获取所有关卡配置
     */
    getAllLevels() {
        return Array.from(this.levels.values()).sort((a, b) => a.levelId - b.levelId);
    }
    /**
     * 获取难度参数
     */
    getDifficultyParams(levelId) {
        const difficulty = Math.min(10, this.DIFFICULTY_BASE * Math.pow(this.DIFFICULTY_EXPONENT, levelId - 1));
        return {
            targetScoreBase: this.SCORE_BASE,
            targetScoreMultiplier: this.SCORE_EXPONENT,
            maxMovesBase: this.MOVES_BASE,
            obstacleChance: Math.min(0.3, (levelId - 4) * 0.02),
            specialGemChance: levelId >= 10 ? Math.min(0.3, (levelId - 9) * 0.02) : 0,
        };
    }
    // ==================== 玩家进度（内存存储）====================
    /**
     * 获取或创建用户进度Map
     */
    getUserProgressMap(userId) {
        let progress = this.userProgress.get(userId);
        if (!progress) {
            progress = new Map();
            // 初始化第一关解锁
            progress.set(1, {
                levelId: 1,
                stars: 0,
                bestScore: 0,
                unlocked: true,
            });
            this.userProgress.set(userId, progress);
        }
        return progress;
    }
    /**
     * 获取玩家某关进度
     */
    getPlayerLevelProgress(userId, levelId) {
        const userProgress = this.getUserProgressMap(userId);
        const progress = userProgress.get(levelId);
        if (!progress) {
            // 返回默认未解锁状态
            return {
                levelId,
                stars: 0,
                bestScore: 0,
                unlocked: levelId === 1, // 只有第一关默认解锁
            };
        }
        return {
            levelId: progress.levelId,
            stars: progress.stars,
            bestScore: progress.bestScore,
            unlocked: progress.unlocked,
            completedAt: progress.completedAt,
        };
    }
    /**
     * 获取玩家所有关卡进度
     */
    getPlayerAllProgress(userId) {
        const userProgress = this.getUserProgressMap(userId);
        const result = [];
        for (let i = 1; i <= this.MAX_LEVELS; i++) {
            const progress = userProgress.get(i);
            result.push({
                levelId: i,
                stars: progress?.stars || 0,
                bestScore: progress?.bestScore || 0,
                unlocked: progress?.unlocked || (i === 1),
                completedAt: progress?.completedAt,
            });
        }
        return result;
    }
    /**
     * 更新关卡完成状态
     */
    completeLevel(userId, levelId, score, stars) {
        const userProgress = this.getUserProgressMap(userId);
        // 更新当前关卡进度
        const current = userProgress.get(levelId);
        if (current) {
            current.bestScore = Math.max(current.bestScore, score);
            current.stars = Math.max(current.stars, stars);
            current.completedAt = new Date();
        }
        else {
            userProgress.set(levelId, {
                levelId,
                stars,
                bestScore: score,
                unlocked: true,
                completedAt: new Date(),
            });
        }
        // 计算解锁的关卡
        const unlockedLevels = [];
        const nextLevelId = levelId + 1;
        // 解锁下一关
        if (nextLevelId <= this.MAX_LEVELS) {
            const nextProgress = userProgress.get(nextLevelId);
            if (!nextProgress || !nextProgress.unlocked) {
                userProgress.set(nextLevelId, {
                    levelId: nextLevelId,
                    stars: nextProgress?.stars || 0,
                    bestScore: nextProgress?.bestScore || 0,
                    unlocked: true,
                    completedAt: nextProgress?.completedAt,
                });
                unlockedLevels.push(nextLevelId);
            }
        }
        // 根据总星级解锁额外关卡
        const totalStars = this.getPlayerTotalStars(userId);
        const unlockThreshold = Math.floor(totalStars / 5) + 1;
        for (let i = nextLevelId + 1; i <= Math.min(this.MAX_LEVELS, unlockThreshold); i++) {
            const levelProgress = userProgress.get(i);
            if (!levelProgress || !levelProgress.unlocked) {
                userProgress.set(i, {
                    levelId: i,
                    stars: levelProgress?.stars || 0,
                    bestScore: levelProgress?.bestScore || 0,
                    unlocked: true,
                    completedAt: levelProgress?.completedAt,
                });
                unlockedLevels.push(i);
            }
        }
        return unlockedLevels;
    }
    /**
     * 获取玩家总星数
     */
    getPlayerTotalStars(userId) {
        const userProgress = this.getUserProgressMap(userId);
        let total = 0;
        for (const progress of userProgress.values()) {
            total += progress.stars;
        }
        return total;
    }
    /**
     * 计算星级
     */
    calculateStars(levelId, score) {
        const config = this.getLevelConfig(levelId);
        if (!config)
            return 0;
        const ratio = score / config.targetScore;
        if (ratio >= 2.0)
            return 3;
        if (ratio >= 1.5)
            return 2;
        if (ratio >= 1.0)
            return 1;
        return 0;
    }
    /**
     * 检查关卡是否解锁
     */
    isLevelUnlocked(userId, levelId) {
        if (levelId === 1)
            return true;
        const userProgress = this.getUserProgressMap(userId);
        const progress = userProgress.get(levelId);
        return progress?.unlocked || false;
    }
    /**
     * 获取玩家当前最高通关关卡
     */
    getPlayerMaxCompletedLevel(userId) {
        const userProgress = this.getUserProgressMap(userId);
        let maxLevel = 0;
        for (const [levelId, progress] of userProgress.entries()) {
            if (progress.completedAt && levelId > maxLevel) {
                maxLevel = levelId;
            }
        }
        return maxLevel;
    }
    /**
     * 获取解锁的关卡数量
     */
    getUnlockedLevelCount(userId) {
        const userProgress = this.getUserProgressMap(userId);
        let count = 0;
        for (const progress of userProgress.values()) {
            if (progress.unlocked)
                count++;
        }
        return count;
    }
    /**
     * 跳关（付费功能）
     */
    unlockLevel(userId, levelId) {
        if (levelId < 1 || levelId > this.MAX_LEVELS)
            return false;
        const userProgress = this.getUserProgressMap(userId);
        const existing = userProgress.get(levelId);
        userProgress.set(levelId, {
            levelId,
            stars: existing?.stars || 0,
            bestScore: existing?.bestScore || 0,
            unlocked: true,
            completedAt: existing?.completedAt,
        });
        return true;
    }
    /**
     * 初始化玩家进度
     */
    initPlayerProgress(userId) {
        const userProgress = this.getUserProgressMap(userId);
        // 确保第一关已解锁
        if (!userProgress.has(1)) {
            userProgress.set(1, {
                levelId: 1,
                stars: 0,
                bestScore: 0,
                unlocked: true,
            });
        }
    }
    /**
     * 获取难度曲线数据
     */
    getDifficultyCurve() {
        const curve = [];
        for (let i = 1; i <= this.MAX_LEVELS; i++) {
            const config = this.getLevelConfig(i);
            if (config) {
                curve.push({
                    levelId: i,
                    difficulty: config.difficulty,
                    targetScore: config.targetScore,
                });
            }
        }
        return curve;
    }
}
exports.LevelSystem = LevelSystem;
//# sourceMappingURL=LevelSystem.js.map