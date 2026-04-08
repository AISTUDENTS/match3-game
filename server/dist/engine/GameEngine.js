"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameEngine = void 0;
const uuid_1 = require("uuid");
const types_1 = require("../types");
/**
 * 游戏核心引擎
 * 8x8棋盘，6种颜色宝石
 */
class GameEngine {
    constructor(difficulty) {
        this.BOARD_SIZE = 8;
        this.GEM_COLORS = 6;
        this.MATCH_MIN = 3;
        this.difficulty = {
            targetScoreBase: 1000,
            targetScoreMultiplier: 1.2,
            maxMovesBase: 20,
            obstacleChance: 0.05,
            specialGemChance: 0.1,
            ...difficulty,
        };
    }
    /**
     * 创建新游戏板
     */
    createBoard(obstacles) {
        const gems = [];
        for (let row = 0; row < this.BOARD_SIZE; row++) {
            gems[row] = [];
            for (let col = 0; col < this.BOARD_SIZE; col++) {
                // 检查是否为障碍物位置
                if (obstacles?.some(p => p.row === row && p.col === col)) {
                    gems[row][col] = {
                        id: (0, uuid_1.v4)(),
                        color: types_1.GemColor.RED,
                        isObstacle: true,
                    };
                }
                else {
                    gems[row][col] = this.generateRandomGem();
                }
            }
        }
        // 确保初始棋盘没有现成匹配
        this.removeInitialMatches(gems);
        return { gems, size: this.BOARD_SIZE };
    }
    /**
     * 生成随机宝石
     */
    generateRandomGem() {
        const color = Math.floor(Math.random() * this.GEM_COLORS);
        return {
            id: (0, uuid_1.v4)(),
            color,
        };
    }
    /**
     * 创建彩虹球（通配符）
     */
    createRainbowGem() {
        return {
            id: (0, uuid_1.v4)(),
            color: types_1.GemColor.RAINBOW,
            isSpecial: true,
        };
    }
    /**
     * 移除初始匹配，确保游戏开始时没有自动消除
     */
    removeInitialMatches(gems) {
        let hasMatches = true;
        while (hasMatches) {
            const matches = this.findAllMatches({ gems, size: this.BOARD_SIZE });
            if (matches.length === 0) {
                hasMatches = false;
                break;
            }
            // 替换匹配的宝石
            for (const match of matches) {
                for (const pos of match.positions) {
                    gems[pos.row][pos.col] = this.generateRandomGem();
                }
            }
        }
    }
    /**
     * 查找所有匹配
     */
    findAllMatches(board) {
        const matches = [];
        const visited = new Set();
        // 水平匹配检测
        for (let row = 0; row < board.size; row++) {
            let count = 1;
            let currentColor = board.gems[row][0]?.color;
            for (let col = 1; col <= board.size; col++) {
                const gem = col < board.size ? board.gems[row][col] : null;
                const color = gem?.color;
                if (color === currentColor && color !== undefined && !gem?.isObstacle) {
                    count++;
                }
                else {
                    if (count >= this.MATCH_MIN && currentColor !== undefined) {
                        const positions = [];
                        for (let i = col - count; i < col; i++) {
                            const key = `${row},${i}`;
                            if (!visited.has(key)) {
                                positions.push({ row, col: i });
                                visited.add(key);
                            }
                        }
                        if (positions.length >= this.MATCH_MIN) {
                            matches.push({
                                positions,
                                color: currentColor,
                                length: positions.length,
                            });
                        }
                    }
                    count = 1;
                    currentColor = color;
                }
            }
        }
        // 垂直匹配检测
        for (let col = 0; col < board.size; col++) {
            let count = 1;
            let currentColor = board.gems[0][col]?.color;
            for (let row = 1; row <= board.size; row++) {
                const gem = row < board.size ? board.gems[row][col] : null;
                const color = gem?.color;
                if (color === currentColor && color !== undefined && !gem?.isObstacle) {
                    count++;
                }
                else {
                    if (count >= this.MATCH_MIN && currentColor !== undefined) {
                        const positions = [];
                        for (let i = row - count; i < row; i++) {
                            const key = `${i},${col}`;
                            if (!visited.has(key)) {
                                positions.push({ row: i, col });
                                visited.add(key);
                            }
                        }
                        if (positions.length >= this.MATCH_MIN) {
                            // 检查是否与已有匹配合并
                            const existingMatch = matches.find(m => m.color === currentColor &&
                                m.positions.some(p => positions.some(np => np.row === p.row && Math.abs(np.col - p.col) <= 1)));
                            if (existingMatch) {
                                existingMatch.positions.push(...positions);
                                existingMatch.length = existingMatch.positions.length;
                            }
                            else {
                                matches.push({
                                    positions,
                                    color: currentColor,
                                    length: positions.length,
                                });
                            }
                        }
                    }
                    count = 1;
                    currentColor = color;
                }
            }
        }
        return matches;
    }
    /**
     * 检查两个位置是否相邻
     */
    isAdjacent(pos1, pos2) {
        const rowDiff = Math.abs(pos1.row - pos2.row);
        const colDiff = Math.abs(pos1.col - pos2.col);
        return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
    }
    /**
     * 交换两个宝石
     */
    swapGems(board, move) {
        const { from, to } = move;
        // 检查是否相邻
        if (!this.isAdjacent(from, to)) {
            return false;
        }
        // 检查边界
        if (!this.isValidPosition(from, board.size) || !this.isValidPosition(to, board.size)) {
            return false;
        }
        // 检查是否为障碍物
        const fromGem = board.gems[from.row][from.col];
        const toGem = board.gems[to.row][to.col];
        if (fromGem?.isObstacle || toGem?.isObstacle) {
            return false;
        }
        // 临时交换
        const temp = board.gems[from.row][from.col];
        board.gems[from.row][from.col] = board.gems[to.row][to.col];
        board.gems[to.row][to.col] = temp;
        // 检查是否形成匹配
        const matches = this.findAllMatches(board);
        if (matches.length === 0) {
            // 没有匹配，交换回来
            board.gems[to.row][to.col] = board.gems[from.row][from.col];
            board.gems[from.row][from.col] = temp;
            return false;
        }
        return true;
    }
    /**
     * 验证位置有效性
     */
    isValidPosition(pos, size) {
        return pos.row >= 0 && pos.row < size && pos.col >= 0 && pos.col < size;
    }
    /**
     * 消除匹配的宝石并应用重力
     * 返回：{新棋盘, 匹配结果, 是否有连锁反应}
     */
    processMatches(board) {
        let currentBoard = this.cloneBoard(board);
        let allMatches = [];
        let chainCount = 0;
        let hasMatches = true;
        while (hasMatches) {
            const matches = this.findAllMatches(currentBoard);
            if (matches.length === 0) {
                hasMatches = false;
                break;
            }
            chainCount++;
            allMatches.push(...matches);
            // 标记要消除的宝石
            const toRemove = new Set();
            for (const match of matches) {
                for (const pos of match.positions) {
                    toRemove.add(`${pos.row},${pos.col}`);
                }
            }
            // 移除宝石（设为null）
            for (const key of toRemove) {
                const [row, col] = key.split(',').map(Number);
                currentBoard.gems[row][col] = null;
            }
            // 应用重力
            this.applyGravity(currentBoard);
            // 填充新宝石
            this.fillNewGems(currentBoard);
        }
        return { board: currentBoard, matches: allMatches, chainCount };
    }
    /**
     * 应用重力 - 宝石下落
     */
    applyGravity(board) {
        for (let col = 0; col < board.size; col++) {
            let emptyRow = board.size - 1;
            for (let row = board.size - 1; row >= 0; row--) {
                if (board.gems[row][col] !== null) {
                    if (row !== emptyRow) {
                        board.gems[emptyRow][col] = board.gems[row][col];
                        board.gems[row][col] = null;
                    }
                    emptyRow--;
                }
            }
        }
    }
    /**
     * 填充新宝石
     */
    fillNewGems(board) {
        for (let col = 0; col < board.size; col++) {
            for (let row = 0; row < board.size; row++) {
                if (board.gems[row][col] === null) {
                    board.gems[row][col] = this.generateRandomGem();
                }
            }
        }
    }
    /**
     * 克隆棋盘
     */
    cloneBoard(board) {
        return {
            gems: board.gems.map(row => [...row]),
            size: board.size,
        };
    }
    /**
     * 查找可能的移动（用于提示功能）
     */
    findPossibleMoves(board) {
        const moves = [];
        for (let row = 0; row < board.size; row++) {
            for (let col = 0; col < board.size; col++) {
                const adjacentPositions = [
                    { row: row - 1, col },
                    { row: row + 1, col },
                    { row, col: col - 1 },
                    { row, col: col + 1 },
                ];
                for (const adj of adjacentPositions) {
                    if (this.isValidPosition(adj, board.size)) {
                        // 测试交换
                        const testBoard = this.cloneBoard(board);
                        const move = {
                            from: { row, col },
                            to: adj,
                        };
                        // 临时交换
                        const temp = testBoard.gems[row][col];
                        testBoard.gems[row][col] = testBoard.gems[adj.row][adj.col];
                        testBoard.gems[adj.row][adj.col] = temp;
                        // 检查是否形成匹配
                        const matches = this.findAllMatches(testBoard);
                        if (matches.length > 0) {
                            moves.push(move);
                        }
                    }
                }
            }
        }
        return moves;
    }
    /**
     * 炸弹效果 - 炸毁3x3区域
     */
    applyBomb(board, center) {
        const newBoard = this.cloneBoard(board);
        for (let row = center.row - 1; row <= center.row + 1; row++) {
            for (let col = center.col - 1; col <= center.col + 1; col++) {
                if (this.isValidPosition({ row, col }, board.size)) {
                    newBoard.gems[row][col] = null;
                }
            }
        }
        this.applyGravity(newBoard);
        this.fillNewGems(newBoard);
        return newBoard;
    }
    /**
     * 彩虹球效果 - 消除所有同色宝石
     */
    applyRainbow(board, targetColor) {
        const newBoard = this.cloneBoard(board);
        for (let row = 0; row < board.size; row++) {
            for (let col = 0; col < board.size; col++) {
                const gem = newBoard.gems[row][col];
                if (gem && gem.color === targetColor) {
                    newBoard.gems[row][col] = null;
                }
            }
        }
        this.applyGravity(newBoard);
        this.fillNewGems(newBoard);
        return newBoard;
    }
    /**
     * 刷新棋盘 - 重新排列
     */
    refreshBoard(board, obstacles) {
        const positions = [];
        const gems = [];
        // 收集所有非障碍物宝石
        for (let row = 0; row < board.size; row++) {
            for (let col = 0; col < board.size; col++) {
                if (!board.gems[row][col]?.isObstacle) {
                    positions.push({ row, col });
                    if (board.gems[row][col]) {
                        gems.push(board.gems[row][col]);
                    }
                }
            }
        }
        // 打乱宝石顺序
        for (let i = gems.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [gems[i], gems[j]] = [gems[j], gems[i]];
        }
        // 重新放置
        const newBoard = this.cloneBoard(board);
        for (let i = 0; i < positions.length; i++) {
            const { row, col } = positions[i];
            newBoard.gems[row][col] = gems[i] || this.generateRandomGem();
        }
        // 确保没有初始匹配
        this.removeInitialMatches(newBoard.gems);
        return newBoard;
    }
    /**
     * 设置难度参数
     */
    setDifficulty(params) {
        this.difficulty = { ...this.difficulty, ...params };
    }
    /**
     * 获取难度参数
     */
    getDifficulty() {
        return { ...this.difficulty };
    }
}
exports.GameEngine = GameEngine;
//# sourceMappingURL=GameEngine.js.map