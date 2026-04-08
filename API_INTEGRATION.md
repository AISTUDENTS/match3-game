# Match3消消乐游戏 - API对接清单

## 概述
本文档列出了客户端与服务端的所有API对接点，包括HTTP API和WebSocket消息。

---

## 1. HTTP API客户端封装

### 1.1 基础客户端 (`client/src/api/client.ts`)

| 功能 | 实现 | 说明 |
|------|------|------|
| HTTP请求封装 | ✅ `ApiClient.request()` | 基于fetch封装 |
| 请求拦截器 | ✅ 自动添加Authorization头 | TokenManager集成 |
| 响应拦截器 | ✅ 错误处理、token刷新 | 401自动刷新token |
| 自动重试 | ✅ 指数退避重试 | 最多3次重试 |
| 超时处理 | ✅ AbortController | 10秒超时 |

### 1.2 API模块列表

| 模块 | 文件 | 说明 |
|------|------|------|
| GameAPI | `client/src/api/game.ts` | 游戏开始/移动/提示 |
| LevelAPI | `client/src/api/game.ts` | 关卡配置/进度 |
| LeaderboardAPI | `client/src/api/leaderboard.ts` | 排行榜查询 |
| ItemsAPI | `client/src/api/items.ts` | 道具使用 |
| ScoreAPI | `client/src/api/score.ts` | 分数查询 |
| UserAPI | `client/src/api/user.ts` | 用户/好友管理 |

---

## 2. API端点对接表

### 2.1 游戏相关 (`/api/game/*`)

| 服务端端点 | 客户端方法 | 文件 |
|------------|------------|------|
| `POST /api/game/start` | `GameAPI.startGame()` | `api/game.ts` |
| `POST /api/game/move` | `GameAPI.makeMove()` | `api/game.ts` |
| `POST /api/game/hint` | `GameAPI.getHint()` | `api/game.ts` |
| `POST /api/game/forfeit` | `GameAPI.forfeitGame()` | `api/game.ts` |

### 2.2 关卡相关 (`/api/levels/*`)

| 服务端端点 | 客户端方法 | 文件 |
|------------|------------|------|
| `GET /api/levels` | `LevelAPI.getAllLevels()` | `api/game.ts` |
| `GET /api/levels/:id` | `LevelAPI.getLevelConfig()` | `api/game.ts` |
| `GET /api/levels/progress/:userId` | `LevelAPI.getPlayerProgress()` | `api/game.ts` |
| `GET /api/levels/difficulty-curve` | `LevelAPI.getDifficultyCurve()` | `api/game.ts` |

### 2.3 排行榜相关 (`/api/leaderboard/*`)

| 服务端端点 | 客户端方法 | 文件 |
|------------|------------|------|
| `GET /api/leaderboard/level/:levelId` | `LeaderboardAPI.getLevelLeaderboard()` | `api/leaderboard.ts` |
| `GET /api/leaderboard/total` | `LeaderboardAPI.getTotalLeaderboard()` | `api/leaderboard.ts` |
| `GET /api/leaderboard/region/:region` | `LeaderboardAPI.getRegionLeaderboard()` | `api/leaderboard.ts` |
| `GET /api/leaderboard/rank/:userId` | `LeaderboardAPI.getPlayerRank()` | `api/leaderboard.ts` |

### 2.4 道具相关 (`/api/items/*`)

| 服务端端点 | 客户端方法 | 文件 |
|------------|------------|------|
| `GET /api/items/:userId` | `ItemsAPI.getPlayerItems()` | `api/items.ts` |
| `POST /api/items/use` | `ItemsAPI.useBomb()` | `api/items.ts` |
| `POST /api/items/use` | `ItemsAPI.useRefresh()` | `api/items.ts` |
| `POST /api/items/use` | `ItemsAPI.useTimeExtend()` | `api/items.ts` |
| `POST /api/items/use` | `ItemsAPI.useHint()` | `api/items.ts` |
| `POST /api/items/use` | `ItemsAPI.useRainbow()` | `api/items.ts` |

### 2.5 分数相关 (`/api/scores/*`)

| 服务端端点 | 客户端方法 | 文件 |
|------------|------------|------|
| `GET /api/scores/:userId` | `ScoreAPI.getPlayerScores()` | `api/score.ts` |
| `GET /api/scores/:userId/level/:levelId` | `ScoreAPI.getLevelScore()` | `api/score.ts` |

### 2.6 用户相关 (`/api/user/*`)

