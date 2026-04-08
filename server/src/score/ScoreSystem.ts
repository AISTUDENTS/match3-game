/**
 * 积分系统（简化版 - 使用内存存储）
 * - 基础得分：匹配宝石数 * 10 * 连击倍数
 * - 重复刷分：只记录与上次差值
 * - 总积分累计
 */

import {
  ScoreRecord,
  ItemType,
  MatchResult,
} from '../types';

interface UserScore {
  levelId: number;
  bestScore: number;
  records: ScoreRecord[];
}

export class ScoreSystem {
  private readonly BASE_SCORE_PER_GEM = 10;
  private readonly COMBO_MULTIPLIER_BASE = 1.0;
  private readonly COMBO_MULTIPLIER_INCREMENT = 0.5;
  private readonly SPECIAL_GEM_BONUS = 50;
  private readonly CHAIN_REACTION_BONUS = 100;
  private readonly LEVEL_COMPLETE_BONUS = 500;
  private readonly PERFECT_BONUS = 1000;

  // 内存存储
  private userScores: Map<string, Map<number, UserScore>> = new Map();

  constructor() {}

  /**
   * 计算单次匹配得分
   */
  calculateMatchScore(
    matches: MatchResult[],
    combo: number,
    chainCount: number
  ): number {
    let score = 0;

    const comboMultiplier = this.COMBO_MULTIPLIER_BASE + 
      (combo - 1) * this.COMBO_MULTIPLIER_INCREMENT;

    for (const match of matches) {
      let matchScore = match.length * this.BASE_SCORE_PER_GEM;

      if (match.length === 4) matchScore += 20;
      if (match.length >= 5) matchScore += 50;

      if (match.isSpecial) {
        matchScore += this.SPECIAL_GEM_BONUS;
      }

      score += matchScore;
    }

    score = Math.floor(score * comboMultiplier);

    if (chainCount > 1) {
      score += (chainCount - 1) * this.CHAIN_REACTION_BONUS;
    }

    return score;
  }

  /**
   * 计算关卡完成奖励分
   */
  calculateLevelCompleteBonus(
    remainingMoves: number,
    remainingTime: number,
    itemsUsed: ItemType[],
    maxMoves: number,
    timeLimit?: number
  ): number {
    let bonus = this.LEVEL_COMPLETE_BONUS;

    if (remainingMoves > 0) {
      bonus += remainingMoves * 50;
    }

    if (remainingTime > 0 && timeLimit) {
      const timeBonusRate = remainingTime / timeLimit;
      bonus += Math.floor(timeBonusRate * 200);
    }

    if (itemsUsed.length === 0) {
      bonus += this.PERFECT_BONUS;
    }

    return bonus;
  }

  /**
   * 记录关卡得分
   */
  recordLevelScore(
    userId: string,
    levelId: number,
    matchScore: number,
    bonusScore: number,
    moves: number,
    combo: number,
    itemsUsed: ItemType[]
  ): { score: number; totalScore: number; delta: number } {
    const score = matchScore + bonusScore;

    // 获取用户分数记录
    let userLevelScores = this.userScores.get(userId);
    if (!userLevelScores) {
      userLevelScores = new Map<number, UserScore>();
      this.userScores.set(userId, userLevelScores);
    }

    // 获取之前最佳分数
    const userScore = userLevelScores.get(levelId);
    const previousBest = userScore?.bestScore || 0;

    // 创建记录
    const record: ScoreRecord = {
      userId,
      levelId,
      score,
      moves,
      timestamp: new Date(),
      combo,
      itemsUsed,
    };

    // 更新存储
    if (userScore) {
      userScore.records.push(record);
      userScore.bestScore = Math.max(userScore.bestScore, score);
    } else {
      userLevelScores.set(levelId, {
        levelId,
        bestScore: score,
        records: [record],
      });
    }

    const delta = Math.max(0, score - previousBest);

    return {
      score,
      totalScore: Math.max(score, previousBest),
      delta,
    };
  }

  /**
   * 获取玩家总积分
   */
  getPlayerTotalScore(userId: string): number {
    const userLevelScores = this.userScores.get(userId);
    if (!userLevelScores) return 0;

    let total = 0;
    for (const score of userLevelScores.values()) {
      total += score.bestScore;
    }
    return total;
  }

  /**
   * 获取玩家某关最佳分数
   */
  getPlayerLevelBestScore(userId: string, levelId: number): number {
    const userLevelScores = this.userScores.get(userId);
    return userLevelScores?.get(levelId)?.bestScore || 0;
  }

  /**
   * 获取玩家某关总分数
   */
  getPlayerLevelScore(userId: string, levelId: number): number {
    return this.getPlayerLevelBestScore(userId, levelId);
  }

  /**
   * 获取玩家所有关卡得分
   */
  getPlayerAllLevelScores(userId: string): { levelId: number; score: number }[] {
    const userLevelScores = this.userScores.get(userId);
    if (!userLevelScores) return [];

    const result: { levelId: number; score: number }[] = [];
    for (const [levelId, score] of userLevelScores.entries()) {
      result.push({ levelId, score: score.bestScore });
    }
    return result.sort((a, b) => a.levelId - b.levelId);
  }

  /**
   * 获取玩家得分记录
   */
  getPlayerRecords(userId: string, limit: number = 20): ScoreRecord[] {
    const userLevelScores = this.userScores.get(userId);
    if (!userLevelScores) return [];

    const allRecords: ScoreRecord[] = [];
    for (const score of userLevelScores.values()) {
      allRecords.push(...score.records);
    }

    return allRecords
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  /**
   * 计算星级
   */
  calculateStars(score: number, targetScore: number): number {
    if (score >= targetScore * 2.5) return 3;
    if (score >= targetScore * 1.8) return 2;
    if (score >= targetScore) return 1;
    return 0;
  }

  /**
   * 获取玩家排名百分比（简化版）
   */
  getPlayerRankPercentile(userId: string): number {
    const myScore = this.getPlayerTotalScore(userId);
    
    // 获取所有用户分数
    const allScores: { userId: string; score: number }[] = [];
    for (const [uid, scores] of this.userScores.entries()) {
      let total = 0;
      for (const s of scores.values()) {
        total += s.bestScore;
      }
      allScores.push({ userId: uid, score: total });
    }

    if (allScores.length === 0) return 100;
    
    allScores.sort((a, b) => b.score - a.score);
    
    const myRank = allScores.findIndex((entry) => entry.userId === userId);
    if (myRank === -1) return 100;
    
    return Math.floor((myRank / allScores.length) * 100);
  }
}
