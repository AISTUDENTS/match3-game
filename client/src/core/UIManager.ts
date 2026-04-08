/**
 * UI管理器 - 处理所有界面渲染
 */

import { GameState, GameConfig, ScreenType } from '../types';
import { EventEmitter } from '../utils/EventEmitter';
import { AuthManager, UserInfo } from './AuthManager';

export class UIManager extends EventEmitter {
    private ctx: CanvasRenderingContext2D;
    private config: GameConfig;
    private state: GameState;
    private authManager: AuthManager;
    
    // 按钮区域缓存
    private buttonRects: Map<string, any> = new Map();
    private tabButtons: Map<string, any> = new Map();
    private currentLeaderboardTab: string = 'level';

    constructor(ctx: CanvasRenderingContext2D, config: GameConfig, state: GameState, authManager: AuthManager) {
        super();
        this.ctx = ctx;
        this.config = config;
        this.state = state;
        this.authManager = authManager;
        
        this.setupEventListeners();
    }

    private setupEventListeners(): void {
        window.addEventListener('menuAction', (e: Event) => {
            const action = (e as CustomEvent).detail;
            this.handleMenuAction(action);
        });

        // 监听认证状态变化
        this.authManager.on('auth:login', () => {
            this.emit('auth:changed', { isLoggedIn: true });
        });

        this.authManager.on('auth:logout', () => {
            this.emit('auth:changed', { isLoggedIn: false });
        });
    }

    private handleMenuAction(action: string): void {
        switch (action) {
            case 'start':
                this.emit('startGame', 1);
                break;
            case 'levels':
                this.state.currentScreen = ScreenType.LEVEL_SELECT;
                break;
            case 'multiplayer':
                this.state.currentScreen = ScreenType.MULTIPLAYER;
                break;
            case 'shop':
                this.state.currentScreen = ScreenType.SHOP;
                break;
            case 'leaderboard':
                this.state.currentScreen = ScreenType.LEADERBOARD;
                break;
            case 'back':
                this.state.currentScreen = ScreenType.MAIN_MENU;
                break;
            case 'login':
                this.emit('showLogin', 'login');
                break;
            case 'register':
                this.emit('showLogin', 'register');
                break;
            case 'logout':
                this.authManager.logout();
                break;
            case 'profile':
                this.emit('showProfile');
                break;
        }
    }