| 服务端端点 | 客户端方法 | 状态 |
|------------|------------|------|
| `POST /api/auth/login` | `UserAPI.login()` | ✅ 客户端实现 |
| `POST /api/auth/register` | `UserAPI.register()` | ✅ 客户端实现 |
| `GET /api/user/me` | `UserAPI.getCurrentUser()` | ✅ 客户端实现 |
| `PUT /api/user/me` | `UserAPI.updateProfile()` | ✅ 客户端实现 |
| `GET /api/user/:userId/friends` | `UserAPI.getFriends()` | ✅ 客户端实现 |
| `POST /api/user/:userId/friends` | `UserAPI.addFriend()` | ✅ 客户端实现 |
| `DELETE /api/user/:userId/friends/:friendId` | `UserAPI.removeFriend()` | ✅ 客户端实现 |
| `GET /api/user/search` | `UserAPI.searchUsers()` | ✅ 客户端实现 |

---

## 3. WebSocket对战协议

### 3.1 客户端实现 (`client/src/api/BattleClient.ts`)

| 功能 | 实现 | 说明 |
|------|------|------|
| 连接管理 | ✅ `BattleClient.connect()` | 带重连机制 |
| 心跳检测 | ✅ 自动ping/pong | 30秒间隔 |
| 消息处理 | ✅ 完整消息路由器 | 基于WsMessageType |
| 状态管理 | ✅ BattleState | 完整的对战状态 |

### 3.2 WebSocket消息映射

| 消息类型 | 客户端发送 | 客户端处理 | 服务端支持 |
|----------|------------|------------|------------|
| `room:create` | ✅ `createRoom()` | ✅ `handleRoomCreated()` | ✅ |
| `room:join` | ✅ `joinRoom()` | ✅ `handleRoomJoined()` | ✅ |
| `room:leave` | ✅ `leaveRoom()` | ✅ `handleRoomLeave()` | ✅ |
| `room:update` | - | ✅ `handleRoomUpdate()` | ✅ |
| `game:start` | ✅ `startGame()` | ✅ `handleGameStart()` | ✅ |
| `game:move` | ✅ `makeMove()` | ✅ `handleGameMove()` | ✅ |
| `game:sync` | ✅ `syncBoard()` | ✅ `handleGameSync()` | ✅ |
| `game:end` | - | ✅ `handleGameEnd()` | ✅ |
| `turn:start` | - | ✅ `handleTurnStart()` | ✅ |
| `turn:timeout` | - | ✅ `handleTurnTimeout()` | ✅ |
| `ping/pong` | ✅ 自动 | ✅ 自动 | ✅ |
| `error` | - | ✅ `handleError()` | ✅ |

---

## 4. 管理器集成

### 4.1 游戏状态管理 (`client/src/api/GameStateManager.ts`)

| 功能 | API对接 | 说明 |
|------|---------|------|
| 游戏开始 | `GameAPI.startGame()` | 支持离线模式 |
| 执行移动 | `GameAPI.makeMove()` | 支持离线模式 |
| 获取提示 | `GameAPI.getHint()` | |
| 道具使用 | `ItemsAPI.use*()` | 所有道具类型 |
| 分数提交 | 自动处理 | 游戏结束时 |
| 关卡进度 | `LevelAPI.getPlayerProgress()` | 缓存支持 |

### 4.2 排行榜管理 (`client/src/api/LeaderboardManager.ts`)

| 功能 | API对接 | 说明 |
|------|---------|------|
| 总排行榜 | `LeaderboardAPI.getTotalLeaderboard()` | 自动刷新 |
| 关卡排行榜 | `LeaderboardAPI.getLevelLeaderboard()` | 缓存支持 |
| 我的排名 | `LeaderboardAPI.getPlayerRank()` | |
| 附近排名 | `LeaderboardAPI.getNearbyRanks()` | |

### 4.3 社交管理 (`client/src/social/SocialManager.ts`)

| 功能 | API对接 | 说明 |
|------|---------|------|
| 好友列表 | `UserAPI.getFriends()` | API+本地缓存 |
| 添加好友 | `UserAPI.addFriend()` | 离线队列 |
| 移除好友 | `UserAPI.removeFriend()` | 离线队列 |
| 搜索用户 | `UserAPI.searchUsers()` | |
| 分享功能 | 本地实现 | 生成分享图 |
| 对战邀请 | WebSocket/待实现 | |

### 4.4 对战管理 (`client/src/multiplayer/MultiplayerManager.ts`)

