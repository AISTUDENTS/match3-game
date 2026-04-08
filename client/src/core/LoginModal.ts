/**
 * 登录弹窗管理器 - 处理登录/注册UI
 */

import { AuthManager } from './AuthManager';

export type AuthMode = 'login' | 'register';

export class LoginModal {
  private container: HTMLElement | null = null;
  private overlay: HTMLElement | null = null;
  private authManager: AuthManager;
  private currentMode: AuthMode = 'login';
  private onSuccessCallback: (() => void) | null = null;

  constructor(authManager: AuthManager) {
    this.authManager = authManager;
  }

  /**
   * 显示登录弹窗
   */
  show(mode: AuthMode = 'login', onSuccess?: () => void): void {
    this.currentMode = mode;
    this.onSuccessCallback = onSuccess || null;
    this.createModal();
  }

  /**
   * 隐藏登录弹窗
   */
  hide(): void {
    if (this.overlay) {
      this.overlay.style.opacity = '0';
      setTimeout(() => {
        this.overlay?.remove();
        this.container = null;
        this.overlay = null;
      }, 300);
    }
  }

  /**
   * 切换登录/注册模式
   */
  private switchMode(): void {
    this.currentMode = this.currentMode === 'login' ? 'register' : 'login';
    this.updateFormContent();
  }

