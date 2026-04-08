/**
 * 离线缓存管理
 * Offline Cache Manager
 * 
 * 功能:
 * - 本地数据缓存
 * - 离线操作队列
 * - 同步管理
 */

import { EventEmitter } from '../utils/EventEmitter';
import { NetworkState } from './types';

// 缓存键前缀
const CACHE_PREFIX = 'match3_cache_';
const QUEUE_KEY = 'match3_offline_queue';

// 缓存项
interface CacheItem<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

// 离线操作
interface OfflineAction {
  id: string;
  type: string;
  endpoint: string;
  data: any;
  timestamp: number;
  retryCount: number;
}

export class CacheManager extends EventEmitter {
  private static instance: CacheManager;
  private networkState: NetworkState;

  private constructor() {
    super();
    this.networkState = {
      isOnline: navigator.onLine,
      isConnecting: false,
      lastSyncTime: 0,
      pendingActions: 0,
    };
    this.setupNetworkListeners();
  }

  static getInstance(): CacheManager {
    if (!CacheManager.instance) {
      CacheManager.instance = new CacheManager();
    }
    return CacheManager.instance;
  }

  // ==================== 网络状态监听 ====================

  private setupNetworkListeners(): void {
    window.addEventListener('online', () => {
      this.networkState.isOnline = true;
      this.emit('online');
      this.syncPendingActions();
    });

    window.addEventListener('offline', () => {
      this.networkState.isOnline = false;
      this.emit('offline');
    });
  }

  isOnline(): boolean {
    return this.networkState.isOnline;
  }

  getNetworkState(): NetworkState {
    return { ...this.networkState };
  }

  // ==================== 数据缓存 ====================

  /**
   * 设置缓存
   * @param key 缓存键
   * @param data 数据
   * @param ttl 过期时间(毫秒)
   */
  set<T>(key: string, data: T, ttl: number = 3600000): void {
    const item: CacheItem<T> = {
      data,
      timestamp: Date.now(),
      expiresAt: Date.now() + ttl,
    };
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(item));
  }

  /**
   * 获取缓存
   * @param key 缓存键
   * @returns 缓存数据或null
   */
  get<T>(key: string): T | null {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;

    try {
      const item: CacheItem<T> = JSON.parse(raw);
      if (Date.now() > item.expiresAt) {
        localStorage.removeItem(CACHE_PREFIX + key);
        return null;
      }
      return item.data;
    } catch {
      return null;
    }
  }

  /**
   * 删除缓存
   * @param key 缓存键
   */
  remove(key: string): void {
    localStorage.removeItem(CACHE_PREFIX + key);
  }

  /**
   * 清空所有缓存
   */
  clear(): void {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith(CACHE_PREFIX)) {
        localStorage.removeItem(key);
      }
    }
  }

  // ==================== 离线操作队列 ====================

  /**
   * 添加离线操作
   * @param type 操作类型
   * @param endpoint API端点
   * @param data 请求数据
   */
  queueAction(type: string, endpoint: string, data: any): string {
    const queue = this.getQueue();
    const action: OfflineAction = {
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type,
      endpoint,
      data,
      timestamp: Date.now(),
      retryCount: 0,
    };
    queue.push(action);
    this.saveQueue(queue);
    this.updatePendingCount();
    return action.id;
  }

  /**
   * 获取操作队列
   */
  private getQueue(): OfflineAction[] {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  }

  /**
   * 保存操作队列
   */
  private saveQueue(queue: OfflineAction[]): void {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    this.updatePendingCount();
  }

  /**
   * 移除操作
   * @param actionId 操作ID
   */
  removeAction(actionId: string): void {
    const queue = this.getQueue().filter(a => a.id !== actionId);
    this.saveQueue(queue);
  }

  /**
   * 更新待处理操作数
   */
  private updatePendingCount(): void {
    this.networkState.pendingActions = this.getQueue().length;
    this.emit('pendingChanged', this.networkState.pendingActions);
  }

  /**
   * 同步待处理操作
   */
  private async syncPendingActions(): Promise<void> {
    const queue = this.getQueue();
    if (queue.length === 0) return;

    this.networkState.isConnecting = true;
    this.emit('syncStart');

    for (const action of [...queue]) {
      try {
        // 这里应该调用实际的API
        // await apiClient.post(action.endpoint, action.data);
        this.removeAction(action.id);
        this.emit('actionSynced', action);
      } catch (error) {
        action.retryCount++;
        if (action.retryCount > 3) {
          // 重试次数过多，移除或标记为失败
          this.removeAction(action.id);
          this.emit('actionFailed', { action, error });
        }
      }
    }

    this.networkState.isConnecting = false;
    this.networkState.lastSyncTime = Date.now();
    this.emit('syncComplete');
  }

  /**
   * 立即同步 (手动触发)
   */
  async forceSync(): Promise<void> {
    if (this.isOnline()) {
      await this.syncPendingActions();
    }
  }

  // ==================== 常用缓存键 ====================

  static Keys = {
    USER_PROFILE: 'user_profile',
    LEVELS: 'levels',
    LEVEL_PROGRESS: 'level_progress',
    LEADERBOARD_TOTAL: 'leaderboard_total',
    LEADERBOARD_LEVEL: (id: number) => `leaderboard_level_${id}`,
    FRIENDS: 'friends',
    ITEMS: 'items',
    SETTINGS: 'settings',
    GAME_STATE: 'game_state',
  };
}

export const cacheManager = CacheManager.getInstance();
export default cacheManager;
