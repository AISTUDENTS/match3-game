/**
 * 游戏棋盘类
 */

import { Gem, Position, GameConfig } from '../types';

export class Board {
    private config: GameConfig;
    private gems: (Gem | null)[][];
    private selectedGem: Gem | null = null;
    private offsetX: number = 50;
    private offsetY: number = 200;

    constructor(config: GameConfig) {
        this.config = config;
        this.gems = [];
    }

    init(): void {
        this.reset();
    }

    reset(): void {
        this.gems = [];
        for (let row = 0; row < this.config.boardSize; row++) {
            this.gems[row] = [];
            for (let col = 0; col < this.config.boardSize; col++) {
                this.gems[row][col] = this.createGem(row, col);
            }
        }
        
        // 确保初始状态没有匹配
        while (this.findMatches().length > 0) {
            this.shuffle();
        }
    }

    createGem(row: number, col: number): Gem {
        const colorIndex = Math.floor(Math.random() * this.config.colors.length);
        return {
            row,
            col,
            color: this.config.colors[colorIndex],
            type: 'normal',
            x: this.offsetX + col * this.config.gemSize,
            y: this.offsetY + row * this.config.gemSize,
            targetX: 0,
            targetY: 0,
            isAnimating: false,
            scale: 1
        };
    }

    getGemAt(x: number, y: number): Gem | null {
        const col = Math.floor((x - this.offsetX) / this.config.gemSize);
        const row = Math.floor((y - this.offsetY) / this.config.gemSize);
        
        if (row >= 0 && row < this.config.boardSize && 
            col >= 0 && col < this.config.boardSize) {
            return this.gems[row][col];
        }
        return null;
    }

    getGem(row: number, col: number): Gem | null {
        if (row >= 0 && row < this.config.boardSize && 
            col >= 0 && col < this.config.boardSize) {
            return this.gems[row][col];
        }
        return null;
    }

    handleGemClick(gem: Gem): void {
        if (this.selectedGem) {
            if (this.selectedGem === gem) {
                this.selectedGem = null;
            } else if (this.isAdjacent(this.selectedGem, gem)) {
                // 触发交换
                const event = new CustomEvent('gemSwap', { 
                    detail: { gem1: this.selectedGem, gem2: gem } 
                });
                window.dispatchEvent(event);
                this.selectedGem = null;
            } else {
                this.selectedGem = gem;
            }
        } else {
            this.selectedGem = gem;
        }
    }

    isAdjacent(gem1: Gem, gem2: Gem): boolean {
        const rowDiff = Math.abs(gem1.row - gem2.row);
        const colDiff = Math.abs(gem1.col - gem2.col);
        return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
    }

    swapGems(gem1: Gem, gem2: Gem): boolean {
        if (!this.isAdjacent(gem1, gem2)) return false;
        
        const temp = this.gems[gem1.row][gem1.col];
        this.gems[gem1.row][gem1.col] = this.gems[gem2.row][gem2.col];
        this.gems[gem2.row][gem2.col] = temp;
        
        // 交换位置信息
        const tempRow = gem1.row;
        const tempCol = gem1.col;
        gem1.row = gem2.row;
        gem1.col = gem2.col;
        gem2.row = tempRow;
        gem2.col = tempCol;
        
        // 更新目标位置
        this.updateGemPosition(gem1);
        this.updateGemPosition(gem2);
        
        return true;
    }

    updateGemPosition(gem: Gem): void {
        gem.targetX = this.offsetX + gem.col * this.config.gemSize;
        gem.targetY = this.offsetY + gem.row * this.config.gemSize;
        gem.isAnimating = true;
    }

