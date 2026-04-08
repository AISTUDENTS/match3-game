/**
 * 用户API
 * User API
 * 
 * 功能:
 * - 用户认证
 * - 用户信息
 * - 好友管理
 */

import { apiClient } from './client';
import { Friend } from './types';

export interface UserProfile {
  userId: string;
  username: string;
  avatar: string;
  region?: string;
  level: number;
  totalScore: number;
  createdAt: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface RegisterData extends LoginCredentials {
  email?: string;
}

export interface AuthResponse {
  token: string;
  refreshToken?: string;
  user: UserProfile;
}

export class UserAPI {
  /**
   * 用户登录
   * @param credentials 登录凭证
   * @returns 认证信息
   */
  static async login(credentials: LoginCredentials): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>('/api/auth/login', credentials);
  }

  /**
   * 用户注册
   * @param data 注册信息
   * @returns 认证信息
   */
  static async register(data: RegisterData): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>('/api/auth/register', data);
  }

  /**
   * 获取当前用户信息
   * @returns 用户信息
   */
  static async getCurrentUser(): Promise<UserProfile> {
    return apiClient.get<UserProfile>('/api/user/me');
  }

  /**
   * 更新用户信息
   * @param data 更新数据
   * @returns 更新后的用户信息
   */
  static async updateProfile(data: Partial<UserProfile>): Promise<UserProfile> {
    return apiClient.put<UserProfile>('/api/user/me', data);
  }

  /**
   * 获取好友列表
   * @param userId 用户ID
   * @returns 好友列表
   */
  static async getFriends(userId: string): Promise<Friend[]> {
    return apiClient.get<Friend[]>(`/api/user/${userId}/friends`);
  }

  /**
   * 添加好友
   * @param userId 用户ID
   * @param friendId 好友ID
   */
  static async addFriend(userId: string, friendId: string): Promise<void> {
    return apiClient.post<void>(`/api/user/${userId}/friends`, { friendId });
  }

  /**
   * 移除好友
   * @param userId 用户ID
   * @param friendId 好友ID
   */
  static async removeFriend(userId: string, friendId: string): Promise<void> {
    return apiClient.delete<void>(`/api/user/${userId}/friends/${friendId}`);
  }

  /**
   * 搜索用户
   * @param query 搜索关键词
   * @returns 匹配的用户列表
   */
  static async searchUsers(query: string): Promise<Array<{ userId: string; username: string; avatar: string }>> {
    return apiClient.get<Array<{ userId: string; username: string; avatar: string }>>(
      `/api/user/search?q=${encodeURIComponent(query)}`
    );
  }
}

export default UserAPI;