  /**
   * 创建弹窗DOM
   */
  private createModal(): void {
    // 创建遮罩层
    this.overlay = document.createElement('div');
    this.overlay.className = 'auth-modal-overlay';
    this.overlay.style.cssText = `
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
      opacity: 0;
      transition: opacity 0.3s ease;
    `;

    // 创建弹窗容器
    this.container = document.createElement('div');
    this.container.className = 'auth-modal-container';
    this.container.style.cssText = `
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      border-radius: 16px;
      padding: 32px;
      width: 90%;
      max-width: 400px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
      border: 1px solid rgba(102, 126, 234, 0.3);
      transform: scale(0.9);
      transition: transform 0.3s ease;
    `;

    this.updateFormContent();
    this.overlay.appendChild(this.container);
    document.body.appendChild(this.overlay);

    // 动画显示
    requestAnimationFrame(() => {
      if (this.overlay) this.overlay.style.opacity = '1';
      if (this.container) this.container.style.transform = 'scale(1)';
    });

    // 点击遮罩关闭
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) {
        this.hide();
      }
    });

    // ESC键关闭
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        this.hide();
        document.removeEventListener('keydown', handleEsc);
      }
    };
    document.addEventListener('keydown', handleEsc);
  }

  /**
   * 更新表单内容
   */
  private updateFormContent(): void {
    if (!this.container) return;

    const isLogin = this.currentMode === 'login';
    const title = isLogin ? '👋 欢迎回来' : '🎮 创建账户';
    const subtitle = isLogin ? '登录以继续游戏' : '开始你的消消乐之旅';
    const submitText = isLogin ? '登 录' : '注 册';
    const switchText = isLogin ? '还没有账户？立即注册' : '已有账户？立即登录';

    this.container.innerHTML = `
      <div style="text-align: center; margin-bottom: 24px;">
        <h2 style="color: #fff; font-size: 24px; margin: 0 0 8px 0; font-family: Arial, sans-serif;">${title}</h2>
        <p style="color: rgba(255,255,255,0.6); font-size: 14px; margin: 0; font-family: Arial, sans-serif;">${subtitle}</p>
      </div>

      <form id="auth-form" style="display: flex; flex-direction: column; gap: 16px;">
        ${!isLogin ? `
          <div style="position: relative;">
            <input type="text" id="nickname" placeholder="昵称（2-32位）" 
              style="width: 100%; padding: 12px 16px; border: 1px solid rgba(255,255,255,0.2); 
                     border-radius: 8px; background: rgba(255,255,255,0.05); color: #fff; 
                     font-size: 14px; box-sizing: border-box; outline: none;
                     transition: border-color 0.3s;"
              onfocus="this.style.borderColor='#667eea'" onblur="this.style.borderColor='rgba(255,255,255,0.2)'">
          </div>
        ` : ''}

        <div style="position: relative;">
          <input type="email" id="email" placeholder="邮箱地址" 
            style="width: 100%; padding: 12px 16px; border: 1px solid rgba(255,255,255,0.2); 
                   border-radius: 8px; background: rgba(255,255,255,0.05); color: #fff; 
                   font-size: 14px; box-sizing: border-box; outline: none;
                   transition: border-color 0.3s;"
            onfocus="this.style.borderColor='#667eea'" onblur="this.style.borderColor='rgba(255,255,255,0.2)'">
        </div>

        <div style="position: relative;">
          <input type="password" id="password" placeholder="密码（至少6位）" 
            style="width: 100%; padding: 12px 16px; border: 1px solid rgba(255,255,255,0.2); 
                   border-radius: 8px; background: rgba(255,255,255,0.05); color: #fff; 
                   font-size: 14px; box-sizing: border-box; outline: none;
                   transition: border-color 0.3s;"
            onfocus="this.style.borderColor='#667eea'" onblur="this.style.borderColor='rgba(255,255,255,0.2)'">
        </div>

        ${!isLogin ? `
          <div style="position: relative;">
            <select id="region" 
              style="width: 100%; padding: 12px 16px; border: 1px solid rgba(255,255,255,0.2); 
                     border-radius: 8px; background: rgba(255,255,255,0.05); color: #fff; 
                     font-size: 14px; box-sizing: border-box; outline: none; cursor: pointer;">
              <option value="CN" style="background: #1a1a2e;">🇨🇳 中国</option>
              <option value="US" style="background: #1a1a2e;">🇺🇸 美国</option>
              <option value="JP" style="background: #1a1a2e;">🇯🇵 日本</option>
              <option value="EU" style="background: #1a1a2e;">🇪🇺 欧洲</option>
            </select>
          </div>
        ` : ''}

        <div id="error-message" style="color: #ff6b6b; font-size: 13px; text-align: center; min-height: 20px; font-family: Arial, sans-serif;"></div>

        <button type="submit" id="submit-btn"
          style="width: 100%; padding: 14px; border: none; border-radius: 8px; 
                 background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                 color: #fff; font-size: 16px; font-weight: bold; cursor: pointer;
                 transition: transform 0.2s, box-shadow 0.2s;
                 font-family: Arial, sans-serif;">
          ${submitText}
        </button>

        <button type="button" id="switch-btn"
          style="width: 100%; padding: 10px; border: none; background: transparent; 
                 color: rgba(255,255,255,0.6); font-size: 14px; cursor: pointer;
                 transition: color 0.3s; font-family: Arial, sans-serif;">
          ${switchText}
        </button>
      </form>

      ${isLogin ? `
        <div style="text-align: center; margin-top: 16px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.1);">
          <button type="button" id="guest-btn"
            style="background: transparent; border: none; color: rgba(255,255,255,0.4); 
                   font-size: 13px; cursor: pointer; font-family: Arial, sans-serif;">
            暂不登录，以游客身份继续
          </button>
        </div>
      ` : ''}
    `;

    // 绑定事件
    this.bindEvents();
  }

  /**
   * 绑定表单事件
   */
  private bindEvents(): void {
    const form = this.container?.querySelector('#auth-form');
    const switchBtn = this.container?.querySelector('#switch-btn');
    const guestBtn = this.container?.querySelector('#guest-btn');

    form?.addEventListener('submit', (e) => this.handleSubmit(e));
    switchBtn?.addEventListener('click', () => this.switchMode());
    guestBtn?.addEventListener('click', () => {
      this.hide();
      // 生成游客ID
      const guestId = `guest_${Date.now()}`;
      localStorage.setItem('match3_guest_id', guestId);
    });
  }

  /**
   * 处理表单提交
   */
  private async handleSubmit(e: Event): Promise<void> {
    e.preventDefault();

    const errorEl = this.container?.querySelector('#error-message') as HTMLElement;
    const submitBtn = this.container?.querySelector('#submit-btn') as HTMLButtonElement;

    if (errorEl) errorEl.textContent = '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.style.opacity = '0.7';
      submitBtn.textContent = this.currentMode === 'login' ? '登录中...' : '注册中...';
    }

    try {
      let result;

      if (this.currentMode === 'login') {
        const email = (this.container?.querySelector('#email') as HTMLInputElement)?.value.trim();
        const password = (this.container?.querySelector('#password') as HTMLInputElement)?.value;

        if (!email || !password) {
          throw new Error('请填写邮箱和密码');
        }

        result = await this.authManager.login(email, password);
      } else {
        const nickname = (this.container?.querySelector('#nickname') as HTMLInputElement)?.value.trim();
        const email = (this.container?.querySelector('#email') as HTMLInputElement)?.value.trim();
        const password = (this.container?.querySelector('#password') as HTMLInputElement)?.value;
        const region = (this.container?.querySelector('#region') as HTMLSelectElement)?.value || 'CN';

        if (!nickname || !email || !password) {
          throw new Error('请填写所有必填项');
        }

        if (nickname.length < 2 || nickname.length > 32) {
          throw new Error('昵称长度应为2-32位');
        }

        if (password.length < 6) {
          throw new Error('密码长度不能少于6位');
        }

        result = await this.authManager.register(nickname, email, password, region);
      }

      if (result.success) {
        this.hide();
        if (this.onSuccessCallback) {
          this.onSuccessCallback();
        }
      } else {
        if (errorEl) errorEl.textContent = result.message;
      }
    } catch (error: any) {
      if (errorEl) errorEl.textContent = error.message || '操作失败，请重试';
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.style.opacity = '1';
        submitBtn.textContent = this.currentMode === 'login' ? '登 录' : '注 册';
      }
    }
  }
}