| 功能 | 实现 | 说明 |
|------|------|------|
| 房间创建 | `BattleClient.createRoom()` | WebSocket |
| 房间加入 | `BattleClient.joinRoom()` | WebSocket |
| 游戏开始 | `BattleClient.startGame()` | WebSocket |
| 移动同步 | `BattleClient.makeMove()` | WebSocket |
| 对手显示 | `BattleState.opponentBoard` | 完整支持 |

---

## 5. 离线支持

### 5.1 缓存管理 (`client/src/api/cache.ts`)

| 功能 | 实现 | 说明 |
|------|------|------|
| 数据缓存 | ✅ `CacheManager.set/get` | TTL支持 |
| 离线队列 | ✅ 操作队列 | 自动同步 |
| 网络监听 | ✅ online/offline事件 | 自动切换 |

### 5.2 离线场景

| 场景 | 处理方式 |
|------|----------|
| 游戏开始(离线) | 生成本地会话 |
| 移动(离线) | 本地计算 |
| 游戏结束(离线) | 本地保存，队列同步 |
| 好友操作(离线) | 队列同步 |

---

## 6. 错误处理

### 6.1 错误类型 (`ApiError`)

| 错误码 | 处理策略 |
|--------|----------|
| 401 | 自动刷新token |
| 403 | 抛出权限错误 |
| 404 | 返回null/空数组 |
| 408 | 超时重试 |
| 500+ | 重试后抛出 |

### 6.2 重试策略

- 最大重试次数: 3次
- 退避策略: 指数退避 (1s, 2s, 4s)
- 超时: 10秒

---

## 7. 类型安全

### 7.1 共享类型

所有类型定义在 `server/src/types/index.ts`，客户端通过 `client/src/api/types.ts` 重新导出。

主要类型:
- `Gem`, `Position`, `Board`
- `LevelConfig`, `LevelProgress`
- `Item`, `ItemType`
- `LeaderboardEntry`
- `WsMessage`, `WsMessageType`
- `GameSession`, `MoveResult`

---

## 8. 使用示例

### 8.1 基础API调用
```typescript
import { GameAPI, LeaderboardAPI } from './api';

// 开始游戏
const session = await GameAPI.startGame('user123', 1);

// 执行移动
const result = await GameAPI.makeMove(session.sessionId, 
  { row: 0, col: 0 }, { row: 0, col: 1 }
);

// 获取排行榜
const leaderboard = await LeaderboardAPI.getTotalLeaderboard(100);
```

### 8.2 使用管理器
```typescript
import { GameStateManager, LeaderboardManager } from './api';

// 游戏状态管理
const gameManager = new GameStateManager('user123');
await gameManager.startGame(1);
await gameManager.makeMove(from, to);

// 排行榜管理
const lbManager = new LeaderboardManager('user123', { autoRefresh: true });
const ranks = await lbManager.getTotalLeaderboard();
```

### 8.3 WebSocket对战
```typescript
import { BattleClient } from './api';

const client = new BattleClient('user123', 'PlayerName');
await client.connect();

client.createRoom();
client.on('roomCreated', (room) => {
  console.log('Room created:', room.roomId);
});

client.on('gameStart', (data) => {
  // 游戏开始
});

// 执行移动
client.makeMove({ row: 0, col: 0 }, { row: 0, col: 1 });
```

---

## 9. 待完善项

| 功能 | 状态 | 说明 |
|------|------|------|
| 聊天功能 | ⏳ | WebSocket消息已定义，待实现 |
| 房间列表 | ⏳ | 服务端未提供API |
| 观战模式 | ⏳ | 待设计 |
| 排行榜实时推送 | ⏳ | 需要WebSocket支持 |

---

## 10. 文件清单

```
client/src/api/
├── index.ts              # 统一导出
├── types.ts              # API类型定义
├── client.ts             # HTTP客户端封装
├── cache.ts              # 离线缓存管理
├── game.ts               # 游戏/关卡API
├── leaderboard.ts        # 排行榜API
├── items.ts              # 道具API
├── score.ts              # 分数API
├── user.ts               # 用户API
├── BattleClient.ts       # WebSocket客户端
├── GameStateManager.ts   # 游戏状态管理
└── LeaderboardManager.ts # 排行榜管理

client/src/multiplayer/
└── MultiplayerManager.ts # 对战管理器(更新)

client/src/social/
└── SocialManager.ts      # 社交管理器(更新)
```

---

**完成日期**: 2026-04-08  
**版本**: v1.0