    // ========== 主菜单 ==========
    renderMainMenu(): void {
        this.buttonRects.clear();
        
        // 背景渐变
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.config.height);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(0.5, '#16213e');
        gradient.addColorStop(1, '#0f3460');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.config.width, this.config.height);
        
        // 用户信息区域（右上角）
        this.renderUserInfoArea();
        
        // 标题
        this.renderTitle('消消乐', 120, '#FFD700');
        this.renderSubtitle('Match3 Adventure', 180, '#aaa');
        
        // 菜单按钮
        const buttons = [
            { text: '▶ 开始游戏', y: 450, action: 'start' },
            { text: '📋 选择关卡', y: 540, action: 'levels' },
            { text: '⚔️ 对战模式', y: 630, action: 'multiplayer' },
            { text: '🛒 商店', y: 720, action: 'shop' },
            { text: '🏆 排行榜', y: 810, action: 'leaderboard' }
        ];
        
        buttons.forEach(btn => {
            this.renderButton(btn.text, 200, btn.y, 400, 70, btn.action);
        });
        
        // 底部信息
        this.ctx.fillStyle = 'rgba(255,255,255,0.3)';
        this.ctx.font = '16px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('💰 ' + this.state.coins, this.config.width / 2, 950);
    }

    /**
     * 渲染右上角用户信息区域
     */
    private renderUserInfoArea(): void {
        const isLoggedIn = this.authManager.checkLoginStatus();
        const user = this.authManager.getUser();
        
        const areaX = this.config.width - 220;
        const areaY = 20;
        const areaW = 200;
        const areaH = isLoggedIn ? 80 : 50;
        
        // 背景
        this.ctx.fillStyle = 'rgba(255,255,255,0.1)';
        this.roundRect(areaX, areaY, areaW, areaH, 10);
        this.ctx.fill();
        
        if (isLoggedIn && user) {
            // 已登录状态 - 显示用户昵称和积分
            this.ctx.fillStyle = '#FFD700';
            this.ctx.font = 'bold 16px Arial';
            this.ctx.textAlign = 'left';
            this.ctx.fillText(`👤 ${user.nickname}`, areaX + 12, areaY + 25);
            
            this.ctx.fillStyle = 'rgba(255,255,255,0.8)';
            this.ctx.font = '14px Arial';
            this.ctx.fillText(`💎 ${user.pointsBalance}`, areaX + 12, areaY + 48);
            
            // 登出按钮
            this.ctx.fillStyle = 'rgba(255,107,107,0.8)';
            this.ctx.font = '12px Arial';
            this.ctx.textAlign = 'right';
            this.ctx.fillText('退出', areaX + areaW - 12, areaY + 65);
            
            // 保存按钮区域
            this.buttonRects.set('logout', { 
                x: areaX + areaW - 50, 
                y: areaY + 52, 
                w: 40, 
                h: 20 
            });
            
            // 点击整个区域可以查看个人资料
            this.buttonRects.set('profile', { 
                x: areaX, 
                y: areaY, 
                w: areaW - 50, 
                h: areaH 
            });
        } else {
            // 未登录状态 - 显示登录/注册按钮
            this.ctx.fillStyle = '#667eea';
            this.roundRect(areaX + 10, areaY + 10, 85, 30, 6);
            this.ctx.fill();
            
            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 14px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText('登录', areaX + 52, areaY + 25);
            
            this.ctx.fillStyle = 'rgba(255,255,255,0.2)';
            this.roundRect(areaX + 105, areaY + 10, 85, 30, 6);
            this.ctx.fill();
            
            this.ctx.fillStyle = '#fff';
            this.ctx.fillText('注册', areaX + 147, areaY + 25);
            
            // 保存按钮区域
            this.buttonRects.set('login', { 
                x: areaX + 10, 
                y: areaY + 10, 
                w: 85, 
                h: 30 
            });
            this.buttonRects.set('register', { 
                x: areaX + 105, 
                y: areaY + 10, 
                w: 85, 
                h: 30 
            });
        }
    }

    private renderTitle(text: string, y: number, color: string): void {
        this.ctx.fillStyle = color;
        this.ctx.font = 'bold 72px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = 'rgba(0,0,0,0.5)';
        this.ctx.shadowBlur = 10;
        this.ctx.shadowOffsetY = 5;
        this.ctx.fillText(text, this.config.width / 2, y);
        this.ctx.shadowBlur = 0;
        this.ctx.shadowOffsetY = 0;
    }

    private renderSubtitle(text: string, y: number, color: string): void {
        this.ctx.fillStyle = color;
        this.ctx.font = '24px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(text, this.config.width / 2, y);
    }

    private renderButton(text: string, x: number, y: number, w: number, h: number, action: string): void {
        // 按钮背景
        const gradient = this.ctx.createLinearGradient(x, y, x, y + h);
        gradient.addColorStop(0, '#667eea');
        gradient.addColorStop(1, '#764ba2');
        
        this.ctx.fillStyle = gradient;
        this.roundRect(x, y, w, h, 15);
        this.ctx.fill();
        
        // 按钮边框
        this.ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        this.ctx.lineWidth = 2;
        this.roundRect(x, y, w, h, 15);
        this.ctx.stroke();
        
        // 按钮文字
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 24px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(text, x + w / 2, y + h / 2);
        
        // 保存按钮区域
        this.buttonRects.set(action, { x, y, w, h });
    }

    // ========== 游戏UI ==========
    renderGameUI(): void {
        // 顶部信息栏
        this.renderTopBar();
        
        // 道具栏
        this.renderItemBar();
        
        // Combo显示
        if (this.state.combo > 1) {
            this.renderCombo();
        }
    }

    private renderTopBar(): void {
        // 背景
        this.ctx.fillStyle = 'rgba(0,0,0,0.3)';
        this.ctx.fillRect(0, 0, this.config.width, 120);
        
        // 返回按钮
        this.renderBackButton();
        
        // 分数
        this.renderInfoBox('分数', this.state.score.toString(), 120, 30, 140, 70);
        
        // 步数
        this.renderInfoBox('步数', this.state.moves.toString(), 280, 30, 100, 70);
        
        // 时间
        const minutes = Math.floor(this.state.timeLeft / 60);
        const seconds = Math.floor(this.state.timeLeft % 60);
        const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        this.renderInfoBox('时间', timeStr, 400, 30, 120, 70);
        
        // 关卡
        this.renderInfoBox('关卡', `Lv.${this.state.level}`, 540, 30, 100, 70);
        
        // 分享按钮
        this.renderIconButton('📤', 680, 30, 60, 60, 'share');
    }

    private renderInfoBox(label: string, value: string, x: number, y: number, w: number, h: number): void {
        // 背景
        this.ctx.fillStyle = 'rgba(255,255,255,0.1)';
        this.roundRect(x, y, w, h, 10);
        this.ctx.fill();
        
        // 标签
        this.ctx.fillStyle = 'rgba(255,255,255,0.6)';
        this.ctx.font = '14px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(label, x + w / 2, y + 25);
        
        // 值
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 20px Arial';
        this.ctx.fillText(value, x + w / 2, y + 55);
    }

    private renderBackButton(): void {
        this.ctx.fillStyle = 'rgba(255,255,255,0.2)';
        this.roundRect(20, 30, 80, 60, 10);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 20px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('←', 60, 60);
    }

    private renderIconButton(icon: string, x: number, y: number, w: number, h: number, action: string): void {
        this.ctx.fillStyle = 'rgba(255,255,255,0.2)';
        this.roundRect(x, y, w, h, 10);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '24px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(icon, x + w / 2, y + h / 2);
        
        this.buttonRects.set(action, { x, y, w, h });
    }

    private renderItemBar(): void {
        const itemY = 920;
        
        // 背景
        this.ctx.fillStyle = 'rgba(0,0,0,0.3)';
        this.ctx.fillRect(0, itemY, this.config.width, 120);
        
        // 道具
        const items = [
            { icon: '🔨', name: '锤子', key: 'hammer' },
            { icon: '💣', name: '炸弹', key: 'bomb' },
            { icon: '🔄', name: '重置', key: 'shuffle' },
            { icon: '⏰', name: '时间', key: 'time' },
            { icon: '💡', name: '提示', key: 'hint' }
        ];
        
        items.forEach((item, index) => {
            const x = 50 + index * 150;
            this.renderItemSlot(x, itemY + 20, item.icon, item.name, 
                this.state.items[item.key as keyof typeof this.state.items]);
        });
    }

    private renderItemSlot(x: number, y: number, icon: string, name: string, count: number): void {
        const size = 70;
        
        // 道具背景
        const gradient = this.ctx.createRadialGradient(x + size/2, y + size/2, 0, x + size/2, y + size/2, size/2);
        gradient.addColorStop(0, 'rgba(255,255,255,0.2)');
        gradient.addColorStop(1, 'rgba(255,255,255,0.05)');
        this.ctx.fillStyle = gradient;
        this.roundRect(x, y, size, size, 12);
        this.ctx.fill();
        
        // 图标
        this.ctx.font = '32px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(icon, x + size / 2, y + size / 2 - 5);
        
        // 数量
        this.ctx.fillStyle = '#FFD700';
        this.ctx.font = 'bold 14px Arial';
        this.ctx.fillText(`${count}`, x + size / 2, y + size + 15);
    }

    private renderCombo(): void {
        const x = this.config.width / 2;
        const y = 300;
        
        const gradient = this.ctx.createRadialGradient(x, y, 0, x, y, 150);
        gradient.addColorStop(0, `rgba(255, 215, 0, ${0.3 + Math.sin(Date.now() / 100) * 0.1})`);
        gradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
        
        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(x, y, 150, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#FFD700';
        this.ctx.font = 'bold 48px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 3;
        this.ctx.strokeText(`${this.state.combo} COMBO!`, x, y);
        this.ctx.fillText(`${this.state.combo} COMBO!`, x, y);
    }

    // ========== 关卡选择 ==========
    renderLevelSelect(): void {
        this.renderHeader('选择关卡');
        this.renderBackButton();
        
        // 关卡网格
        const levels = 20;
        const cols = 4;
        const startY = 180;
        
        for (let i = 0; i < levels; i++) {
            const row = Math.floor(i / cols);
            const col = i % cols;
            const x = 80 + col * 180;
            const y = startY + row * 140;
            
            this.renderLevelCard(i + 1, x, y, i < 5); // 前5关已解锁
        }
    }

    private renderLevelCard(level: number, x: number, y: number, unlocked: boolean): void {
        const size = 120;
        
        // 背景
        const gradient = this.ctx.createLinearGradient(x, y, x, y + size);
        if (unlocked) {
            gradient.addColorStop(0, '#667eea');
            gradient.addColorStop(1, '#764ba2');
        } else {
            gradient.addColorStop(0, '#333');
            gradient.addColorStop(1, '#444');
        }
        
        this.ctx.fillStyle = gradient;
        this.roundRect(x, y, size, size, 15);
        this.ctx.fill();
        
        // 关卡数字
        this.ctx.fillStyle = unlocked ? '#fff' : '#666';
        this.ctx.font = 'bold 36px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(level.toString(), x + size / 2, y + size / 2);
        
        // 星级
        if (unlocked) {
            this.ctx.fillStyle = '#FFD700';
            this.ctx.font = '16px Arial';
            this.ctx.fillText('★★★', x + size / 2, y + size - 20);
        } else {
            this.ctx.fillStyle = '#666';
            this.ctx.font = '24px Arial';
            this.ctx.fillText('🔒', x + size / 2, y + size / 2);
        }
    }

    // ========== 商店 ==========
    renderShop(): void {
        this.renderHeader('商店');
        this.renderBackButton();
        
        // 金币显示
        this.ctx.fillStyle = '#FFD700';
        this.ctx.font = 'bold 32px Arial';
        this.ctx.textAlign = 'right';
        this.ctx.fillText(`💰 ${this.state.coins}`, this.config.width - 50, 60);
        
        // 充值按钮
        this.renderButton('💎 充值', 580, 30, 150, 50, 'recharge');
        
        // 商品列表
        const products = [
            { icon: '🔨', name: '锤子 x5', desc: '消除单个宝石', price: 100 },
            { icon: '💣', name: '炸弹 x3', desc: '消除3x3区域', price: 200 },
            { icon: '🔄', name: '重置 x3', desc: '重新排列棋盘', price: 150 },
            { icon: '⏰', name: '时间 x2', desc: '增加30秒', price: 100 },
            { icon: '💡', name: '提示 x10', desc: '显示可行移动', price: 50 },
            { icon: '🎁', name: '礼包', desc: '所有道具各5个', price: 500 }
        ];
        
        products.forEach((product, index) => {
            this.renderProductCard(product, 50, 150 + index * 140);
        });
    }

    private renderProductCard(product: any, x: number, y: number): void {
        const w = 700;
        const h = 120;
        
        // 背景
        this.ctx.fillStyle = 'rgba(255,255,255,0.1)';
        this.roundRect(x, y, w, h, 15);
        this.ctx.fill();
        
        // 图标
        this.ctx.font = '48px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(product.icon, x + 60, y + 70);
        
        // 名称
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 24px Arial';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(product.name, x + 120, y + 50);
        
        // 描述
        this.ctx.fillStyle = 'rgba(255,255,255,0.6)';
        this.ctx.font = '16px Arial';
        this.ctx.fillText(product.desc, x + 120, y + 80);
        
        // 购买按钮
        this.renderPriceButton(product.price, x + 550, y + 35, 120, 50);
    }

    private renderPriceButton(price: number, x: number, y: number, w: number, h: number): void {
        // 按钮背景
        this.ctx.fillStyle = '#FFD700';
        this.roundRect(x, y, w, h, 10);
        this.ctx.fill();
        
        // 价格
        this.ctx.fillStyle = '#000';
        this.ctx.font = 'bold 20px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(`💰 ${price}`, x + w / 2, y + h / 2);
    }

    // ========== 排行榜 ==========
    renderLeaderboard(): void {
        this.renderHeader('排行榜');
        this.renderBackButton();
        
        // 标签页
        const tabs = ['关卡', '总榜', '地区'];
        tabs.forEach((tab, index) => {
            const x = 100 + index * 220;
            this.renderTab(tab, x, 130, 180, 50, tab.toLowerCase());
        });
        
        // 排行榜数据
        const leaderboardData = [
            { rank: 1, name: '玩家A', score: 99999, avatar: '👑' },
            { rank: 2, name: '玩家B', score: 88888, avatar: '🥈' },
            { rank: 3, name: '玩家C', score: 77777, avatar: '🥉' },
            { rank: 4, name: '玩家D', score: 66666, avatar: '4' },
            { rank: 5, name: '玩家E', score: 55555, avatar: '5' },
            { rank: 6, name: '你', score: this.state.score, avatar: '😊', isMe: true }
        ];
        
        leaderboardData.forEach((player, index) => {
            this.renderLeaderboardRow(player, 50, 220 + index * 90);
        });
    }

    private renderTab(text: string, x: number, y: number, w: number, h: number, id: string): void {
        const isActive = this.currentLeaderboardTab === id;
        
        this.ctx.fillStyle = isActive ? '#667eea' : 'rgba(255,255,255,0.1)';
        this.roundRect(x, y, w, h, 10);
        this.ctx.fill();
        
        this.ctx.fillStyle = isActive ? '#fff' : 'rgba(255,255,255,0.6)';
        this.ctx.font = 'bold 18px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(text, x + w / 2, y + h / 2);
        
        this.tabButtons.set(id, { x, y, w, h });
    }

    private renderLeaderboardRow(player: any, x: number, y: number): void {
        const w = 700;
        const h = 80;
        
        // 背景
        this.ctx.fillStyle = player.isMe ? 'rgba(102, 126, 234, 0.3)' : 'rgba(255,255,255,0.05)';
        this.roundRect(x, y, w, h, 10);
        this.ctx.fill();
        
        // 排名
        this.ctx.fillStyle = player.rank <= 3 ? '#FFD700' : '#fff';
        this.ctx.font = 'bold 28px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(player.rank.toString(), x + 50, y + 50);
        
        // 头像
        this.ctx.font = '32px Arial';
        this.ctx.fillText(player.avatar, x + 120, y + 50);
        
        // 名字
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 20px Arial';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(player.name, x + 180, y + 50);
        
        // 分数
        this.ctx.fillStyle = '#FFD700';
        this.ctx.textAlign = 'right';
        this.ctx.fillText(player.score.toLocaleString(), x + w - 30, y + 50);
    }

    // ========== 对战模式 ==========
    renderMultiplayer(): void {
        this.renderHeader('对战模式');
        this.renderBackButton();
        
        // 创建房间按钮
        this.renderButton('🏠 创建房间', 200, 150, 400, 70, 'createRoom');
        
        // 快速匹配按钮
        this.renderButton('⚡ 快速匹配', 200, 250, 400, 70, 'quickMatch');
        
        // 房间列表标题
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 24px Arial';
        this.ctx.textAlign = 'left';
        this.ctx.fillText('在线房间', 50, 380);
        
        // 房间列表
        const rooms = [
            { id: 'R001', name: '新手房间', players: '1/2', status: 'waiting' },
            { id: 'R002', name: '高手对决', players: '2/2', status: 'playing' },
            { id: 'R003', name: '来战!', players: '1/2', status: 'waiting' },
            { id: 'R004', name: '休闲娱乐', players: '1/2', status: 'waiting' }
        ];
        
        rooms.forEach((room, index) => {
            this.renderRoomCard(room, 50, 420 + index * 110);
        });
    }

    private renderRoomCard(room: any, x: number, y: number): void {
        const w = 700;
        const h = 90;
        
        // 背景
        this.ctx.fillStyle = 'rgba(255,255,255,0.1)';
        this.roundRect(x, y, w, h, 12);
        this.ctx.fill();
        
        // 房间ID
        this.ctx.fillStyle = 'rgba(255,255,255,0.5)';
        this.ctx.font = '14px Arial';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(room.id, x + 20, y + 30);
        
        // 房间名
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 20px Arial';
        this.ctx.fillText(room.name, x + 20, y + 60);
        
        // 人数
        this.ctx.fillStyle = room.players === '2/2' ? '#FF6B6B' : '#4ECDC4';
        this.ctx.font = '16px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(room.players, x + 550, y + 55);
        
        // 加入按钮
        if (room.status === 'waiting' && room.players !== '2/2') {
            this.renderMiniButton('加入', x + 620, y + 25, 70, 40);
        }
    }

    private renderMiniButton(text: string, x: number, y: number, w: number, h: number): void {
        this.ctx.fillStyle = '#667eea';
        this.roundRect(x, y, w, h, 8);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 14px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(text, x + w / 2, y + h / 2);
    }

    // ========== 结算界面 ==========
    renderResult(): void {
        const isVictory = this.state.currentScreen === ScreenType.VICTORY;
        
        // 背景遮罩
        this.ctx.fillStyle = 'rgba(0,0,0,0.8)';
        this.ctx.fillRect(0, 0, this.config.width, this.config.height);
        
        // 结果面板
        const panelX = 100;
        const panelY = 200;
        const panelW = 600;
        const panelH = 600;
        
        // 面板背景
        const gradient = this.ctx.createLinearGradient(panelX, panelY, panelX, panelY + panelH);
        gradient.addColorStop(0, '#2a2a4e');
        gradient.addColorStop(1, '#1a1a2e');
        this.ctx.fillStyle = gradient;
        this.roundRect(panelX, panelY, panelW, panelH, 20);
        this.ctx.fill();
        
        // 边框
        this.ctx.strokeStyle = isVictory ? '#FFD700' : '#666';
        this.ctx.lineWidth = 3;
        this.roundRect(panelX, panelY, panelW, panelH, 20);
        this.ctx.stroke();
        
        // 标题
        this.ctx.fillStyle = isVictory ? '#FFD700' : '#999';
        this.ctx.font = 'bold 48px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(isVictory ? '🎉 恭喜过关!' : '💔 游戏结束', 
            panelX + panelW / 2, panelY + 80);
        
        // 分数
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '24px Arial';
        this.ctx.fillText('最终得分', panelX + panelW / 2, panelY + 160);
        
        this.ctx.fillStyle = '#FFD700';
        this.ctx.font = 'bold 64px Arial';
        this.ctx.fillText(this.state.score.toLocaleString(), panelX + panelW / 2, panelY + 240);
        
        // 获得奖励
        if (isVictory) {
            const coins = Math.floor(this.state.score / 100);
            this.ctx.fillStyle = '#4ECDC4';
            this.ctx.font = '24px Arial';
            this.ctx.fillText(`获得 💰 ${coins} 金币`, panelX + panelW / 2, panelY + 320);
        }
        
        // 按钮
        this.renderButton('🔄 再来一局', panelX + 100, panelY + 400, 400, 70, 'restart');
        this.renderButton('🏠 返回主菜单', panelX + 100, panelY + 490, 400, 70, 'back');
    }

    // ========== 辅助方法 ==========
    private renderHeader(title: string): void {
        this.ctx.fillStyle = 'rgba(0,0,0,0.3)';
        this.ctx.fillRect(0, 0, this.config.width, 120);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 32px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(title, this.config.width / 2, 70);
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

    update(deltaTime: number): void {
        // UI动画更新
    }
}
