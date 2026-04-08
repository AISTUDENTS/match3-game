/**
 * 关卡系统（简化版 - 使用内存存储）
 * - 99个关卡配置
 * - 难度曲线算法（指数增长）
 * - 关卡解锁机制
 */
import { LevelConfig, LevelProgress, DifficultyParams } from '../types';
export declare class LevelSystem {
    private levels;
    private readonly MAX_LEVELS;
    private readonly DIFFICULTY_BASE;
    private readonly DIFFICULTY_EXPONENT;
    private readonly SCORE_BASE;
    private readonly SCORE_EXPONENT;
    private readonly MOVES_BASE;
    private readonly MOVES_DECREASE_RATE;
    private userProgress;
    constructor();
    /**
     * 生成所有99个关卡配置
     */
    private generateAllLevels;
    /**
     * 生成单个关卡配置
     */
    private generateLevelConfig;
    /**
     * 生成障碍物位置
     */
    private generateObstacles;
    /**
     * 获取关卡配置
     */
    getLevelConfig(levelId: number): LevelConfig | null;
    /**
     * 获取所有关卡配置
     */
    getAllLevels(): LevelConfig[];
    /**
     * 获取难度参数
     */
    getDifficultyParams(levelId: number): DifficultyParams;
    /**
     * 获取或创建用户进度Map
     */
    private getUserProgressMap;
    /**
     * 获取玩家某关进度
     */
    getPlayerLevelProgress(userId: string, levelId: number): LevelProgress | null;
    /**
     * 获取玩家所有关卡进度
     */
    getPlayerAllProgress(userId: string): LevelProgress[];
    /**
     * 更新关卡完成状态
     */
    completeLevel(userId: string, levelId: number, score: number, stars: number): number[];
    /**
     * 获取玩家总星数
     */
    getPlayerTotalStars(userId: string): number;
    /**
     * 计算星级
     */
    calculateStars(levelId: number, score: number): number;
    /**
     * 检查关卡是否解锁
     */
    isLevelUnlocked(userId: string, levelId: number): boolean;
    /**
     * 获取玩家当前最高通关关卡
     */
    getPlayerMaxCompletedLevel(userId: string): number;
    /**
     * 获取解锁的关卡数量
     */
    getUnlockedLevelCount(userId: string): number;
    /**
     * 跳关（付费功能）
     */
    unlockLevel(userId: string, levelId: number): boolean;
    /**
     * 初始化玩家进度
     */
    initPlayerProgress(userId: string): void;
    /**
     * 获取难度曲线数据
     */
    getDifficultyCurve(): {
        levelId: number;
        difficulty: number;
        targetScore: number;
    }[];
}
