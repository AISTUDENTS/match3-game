"use strict";
/**
 * 道具系统（简化版 - 使用内存存储）
 * 5种道具：
 * 1. 炸弹（炸3x3）
 * 2. 刷新（重排）
 * 3. 时间延长
 * 4. 提示
 * 5. 彩虹球（通配）
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ItemSystem = void 0;
const types_1 = require("../types");
class ItemSystem {
    constructor(engine) {
        // 内存存储
        this.userItems = new Map();
        // 道具价格（金币）
        this.ITEM_PRICES = {
            [types_1.ItemType.BOMB]: 100,
            [types_1.ItemType.REFRESH]: 80,
            [types_1.ItemType.TIME_EXTEND]: 60,
            [types_1.ItemType.HINT]: 40,
            [types_1.ItemType.RAINBOW]: 150,
        };
        // 道具效果参数
        this.BOMB_RADIUS = 1;
        this.TIME_EXTENSION = 30;
        this.engine = engine;
    }
    /**
     * 初始化玩家道具（创建新用户时调用）
     */
    async initPlayerItems(userId) {
        const items = new Map();
        items.set(types_1.ItemType.BOMB, 3);
        items.set(types_1.ItemType.REFRESH, 3);
        items.set(types_1.ItemType.TIME_EXTEND, 2);
        items.set(types_1.ItemType.HINT, 5);
        items.set(types_1.ItemType.RAINBOW, 1);
        this.userItems.set(userId, items);
    }
    /**
     * 获取玩家道具数量
     */
    async getPlayerItems(userId) {
        let items = this.userItems.get(userId);
        if (!items) {
            await this.initPlayerItems(userId);
            items = this.userItems.get(userId);
        }
        return Array.from(items.entries()).map(([type, count]) => ({
            type,
            count,
            cost: this.ITEM_PRICES[type],
        }));
    }
    /**
     * 获取单个道具数量
     */
    async getItemCount(userId, itemType) {
        const items = this.userItems.get(userId);
        return items?.get(itemType) || 0;
    }
    /**
     * 添加道具
     */
    async addItem(userId, itemType, count) {
        let items = this.userItems.get(userId);
        if (!items) {
            items = new Map();
            this.userItems.set(userId, items);
        }
        const current = items.get(itemType) || 0;
        items.set(itemType, current + count);
    }
    /**
     * 消耗道具
     */
    async consumeItem(userId, itemType) {
        const items = this.userItems.get(userId);
        if (!items)
            return false;
        const current = items.get(itemType) || 0;
        if (current <= 0)
            return false;
        items.set(itemType, current - 1);
        return true;
    }
    /**
     * 获取道具价格
     */
    getItemPrice(itemType) {
        return this.ITEM_PRICES[itemType];
    }
    /**
     * 购买道具（简化版，不检查金币）
     */
    async buyItem(userId, itemType, count) {
        const price = this.ITEM_PRICES[itemType] * count;
        await this.addItem(userId, itemType, count);
        return { success: true, cost: price };
    }
    // ==================== 道具效果实现 ====================
    /**
     * 1. 炸弹 - 炸毁3x3区域
     */
    async useBomb(userId, board, center) {
        const hasItem = await this.consumeItem(userId, types_1.ItemType.BOMB);
        if (!hasItem) {
            return {
                success: false,
                newBoard: board,
                destroyedPositions: [],
                destroyedCount: 0,
                message: '道具不足'
            };
        }
        const newBoard = this.engine.applyBomb(board, center);
        const destroyedPositions = [];
        for (let row = center.row - this.BOMB_RADIUS; row <= center.row + this.BOMB_RADIUS; row++) {
            for (let col = center.col - this.BOMB_RADIUS; col <= center.col + this.BOMB_RADIUS; col++) {
                if (row >= 0 && row < board.size && col >= 0 && col < board.size) {
                    destroyedPositions.push({ row, col });
                }
            }
        }
        return {
            success: true,
            newBoard,
            destroyedPositions,
            destroyedCount: destroyedPositions.length,
        };
    }
    /**
     * 2. 刷新 - 重新排列棋盘
     */
    async useRefresh(userId, board, obstacles) {
        const hasItem = await this.consumeItem(userId, types_1.ItemType.REFRESH);
        if (!hasItem) {
            return {
                success: false,
                newBoard: board,
                message: '道具不足'
            };
        }
        const newBoard = this.engine.refreshBoard(board, obstacles);
        return { success: true, newBoard };
    }
    /**
     * 3. 时间延长
     */
    async useTimeExtend(userId, currentTimeLeft) {
        const hasItem = await this.consumeItem(userId, types_1.ItemType.TIME_EXTEND);
        if (!hasItem) {
            return {
                success: false,
                newTimeLeft: currentTimeLeft,
                message: '道具不足'
            };
        }
        return {
            success: true,
            newTimeLeft: currentTimeLeft + this.TIME_EXTENSION,
        };
    }
    /**
     * 4. 提示 - 返回可能的移动
     */
    async useHint(userId, board) {
        const hasItem = await this.consumeItem(userId, types_1.ItemType.HINT);
        if (!hasItem) {
            return {
                success: false,
                hints: [],
                message: '道具不足'
            };
        }
        const moves = this.engine.findPossibleMoves(board);
        if (moves.length === 0) {
            // 没有可行移动，退还道具
            await this.addItem(userId, types_1.ItemType.HINT, 1);
            return { success: false, hints: [], message: '没有可行的移动' };
        }
        const hintMove = moves[0];
        return {
            success: true,
            hints: [hintMove.from, hintMove.to],
        };
    }
    /**
     * 5. 彩虹球 - 消除所有同色宝石
     */
    async useRainbow(userId, board, targetColor) {
        const hasItem = await this.consumeItem(userId, types_1.ItemType.RAINBOW);
        if (!hasItem) {
            return {
                success: false,
                newBoard: board,
                eliminatedCount: 0,
                message: '道具不足'
            };
        }
        const newBoard = this.engine.applyRainbow(board, targetColor);
        let eliminatedCount = 0;
        for (let row = 0; row < board.size; row++) {
            for (let col = 0; col < board.size; col++) {
                const oldGem = board.gems[row][col];
                const newGem = newBoard.gems[row][col];
                if (oldGem?.color === targetColor && newGem?.id !== oldGem?.id) {
                    eliminatedCount++;
                }
            }
        }
        return {
            success: true,
            newBoard,
            eliminatedCount,
        };
    }
    /**
     * 放置彩虹球到指定位置
     */
    async placeRainbowGem(userId, board, position) {
        const hasItem = await this.consumeItem(userId, types_1.ItemType.RAINBOW);
        if (!hasItem) {
            return {
                success: false,
                newBoard: board,
                message: '道具不足'
            };
        }
        const newBoard = {
            gems: board.gems.map((row) => [...row]),
            size: board.size,
        };
        newBoard.gems[position.row][position.col] = this.engine.createRainbowGem();
        return { success: true, newBoard };
    }
    /**
     * 检查可用提示
     */
    checkAvailableHints(board) {
        const moves = this.engine.findPossibleMoves(board);
        return moves.map((move) => [move.from, move.to]);
    }
    /**
     * 获取道具描述
     */
    static getItemDescription(itemType) {
        const descriptions = {
            [types_1.ItemType.BOMB]: '炸弹：炸毁3x3区域内的所有宝石',
            [types_1.ItemType.REFRESH]: '刷新：重新排列棋盘上的所有宝石',
            [types_1.ItemType.TIME_EXTEND]: '时间延长：增加30秒游戏时间',
            [types_1.ItemType.HINT]: '提示：显示一个可能的移动',
            [types_1.ItemType.RAINBOW]: '彩虹球：消除棋盘上所有指定颜色的宝石',
        };
        return descriptions[itemType];
    }
    /**
     * 批量添加新手礼包道具
     */
    async giveStarterPack(userId) {
        await this.initPlayerItems(userId);
    }
    /**
     * 每日登录奖励
     */
    async giveDailyReward(userId, consecutiveDays) {
        const rewards = [];
        // 基础奖励
        rewards.push({ itemType: types_1.ItemType.HINT, quantity: 2 });
        // 连续登录额外奖励
        if (consecutiveDays >= 3) {
            rewards.push({ itemType: types_1.ItemType.REFRESH, quantity: 1 });
        }
        if (consecutiveDays >= 7) {
            rewards.push({ itemType: types_1.ItemType.BOMB, quantity: 2 });
        }
        if (consecutiveDays >= 30) {
            rewards.push({ itemType: types_1.ItemType.RAINBOW, quantity: 1 });
        }
        // 批量添加道具
        for (const reward of rewards) {
            await this.addItem(userId, reward.itemType, reward.quantity);
        }
        return rewards.map((r) => ({
            type: r.itemType,
            count: r.quantity,
            cost: this.ITEM_PRICES[r.itemType],
        }));
    }
}
exports.ItemSystem = ItemSystem;
//# sourceMappingURL=ItemSystem.js.map