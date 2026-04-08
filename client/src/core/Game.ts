/**
 * 核心游戏类
 */

import { Renderer } from './Renderer';
import { InputHandler } from './InputHandler';
import { Board } from './Board';
import { AnimationManager } from './AnimationManager';
import { UIManager, AuthManager, authManager, LoginModal } from './';
import { MultiplayerManager } from '../multiplayer/MultiplayerManager';
import { SocialManager } from '../social/SocialManager';
import { AudioManager } from '../audio/AudioManager';
import { GameState, GameConfig, ScreenType } from '../types';

export class Game {
    private canvas: HTMLCanvasElement;
    private ctx: CanvasRenderingContext2D;
    private config: GameConfig;
    
    private renderer: Renderer;
    private inputHandler: InputHandler;
    private board: Board;
    private animationManager: AnimationManager;
    private uiManager: UIManager;
    
    // 扩展模块
    private multiplayerManager: MultiplayerManager;
    private socialManager: SocialManager;
    private audioManager: AudioManager;
    
    // 认证模块
    private authManager: AuthManager;
    private loginModal: LoginModal;
    
    private state: GameState;
    private lastTime: number = 0;
    private animationFrameId: number = 0;

    constructor(canvas: HTMLCanvasElement, config: GameConfig) {
        this.canvas = canvas;
        this.canvas.width = config.width;
        this.canvas.height = config.height;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Failed to get canvas context');
        this.ctx = ctx;
        
        this.config = config;
        
        // 初始化认证管理器
        this.authManager = authManager;
        this.loginModal = new LoginModal(this.authManager);
        
        // 初始化游戏状态
        this.state = {
            currentScreen: ScreenType.MAIN_MENU,
            score: 0,
            moves: 30,
            timeLeft: 120,
            level: 1,
            combo: 0,
            isPlaying: false,
            coins: 1000,
            selectedGems: [],
            matchedGems: [],
            items: {
                hammer: 5,
                bomb: 3,
                shuffle: 3,
                time: 2,
                hint: 10
            }
        };
        
        // 初始化各模块
        this.board = new Board(config);
        this.animationManager = new AnimationManager();
        this.renderer = new Renderer(ctx, config);
        this.uiManager = new UIManager(ctx, config, this.state, this.authManager);
        this.inputHandler = new InputHandler(canvas, this);
        
        // 初始化扩展模块
        this.multiplayerManager = new MultiplayerManager();
        this.socialManager = new SocialManager();
        this.audioManager = new AudioManager();
    }

    init(): void {
        this.board.init();
        this.setupEventListeners();
        this.setupAuthListeners();
        this.setupMultiplayerListeners();
        this.setupSocialListeners();
        
        // 检查登录状态
        this.checkAuthStatus();
        
        this.gameLoop();
    }

    /**
     * 检查认证状态
     */
    private checkAuthStatus(): void {
        // 如果用户已登录，刷新用户信息
        if (this.authManager.checkLoginStatus()) {
            this.authManager.fetchUserInfo().then(user => {
                if (user) {
                    console.log('🎮 欢迎回来，', user.nickname);
                }
            });
        }
    }

    /**
     * 设置认证相关事件监听
     */
    private setupAuthListeners(): void {
        // 显示登录弹窗
        this.uiManager.on('showLogin', (mode: 'login' | 'register') => {
            this.loginModal.show(mode);
        });

        // 显示个人资料
        this.uiManager.on('showProfile', () => {
            this.showUserProfile();
        });

        // 监听登录成功
        this.authManager.on('auth:login', (data: { user: any }) => {
            console.log('✅ 登录成功:', data.user.nickname);
            this.audioManager.generateSound('win', 'win');
        });

        // 监听登出
        this.authManager.on('auth:logout', () => {
            console.log('👋 已登出');
            // 重置游戏状态
            this.state.coins = 1000;
            this.state.items = {
                hammer: 5,
                bomb: 3,
                shuffle: 3,
                time: 2,
                hint: 10
            };
        });

        // 监听认证状态变化
        this.authManager.on('auth:changed', (data: { isLoggedIn: boolean }) => {
            console.log('🔄 认证状态变化:', data.isLoggedIn ? '已登录' : '未登录');
        });
    }