    findMatches(): Gem[][] {
        const matches: Gem[][] = [];
        const visited = new Set<string>();

        // 横向匹配
        for (let row = 0; row < this.config.boardSize; row++) {
            for (let col = 0; col < this.config.boardSize - 2; col++) {
                const gem = this.gems[row][col];
                if (!gem) continue;
                
                const match = [gem];
                for (let k = col + 1; k < this.config.boardSize; k++) {
                    const nextGem = this.gems[row][k];
                    if (nextGem && nextGem.color === gem.color) {
                        match.push(nextGem);
                    } else break;
                }
                
                if (match.length >= 3) {
                    const key = `${row},${col}`;
                    if (!visited.has(key)) {
                        matches.push(match);
                        match.forEach(g => visited.add(`${g.row},${g.col}`));
                    }
                }
            }
        }

        // 纵向匹配
        for (let col = 0; col < this.config.boardSize; col++) {
            for (let row = 0; row < this.config.boardSize - 2; row++) {
                const gem = this.gems[row][col];
                if (!gem) continue;
                
                const key = `${row},${col}`;
                if (visited.has(key)) continue;
                
                const match = [gem];
                for (let k = row + 1; k < this.config.boardSize; k++) {
                    const nextGem = this.gems[k][col];
                    if (nextGem && nextGem.color === gem.color) {
                        match.push(nextGem);
                    } else break;
                }
                
                if (match.length >= 3) {
                    matches.push(match);
                    match.forEach(g => visited.add(`${g.row},${g.col}`));
                }
            }
        }

        return matches;
    }

    removeGem(gem: Gem): void {
        this.gems[gem.row][gem.col] = null;
    }

    applyGravity(): void {
        for (let col = 0; col < this.config.boardSize; col++) {
            let emptyRow = -1;
            
            for (let row = this.config.boardSize - 1; row >= 0; row--) {
                if (this.gems[row][col] === null) {
                    if (emptyRow === -1) emptyRow = row;
                } else if (emptyRow !== -1) {
                    // 下移宝石
                    this.gems[emptyRow][col] = this.gems[row][col];
                    this.gems[row][col] = null;
                    this.gems[emptyRow][col]!.row = emptyRow;
                    this.updateGemPosition(this.gems[emptyRow][col]!);
                    emptyRow--;
                }
            }
        }
    }

    fillEmpty(): void {
        for (let col = 0; col < this.config.boardSize; col++) {
            for (let row = 0; row < this.config.boardSize; row++) {
                if (this.gems[row][col] === null) {
                    this.gems[row][col] = this.createGem(row, col);
                    // 设置动画从上方落下
                    this.gems[row][col]!.y = this.offsetY - (this.config.boardSize - row) * 30;
                    this.gems[row][col]!.isAnimating = true;
                    this.updateGemPosition(this.gems[row][col]!);
                }
            }
        }
    }

    shuffle(): void {
        const allGems: Gem[] = [];
        for (let row = 0; row < this.config.boardSize; row++) {
            for (let col = 0; col < this.config.boardSize; col++) {
                if (this.gems[row][col]) {
                    allGems.push(this.gems[row][col]!);
                    this.gems[row][col] = null;
                }
            }
        }
        
        // Fisher-Yates 洗牌
        for (let i = allGems.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [allGems[i], allGems[j]] = [allGems[j], allGems[i]];
        }
        
        // 重新放置
        let index = 0;
        for (let row = 0; row < this.config.boardSize; row++) {
            for (let col = 0; col < this.config.boardSize; col++) {
                if (index < allGems.length) {
                    this.gems[row][col] = allGems[index];
                    this.gems[row][col]!.row = row;
                    this.gems[row][col]!.col = col;
                    this.updateGemPosition(this.gems[row][col]!);
                    index++;
                }
            }
        }
    }

    applyItem(itemType: string): void {
        switch (itemType) {
            case 'shuffle':
                this.shuffle();
                break;
            case 'bomb':
                // 点击后触发，在inputHandler处理
                break;
            case 'hint':
                // 显示提示
                break;
        }
    }

    getAllGems(): (Gem | null)[][] {
        return this.gems;
    }

    getSelectedGem(): Gem | null {
        return this.selectedGem;
    }

    getOffset(): { x: number; y: number } {
        return { x: this.offsetX, y: this.offsetY };
    }
}
