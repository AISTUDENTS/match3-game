/**
 * 渲染器类
 */

import { Board } from './Board';
import { AnimationManager } from './AnimationManager';
import { GameConfig, Gem } from '../types';

export class Renderer {
    private ctx: CanvasRenderingContext2D;
    private config: GameConfig;

    constructor(ctx: CanvasRenderingContext2D, config: GameConfig) {
        this.ctx = ctx;
        this.config = config;
    }

    renderBoard(board: Board): void {
        const gems = board.getAllGems();
        const offset = board.getOffset();
        
        // 绘制棋盘背景
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.fillRect(
            offset.x - 10, 
            offset.y - 10,
            this.config.boardSize * this.config.gemSize + 20,
            this.config.boardSize * this.config.gemSize + 20
        );
        
        // 绘制网格
        this.renderGrid(offset.x, offset.y);
        
        // 绘制宝石
        for (let row = 0; row < this.config.boardSize; row++) {
            for (let col = 0; col < this.config.boardSize; col++) {
                const gem = gems[row][col];
                if (gem) {
                    this.renderGem(gem, board.getSelectedGem() === gem);
                }
            }
        }
    }

    private renderGrid(offsetX: number, offsetY: number): void {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.lineWidth = 1;
        
        for (let i = 0; i <= this.config.boardSize; i++) {
            const pos = i * this.config.gemSize;
            
            // 横线
            this.ctx.beginPath();
            this.ctx.moveTo(offsetX, offsetY + pos);
            this.ctx.lineTo(offsetX + this.config.boardSize * this.config.gemSize, offsetY + pos);
            this.ctx.stroke();
            
            // 竖线
            this.ctx.beginPath();
            this.ctx.moveTo(offsetX + pos, offsetY);
            this.ctx.lineTo(offsetX + pos, offsetY + this.config.boardSize * this.config.gemSize);
            this.ctx.stroke();
        }
    }

    private renderGem(gem: Gem, isSelected: boolean): void {
        const size = this.config.gemSize - 8;
        const x = gem.x + 4;
        const y = gem.y + 4;
        
        // 选中效果
        if (isSelected) {
            this.ctx.shadowColor = '#fff';
            this.ctx.shadowBlur = 20;
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 3;
            this.ctx.strokeRect(x - 2, y - 2, size + 4, size + 4);
            this.ctx.shadowBlur = 0;
        }
        
        // 宝石主体 - 圆角矩形
        const gradient = this.ctx.createRadialGradient(
            x + size/2, y + size/2, 0,
            x + size/2, y + size/2, size/2
        );
        gradient.addColorStop(0, this.lightenColor(gem.color, 30));
        gradient.addColorStop(0.5, gem.color);
        gradient.addColorStop(1, this.darkenColor(gem.color, 30));
        
        this.ctx.fillStyle = gradient;
        this.roundRect(x, y, size, size, 12);
        this.ctx.fill();
        
        // 高光
        const highlight = this.ctx.createRadialGradient(
            x + size/3, y + size/3, 0,
            x + size/3, y + size/3, size/4
        );
        highlight.addColorStop(0, 'rgba(255,255,255,0.4)');
        highlight.addColorStop(1, 'rgba(255,255,255,0)');
        
        this.ctx.fillStyle = highlight;
        this.ctx.beginPath();
        this.ctx.ellipse(x + size/3, y + size/3, size/4, size/6, -Math.PI/4, 0, Math.PI * 2);
        this.ctx.fill();
        
        // 边框
        this.ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        this.ctx.lineWidth = 1;
        this.roundRect(x, y, size, size, 12);
        this.ctx.stroke();
    }

    private roundRect(x: number, y: number, width: number, height: number, radius: number): void {
        this.ctx.beginPath();
        this.ctx.moveTo(x + radius, y);
        this.ctx.lineTo(x + width - radius, y);
        this.ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        this.ctx.lineTo(x + width, y + height - radius);
        this.ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        this.ctx.lineTo(x + radius, y + height);
        this.ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        this.ctx.lineTo(x, y + radius);
        this.ctx.quadraticCurveTo(x, y, x + radius, y);
        this.ctx.closePath();
    }

    private lightenColor(color: string, percent: number): string {
        const num = parseInt(color.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent);
        const R = Math.min(255, (num >> 16) + amt);
        const G = Math.min(255, ((num >> 8) & 0x00FF) + amt);
        const B = Math.min(255, (num & 0x0000FF) + amt);
        return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
    }

    private darkenColor(color: string, percent: number): string {
        const num = parseInt(color.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent);
        const R = Math.max(0, (num >> 16) - amt);
        const G = Math.max(0, ((num >> 8) & 0x00FF) - amt);
        const B = Math.max(0, (num & 0x0000FF) - amt);
        return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
    }

    renderAnimations(animationManager: AnimationManager): void {
        animationManager.render(this.ctx);
    }
}
