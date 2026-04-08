/**
 * 更新的社交功能管理器
 * Updated Social Manager
 * 
 * 功能:
 * - 好友列表API对接
 * - 分享功能
 * - 对战邀请
 * - 本地缓存 + API同步
 */

import { EventEmitter } from '../utils/EventEmitter';
import { UserAPI } from '../api/user';
import { cacheManager } from '../api/cache';
import { Friend } from '../api/types';

interface ShareData {
    title: string;
    description: string;
    imageUrl?: string;
    linkUrl: string;
}

interface InviteData {
    friendId: string;
    roomId: string;
    timestamp: number;
}

export class SocialManager extends EventEmitter {
    private friends: Friend[] = [];
    private shareHistory: ShareData[] = [];
    private inviteHistory: InviteData[] = [];
    private userId: string;
    private isApiAvailable: boolean = true;

    constructor(userId: string = '') {
        super();
        this.userId = userId;
        this.loadFromCache();
        
        // 如果有userId，从API加载好友
        if (userId) {
            this.loadFriendsFromApi();
        }
    }

    setUserId(userId: string): void {
        this.userId = userId;
        if (userId) {
            this.loadFriendsFromApi();
        }
    }

    // ==================== 数据加载 ====================

    private loadFromCache(): void {
        // 从本地存储加载
        const savedFriends = localStorage.getItem('match3_friends');
        if (savedFriends) {
            this.friends = JSON.parse(savedFriends);
        }

        const savedShares = localStorage.getItem('match3_share_history');
        if (savedShares) {
            this.shareHistory = JSON.parse(savedShares);
        }

        const savedInvites = localStorage.getItem('match3_invite_history');
        if (savedInvites) {
            this.inviteHistory = JSON.parse(savedInvites);
        }
    }

    private saveFriends(): void {
        localStorage.setItem('match3_friends', JSON.stringify(this.friends));
        // 同时更新缓存
        if (this.userId) {
            cacheManager.set(cacheManager.Keys.FRIENDS, this.friends, 3600000);
        }
    }

    private saveShareHistory(): void {
        localStorage.setItem('match3_share_history', JSON.stringify(
            this.shareHistory.slice(-20)
        ));
    }

    private saveInviteHistory(): void {
        localStorage.setItem('match3_invite_history', JSON.stringify(
            this.inviteHistory.slice(-50)
        ));
    }

    // ==================== API对接 ====================

    /**
     * 从API加载好友列表
     */
    async loadFriendsFromApi(): Promise<void> {
        if (!this.userId || !this.isApiAvailable) return;

        try {
            const friends = await UserAPI.getFriends(this.userId);
            this.friends = friends;
            this.saveFriends();
            this.emit('friendsLoaded', this.friends);
        } catch (error) {
            console.warn('Failed to load friends from API, using cache:', error);
            // 使用缓存
            const cached = cacheManager.get<Friend[]>('friends');
            if (cached) {
                this.friends = cached;
            }
        }
    }

    /**
     * 搜索用户
     */
    async searchUsers(query: string): Promise<Array<{ userId: string; username: string; avatar: string }>> {
        if (!this.isApiAvailable) {
            // 本地搜索
            return this.friends
                .filter(f => f.username.toLowerCase().includes(query.toLowerCase()))
                .map(f => ({
                    userId: f.userId,
                    username: f.username,
                    avatar: f.avatar,
                }));
        }

        try {
            return await UserAPI.searchUsers(query);
        } catch (error) {
            console.warn('Search API failed, using local search:', error);
            return this.friends
                .filter(f => f.username.toLowerCase().includes(query.toLowerCase()))
                .map(f => ({
                    userId: f.userId,
                    username: f.username,
                    avatar: f.avatar,
                }));
        }
    }

    // ==================== 好友系统 ====================

    /**
     * 添加好友
     */
    async addFriend(friendId: string, name?: string, avatar?: string): Promise<boolean> {
        // 检查是否已是好友
        if (this.friends.find(f => f.userId === friendId)) {
            return false;
        }

        // 本地添加
        this.friends.push({
            userId: friendId,
            username: name || friendId,
            avatar: avatar || '',
            status: 'offline',
        });
        this.saveFriends();

        // API同步
        if (this.userId && this.isApiAvailable) {
            try {
                await UserAPI.addFriend(this.userId, friendId);
            } catch (error) {
                // API失败但本地已添加，标记待同步
                cacheManager.queueAction('addFriend', `/api/user/${this.userId}/friends`, { friendId });
            }
        }

        this.emit('friendAdded', { userId: friendId, username: name });
        return true;
    }

