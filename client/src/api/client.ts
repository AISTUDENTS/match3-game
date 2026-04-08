/**
 * HTTP API客户端封装
 * HTTP API Client
 * 
 * 功能:
 * - Axios/Fetch封装
 * - 请求拦截器 (自动添加token)
 * - 响应拦截器 (错误处理、token刷新)
 * - 自动重试机制
 */

import { ApiErrorData, RequestData } from './types';

// API配置
const API_CONFIG = {
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000',
  timeout: 10000,
  retryAttempts: 3,
  retryDelay: 1000,
};

// 请求配置
interface RequestConfig extends RequestInit {
  retry?: boolean;
  retryAttempts?: number;
}

// Token刷新响应
interface TokenRefreshResponse {
  token: string;
  refreshToken?: string;
}

// Token管理
class TokenManager {
  private static readonly TOKEN_KEY = 'match3_token';
  private static readonly REFRESH_KEY = 'match3_refresh_token';

  static getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  static setToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  static getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_KEY);
  }

  static setRefreshToken(token: string): void {
    localStorage.setItem(this.REFRESH_KEY, token);
  }

  static clearTokens(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_KEY);
  }
}

// API错误类
export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public data?: ApiErrorData
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// API客户端类
class ApiClient {
  private baseURL: string;
  private refreshPromise: Promise<string> | null = null;

  constructor(baseURL: string = API_CONFIG.baseURL) {
    this.baseURL = baseURL;
  }

  // 构建完整URL
  private buildURL(endpoint: string): string {
    if (endpoint.startsWith('http')) return endpoint;
    return `${this.baseURL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  }

  // 获取请求头
  private getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    const token = TokenManager.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  }

  // 延迟函数
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // 刷新Token
  private async refreshToken(): Promise<string> {
    // 如果正在刷新，返回现有的promise
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    const refreshToken = TokenManager.getRefreshToken();
    if (!refreshToken) {
      throw new ApiError('No refresh token', 401);
    }

    this.refreshPromise = fetch(`${this.baseURL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (res): Promise<string> => {
        if (!res.ok) {
          TokenManager.clearTokens();
          throw new ApiError('Token refresh failed', res.status);
        }
        const data: TokenRefreshResponse = await res.json();
        TokenManager.setToken(data.token);
        if (data.refreshToken) {
          TokenManager.setRefreshToken(data.refreshToken);
        }
        return data.token;
      })
      .finally(() => {
        this.refreshPromise = null;
      });

    return this.refreshPromise;
  }

  // 核心请求方法
  private async request<T>(
    method: string,
    endpoint: string,
    data?: RequestData,
    config: RequestConfig = {}
  ): Promise<T> {
    const url = this.buildURL(endpoint);
    const retryAttempts = config.retryAttempts ?? API_CONFIG.retryAttempts;
    
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= retryAttempts; attempt++) {
      try {
        const headers = this.getHeaders();
        
        const fetchConfig: RequestInit = {
          method,
          headers,
          ...config,
        };

        if (data && method !== 'GET') {
          fetchConfig.body = JSON.stringify(data);
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.timeout);
        fetchConfig.signal = controller.signal;

        const response = await fetch(url, fetchConfig);
        clearTimeout(timeoutId);

        // 处理401错误 - 尝试刷新token
        if (response.status === 401) {
          const newToken = await this.refreshToken();
          if (newToken && attempt < retryAttempts) {
            continue; // 使用新token重试
          }
        }

        // 处理其他错误
        if (!response.ok) {
          const errorData: ApiErrorData = await response.json().catch(() => ({}));
          throw new ApiError(
            errorData.error || errorData.message || `HTTP ${response.status}`,
            response.status,
            errorData
          );
        }

        // 解析响应
        const contentType = response.headers.get('content-type');
        if (contentType?.includes('application/json')) {
          return await response.json() as T;
        }
        return await response.text() as unknown as T;

      } catch (error) {
        lastError = error as Error;

        // 如果是用户主动取消，不重试
        if (error instanceof DOMException && error.name === 'AbortError') {
          throw new ApiError('Request timeout', 408);
        }

        // 最后一次尝试，抛出错误
        if (attempt === retryAttempts) {
          break;
        }

        // 等待后重试
        await this.delay(API_CONFIG.retryDelay * Math.pow(2, attempt));
      }
    }

    throw lastError || new ApiError('Request failed', 500);
  }

  // HTTP方法封装
  async get<T>(endpoint: string, config?: RequestConfig): Promise<T> {
    return this.request<T>('GET', endpoint, undefined, config);
  }

  async post<T>(endpoint: string, data?: RequestData, config?: RequestConfig): Promise<T> {
    return this.request<T>('POST', endpoint, data, config);
  }

  async put<T>(endpoint: string, data?: RequestData, config?: RequestConfig): Promise<T> {
    return this.request<T>('PUT', endpoint, data, config);
  }

  async delete<T>(endpoint: string, config?: RequestConfig): Promise<T> {
    return this.request<T>('DELETE', endpoint, undefined, config);
  }

  // 认证方法
  setAuthToken(token: string, refreshToken?: string): void {
    TokenManager.setToken(token);
    if (refreshToken) {
      TokenManager.setRefreshToken(refreshToken);
    }
  }

  clearAuth(): void {
    TokenManager.clearTokens();
  }

  isAuthenticated(): boolean {
    return !!TokenManager.getToken();
  }
}

// 导出单例实例
export const apiClient = new ApiClient();
export { TokenManager };
export default apiClient;