    /**
     * 显示用户资料弹窗
     */
    private showUserProfile(): void {
        const user = this.authManager.getUser();
        if (!user) return;

        // 创建简单的资料弹窗
        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.7);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 10000;
        `;

        const panel = document.createElement('div');
        panel.style.cssText = `
            background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
            border-radius: 16px;
            padding: 32px;
            width: 90%;
            max-width: 350px;
            border: 1px solid rgba(102, 126, 234, 0.3);
            color: #fff;
            font-family: Arial, sans-serif;
        `;

        panel.innerHTML = `
            <div style="text-align: center; margin-bottom: 24px;">
                <div style="font-size: 48px; margin-bottom: 8px;">👤</div>
                <h2 style="margin: 0; color: #FFD700;">${user.nickname}</h2>
                <p style="margin: 8px 0 0 0; color: rgba(255,255,255,0.6); font-size: 14px;">${user.email}</p>
            </div>
            <div style="background: rgba(255,255,255,0.1); border-radius: 12px; padding: 16px; margin-bottom: 16px;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                    <span style="color: rgba(255,255,255,0.6);">地区</span>
                    <span>${user.region}</span>
                </div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                    <span style="color: rgba(255,255,255,0.6);">积分</span>
                    <span style="color: #FFD700;">💎 ${user.pointsBalance}</span>
                </div>
                <div style="display: flex; justify-content: space-between;">
                    <span style="color: rgba(255,255,255,0.6);">注册时间</span>
                    <span>${new Date(user.createdAt).toLocaleDateString()}</span>
                </div>
            </div>
            <button id="close-profile" style="width: 100%; padding: 12px; border: none; border-radius: 8px; background: #667eea; color: #fff; font-size: 16px; cursor: pointer;">关闭</button>
        `;

        overlay.appendChild(panel);
        document.body.appendChild(overlay);

        // 关闭按钮事件
        panel.querySelector('#close-profile')?.addEventListener('click', () => {
            overlay.remove();
        });

        // 点击遮罩关闭
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.remove();
            }
        });
    }

    private setupEventListeners(): void {
        // 用户交互时初始化音频
        this.canvas.addEventListener('click', () => {
            this.audioManager.init();
        }, { once: true });
        
        this.uiManager.on('screenChange', (screen: ScreenType) => {
            this.state.currentScreen = screen;
        });
        
        this.uiManager.on('startGame', (level: number) => {
            this.startGame(level);
        });
        
        this.uiManager.on('useItem', (itemType: string) => {
            this.useItem(itemType);
        });
        
        this.uiManager.on('shareGame', () => {
            this.shareGame();
        });
        
        this.uiManager.on('createRoom', () => {
            this.createMultiplayerRoom();
        });
        
        this.uiManager.on('quickMatch', () => {
            this.quickMatch();
        });
        
        this.uiManager.on('joinRoom', (roomId: string) => {
            this.joinRoom(roomId);
        });
    }

    private setupMultiplayerListeners(): void {
        this.multiplayerManager.on('roomCreated', (room: any) => {
            console.log('Room created:', room);
            this.audioManager.generateSound('match', 'select');
        });
        
        this.multiplayerManager.on('playerJoined', (player: any) => {
            console.log('Player joined:', player);
        });
        
        this.multiplayerManager.on('matchStart', (data: any) => {
            console.log('Match started:', data);
            this.state.currentScreen = ScreenType.GAME;
            this.startGame(1);
        });
        
        this.multiplayerManager.on('opponentScoreUpdate', (data: any) => {
            console.log('Opponent score:', data.score);
        });
        
        this.multiplayerManager.on('matchEnd', (data: any) => {
            console.log('Match ended:', data);
            this.endGame(data.winner?.id === 'local');
        });
    }

    private setupSocialListeners(): void {
        this.socialManager.on('shareSuccess', () => {
            console.log('Share successful');
            this.audioManager.generateSound('win', 'win');
        });
        
        this.socialManager.on('inviteSent', (data: any) => {
            console.log('Invite sent:', data);
        });
    }

    startGame(level: number): void {
        this.state.level = level;
        this.state.score = 0;
        this.state.moves = 30;
        this.state.timeLeft = 120;
        this.state.combo = 0;
        this.state.isPlaying = true;
        this.state.currentScreen = ScreenType.GAME;
        this.board.reset();
        
        this.audioManager.generateSound('match', 'select');
    }

    endGame(won: boolean): void {
        this.state.isPlaying = false;
        this.state.currentScreen = won ? ScreenType.VICTORY : ScreenType.GAME_OVER;
        
        if (won) {
            this.state.coins += Math.floor(this.state.score / 100);
            this.audioManager.generateSound('win', 'win');
            
            // 保存分数到排行榜（使用真实用户名）
            const user = this.authManager.getUser();
            const playerName = user ? user.nickname : '游客玩家';
            this.socialManager.saveScore(playerName, this.state.score);
        } else {
            this.audioManager.generateSound('fail', 'fail');
        }
    }

    useItem(itemType: string): void {
        if (this.state.items[itemType as keyof typeof this.state.items] > 0) {
            this.state.items[itemType as keyof typeof this.state.items]--;
            this.board.applyItem(itemType);
            this.audioManager.generateSound('match', 'select');
        }
    }

    shareGame(): void {
        this.socialManager.shareGame(this.state.score, this.state.level);
    }

    generateShareImage(): void {
        this.socialManager.generateShareImage(this.state.score, this.state.level);
    }

    // ========== 多人对战功能 ==========
    async connectMultiplayer(): Promise<void> {
        try {
            await this.multiplayerManager.connect();
            this.audioManager.generateSound('match', 'select');
        } catch (error) {
            console.error('Failed to connect to multiplayer server:', error);
        }
    }

    createMultiplayerRoom(): void {
        if (!this.multiplayerManager.isConnected()) {
            this.connectMultiplayer().then(() => {
                this.multiplayerManager.createRoom('我的房间');
            });
        } else {
            this.multiplayerManager.createRoom('我的房间');
        }
    }

    joinRoom(roomId: string): void {
        if (!this.multiplayerManager.isConnected()) {
            this.connectMultiplayer().then(() => {
                this.multiplayerManager.joinRoom(roomId);
            });
        } else {
            this.multiplayerManager.joinRoom(roomId);
        }
    }

    quickMatch(): void {
        if (!this.multiplayerManager.isConnected()) {
            this.connectMultiplayer().then(() => {
                this.multiplayerManager.quickMatch();
            });
        } else {
            this.multiplayerManager.quickMatch();
        }
    }

    leaveRoom(): void {
        this.multiplayerManager.leaveRoom();
    }

    // ========== 游戏核心逻辑 ==========
    onGemClick(x: number, y: number): void {
        if (!this.state.isPlaying) return;
        
        const gem = this.board.getGemAt(x, y);
        if (!gem) return;
        
        this.board.handleGemClick(gem);
        this.audioManager.generateSound('select', 'select');
        
        // 检查匹配
        const matches = this.board.findMatches();
        if (matches.length > 0) {
            this.processMatches(matches);
        }
    }

    onGemSwap(gem1: any, gem2: any): void {
        if (!this.state.isPlaying || this.state.moves <= 0) return;
        
        if (this.board.swapGems(gem1, gem2)) {
            this.state.moves--;
            this.audioManager.generateSound('select', 'select');
            
            // 同步到对手（多人模式）
            if (this.multiplayerManager.getState().matchStatus === 'playing') {
                this.multiplayerManager.syncBoardMove(
                    { row: gem1.row, col: gem1.col },
                    { row: gem2.row, col: gem2.col }
                );
            }
            
            const matches = this.board.findMatches();
            if (matches.length > 0) {
                this.processMatches(matches);
            } else {
                // 没有匹配，交换回来
                setTimeout(() => {
                    this.board.swapGems(gem1, gem2);
                }, 200);
            }
        }
    }

    private processMatches(matches: any[][]): void {
        let totalPoints = 0;
        
        matches.forEach(match => {
            const points = match.length * 10 * (this.state.combo + 1);
            totalPoints += points;
            
            // 添加消除动画
            match.forEach(gem => {
                this.animationManager.addExplosion(gem.x, gem.y, gem.color);
                this.board.removeGem(gem);
            });
        });
        
        this.state.score += totalPoints;
        this.state.combo++;
        
        // 音效
        if (this.state.combo > 2) {
            this.audioManager.generateSound('combo', 'combo');
        } else {
            this.audioManager.generateSound('match', 'match');
        }
        
        // 同步分数到对手
        if (this.multiplayerManager.getState().matchStatus === 'playing') {
            this.multiplayerManager.syncScore(this.state.score, this.state.combo);
        }
        
        // 消除后下落
        setTimeout(() => {
            this.board.applyGravity();
            this.board.fillEmpty();
            
            // 递归检查新匹配
            const newMatches = this.board.findMatches();
            if (newMatches.length > 0) {
                this.processMatches(newMatches);
            } else {
                this.state.combo = 0;
            }
        }, 300);
    }

    private gameLoop(): void {
        const now = performance.now();
        const deltaTime = now - this.lastTime;
        this.lastTime = now;
        
        this.update(deltaTime);
        this.render();
        
        this.animationFrameId = requestAnimationFrame(() => this.gameLoop());
    }

    private update(deltaTime: number): void {
        if (this.state.isPlaying) {
            this.state.timeLeft -= deltaTime / 1000;
            
            if (this.state.timeLeft <= 0 || this.state.moves <= 0) {
                this.endGame(this.state.score >= 1000);
            }
        }
        
        this.animationManager.update(deltaTime);
        this.uiManager.update(deltaTime);
    }

    private render(): void {
        // 清空画布
        this.ctx.fillStyle = '#1a1a2e';
        this.ctx.fillRect(0, 0, this.config.width, this.config.height);
        
        // 渲染当前屏幕
        switch (this.state.currentScreen) {
            case ScreenType.MAIN_MENU:
                this.uiManager.renderMainMenu();
                break;
            case ScreenType.LEVEL_SELECT:
                this.uiManager.renderLevelSelect();
                break;
            case ScreenType.GAME:
                this.renderer.renderBoard(this.board);
                this.uiManager.renderGameUI();
                this.renderer.renderAnimations(this.animationManager);
                
                // 多人模式：渲染对手信息
                if (this.multiplayerManager.getState().matchStatus === 'playing') {
                    this.renderOpponentInfo();
                }
                break;
            case ScreenType.SHOP:
                this.uiManager.renderShop();
                break;
            case ScreenType.LEADERBOARD:
                this.uiManager.renderLeaderboard();
                break;
            case ScreenType.MULTIPLAYER:
                this.uiManager.renderMultiplayer();
                break;
            case ScreenType.VICTORY:
            case ScreenType.GAME_OVER:
                this.uiManager.renderResult();
                break;
        }
    }

    private renderOpponentInfo(): void {
        const mpState = this.multiplayerManager.getState();
        
        // 对手信息面板
        this.ctx.fillStyle = 'rgba(0,0,0,0.5)';
        this.ctx.fillRect(10, 130, 150, 80);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 14px Arial';
        this.ctx.textAlign = 'left';
        this.ctx.fillText('对手', 20, 155);
        
        this.ctx.fillStyle = '#FFD700';
        this.ctx.font = 'bold 24px Arial';
        this.ctx.fillText(mpState.opponentScore.toLocaleString(), 20, 185);
    }

    getState(): GameState {
        return this.state;
    }

    getBoard(): Board {
        return this.board;
    }

    getMultiplayerManager(): MultiplayerManager {
        return this.multiplayerManager;
    }

    getSocialManager(): SocialManager {
        return this.socialManager;
    }

    getAudioManager(): AudioManager {
        return this.audioManager;
    }

    getAuthManager(): AuthManager {
        return this.authManager;
    }
}