    /**
     * 移除好友
     */
    async removeFriend(friendId: string): Promise<void> {
        this.friends = this.friends.filter(f => f.userId !== friendId);
        this.saveFriends();

        // API同步
        if (this.userId && this.isApiAvailable) {
            try {
                await UserAPI.removeFriend(this.userId, friendId);
            } catch (error) {
                cacheManager.queueAction('removeFriend', `/api/user/${this.userId}/friends/${friendId}`, {});
            }
        }

        this.emit('friendRemoved', friendId);
    }

    /**
     * 更新好友状态
     */
    updateFriendStatus(friendId: string, status: Friend['status']): void {
        const friend = this.friends.find(f => f.userId === friendId);
        if (friend) {
            friend.status = status;
            if (status === 'offline') {
                friend.lastSeen = new Date();
            }
            this.saveFriends();
            this.emit('friendStatusChanged', { userId: friendId, status });
        }
    }

    /**
     * 批量更新好友状态
     */
    updateFriendsStatuses(statuses: Array<{ userId: string; status: Friend['status'] }>): void {
        for (const { userId, status } of statuses) {
            const friend = this.friends.find(f => f.userId === userId);
            if (friend) {
                friend.status = status;
                if (status === 'offline') {
                    friend.lastSeen = new Date();
                }
            }
        }
        this.saveFriends();
        this.emit('friendsStatusesUpdated', statuses);
    }

    /**
     * 获取好友列表
     */
    getFriends(): Friend[] {
        return [...this.friends];
    }

    /**
     * 获取在线好友
     */
    getOnlineFriends(): Friend[] {
        return this.friends.filter(f => f.status === 'online' || f.status === 'playing');
    }

    /**
     * 获取可邀请对战的好友 (在线且不在游戏中)
     */
    getInviteableFriends(): Friend[] {
        return this.friends.filter(f => f.status === 'online');
    }

    /**
     * 获取好友信息
     */
    getFriend(friendId: string): Friend | null {
        return this.friends.find(f => f.userId === friendId) || null;
    }

    // ==================== 分享功能 ====================

    /**
     * 生成分享图片
     */
    async generateShareImage(score: number, level: number): Promise<string> {
        const canvas = document.createElement('canvas');
        canvas.width = 600;
        canvas.height = 800;
        const ctx = canvas.getContext('2d')!;

        // 背景
        const gradient = ctx.createLinearGradient(0, 0, 0, 800);
        gradient.addColorStop(0, '#667eea');
        gradient.addColorStop(1, '#764ba2');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 600, 800);

        // 标题
        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('消消乐', 300, 100);

        // 成绩框
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        this.roundRect(ctx, 100, 200, 400, 300, 20);
        ctx.fill();

        // 分数
        ctx.fillStyle = '#fff';
        ctx.font = '24px Arial';
        ctx.fillText('我在消消乐获得了', 300, 280);

        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 72px Arial';
        ctx.fillText(score.toLocaleString(), 300, 380);

        ctx.fillStyle = '#fff';
        ctx.font = '24px Arial';
        ctx.fillText(`关卡 ${level}`, 300, 440);

        // 二维码区域
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillRect(200, 550, 200, 200);
        ctx.fillStyle = '#333';
        ctx.font = '16px Arial';
        ctx.fillText('扫码挑战', 300, 600);

        // 底部文字
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.font = '20px Arial';
        ctx.fillText('你能超过我吗？', 300, 780);

