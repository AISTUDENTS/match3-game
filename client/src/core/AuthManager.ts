/**
 * 认证管理器 - 处理登录状态和Token管理
 */

import { EventEmitter } from '../utils/EventEmitter';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const TOKEN_KEY = 'match3_auth_token';
const USER_KEY = 'match3_user_info';

export interface UserInfo {
  id: string;
  nickname: string;
  email: string;
  region: string;
  pointsBalance: number;
  createdAt: string;
  lastLoginAt?: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: UserInfo;
}

export class AuthManager extends EventEmitter {
  private token: string | null = null;
  private user: UserInfo | null = null;
  private isLoggedIn: boolean = false;

  constructor() {
    super();
    this.loadFromStorage();
  }

  /**
   * 从本地存储加载认证信息
   */
  private loadFromStorage(): void {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const userJson = localStorage.getItem(USER_KEY);
      
      if (token && userJson) {
        this.token = token;
        this.user = JSON.parse(userJson);
        this.isLoggedIn = true;
        this.emit('auth:restored', { user: this.user });
      }
    } catch (error) {
      console.error('Failed to load auth from storage:', error);
      this.clearAuth();
    }
  }

  /**
   * 保存认证信息到本地存储
   */
  private saveToStorage(): void {
    if (this.token && this.user) {
      localStorage.setItem(TOKEN_KEY, this.token);
      localStorage.setItem(USER_KEY, JSON.stringify(this.user));
    } else {
      this.clearStorage();
    }
  }

  /**
   * 清除本地存储
   */
  private clearStorage(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  /**
   * 清除认证状态
   */
  private clearAuth(): void {
    this.token = null;
    this.user = null;
    this.isLoggedIn = false;
    this.clearStorage();
  }

  /**
   * 设置认证信息
   */
  private setAuth(token: string, user: UserInfo): void {
    this.token = token;
    this.user = user;
    this.isLoggedIn = true;
    this.saveToStorage();
    this.emit('auth:login', { user });
  }

  /**
   * 用户注册
   */
  async register(nickname: string, email: string, password: string, region: string = 'CN'): Promise<AuthResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname, email, password, region }),
      });

      const data = await response.json();

      if (data.success && data.token && data.user) {
        this.setAuth(data.token, data.user);
      }

      return data;
    } catch (error) {
      console.error('Register error:', error);
      return { success: false, message: '网络错误，请稍后重试' };
    }
  }

  /**
   * 用户登录
   */
  async login(email: string, password: string): Promise<AuthResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (data.success && data.token && data.user) {
        this.setAuth(data.token, data.user);
      }

      return data;
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, message: '网络错误，请稍后重试' };
    }
  }

  /**
   * 用户登出
   */
  async logout(): Promise<void> {
    try {
      if (this.token) {
        await fetch(`${API_BASE_URL}/api/auth/logout`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.token}`
          },
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      this.clearAuth();
      this.emit('auth:logout', {});
    }
  }

  /**
   * 获取当前登录用户信息
   */
  async fetchUserInfo(): Promise<UserInfo | null> {
    if (!this.token) return null;

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: { 
          'Authorization': `Bearer ${this.token}`
        },
      });

      const data = await response.json();

      if (data.success && data.user) {
        this.user = data.user;
        this.saveToStorage();
        return data.user;
      }

      // Token失效，清除登录状态
      if (response.status === 401) {
        this.clearAuth();
      }

      return null;
    } catch (error) {
      console.error('Fetch user info error:', error);
      return null;
    }
  }

  /**
   * 更新用户信息
   */
  async updateUserInfo(updates: Partial<Omit<UserInfo, 'id' | 'createdAt'>>): Promise<AuthResponse> {
    if (!this.token) {
      return { success: false, message: '未登录' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`
        },
        body: JSON.stringify(updates),
      });

      const data = await response.json();

      if (data.success && data.user) {
        this.user = data.user;
        this.saveToStorage();
        this.emit('auth:update', { user: data.user });
      }

      return data;
    } catch (error) {
      console.error('Update user info error:', error);
      return { success: false, message: '网络错误，请稍后重试' };
    }
  }

  /**
   * 修改密码
   */
  async changePassword(oldPassword: string, newPassword: string): Promise<AuthResponse> {
    if (!this.token) {
      return { success: false, message: '未登录' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/change-password`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`
        },
        body: JSON.stringify({ oldPassword, newPassword }),
      });

      return await response.json();
    } catch (error) {
      console.error('Change password error:', error);
      return { success: false, message: '网络错误，请稍后重试' };
    }
  }

  /**
   * 注销账户
   */
  async deleteAccount(): Promise<boolean> {
    if (!this.token) return false;

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
        method: 'DELETE',
        headers: { 
          'Authorization': `Bearer ${this.token}`
        },
      });

      if (response.ok) {
        this.clearAuth();
        return true;
      }

      return false;
    } catch (error) {
      console.error('Delete account error:', error);
      return false;
    }
  }

  /**
   * 获取当前token
   */
  getToken(): string | null {
    return this.token;
  }

  /**
   * 获取当前用户信息
   */
  getUser(): UserInfo | null {
    return this.user;
  }

  /**
   * 检查是否已登录
   */
  checkLoginStatus(): boolean {
    return this.isLoggedIn;
  }

  /**
   * 获取请求头（包含认证信息）
   */
  getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    
    return headers;
  }

  /**
   * 发起带认证的API请求
   */
  async fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
    const headers = {
      ...options.headers,
      ...this.getAuthHeaders(),
    };

    return fetch(url, {
      ...options,
      headers,
    });
  }
}

// 导出单例实例
export const authManager = new AuthManager();
