/**
 * API模块导出
 * API Module Exports
 * 
 * 包含:
 * - HTTP客户端
 * - WebSocket对战客户端
 * - 各业务模块API
 * - 缓存管理
 * - 类型定义
 */

// HTTP客户端
export { apiClient, TokenManager, ApiError } from './client';
export type { ApiResponse } from './types';

// 业务API
export { GameAPI, LevelAPI } from './game';
export { LeaderboardAPI } from './leaderboard';
export { ItemsAPI } from './items';
export { ScoreAPI } from './score';
export { UserAPI, type UserProfile, type LoginCredentials, type RegisterData, type AuthResponse } from './user';

// WebSocket对战
export { BattleClient } from './BattleClient';

// 游戏状态管理
export { GameStateManager } from './GameStateManager';

// 排行榜管理
export { LeaderboardManager } from './LeaderboardManager';

// 缓存管理
export { CacheManager, cacheManager } from './cache';

// 类型定义
export * from './types';

// 便捷导出默认实例
import { apiClient } from './client';
export default apiClient;
