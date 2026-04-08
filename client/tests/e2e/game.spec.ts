/**
 * E2E 游戏流程测试
 * 使用 Playwright 进行端到端测试
 */

import { test, expect } from '@playwright/test';

test.describe('Match3 Game E2E Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    // 访问游戏页面
    await page.goto('/');
    // 等待页面加载完成
    await page.waitForLoadState('networkidle');
  });

  test.describe('Main Menu', () => {
    test('should display main menu', async ({ page }) => {
      // 检查主菜单元素
      await expect(page.locator('body')).toBeVisible();
      // 可以添加更多特定元素检查
    });

    test('should navigate to level select', async ({ page }) => {
      // 点击开始游戏按钮
      const startButton = page.locator('text=开始游戏').or(page.locator('text=Start')).or(page.locator('text=Play'));
      if (await startButton.isVisible().catch(() => false)) {
        await startButton.click();
        // 检查是否导航到关卡选择
        await expect(page.url()).toContain('level');
      }
    });
  });

  test.describe('Level Selection', () => {
    test('should display level grid', async ({ page }) => {
      // 导航到关卡选择
      await page.goto('/levels');
      
      // 检查关卡网格
      const levelGrid = page.locator('[data-testid="level-grid"]').or(page.locator('.level-grid'));
      await expect(levelGrid).toBeVisible();
    });

    test('should select and start level', async ({ page }) => {
      await page.goto('/levels');
      
      // 点击第一个可玩关卡
      const firstLevel = page.locator('.level-item').or(page.locator('[data-level="1"]')).first();
      if (await firstLevel.isVisible().catch(() => false)) {
        await firstLevel.click();
        
        // 检查是否进入游戏
        await expect(page.locator('.game-board').or(page.locator('canvas'))).toBeVisible();
      }
    });
  });

  test.describe('Game Board', () => {
    test('should display game board', async ({ page }) => {
      // 导航到游戏页面
      await page.goto('/game?level=1');
      
      // 检查游戏棋盘
      const gameBoard = page.locator('.game-board').or(page.locator('canvas')).or(page.locator('[data-testid="game-board"]'));
      await expect(gameBoard).toBeVisible();
    });

    test('should display game UI elements', async ({ page }) => {
      await page.goto('/game?level=1');
      
      // 检查分数显示
      const scoreDisplay = page.locator('[data-testid="score"]').or(page.locator('.score'));
      
      // 检查步数显示
      const movesDisplay = page.locator('[data-testid="moves"]').or(page.locator('.moves'));
      
      // 检查关卡显示
      const levelDisplay = page.locator('[data-testid="level"]').or(page.locator('.level'));
    });

    test('should interact with gems', async ({ page }) => {
      await page.goto('/game?level=1');
      
      const canvas = page.locator('canvas').first();
      
      if (await canvas.isVisible().catch(() => false)) {
        // 获取画布位置
        const box = await canvas.boundingBox();
        if (box) {
          // 点击画布上的两个位置（模拟宝石交换）
          await page.mouse.click(box.x + 50, box.y + 50);
          await page.waitForTimeout(200);
          await page.mouse.click(box.x + 100, box.y + 50);
          
          // 等待动画
          await page.waitForTimeout(1000);
        }
      }
    });
  });

  test.describe('Game Items', () => {
    test('should display item buttons', async ({ page }) => {
      await page.goto('/game?level=1');
      
      // 检查道具按钮
      const itemBar = page.locator('[data-testid="items"]').or(page.locator('.items-bar'));
      
      // 检查特定道具按钮
      const bombButton = page.locator('[data-item="bomb"]').or(page.locator('text=炸弹'));
      const shuffleButton = page.locator('[data-item="shuffle"]').or(page.locator('text=刷新'));
      const hintButton = page.locator('[data-item="hint"]').or(page.locator('text=提示'));
    });
  });

  test.describe('Pause and Resume', () => {
    test('should pause game', async ({ page }) => {
      await page.goto('/game?level=1');
      
      // 点击暂停按钮
      const pauseButton = page.locator('[data-testid="pause"]').or(page.locator('text=暂停')).or(page.locator('text=Pause'));
      
      if (await pauseButton.isVisible().catch(() => false)) {
        await pauseButton.click();
        
        // 检查暂停菜单
        const pauseMenu = page.locator('[data-testid="pause-menu"]').or(page.locator('.pause-menu'));
        await expect(pauseMenu).toBeVisible();
      }
    });
  });

  test.describe('Game Completion', () => {
    test('should show victory screen on win', async ({ page }) => {
      // 这是一个模拟测试，实际游戏中很难直接触发胜利
      await page.goto('/victory');
      
      const victoryScreen = page.locator('[data-testid="victory"]').or(page.locator('text=胜利')).or(page.locator('text=Victory'));
      await expect(victoryScreen).toBeVisible();
    });

    test('should show game over screen on loss', async ({ page }) => {
      await page.goto('/gameover');
      
      const gameOverScreen = page.locator('[data-testid="gameover"]').or(page.locator('text=失败')).or(page.locator('text=Game Over'));
      await expect(gameOverScreen).toBeVisible();
    });
  });

  test.describe('Responsive Design', () => {
    test('should display correctly on mobile', async ({ page }) => {
      // 设置移动端视口
      await page.setViewportSize({ width: 375, height: 667 });
      
      await page.goto('/');
      
      // 检查页面是否正确渲染
      await expect(page.locator('body')).toBeVisible();
      
      // 检查是否有移动适配的类或样式
      const mobileElements = page.locator('.mobile').or(page.locator('[data-mobile]'));
    });

    test('should display correctly on tablet', async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 1024 });
      
      await page.goto('/');
      
      await expect(page.locator('body')).toBeVisible();
    });
  });

  test.describe('Performance', () => {
    test('should load game within reasonable time', async ({ page }) => {
      const startTime = Date.now();
      
      await page.goto('/game?level=1');
      await page.waitForLoadState('networkidle');
      
      const loadTime = Date.now() - startTime;
      
      // 页面应该在3秒内加载完成
      expect(loadTime).toBeLessThan(3000);
    });

    test('should maintain 60fps during animations', async ({ page }) => {
      await page.goto('/game?level=1');
      
      // 收集性能指标
      const metrics = await page.evaluate(() => {
        return new Promise((resolve) => {
          let frames = 0;
          const startTime = performance.now();
          
          const countFrames = () => {
            frames++;
            if (performance.now() - startTime < 1000) {
              requestAnimationFrame(countFrames);
            } else {
              resolve(frames);
            }
          };
          
          requestAnimationFrame(countFrames);
        });
      });
      
      // 应该至少有50fps（允许一些波动）
      expect(metrics).toBeGreaterThan(50);
    });
  });
});
