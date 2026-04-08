# 消消乐游戏客户端 (Match3 Game Client)

基于 HTML5 Canvas + TypeScript 的消消乐游戏客户端实现。

## 功能特性

### 1. 游戏界面
- 主菜单（开始游戏、选择关卡、排行榜、商店）
- 游戏界面：8x8 棋盘、分数/步数/时间显示
- 道具栏（5种道具：锤子、炸弹、重置、时间、提示）
- 结算界面（过关/失败、得分、获得积分）

### 2. 游戏交互
- 宝石选择/交换（点击或拖拽）
- 动画系统（消除、下落、爆炸粒子）
- 特效（连击 Combo 提示、浮动文字）

### 3. 对战模式 UI
- 房间列表/创建
- 对战界面（显示当前玩家、倒计时）
- 对手棋盘同步显示（预留接口）

### 4. 社交功能
- 分享按钮（生成分享图/链接）
- 好友列表（预留）
- 对战邀请（预留）

### 5. 商店系统
- 道具购买界面
- 积分显示
- 充值入口

### 6. 排行榜
- 单关排行榜
- 总排行榜
- 地区排行榜

## 技术栈

- **TypeScript** - 类型安全
- **HTML5 Canvas** - 游戏渲染
- **Vite** - 开发服务器与构建
- **ES Modules** - 模块化

## 项目结构

```
client/
├── src/
│   ├── core/
│   │   ├── Game.ts           # 主游戏类
│   │   ├── Board.ts          # 棋盘逻辑
│   │   ├── Renderer.ts       # 渲染器
│   │   ├── InputHandler.ts   # 输入处理
│   │   ├── AnimationManager.ts # 动画管理
│   │   └── UIManager.ts      # UI管理
│   ├── types/
│   │   └── index.ts          # 类型定义
│   ├── utils/
│   │   └── EventEmitter.ts   # 事件发射器
│   ├── styles/
│   │   └── main.css          # 样式
│   └── main.ts               # 入口
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 启动方式

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建
npm run build

# 预览
npm run preview
```

## 游戏玩法

1. 交换相邻宝石，形成3个或更多同色连线
2. 消除宝石获得分数
3. 连击可获得更高分数
4. 在限定步数/时间内达到目标分数过关

## 道具说明

| 道具 | 功能 |
|------|------|
| 🔨 锤子 | 消除单个宝石 |
| 💣 炸弹 | 消除3x3区域 |
| 🔄 重置 | 重新排列棋盘 |
| ⏰ 时间 | 增加30秒 |
| 💡 提示 | 显示可行移动 |

## 浏览器支持

- Chrome 80+
- Firefox 75+
- Safari 13.1+
- Edge 80+

## License

MIT
