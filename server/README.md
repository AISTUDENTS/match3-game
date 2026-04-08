# 消消乐游戏服务端 (Match3 Game Server)

基于 Node.js + TypeScript 的消消乐游戏服务端实现。

## 核心模块

### 1. 游戏核心引擎 (GameEngine)
- 8x8 棋盘，6 种颜色宝石
- 匹配检测（3连以上）
- 重力下落、连锁反应
- 难度调节参数

### 2. 关卡系统 (LevelSystem)
- 99 个关卡配置
- 难度曲线算法（指数增长）
- 关卡解锁机制

### 3. 道具系统 (ItemSystem)
- 炸弹（炸3x3）
- 刷新（重排棋盘）
- 时间延长
- 提示
- 彩虹球（通配符）

### 4. 积分系统 (ScoreSystem)
- 基础得分：匹配宝石数 * 10 * 连击倍数
- 重复刷分只记录差值
- 总积分累计

### 5. 排行榜系统 (LeaderboardSystem)
- 单关排行榜（Redis Sorted Set）
- 总闯关排行榜
- 地区排行榜

### 6. 实时对战系统 (BattleSystem)
- WebSocket 房间管理
- 10秒轮询计时器
- 玩家轮换逻辑
- 实时棋盘同步

## 安装与运行

```bash
# 安装依赖
npm install

# 编译 TypeScript
npm run build

# 启动服务
npm start

# 开发模式
npm run dev
```

## 环境变量

```bash
PORT=3000              # 服务端口号
REDIS_URL=redis://localhost:6379  # Redis连接地址
```

## API 接口

### 关卡相关
- `GET /api/levels` - 获取所有关卡
- `GET /api/levels/:id` - 获取单个关卡配置
- `GET /api/levels/progress/:userId` - 获取玩家关卡进度
- `GET /api/levels/difficulty-curve` - 获取难度曲线

### 游戏会话
- `POST /api/game/start` - 开始新游戏
  ```json
  { "userId": "string", "levelId": number }
  ```
- `POST /api/game/move` - 执行移动
  ```json
  { "sessionId": "string", "from": { "row": number, "col": number }, "to": { "row": number, "col": number } }
  ```
- `POST /api/game/hint` - 获取提示

### 道具
- `GET /api/items/:userId` - 获取玩家道具
- `POST /api/items/use` - 使用道具
  ```json
  { "sessionId": "string", "itemType": "bomb|refresh|time|hint|rainbow", "params": {} }
  ```

### 排行榜
- `GET /api/leaderboard/level/:levelId` - 单关排行榜
- `GET /api/leaderboard/total` - 总排行榜
- `GET /api/leaderboard/region/:region` - 地区排行榜
- `GET /api/leaderboard/rank/:userId` - 玩家排名

### 分数
- `GET /api/scores/:userId` - 玩家总分
- `GET /api/scores/:userId/level/:levelId` - 玩家某关分数

## WebSocket 实时对战

连接地址: `ws://localhost:3000?userId={userId}`

### 消息类型

#### 房间管理
- `room:create` - 创建房间
- `room:join` - 加入房间
- `room:leave` - 离开房间
- `room:update` - 房间更新

#### 游戏操作
- `game:start` - 开始游戏
- `game:move` - 执行移动
- `game:sync` - 同步状态
- `game:end` - 游戏结束

#### 回合控制
- `turn:start` - 回合开始
- `turn:end` - 回合结束
- `turn:timeout` - 回合超时

### 示例消息

```json
// 创建房间
{ "type": "room:create", "payload": { "username": "Player1" }, "timestamp": 1234567890 }

// 加入房间
{ "type": "room:join", "payload": { "roomId": "xxx", "username": "Player2" }, "timestamp": 1234567890 }

// 执行移动
{ "type": "game:move", "payload": { "roomId": "xxx", "from": { "row": 0, "col": 0 }, "to": { "row": 0, "col": 1 } }, "timestamp": 1234567890 }
```

## 项目结构

```
src/
├── types/           # 类型定义
├── engine/          # 游戏核心引擎
├── levels/          # 关卡系统
├── items/           # 道具系统
├── score/           # 积分系统
├── leaderboard/     # 排行榜系统
├── battle/          # 实时对战系统
├── index.ts         # 模块导出
└── server.ts        # 服务端入口
```

## 技术栈

- Node.js
- TypeScript
- Express
- WebSocket (ws)
- Redis (ioredis)
- UUID
