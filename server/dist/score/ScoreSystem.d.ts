/**
 * 积分系统（简化版 - 使用内存存储）
 * - 基础得分：匹配宝石数 * 10 * 连击倍数
 * - 重复刷分：只记录与上次差值
 * - 总积分累计
 */
import { ScoreRecord, ItemType, MatchResult } from '../types';
export declare class ScoreSystem {
    private readonly BASE_SCORE_PER_GEM;
    private readonly COMBO_MULTIPLIER_BASE;
    private readonly COMBO_MULTIPLIER_INCREMENT;
    private readonly SPECIAL_GEM_BONUS;
    private readonly CHAIN_REACTION_BONUS;
    private readonly LEVEL_COMPLETE_BONUS;
    private readonly PERFECT_BONUS;
    private userScores;
    constructor();
    /**
     * 计算单次匹配得分
     */
    calculateMatchScore(matches: MatchResult[], combo: number, chainCount: number): number;
    /**
     * 计算关卡完成奖励分
     */
    calculateLevelCompleteBonus(remainingMoves: number, remainingTime: number, itemsUsed: ItemType[], maxMoves: number, timeLimit?: number): number;
    /**
     * 记录关卡得分
     */
    recordLevelScore(userId: string, levelId: number, matchScore: number, bonusScore: number, moves: number, combo: number, itemsUsed: ItemType[]): {
        score: number;
        totalScore: number;
        delta: number;
    };
    /**
     * 获取玩家总积分
     */
    getPlayerTotalScore(userId: string): number;
    /**
     * 获取玩家某关最佳分数
     */
    getPlayerLevelBestScore(userId: string, levelId: number): number;
    /**
     * 获取玩家某关总分数
     */
    getPlayerLevelScore(userId: string, levelId: number): number;
    /**
     * 获取玩家所有关卡得分
     */
    getPlayerAllLevelScores(userId: string): {
        levelId: number;
        score: number;
    }[];
    /**
     * 获取玩家得分记录
     */
    getPlayerRecords(userId: string, limit?: number): ScoreRecord[];
    /**
     * 计算星级
     */
    calculateStars(score: number, targetScore: number): number;
    /**
     * 获取玩家排名百分比（简化版）
     */
    getPlayerRankPercentile(userId: string): number;
}
