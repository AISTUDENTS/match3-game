import { LevelProgress } from '../generated/prisma';
/**
 * 关卡进度数据访问对象
 */
export declare class LevelProgressDAO {
    private readonly CACHE_PREFIX;
    private readonly CACHE_TTL;
    private getCacheKey;
    private getCacheKeyAll;
    /**
     * 获取或创建关卡进度
     */
    getOrCreate(userId: string, levelId: number): Promise<LevelProgress>;
    /**
     * 获取玩家某关进度
     */
    findByUserAndLevel(userId: string, levelId: number): Promise<LevelProgress | null>;
    /**
     * 获取玩家所有关卡进度
     */
    findByUser(userId: string): Promise<LevelProgress[]>;
    /**
     * 更新关卡最佳分数
     */
    updateBestScore(userId: string, levelId: number, score: number, stars: number): Promise<LevelProgress>;
    /**
     * 解锁关卡
     */
    unlockLevel(userId: string, levelId: number): Promise<LevelProgress>;
    /**
     * 批量解锁关卡
     */
    unlockLevels(userId: string, levelIds: number[]): Promise<void>;
    /**
     * 获取玩家总星星数
     */
    getTotalStars(userId: string): Promise<number>;
    /**
     * 获取玩家解锁的关卡数
     */
    getUnlockedCount(userId: string): Promise<number>;
    /**
     * 获取玩家最高通关关卡
     */
    getMaxCompletedLevel(userId: string): Promise<number>;
    /**
     * 初始化玩家进度（创建99个关卡记录）
     */
    initializeUserProgress(userId: string): Promise<void>;
}
