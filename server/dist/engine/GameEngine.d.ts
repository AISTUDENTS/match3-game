import { Gem, GemColor, Board, Position, Move, MatchResult, DifficultyParams } from '../types';
/**
 * 游戏核心引擎
 * 8x8棋盘，6种颜色宝石
 */
export declare class GameEngine {
    readonly BOARD_SIZE = 8;
    readonly GEM_COLORS = 6;
    readonly MATCH_MIN = 3;
    private difficulty;
    constructor(difficulty?: Partial<DifficultyParams>);
    /**
     * 创建新游戏板
     */
    createBoard(obstacles?: Position[]): Board;
    /**
     * 生成随机宝石
     */
    private generateRandomGem;
    /**
     * 创建彩虹球（通配符）
     */
    createRainbowGem(): Gem;
    /**
     * 移除初始匹配，确保游戏开始时没有自动消除
     */
    private removeInitialMatches;
    /**
     * 查找所有匹配
     */
    findAllMatches(board: Board): MatchResult[];
    /**
     * 检查两个位置是否相邻
     */
    isAdjacent(pos1: Position, pos2: Position): boolean;
    /**
     * 交换两个宝石
     */
    swapGems(board: Board, move: Move): boolean;
    /**
     * 验证位置有效性
     */
    private isValidPosition;
    /**
     * 消除匹配的宝石并应用重力
     * 返回：{新棋盘, 匹配结果, 是否有连锁反应}
     */
    processMatches(board: Board): {
        board: Board;
        matches: MatchResult[];
        chainCount: number;
    };
    /**
     * 应用重力 - 宝石下落
     */
    private applyGravity;
    /**
     * 填充新宝石
     */
    private fillNewGems;
    /**
     * 克隆棋盘
     */
    private cloneBoard;
    /**
     * 查找可能的移动（用于提示功能）
     */
    findPossibleMoves(board: Board): Move[];
    /**
     * 炸弹效果 - 炸毁3x3区域
     */
    applyBomb(board: Board, center: Position): Board;
    /**
     * 彩虹球效果 - 消除所有同色宝石
     */
    applyRainbow(board: Board, targetColor: GemColor): Board;
    /**
     * 刷新棋盘 - 重新排列
     */
    refreshBoard(board: Board, obstacles?: Position[]): Board;
    /**
     * 设置难度参数
     */
    setDifficulty(params: Partial<DifficultyParams>): void;
    /**
     * 获取难度参数
     */
    getDifficulty(): DifficultyParams;
}
