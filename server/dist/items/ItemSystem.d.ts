/**
 * 道具系统（简化版 - 使用内存存储）
 * 5种道具：
 * 1. 炸弹（炸3x3）
 * 2. 刷新（重排）
 * 3. 时间延长
 * 4. 提示
 * 5. 彩虹球（通配）
 */
import { Item, ItemType, Board, Position, GemColor } from '../types';
import { GameEngine } from '../engine/GameEngine';
export declare class ItemSystem {
    private engine;
    private userItems;
    private readonly ITEM_PRICES;
    private readonly BOMB_RADIUS;
    private readonly TIME_EXTENSION;
    constructor(engine: GameEngine);
    /**
     * 初始化玩家道具（创建新用户时调用）
     */
    initPlayerItems(userId: string): Promise<void>;
    /**
     * 获取玩家道具数量
     */
    getPlayerItems(userId: string): Promise<Item[]>;
    /**
     * 获取单个道具数量
     */
    getItemCount(userId: string, itemType: ItemType): Promise<number>;
    /**
     * 添加道具
     */
    addItem(userId: string, itemType: ItemType, count: number): Promise<void>;
    /**
     * 消耗道具
     */
    consumeItem(userId: string, itemType: ItemType): Promise<boolean>;
    /**
     * 获取道具价格
     */
    getItemPrice(itemType: ItemType): number;
    /**
     * 购买道具（简化版，不检查金币）
     */
    buyItem(userId: string, itemType: ItemType, count: number): Promise<{
        success: boolean;
        cost: number;
        message?: string;
    }>;
    /**
     * 1. 炸弹 - 炸毁3x3区域
     */
    useBomb(userId: string, board: Board, center: Position): Promise<{
        success: boolean;
        newBoard: Board;
        destroyedPositions: Position[];
        destroyedCount: number;
        message?: string;
    }>;
    /**
     * 2. 刷新 - 重新排列棋盘
     */
    useRefresh(userId: string, board: Board, obstacles?: Position[]): Promise<{
        success: boolean;
        newBoard: Board;
        message?: string;
    }>;
    /**
     * 3. 时间延长
     */
    useTimeExtend(userId: string, currentTimeLeft: number): Promise<{
        success: boolean;
        newTimeLeft: number;
        message?: string;
    }>;
    /**
     * 4. 提示 - 返回可能的移动
     */
    useHint(userId: string, board: Board): Promise<{
        success: boolean;
        hints: Position[];
        message?: string;
    }>;
    /**
     * 5. 彩虹球 - 消除所有同色宝石
     */
    useRainbow(userId: string, board: Board, targetColor: GemColor): Promise<{
        success: boolean;
        newBoard: Board;
        eliminatedCount: number;
        message?: string;
    }>;
    /**
     * 放置彩虹球到指定位置
     */
    placeRainbowGem(userId: string, board: Board, position: Position): Promise<{
        success: boolean;
        newBoard: Board;
        message?: string;
    }>;
    /**
     * 检查可用提示
     */
    checkAvailableHints(board: Board): Position[][];
    /**
     * 获取道具描述
     */
    static getItemDescription(itemType: ItemType): string;
    /**
     * 批量添加新手礼包道具
     */
    giveStarterPack(userId: string): Promise<void>;
    /**
     * 每日登录奖励
     */
    giveDailyReward(userId: string, consecutiveDays: number): Promise<Item[]>;
}
