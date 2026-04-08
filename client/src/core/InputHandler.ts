/**
 * 输入处理器
 */

import { Game } from './Game';

export class InputHandler {
    private canvas: HTMLCanvasElement;
    private game: Game;
    private touchStartX: number = 0;
    private touchStartY: number = 0;
    private touchStartGem: any = null;

    constructor(canvas: HTMLCanvasElement, game: Game) {
        this.canvas = canvas;
        this.game = game;
        this.setupListeners();
    }

    private setupListeners(): void {
        // 鼠标事件
        this.canvas.addEventListener('mousedown', (e) => this.onPointerDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.onPointerMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.onPointerUp(e));
        
        // 触摸事件
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.onPointerDown(e.touches[0]);
        }, { passive: false });
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            this.onPointerMove(e.touches[0]);
        }, { passive: false });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.onPointerUp(e.changedTouches[0]);
        });
        
        // UI事件
        window.addEventListener('gemSwap', (e: Event) => {
            const customEvent = e as CustomEvent;
            this.game.onGemSwap(customEvent.detail.gem1, customEvent.detail.gem2);
        });
    }

    private onPointerDown(e: MouseEvent | Touch): void {
        const rect = this.canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left) * (this.canvas.width / rect.width);
        const y = (e.clientY - rect.top) * (this.canvas.height / rect.height);
        
        this.touchStartX = x;
        this.touchStartY = y;
        this.touchStartGem = this.game.getBoard().getGemAt(x, y);
        
        if (this.touchStartGem) {
            this.game.onGemClick(x, y);
        }
    }

    private onPointerMove(e: MouseEvent | Touch): void {
        // 拖拽效果可以在这里实现
    }

    private onPointerUp(e: MouseEvent | Touch): void {
        const rect = this.canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left) * (this.canvas.width / rect.width);
        const y = (e.clientY - rect.top) * (this.canvas.height / rect.height);
        
        const touchEndGem = this.game.getBoard().getGemAt(x, y);
        
        if (this.touchStartGem && touchEndGem && this.touchStartGem !== touchEndGem) {
            if (this.game.getBoard().isAdjacent(this.touchStartGem, touchEndGem)) {
                this.game.onGemSwap(this.touchStartGem, touchEndGem);
            }
        }
        
        // 检查UI点击
        this.checkUIClick(x, y);
    }

    private checkUIClick(x: number, y: number): void {
        const state = this.game.getState();
        
        // 根据当前屏幕检查点击
        switch (state.currentScreen) {
            case 'MAIN_MENU':
                this.checkMainMenuClick(x, y);
                break;
            case 'GAME':
                this.checkGameUIClick(x, y);
                break;
            case 'SHOP':
                this.checkShopClick(x, y);
                break;
            case 'LEADERBOARD':
                this.checkLeaderboardClick(x, y);
                break;
            case 'MULTIPLAYER':
                this.checkMultiplayerClick(x, y);
                break;
        }
    }

    private checkMainMenuClick(x: number, y: number): void {
        // 主菜单按钮检测
        const buttons = [
            { y: 450, height: 70, action: 'start' },
            { y: 540, height: 70, action: 'levels' },
            { y: 630, height: 70, action: 'multiplayer' },
            { y: 720, height: 70, action: 'shop' },
            { y: 810, height: 70, action: 'leaderboard' }
        ];
        
        buttons.forEach(btn => {
            if (y >= btn.y && y <= btn.y + btn.height) {
                window.dispatchEvent(new CustomEvent('menuAction', { detail: btn.action }));
            }
        });
    }

    private checkGameUIClick(x: number, y: number): void {
        // 道具按钮检测
        const itemButtons = [
            { x: 50, w: 60, type: 'hammer' },
            { x: 130, w: 60, type: 'bomb' },
            { x: 210, w: 60, type: 'shuffle' },
            { x: 290, w: 60, type: 'time' },
            { x: 370, w: 60, type: 'hint' }
        ];
        
        if (y > 900 && y < 970) {
            itemButtons.forEach(btn => {
                if (x >= btn.x && x <= btn.x + btn.w) {
                    this.game.useItem(btn.type);
                }
            });
        }
        
        // 返回按钮
        if (x > 680 && y > 50 && y < 100) {
            window.dispatchEvent(new CustomEvent('menuAction', { detail: 'back' }));
        }
    }

    private checkShopClick(x: number, y: number): void {
        // 返回按钮
        if (x > 680 && y > 50 && y < 100) {
            window.dispatchEvent(new CustomEvent('menuAction', { detail: 'back' }));
        }
    }

    private checkLeaderboardClick(x: number, y: number): void {
        if (x > 680 && y > 50 && y < 100) {
            window.dispatchEvent(new CustomEvent('menuAction', { detail: 'back' }));
        }
    }

    private checkMultiplayerClick(x: number, y: number): void {
        if (x > 680 && y > 50 && y < 100) {
            window.dispatchEvent(new CustomEvent('menuAction', { detail: 'back' }));
        }
    }
}
