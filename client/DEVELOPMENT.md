# 消消乐游戏客户端 - 开发指南

## 快速开始

```bash
# 进入项目目录
cd /root/.openclaw/workspace/prototypes/match3-game/client

# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build
```

## 项目架构

### 目录结构

```
src/
├── core/                    # 核心游戏模块
│   ├── Game.ts             # 游戏主类，协调所有模块
│   ├── Board.ts            # 棋盘逻辑（8x8网格、匹配检测、重力）
│   ├── Renderer.ts         # 渲染器（宝石绘制、动画渲染）
│   ├── InputHandler.ts     # 输入处理（点击、拖拽）
│   ├── AnimationManager.ts # 动画管理（粒子效果、浮动文字）
│   └── UIManager.ts        # UI渲染（菜单、按钮、界面）
├── multiplayer/            # 对战模式
│   └── MultiplayerManager.ts # WebSocket连接、房间管理
├── social/                 # 社交功能
│   └── SocialManager.ts    # 分享、好友、排行榜
├── audio/                  # 音效系统
│   └── AudioManager.ts     # 音效生成、背景音乐
├── types/                  # 类型定义
│   └── index.ts            # 所有类型接口
├── utils/                  # 工具类
│   └── EventEmitter.ts     # 事件发射器基类
├── styles/                 # 样式
│   └── main.css
└── main.ts                 # 入口文件
```

## 核心模块说明

### 1. Game (游戏主类)

协调所有模块的中心控制器。

```typescript
// 关键方法
init()              // 初始化游戏
startGame(level)    // 开始游戏
endGame(won)        // 结束游戏
processMatches()    // 处理匹配消除
```

### 2. Board (棋盘)

处理棋盘逻辑：
- 8x8 宝石网格
- 匹配检测（横向/纵向）
- 重力下落
- 道具效果

```typescript
// 关键方法
findMatches()       // 查找所有匹配
swapGems(g1, g2)    // 交换两个宝石
applyGravity()      // 应用重力
applyItem(type)     // 使用道具
```

### 3. Renderer (渲染器)

Canvas 2D 渲染：
- 宝石绘制（渐变、高光、阴影）
- 棋盘网格
- 选中效果

### 4. UIManager (UI管理)

所有界面的渲染：
- 主菜单、关卡选择
- 游戏界面（分数、步数、时间）
- 商店、排行榜、对战
- 结算界面

### 5. AnimationManager (动画)

视觉特效：
- 爆炸粒子
- 浮动文字
- Combo提示

### 6. MultiplayerManager (对战)

WebSocket 多人对战：
- 房间创建/加入
- 快速匹配
- 分数同步
- 棋盘状态同步

### 7. SocialManager (社交)

社交功能：
- 生成分享图片
- 调用原生分享
- 本地排行榜存储
- 好友管理

### 8. AudioManager (音效)

Web Audio API：
- 生成简单音效（匹配、连击、胜利）
- 背景音乐控制
- 音量设置

## 状态管理

```typescript
interface GameState {
    currentScreen: ScreenType;  // 当前界面
    score: number;              // 当前分数
    moves: number;              // 剩余步数
    timeLeft: number;           // 剩余时间
    level: number;              // 当前关卡
    combo: number;              // 连击数
    isPlaying: boolean;         // 是否游戏中
    coins: number;              // 金币数量
    items: {                    // 道具数量
        hammer: number;
        bomb: number;
        shuffle: number;
        time: number;
        hint: number;
    };
}
```

## 游戏循环

```
Game Loop (60 FPS)
    │
    ├── update(deltaTime)
    │   ├── 更新游戏逻辑
    │   ├── 更新时间
    │   ├── 更新动画
    │   └── 检查游戏结束
    │
    └── render()
        ├── 清空画布
        └── 渲染当前界面
            ├── MAIN_MENU      → renderMainMenu()
            ├── LEVEL_SELECT   → renderLevelSelect()
            ├── GAME           → renderBoard() + renderGameUI()
            ├── SHOP           → renderShop()
            ├── LEADERBOARD    → renderLeaderboard()
            ├── MULTIPLAYER    → renderMultiplayer()
            └── VICTORY/FAILED → renderResult()
```

## 宝石数据结构

```typescript
interface Gem {
    row: number;        // 行索引
    col: number;        // 列索引
    color: string;      // 颜色 (#FF6B6B等)
    type: 'normal';     // 类型（可扩展）
    x: number;          // 屏幕X坐标
    y: number;          // 屏幕Y坐标
    targetX: number;    // 目标X（动画用）
    targetY: number;    // 目标Y（动画用）
    isAnimating: boolean;
    scale: number;
}
```

## 扩展建议

### 1. 添加新道具

在 `Board.applyItem()` 中添加新case：

```typescript
case 'newItem':
    // 实现道具逻辑
    break;
```

### 2. 添加新界面

1. 在 `ScreenType` 中添加新类型
2. 在 `UIManager` 中添加渲染方法
3. 在 `Game.render()` 中添加case

### 3. 添加音效

在 `AudioManager.generateSound()` 中添加新类型：

```typescript
case 'newSound':
    // 配置振荡器
    break;
```

### 4. 连接真实后端

修改 `MultiplayerManager.serverUrl`：

```typescript
private serverUrl: string = 'wss://your-server.com/ws';
```

## 性能优化建议

1. **对象池**: 复用粒子对象，避免频繁创建销毁
2. **脏矩形**: 只重绘变化的区域
3. **离屏渲染**: 预渲染静态元素
4. **节流**: 输入事件节流

## 浏览器兼容性

- Chrome 80+ ✓
- Firefox 75+ ✓
- Safari 13.1+ ✓
- Edge 80+ ✓

## 许可证

MIT