        return canvas.toDataURL('image/png');
    }

    private roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    /**
     * 分享游戏
     */
    async shareGame(score: number, level: number): Promise<void> {
        const shareData: ShareData = {
            title: '消消乐',
            description: `我在消消乐第${level}关获得了${score}分！你能超过我吗？`,
            linkUrl: window.location.href,
        };

        // 使用 Web Share API
        if (navigator.share) {
            try {
                await navigator.share({
                    title: shareData.title,
                    text: shareData.description,
                    url: shareData.linkUrl,
                });
                this.recordShare(shareData);
                this.emit('shareSuccess', shareData);
            } catch (error) {
                if ((error as Error).name !== 'AbortError') {
                    this.emit('shareError', error);
                } else {
                    this.emit('shareCancelled');
                }
            }
        } else {
            // 生成分享图
            const imageUrl = await this.generateShareImage(score, level);
            this.showShareModal(imageUrl, shareData);
        }
    }

    /**
     * 显示分享弹窗
     */
    private showShareModal(imageUrl: string, shareData: ShareData): void {
        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.8);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 10000;
        `;

        const content = document.createElement('div');
        content.style.cssText = `
            background: #2a2a4e;
            padding: 20px;
            border-radius: 16px;
            text-align: center;
            max-width: 90%;
            max-height: 90%;
            overflow: auto;
        `;

        const img = document.createElement('img');
        img.src = imageUrl;
        img.style.cssText = 'max-width: 100%; border-radius: 8px; margin-bottom: 16px;';

        const text = document.createElement('p');
        text.textContent = shareData.description;
        text.style.cssText = 'color: #fff; margin-bottom: 16px;';

        const copyBtn = document.createElement('button');
        copyBtn.textContent = '复制分享文案';
        copyBtn.style.cssText = `
            background: #667eea;
            color: #fff;
            border: none;
            padding: 12px 24px;
            border-radius: 8px;
            font-size: 16px;
            cursor: pointer;
            margin-right: 10px;
        `;
        copyBtn.onclick = () => {
            navigator.clipboard.writeText(`${shareData.description} ${shareData.linkUrl}`);
            copyBtn.textContent = '已复制!';
            setTimeout(() => copyBtn.textContent = '复制分享文案', 2000);
        };

        const downloadBtn = document.createElement('button');
        downloadBtn.textContent = '下载图片';
        downloadBtn.style.cssText = `
            background: #48bb78;
            color: #fff;
            border: none;
            padding: 12px 24px;
            border-radius: 8px;
            font-size: 16px;
            cursor: pointer;
            margin-right: 10px;
        `;
        downloadBtn.onclick = () => {
            const link = document.createElement('a');
            link.download = `match3_share_${Date.now()}.png`;
            link.href = imageUrl;
            link.click();
        };

        const closeBtn = document.createElement('button');
        closeBtn.textContent = '关闭';
        closeBtn.style.cssText = `
            background: rgba(255,255,255,0.2);
            color: #fff;
            border: none;
            padding: 12px 24px;
            border-radius: 8px;
            font-size: 16px;
            cursor: pointer;
        `;
        closeBtn.onclick = () => document.body.removeChild(modal);

        content.appendChild(img);
        content.appendChild(text);
        content.appendChild(copyBtn);
        content.appendChild(downloadBtn);
        content.appendChild(closeBtn);
        modal.appendChild(content);
        document.body.appendChild(modal);

        this.recordShare(shareData);
    }

    private recordShare(data: ShareData): void {
        this.shareHistory.push(data);
        this.saveShareHistory();
        this.emit('shareRecorded', data);
    }

    // ==================== 邀请功能 ====================

    /**
     * 发送对战邀请
     */
    sendInvite(friendId: string, roomId: string): void {
        const inviteData: InviteData = {
            friendId,
            roomId,
            timestamp: Date.now(),
        };

        // 发送到服务器 (通过WebSocket或API)
        // 这里假设通过某种方式发送
        console.log('Sending invite:', inviteData);

        this.inviteHistory.push(inviteData);
        this.saveInviteHistory();
        this.emit('inviteSent', inviteData);
    }

    /**
     * 接受邀请
     */
    acceptInvite(inviteId: string): void {
        // 解析邀请信息并处理
        this.emit('inviteAccepted', { inviteId });
    }

    /**
     * 拒绝邀请
     */
    declineInvite(inviteId: string): void {
        this.emit('inviteDeclined', { inviteId });
    }

    /**
     * 获取待处理邀请
     */
    getPendingInvites(): InviteData[] {
        const oneHourAgo = Date.now() - 3600000;
        return this.inviteHistory.filter(i => i.timestamp > oneHourAgo);
    }

    // ==================== 排行榜相关 (本地缓存) ====================

    /**
     * 获取本地排行榜
     */
    getLocalLeaderboard(): Array<{ rank: number; name: string; score: number }> {
        const saved = localStorage.getItem('match3_leaderboard');
        if (saved) {
            return JSON.parse(saved);
        }
        return [
            { rank: 1, name: '玩家A', score: 99999 },
            { rank: 2, name: '玩家B', score: 88888 },
            { rank: 3, name: '玩家C', score: 77777 },
        ];
    }

    /**
     * 保存分数到本地排行榜
     */
    saveScore(name: string, score: number): void {
        let leaderboard = this.getLocalLeaderboard();
        leaderboard.push({ rank: 0, name, score });
        leaderboard.sort((a, b) => b.score - a.score);
        leaderboard = leaderboard.slice(0, 100);

        // 更新排名
        leaderboard.forEach((entry, index) => {
            entry.rank = index + 1;
        });

        localStorage.setItem('match3_leaderboard', JSON.stringify(leaderboard));
    }

    // ==================== 清理 ====================

    clearHistory(): void {
        this.shareHistory = [];
        this.inviteHistory = [];
        localStorage.removeItem('match3_share_history');
        localStorage.removeItem('match3_invite_history');
    }
}

export default SocialManager;
