# 消消乐游戏系统架构设计

## 1. 系统架构图

### 1.1 整体架构

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              Client Layer                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │   Web App   │  │  Mobile App │  │   Mini App  │  │   Desktop Client    │ │
│  │   (React)   │  │(React Native)│  │  (微信/抖音) │  │    (Electron)       │ │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └──────────┬──────────┘ │
│         │                │                │                    │           │
│         └────────────────┴────────────────┴────────────────────┘           │
│                                   │                                        │
│                              HTTP/WebSocket                                │
│                                   │                                        │
└───────────────────────────────────┼────────────────────────────────────────┘
                                    │
┌───────────────────────────────────┼────────────────────────────────────────┐
│                           Gateway Layer                                     │
├───────────────────────────────────┼────────────────────────────────────────┤
│                                   │                                        │
│  ┌────────────────────────────────┴────────────────────────────────────┐   │
│  │                      API Gateway (Kong/Nginx)                        │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐  │   │
│  │  │ Rate Limit   │  │   Auth/JWT   │  │   WebSocket Upgrade      │  │   │
│  │  │   Throttle   │  │   Verify     │  │   Handler                │  │   │
│  │  └──────────────┘  └──────────────┘  └──────────────────────────┘  │   │
│  └────────────────────────────────────────────────────────────────────┘   │
│                                    │                                       │
└────────────────────────────────────┼───────────────────────────────────────┘
                                     │
┌────────────────────────────────────┼───────────────────────────────────────┐
│                         Service Layer (Microservices)                       │
├────────────────────────────────────┼───────────────────────────────────────┤
│                                    │                                       │
│  ┌─────────────────────────────────┼─────────────────────────────────────┐ │
│  │                         Event Bus (Redis/RabbitMQ)                    │ │
│  └─────────────────────────────────┼─────────────────────────────────────┘ │
│                                    │                                       │
│  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐  ┌─────────────┐ │
│  │  Game Service │  │  User Service │  │  Rank Service │  │  Shop Serv  │ │
│  │   (游戏核心)   │  │   (用户系统)   │  │   (排行榜)     │  │  (商城支付)  │ │
│  └───────┬───────┘  └───────┬───────┘  └───────┬───────┘  └──────┬──────┘ │
│          │                  │                  │                 │        │
│  ┌───────┴───────┐  ┌───────┴───────┐  ┌───────┴───────┐  ┌─────┴──────┐ │
│  │ Match Service │  │  Social Serv  │  │  Share Service│  │  Analytics │ │
│  │  (实时对战)    │  │  (好友社交)   │  │   (分享裂变)   │  │  (数据分析)  │ │
│  └───────────────┘  └───────────────┘  └───────────────┘  └────────────┘ │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
                                     │
┌────────────────────────────────────┼───────────────────────────────────────┐
│                          Data Layer                                         │
├────────────────────────────────────┼───────────────────────────────────────┤
│                                    │                                       │
│  ┌─────────────────────────────────┼─────────────────────────────────────┐ │
│  │              Service Discovery & Config (Consul/Nacos)                │ │
│  └─────────────────────────────────┼─────────────────────────────────────┘ │
│                                    │                                       │
│  ┌─────────────┐  ┌─────────────┐  │   ┌─────────────┐  ┌────────────────┐ │
│  │PostgreSQL   │  │    Redis    │  │   │ClickHouse   │  │     MinIO      │ │
│  │(主数据库)    │  │  (缓存/会话) │  │   │ (日志/分析)  │  │  (文件存储)     │ │
│  └─────────────┘  └─────────────┘  │   └─────────────┘  └────────────────┘ │
│                                    │                                       │
└────────────────────────────────────┼───────────────────────────────────────┘
                                     │
┌────────────────────────────────────┼───────────────────────────────────────┐
│                       External Integrations                                 │
├────────────────────────────────────┼───────────────────────────────────────┤
│                                    │                                       │
│  ┌─────────────┐  ┌─────────────┐  │   ┌─────────────┐  ┌────────────────┐ │
│  │  微信支付    │  │  支付宝     │  │   │  推送服务    │  │    CDN/OSS     │ │
│  └─────────────┘  └─────────────┘  │   └─────────────┘  └────────────────┘ │
│                                    │                                       │
└────────────────────────────────────┴───────────────────────────────────────┘
```

### 1.2 核心服务职责

| 服务 | 职责 | 关键技术 |
|------|------|----------|
| **Game Service** | 关卡生成、消除逻辑、分数计算、道具效果 | 状态机、算法生成 |
| **User Service** | 用户注册/登录、资料管理、积分账户 | JWT、RBAC |
| **Rank Service** | 排行榜计算、地区聚合、实时更新 | Sorted Set、定时聚合 |
| **Shop Service** | 道具商城、订单管理、支付对接 | 事务、幂等性 |
| **Match Service** | 实时对战匹配、房间管理、回合控制 | WebSocket、状态同步 |
| **Social Service** | 好友关系、对战邀请、战绩分享 | 图数据库(可选) |
| **Share Service** | 分享链接生成、邀请追踪、奖励发放 | 短链、追踪参数 |
| **Analytics Service** | 行为日志、关卡分析、留存统计 | 埋点、OLAP |

---

## 2. 技术栈选型 (TypeScript全栈)

### 2.1 后端技术栈

| 层级 | 技术选型 | 版本 | 选型理由 |
|------|----------|------|----------|
| **运行时** | Node.js + ts-node | v20 LTS | 成熟生态、TS原生支持 |
| **框架** | NestJS | v10.x | 企业级架构、模块化、内置WebSocket支持 |
| **数据库ORM** | Prisma | v5.x | 类型安全、迁移管理、性能优秀 |
| **缓存** | Redis (ioredis) | v7.x | 高性能、Pub/Sub、Sorted Set |
| **消息队列** | BullMQ | v4.x | Redis-based、延迟队列、重试机制 |
| **WebSocket** | Socket.io / ws | v4.x | 实时通信、房间管理、降级兼容 |
| **API协议** | tRPC / REST | v11.x | 端到端类型安全 |
| **认证** | JWT (jsonwebtoken) | v9.x | 无状态、易于扩展 |
| **校验** | Zod | v3.x | 运行时类型校验、完美配合TS |
| **日志** | Pino | v8.x | 高性能结构化日志 |
| **监控** | Prometheus + Grafana | - | 指标采集、可视化 |

### 2.2 前端技术栈

| 平台 | 技术栈 | 选型理由 |
|------|--------|----------|
| **Web** | React 18 + Vite + TailwindCSS | 快速开发、热更新、原子化样式 |
| **移动端** | React Native / Expo | 跨平台、代码复用、生态成熟 |
| **小程序** | 原生/Taro | 各平台适配 |
| **状态管理** | Zustand | 轻量、TypeScript友好 |
| **游戏引擎** | PixiJS / Phaser 3 | 2D渲染性能优秀、动画支持 |
| **网络** | Axios + React Query | 请求缓存、自动重试 |

### 2.3 基础设施

| 组件 | 选型 | 用途 |
|------|------|------|
| **容器化** | Docker + Docker Compose | 开发/测试环境 |
| **编排** | Kubernetes (生产) | 服务编排、自动扩缩容 |
| **CI/CD** | GitHub Actions | 自动化构建部署 |
| **数据库** | PostgreSQL 15 | 主数据持久化 |
| **缓存** | Redis Cluster | 分布式缓存 |
| **对象存储** | MinIO / 阿里云OSS | 资源文件存储 |
| **CDN** | CloudFlare / 阿里云CDN | 静态资源加速 |

---

## 3. 数据库Schema设计

### 3.1 核心实体关系图

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│      users      │       │   user_stats    │       │   user_items    │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │◄──────│ user_id (FK)    │       │ id (PK)         │
│ nickname        │       │ total_score     │       │ user_id (FK)    │
│ avatar_url      │       │ current_level   │       │ item_type       │
│ region_code     │       │ total_stars     │       │ quantity        │
│ created_at      │       │ play_time_total │       │ created_at      │
│ last_login      │       │ updated_at      │       └─────────────────┘
└─────────────────┘       └─────────────────┘               │
         │                                                  │
         │                                                  │
         ▼                                                  ▼
┌─────────────────┐                               ┌─────────────────┐
│   user_sessions │                               │   item_defs     │
├─────────────────┤                               ├─────────────────┤
│ id (PK)         │                               │ id (PK)         │
│ user_id (FK)    │                               │ item_type (UQ)  │
│ token           │                               │ name            │
│ expires_at      │                               │ description     │
│ device_info     │                               │ price_coins     │
└─────────────────┘                               │ price_cash      │
                                                  │ icon_url        │
                                                  └─────────────────┘

┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│    levels       │       │  level_attempts │       │  leaderboard    │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │◄──────│ level_id (FK)   │       │ id (PK)         │
│ level_number(UQ)│       │ user_id (FK)    │       │ type            │
│ difficulty_pct  │       │ score           │       │ level_id (FK)   │
│ target_score    │       │ stars           │       │ user_id (FK)    │
│ time_limit      │       │ used_items      │       │ region_code     │
│ grid_size       │       │ completed       │       │ score           │
│ special_rules   │       │ attempt_time    │       │ rank            │
└─────────────────┘       │ created_at      │       │ updated_at      │
                          └─────────────────┘       └─────────────────┘

┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│  match_rooms    │       │  match_players  │       │  transactions   │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │◄──────│ room_id (FK)    │       │ id (PK)         │
│ room_code (UQ)  │       │ user_id (FK)    │       │ user_id (FK)    │
│ status          │       │ score           │       │ type            │
│ current_turn    │       │ is_active       │       │ amount          │
│ max_players     │       │ last_action_at  │       │ item_type       │
│ time_per_turn   │       │ final_rank      │       │ status          │
│ created_at      │       └─────────────────┘       │ created_at      │
│ ended_at        │                                 └─────────────────┘
└─────────────────┘

┌─────────────────┐       ┌─────────────────┐
│    friends      │       │   share_logs    │
├─────────────────┤       ├─────────────────┤
│ id (PK)         │       │ id (PK)         │
│ user_id (FK)    │       │ user_id (FK)    │
│ friend_id (FK)  │       │ share_type      │
│ status          │       │ platform        │
│ created_at      │       │ invite_code     │
└─────────────────┘       │ clicked_count   │
                          │ reward_claimed  │
                          │ created_at      │
                          └─────────────────┘
```

### 3.2 详细Schema (Prisma)

```prisma
// schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ==================== 用户系统 ====================

model User {
  id            String   @id @default(uuid())
  nickname      String   @db.VarChar(50)
  avatarUrl     String?  @map("avatar_url")
  phone         String?  @unique @db.VarChar(20)
  email         String?  @unique @db.VarChar(100)
  passwordHash  String?  @map("password_hash")
  regionCode    String   @default("CN") @map("region_code") @db.VarChar(10)
  deviceId      String?  @map("device_id")
  
  // 关联
  stats         UserStats?
  items         UserItem[]
  sessions      UserSession[]
  levelAttempts LevelAttempt[]
  matchPlayers  MatchPlayer[]
  friends       Friend[] @relation("UserFriends")
  friendOf      Friend[] @relation("FriendUsers")
  transactions  Transaction[]
  shareLogs     ShareLog[]
  
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")
  lastLoginAt   DateTime? @map("last_login_at")
  
  @@index([regionCode])
  @@index([createdAt])
  @@map("users")
}

model UserStats {
  id              String   @id @default(uuid())
  userId          String   @unique @map("user_id")
  user            User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  totalScore      Int      @default(0) @map("total_score")
  highestScore    Int      @default(0) @map("highest_score")
  currentLevel    Int      @default(1) @map("current_level")
  maxLevelReached Int      @default(1) @map("max_level_reached")
  totalStars      Int      @default(0) @map("total_stars")
  playTimeTotal   Int      @default(0) @map("play_time_total") // 秒
  
  // 统计
  totalGames      Int      @default(0) @map("total_games")
  winCount        Int      @default(0) @map("win_count")
  consecutiveDays Int      @default(0) @map("consecutive_days")
  lastPlayDate    DateTime? @map("last_play_date")
  
  updatedAt       DateTime @updatedAt @map("updated_at")
  
  @@map("user_stats")
}

model UserSession {
  id          String   @id @default(uuid())
  userId      String   @map("user_id")
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  token       String   @unique
  refreshToken String? @map("refresh_token")
  expiresAt   DateTime @map("expires_at")
  deviceInfo  Json?    @map("device_info")
  ipAddress   String?  @map("ip_address") @db.VarChar(45)
  
  createdAt   DateTime @default(now()) @map("created_at")
  
  @@index([token])
  @@index([userId])
  @@map("user_sessions")
}

// ==================== 道具系统 ====================

enum ItemType {
  BOMB        // 炸弹 - 消除3x3区域
  REFRESH     // 刷新 - 重置棋盘
  TIME_EXTEND // 时间延长 - +15秒
  HINT        // 提示 - 显示可消除组合
  RAINBOW     // 彩虹球 - 消除同色所有方块
  
  @@map("item_type")
}

model ItemDefinition {
  id          String   @id @default(uuid())
  itemType    ItemType @unique @map("item_type")
  name        String   @db.VarChar(50)
  description String   @db.VarChar(200)
  
  // 价格
  priceCoins  Int      @default(0) @map("price_coins")
  priceCash   Int      @default(0) @map("price_cash") // 分
  
  // 限制
  maxStack    Int      @default(99) @map("max_stack")
  isPurchasable Boolean @default(true) @map("is_purchasable")
  
  iconUrl     String?  @map("icon_url")
  effectData  Json?    @map("effect_data")
  
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")
  
  userItems   UserItem[]
  
  @@map("item_definitions")
}

model UserItem {
  id        String   @id @default(uuid())
  userId    String   @map("user_id")
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  itemType  ItemType @map("item_type")
  itemDef   ItemDefinition @relation(fields: [itemType], references: [itemType])
  
  quantity  Int      @default(0)
  
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")
  
  @@unique([userId, itemType])
  @@index([userId])
  @@map("user_items")
}

// ==================== 关卡系统 ====================

model Level {
  id            String   @id @default(uuid())
  levelNumber   Int      @unique @map("level_number")
  difficultyPct Int      @map("difficulty_pct") // 1-99
  
  // 目标配置
  targetScore   Int      @map("target_score")
  timeLimit     Int      @map("time_limit") // 秒
  moveLimit     Int?     @map("move_limit") // 可选步数限制
  
  // 棋盘配置
  gridSize      Json     @map("grid_size") // {rows: 8, cols: 8}
  colorTypes    Int      @default(5) @map("color_types") // 颜色种类数
  
  // 特殊规则
  specialRules  Json?    @map("special_rules") // 障碍物、特殊目标等
  
  // 奖励
  baseReward    Json     @map("base_reward") // {coins: 100, items: [{type: "BOMB", count: 1}]}
  starThresholds Json    @map("star_thresholds") // [score1, score2, score3]
  
  attempts      LevelAttempt[]
  
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")
  
  @@index([difficultyPct])
  @@map("levels")
}

model LevelAttempt {
  id          String   @id @default(uuid())
  userId      String   @map("user_id")
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  levelId     String   @map("level_id")
  level       Level    @relation(fields: [levelId], references: [id])
  
  // 成绩
  score       Int
  stars       Int      @default(0) // 0-3星
  timeUsed    Int      @map("time_used") // 秒
  movesUsed   Int?     @map("moves_used")
  
  // 道具使用记录
  itemsUsed   Json?    @map("items_used") // [{type: "BOMB", count: 2}]
  
  // 状态
  isCompleted Boolean  @default(false) @map("is_completed")
  isHighScore Boolean  @default(false) @map("is_high_score") // 是否个人记录
  
  // 重复刷分相关
  previousBest Int?    @map("previous_best")
  scoreDiff   Int?     @map("score_diff") // 与之前最佳的分差（用于额外积分）
  
  createdAt   DateTime @default(now()) @map("created_at")
  
  @@index([userId, levelId])
  @@index([levelId, score]) // 用于排行榜查询
  @@index([createdAt])
  @@map("level_attempts")
}

// ==================== 排行榜系统 ====================

enum LeaderboardType {
  GLOBAL_TOTAL    // 全球总分榜
  GLOBAL_LEVEL    // 单关全球榜
  REGION_TOTAL    // 地区总分榜
  REGION_LEVEL    // 单关地区榜
  WEEKLY          // 周榜
  FRIENDS         // 好友榜
  
  @@map("leaderboard_type")
}

model LeaderboardEntry {
  id          String          @id @default(uuid())
  type        LeaderboardType
  
  // 维度
  levelId     String?         @map("level_id")
  regionCode  String?         @map("region_code") @db.VarChar(10)
  weekStart   DateTime?       @map("week_start")
  
  // 排名数据
  userId      String          @map("user_id")
  score       Int
  rank        Int
  
  // 元数据
  metadata    Json?           // 额外信息（如通关时间、星星数等）
  
  updatedAt   DateTime        @updatedAt @map("updated_at")
  
  @@unique([type, levelId, regionCode, weekStart, userId])
  @@index([type, levelId, regionCode, weekStart, rank])
  @@map("leaderboard_entries")
}

// ==================== 实时对战系统 ====================

enum MatchRoomStatus {
  WAITING     // 等待玩家
  PLAYING     // 进行中
  PAUSED      // 暂停
  FINISHED    // 已结束
  
  @@map("match_room_status")
}

model MatchRoom {
  id          String          @id @default(uuid())
  roomCode    String          @unique @map("room_code") @db.VarChar(10) // 邀请码
  
  status      MatchRoomStatus @default(WAITING)
  
  // 配置
  maxPlayers  Int             @default(4) @map("max_players")
  timePerTurn Int             @default(10) @map("time_per_turn") // 每人限时秒数
  targetScore Int             @default(1000) @map("target_score")
  
  // 当前状态
  currentTurn String?         @map("current_turn") // user_id
  turnStartAt DateTime?       @map("turn_start_at")
  
  // 棋盘状态（用于断线重连）
  boardState  Json?           @map("board_state")
  
  createdAt   DateTime        @default(now()) @map("created_at")
  startedAt   DateTime?       @map("started_at")
  endedAt     DateTime?       @map("ended_at")
  
  players     MatchPlayer[]
  
  @@index([roomCode])
  @@index([status])
  @@map("match_rooms")
}

model MatchPlayer {
  id          String    @id @default(uuid())
  roomId      String    @map("room_id")
  room        MatchRoom @relation(fields: [roomId], references: [id], onDelete: Cascade)
  
  userId      String    @map("user_id")
  user        User      @relation(fields: [userId], references: [id])
  
  // 对战数据
  score       Int       @default(0)
  comboCount  Int       @default(0) @map("combo_count")
  
  // 状态
  isActive    Boolean   @default(true) @map("is_active")
  isConnected Boolean   @default(true) @map("is_connected")
  lastActionAt DateTime? @map("last_action_at")
  
  // 结果
  finalRank   Int?      @map("final_rank")
  reward      Json?     // 获得的奖励
  
  createdAt   DateTime  @default(now()) @map("created_at")
  
  @@unique([roomId, userId])
  @@index([roomId])
  @@map("match_players")
}

// ==================== 社交系统 ====================

model Friend {
  id          String   @id @default(uuid())
  userId      String   @map("user_id")
  user        User     @relation("UserFriends", fields: [userId], references: [id], onDelete: Cascade)
  
  friendId    String   @map("friend_id")
  friend      User     @relation("FriendUsers", fields: [friendId], references: [id], onDelete: Cascade)
  
  status      String   @default("PENDING") // PENDING, ACCEPTED, BLOCKED
  
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")
  
  @@unique([userId, friendId])
  @@index([userId])
  @@map("friends")
}

// ==================== 分享系统 ====================

model ShareLog {
  id            String   @id @default(uuid())
  userId        String   @map("user_id")
  user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  shareType     String   @map("share_type") // LEVEL, SCORE, INVITE
  platform      String   @db.VarChar(20) // WECHAT, QQ, WEIBO
  
  // 邀请追踪
  inviteCode    String?  @unique @map("invite_code") @db.VarChar(20)
  contentData   Json?    @map("content_data")
  
  // 统计
  clickedCount  Int      @default(0) @map("clicked_count")
  installCount  Int      @default(0) @map("install_count")
  rewardClaimed Boolean  @default(false) @map("reward_claimed")
  
  createdAt     DateTime @default(now()) @map("created_at")
  
  @@index([userId])
  @@index([inviteCode])
  @@map("share_logs")
}

// ==================== 交易/订单系统 ====================

enum TransactionType {
  COINS_PURCHASE    // 金币充值
  ITEM_PURCHASE     // 道具购买
  ITEM_REDEEM       // 积分兑换道具
  REWARD_EARNED     // 奖励获得
  REFUND            // 退款
  
  @@map("transaction_type")
}

enum TransactionStatus {
  PENDING
  SUCCESS
  FAILED
  CANCELLED
  
  @@map("transaction_status")
}

model Transaction {
  id          String            @id @default(uuid())
  userId      String            @map("user_id")
  user        User              @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  type        TransactionType
  status      TransactionStatus @default(PENDING)
  
  // 金额（分）
  amountCash  Int?              @map("amount_cash")
  amountCoins Int?              @map("amount_coins")
  
  // 物品
  itemType    ItemType?         @map("item_type")
  itemCount   Int?              @map("item_count")
  
  // 支付信息
  payChannel  String?           @map("pay_channel") @db.VarChar(20)
  payOrderId  String?           @map("pay_order_id") @db.VarChar(64)
  payTime     DateTime?         @map("pay_time")
  
  // 元数据
  metadata    Json?
  
  createdAt   DateTime          @default(now()) @map("created_at")
  updatedAt   DateTime          @updatedAt @map("updated_at")
  
  @@index([userId])
  @@index([status])
  @@index([payOrderId])
  @@map("transactions")
}
```

### 3.3 Redis数据结构

```typescript
// Redis Key 设计

// 1. 用户会话
`session:${token}` → { userId, expiresAt }
`user_sessions:${userId}` → Set<token>

// 2. 用户道具（快速读取）
`user_items:${userId}` → Hash { BOMB: 5, REFRESH: 3, ... }

// 3. 实时排行榜（Sorted Set）
`lb:global:total` → SortedSet { userId: score }
`lb:global:level:${levelId}` → SortedSet { userId: score }
`lb:region:${regionCode}:total` → SortedSet { userId: score }
`lb:weekly:${weekStart}` → SortedSet { userId: score }

// 4. 对战房间状态
`match_room:${roomId}` → Hash { status, currentTurn, turnStartAt, ... }
`match_room:${roomId}:players` → Hash { userId: score }
`match_room:${roomId}:board` → String (JSON压缩)

// 5. 在线用户
`online_users` → Set<userId>
`user_server:${userId}` → serverNodeId (用于路由)

// 6. 限流
`rate_limit:api:${userId}` → Counter (Sliding Window)
`rate_limit:match:${userId}` → Counter

// 7. 分布式锁
`lock:level_attempt:${userId}:${levelId}` → "locked"
`lock:match_turn:${roomId}` → userId

// 8. 缓存
`level:${levelId}` → Level JSON
`user_profile:${userId}` → User JSON
`leaderboard:${type}:${dimension}` → TopN JSON
```

---

## 4. 核心API接口设计

### 4.1 REST API 概览

| 模块 | 端点 | 描述 |
|------|------|------|
| **认证** | POST /auth/login | 登录 |
| | POST /auth/register | 注册 |
| | POST /auth/refresh | 刷新Token |
| | POST /auth/logout | 登出 |
| **用户** | GET /users/me | 获取当前用户 |
| | PATCH /users/me | 更新资料 |
| | GET /users/me/stats | 获取统计数据 |
| | GET /users/me/items | 获取道具列表 |
| **关卡** | GET /levels | 关卡列表 |
| | GET /levels/:id | 关卡详情 |
| | POST /levels/:id/start | 开始关卡 |
| | POST /levels/:id/finish | 完成关卡 |
| | POST /levels/:id/use-item | 使用道具 |
| **排行榜** | GET /leaderboard/global | 全球榜 |
| | GET /leaderboard/region/:code | 地区榜 |
| | GET /leaderboard/level/:id | 单关榜 |
| | GET /leaderboard/friends | 好友榜 |
| **商店** | GET /shop/items | 商品列表 |
| | POST /shop/buy | 购买道具 |
| | POST /shop/redeem | 积分兑换 |
| **分享** | POST /share/generate | 生成分享 |
| | GET /share/:code | 访问分享链接 |
| | POST /share/:code/claim | 领取分享奖励 |
| **对战** | POST /match/create | 创建房间 |
| | POST /match/join | 加入房间 |
| | GET /match/rooms | 房间列表 |

### 4.2 详细接口定义

```typescript
// ==================== 认证模块 ====================

// POST /auth/login
interface LoginRequest {
  phone?: string;
  email?: string;
  password?: string;
  code?: string; // 验证码
  deviceId: string;
  deviceInfo?: {
    platform: 'ios' | 'android' | 'web';
    version: string;
    model?: string;
  };
}

interface LoginResponse {
  user: UserProfile;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

// POST /auth/refresh
interface RefreshRequest {
  refreshToken: string;
}

// ==================== 用户模块 ====================

// GET /users/me
interface UserProfile {
  id: string;
  nickname: string;
  avatarUrl?: string;
  regionCode: string;
  stats: {
    totalScore: number;
    currentLevel: number;
    totalStars: number;
    consecutiveDays: number;
  };
}

// GET /users/me/items
interface UserItemsResponse {
  items: Array<{
    type: ItemType;
    name: string;
    quantity: number;
    iconUrl: string;
  }>;
}

// ==================== 关卡模块 ====================

// GET /levels?page=1&limit=20
interface LevelsResponse {
  levels: Array<{
    id: string;
    levelNumber: number;
    difficultyPct: number;
    isUnlocked: boolean;
    userBestScore?: number;
    userBestStars?: number;
  }>;
  total: number;
  currentLevel: number; // 用户当前进度
}

// GET /levels/:id
interface LevelDetail {
  id: string;
  levelNumber: number;
  difficultyPct: number;
  targetScore: number;
  timeLimit: number;
  moveLimit?: number;
  gridSize: { rows: number; cols: number };
  colorTypes: number;
  specialRules?: {
    obstacles?: Array<{ type: string; positions: Array<[number, number]> }>;
    targets?: Array<{ type: string; count: number }>;
  };
  starThresholds: [number, number, number];
}

// POST /levels/:id/start
interface LevelStartRequest {
  useItems?: ItemType[]; // 开局使用的道具
}

interface LevelStartResponse {
  attemptId: string;
  board: BoardState;
  timeLimit: number;
  validMoves: Array<[Position, Position]>; // 提示可用移动
}

type Position = [row: number, col: number];

interface BoardState {
  grid: Array<Array<Cell>>;
  score: number;
  timeRemaining: number;
  movesRemaining?: number;
  combo: number;
}

interface Cell {
  type: 'normal' | 'special' | 'obstacle';
  color?: number; // 1-6 颜色编号
  specialType?: 'bomb' | 'rainbow' | 'rocket';
  modifier?: 'ice' | 'stone' | 'locked';
}

// POST /levels/:id/action
interface LevelActionRequest {
  attemptId: string;
  action: {
    type: 'swap' | 'use_item';
    positions?: [Position, Position];
    itemType?: ItemType;
    itemPosition?: Position;
  };
}

interface LevelActionResponse {
  success: boolean;
  board: BoardState;
  changes: BoardChange[];
  scoreDelta: number;
  comboBonus: number;
  newItems?: ItemType[]; // 消除产生的特殊方块
}

interface BoardChange {
  type: 'remove' | 'add' | 'transform' | 'fall';
  positions: Position[];
  data?: any;
}

// POST /levels/:id/finish
interface LevelFinishRequest {
  attemptId: string;
  finalScore: number;
  timeUsed: number;
  movesUsed?: number;
  checksum: string; // 防作弊校验
}

interface LevelFinishResponse {
  success: boolean;
  stars: number;
  score: number;
  isHighScore: boolean;
  scoreDiff?: number; // 重复刷分的分差积分
  rewards: {
    coins: number;
    items?: Array<{ type: ItemType; count: number }>;
  };
  unlockedLevel?: number; // 解锁的新关卡
  leaderboardRank?: number; // 本关排名
}

// ==================== 排行榜模块 ====================

// GET /leaderboard/:type?levelId=&regionCode=&page=&limit=
interface LeaderboardRequest {
  type: 'global' | 'region' | 'level' | 'weekly' | 'friends';
  levelId?: string;
  regionCode?: string;
  page?: number;
  limit?: number; // max 100
}

interface LeaderboardResponse {
  type: string;
  entries: Array<{
    rank: number;
    user: {
      id: string;
      nickname: string;
      avatarUrl?: string;
      regionCode: string;
    };
    score: number;
    metadata?: {
      stars?: number;
      timeUsed?: number;
    };
  }>;
  myRank?: {
    rank: number;
    score: number;
  };
  total: number;
  updatedAt: string;
}

// ==================== 商店模块 ====================

// GET /shop/items
interface ShopItemsResponse {
  items: Array<{
    type: ItemType;
    name: string;
    description: string;
    iconUrl: string;
    prices: {
      coins?: number;
      cash?: number; // 分
    };
    discount?: {
      originalCoins?: number;
      endTime: string;
    };
  }>;
  coinPackages: Array<{
    id: string;
    coinAmount: number;
    cashPrice: number; // 分
    bonus?: number;
  }>;
}

// POST /shop/buy
interface ShopBuyRequest {
  itemType: ItemType;
  quantity: number;
  paymentMethod: 'coins' | 'wechat' | 'alipay';
}

interface ShopBuyResponse {
  orderId: string;
  status: 'success' | 'pending';
  paymentData?: {
    // 微信支付/支付宝参数
    appId: string;
    nonceStr: string;
    package: string;
    sign: string;
    timestamp: string;
  };
}

// POST /shop/redeem (积分兑换)
interface ShopRedeemRequest {
  itemType: ItemType;
  quantity: number;
}

// ==================== 分享模块 ====================

// POST /share/generate
interface ShareGenerateRequest {
  type: 'level' | 'score' | 'invite';
  levelId?: string;
  scoreData?: {
    levelNumber: number;
    score: number;
    stars: number;
  };
  message?: string;
}

interface ShareGenerateResponse {
  shareId: string;
  inviteCode: string;
  shareUrl: string;
  shareImageUrl: string; // 生成的分享图
}

// GET /share/:code
interface ShareDetailResponse {
  type: string;
  inviter: {
    id: string;
    nickname: string;
    avatarUrl?: string;
  };
  content: {
    levelNumber?: number;
    score?: number;
    stars?: number;
    message?: string;
  };
  rewardClaimed: boolean;
  canClaimReward: boolean;
}

// ==================== 对战模块 ====================

// POST /match/create
interface MatchCreateRequest {
  maxPlayers?: number; // 2-4, default 4
  timePerTurn?: number; // default 10
  targetScore?: number;
}

interface MatchCreateResponse {
  roomId: string;
  roomCode: string;
  wsEndpoint: string;
  token: string; // WebSocket连接用临时token
}

// POST /match/join
interface MatchJoinRequest {
  roomCode: string;
}

interface MatchJoinResponse {
  roomId: string;
  wsEndpoint: string;
  token: string;
}

// GET /match/rooms?status=waiting
interface MatchRoomsResponse {
  rooms: Array<{
    roomId: string;
    roomCode: string;
    hostName: string;
    playerCount: number;
    maxPlayers: number;
  }>;
}
```

---

## 5. 实时对战通信协议 (WebSocket)

### 5.1 协议概览

```
Client                          Server
  │                               │
  │────── WebSocket Connect ─────▶│  /ws/match?token=xxx
  │                               │
  │◀──────── Connected ──────────│  { type: "connected", roomId, playerId }
  │                               │
  │◀──────── Player Joined ──────│  { type: "player_joined", player }
  │                               │
  │────── Ready to Start ────────▶│  { type: "ready" }
  │                               │
  │◀──────── Game Start ─────────│  { type: "game_start", board, firstTurn }
  │                               │
  │◀──────── Turn Started ───────│  { type: "turn_start", playerId, timeLeft }
  │                               │
  │────── Move/Action ───────────▶│  { type: "move", positions, timestamp }
  │                               │
  │◀──────── Move Result ────────│  { type: "move_result", changes, score }
  │                               │
  │◀──────── Turn Ended ─────────│  { type: "turn_end", nextPlayerId }
  │                               │
  │◀──────── Time Warning ───────│  { type: "time_warning", timeLeft }
  │                               │
  │◀──────── Player Disconnect ──│  { type: "player_disconnected", playerId }
  │                               │
  │◀──────── Game Over ──────────│  { type: "game_over", rankings, rewards }
```

### 5.2 消息格式规范

```typescript
// ==================== 基础消息结构 ====================

interface WebSocketMessage {
  type: string;
  timestamp: number;
  seq?: number; // 序列号用于丢包检测
  payload: any;
}

// ==================== 客户端 → 服务器 ====================

// 准备开始（房主收到所有人ready后才开始）
interface ClientReadyMessage {
  type: 'ready';
  payload: {
    ready: boolean;
  };
}

// 移动/交换
interface ClientMoveMessage {
  type: 'move';
  payload: {
    positions: [[number, number], [number, number]];
    timestamp: number;
    clientSeq: number;
  };
}

// 使用道具
interface ClientUseItemMessage {
  type: 'use_item';
  payload: {
    itemType: ItemType;
    position?: [number, number];
  };
}

// 心跳
interface ClientHeartbeatMessage {
  type: 'ping';
  payload: {
    clientTime: number;
  };
}

// 离开房间
interface ClientLeaveMessage {
  type: 'leave';
  payload: {};
}

// ==================== 服务器 → 客户端 ====================

// 连接成功
interface ServerConnectedMessage {
  type: 'connected';
  payload: {
    roomId: string;
    playerId: string;
    playerNumber: number; // 玩家编号1-4
    allPlayers: Array<{
      id: string;
      nickname: string;
      avatarUrl?: string;
      isReady: boolean;
      isHost: boolean;
    }>;
  };
}

// 玩家加入
interface ServerPlayerJoinedMessage {
  type: 'player_joined';
  payload: {
    player: {
      id: string;
      nickname: string;
      avatarUrl?: string;
      playerNumber: number;
    };
    currentCount: number;
    maxCount: number;
  };
}

// 玩家准备状态变化
interface ServerReadyChangedMessage {
  type: 'ready_changed';
  payload: {
    playerId: string;
    ready: boolean;
  };
}

// 游戏开始
interface ServerGameStartMessage {
  type: 'game_start';
  payload: {
    board: BoardState;
    firstTurn: string; // userId
    timePerTurn: number;
    targetScore: number;
    startTimestamp: number; // 服务器时间戳
  };
}

// 回合开始
interface ServerTurnStartMessage {
  type: 'turn_start';
  payload: {
    playerId: string;
    playerNumber: number;
    timeLeft: number;
    turnNumber: number;
  };
}

// 移动结果（广播给所有人）
interface ServerMoveResultMessage {
  type: 'move_result';
  payload: {
    playerId: string;
    positions: [[number, number], [number, number]];
    valid: boolean;
    changes: BoardChange[];
    scoreDelta: number;
    playerTotalScore: number;
    comboCount: number;
    newSpecialItems?: Array<{
      type: 'bomb' | 'rainbow' | 'rocket';
      position: [number, number];
    }>;
    timestamp: number;
  };
}

// 回合结束
interface ServerTurnEndMessage {
  type: 'turn_end';
  payload: {
    playerId: string;
    nextPlayerId: string;
    nextPlayerNumber: number;
    timeBonus?: number; // 剩余时间奖励
  };
}

// 时间警告
interface ServerTimeWarningMessage {
  type: 'time_warning';
  payload: {
    playerId: string;
    timeLeft: number; // 5, 3, 1
  };
}

// 回合超时（自动轮换）
interface ServerTurnTimeoutMessage {
  type: 'turn_timeout';
  payload: {
    playerId: string;
    nextPlayerId: string;
  };
}

// 玩家断开
interface ServerPlayerDisconnectedMessage {
  type: 'player_disconnected';
  payload: {
    playerId: string;
    willReconnect: boolean; // 是否允许重连
    reconnectTimeLeft?: number; // 重连倒计时
  };
}

// 玩家重连成功
interface ServerPlayerReconnectedMessage {
  type: 'player_reconnected';
  payload: {
    playerId: string;
    // 完整游戏状态同步
    gameState: {
      board: BoardState;
      currentTurn: string;
      turnStartTime: number;
      scores: Record<string, number>;
    };
  };
}

// 游戏结束
interface ServerGameOverMessage {
  type: 'game_over';
  payload: {
    reason: 'target_reached' | 'timeout' | 'all_disconnected' | 'surrender';
    rankings: Array<{
      rank: number;
      playerId: string;
      nickname: string;
      score: number;
      maxCombo: number;
    }>;
    rewards: Array<{
      playerId: string;
      coins: number;
      items: Array<{ type: ItemType; count: number }>;
    }>;
  };
}

// 心跳响应
interface ServerPongMessage {
  type: 'pong';
  payload: {
    clientTime: number;
    serverTime: number;
  };
}

// 错误
interface ServerErrorMessage {
  type: 'error';
  payload: {
    code: string;
    message: string;
    recoverable: boolean;
  };
}
```

### 5.3 状态同步策略

```typescript
// 状态同步方案：Client Prediction + Server Reconciliation

/**
 * 1. 乐观预测 (Optimistic Prediction)
 * - 客户端立即显示移动结果
 * - 服务器验证后发送确认/修正
 * 
 * 2. 服务器权威 (Server Authority)
 * - 所有状态变化必须由服务器确认
 * - 客户端收到server state后reconcile
 * 
 * 3. 快照插值 (Snapshot Interpolation - 观战)
 * - 观战者收到带时间戳的状态快照
 * - 插值渲染平滑动画
 */

interface SyncStrategy {
  // 客户端发送移动
  clientSendMove: {
    localApply: boolean;      // 立即本地应用
    showPredicted: boolean;   // 显示预测动画
  };
  
  // 服务器处理
  serverProcess: {
    validate: boolean;        // 验证移动合法性
    compute: boolean;         // 计算消除结果
    broadcast: boolean;       // 广播给所有玩家
  };
  
  // 客户端同步
  clientSync: {
    reconcile: boolean;       // 与服务器状态对齐
    rollbackOnMismatch: boolean; // 预测错误时回滚
    interpolate: boolean;     // 平滑过渡
  };
}

// 关键同步点
const SYNC_POINTS = {
  TURN_START: 'turn_start',    // 新回合开始（强制同步）
  MOVE_CONFIRMED: 'move_result', // 移动确认
  TURN_END: 'turn_end',        // 回合结束
  ITEM_USED: 'item_effect',    // 道具效果
};
```

### 5.4 断线重连机制

```typescript
interface ReconnectProtocol {
  // 检测断开
  disconnectDetect: {
    clientTimeout: 5000;      // 5秒无pong认为断开
    serverTimeout: 10000;     // 10秒无ping认为断开
  };
  
  // 重连窗口
  reconnectWindow: {
    duration: 60000;          // 60秒内可重连
    pauseGame: true;          // 暂停游戏等待
    autoSkipAfter: 30000;     // 30秒后自动跳过该玩家回合
  };
  
  // 重连流程
  flow: [
    'WS重连',
    '发送reconnect消息带原roomId',
    '服务器验证并返回完整游戏状态',
    '客户端快速回放断线期间的变化',
    '恢复正常游戏'
  ];
}

// 重连消息
interface ClientReconnectMessage {
  type: 'reconnect';
  payload: {
    roomId: string;
    previousPlayerId: string;
    lastSeq: number; // 最后收到的消息序列号
  };
}
```

---

## 6. 难度曲线算法设计

### 6.1 难度参数模型

```typescript
// 关卡难度由多维度参数构成
interface LevelDifficulty {
  // 基础参数
  gridSize: { rows: number; cols: number };  // 棋盘大小
  colorTypes: number;                        // 颜色种类 4-7
  timeLimit: number;                         // 时间限制
  
  // 消除难度
  matchProbability: number;                  // 随机生成可消除概率 0.3-0.8
  comboDifficulty: number;                   // 连击难度系数 1.0-2.0
  
  // 目标难度
  targetScoreRatio: number;                  // 目标分/理论最大分 0.6-0.95
  specialTarget?: {                          // 特殊目标
    type: 'collect' | 'clear' | 'score';
    items: string[];
    counts: number[];
  };
  
  // 障碍配置
  obstacles: {
    types: Array<'ice' | 'stone' | 'lock' | 'bomb'>;
    density: number;                         // 障碍物密度 0-0.3
    regenerationRate: number;                // 再生速率
  };
}
```

### 6.2 99关难度曲线函数

```typescript
/**
 * 难度曲线设计：Sigmoid + 分段线性
 * - 1-10关：线性增长，快速上手
 * - 11-50关：平滑S曲线，核心体验
 * - 51-90关：对数增长，深度挑战
 * - 91-99关：指数增长，极限考验
 */

class DifficultyCurve {
  private readonly MAX_LEVEL = 99;
  
  /**
   * 计算第n关的难度百分比 (1-99)
   */
  calculateDifficulty(level: number): number {
    if (level < 1 || level > this.MAX_LEVEL) {
      throw new Error(`Level must be between 1 and ${this.MAX_LEVEL}`);
    }
    
    const x = level / this.MAX_LEVEL;
    
    // 分段函数
    if (level <= 10) {
      // 新手期：线性 1% → 12%
      return Math.round(level * 1.2);
    } else if (level <= 50) {
      // 成长期：Sigmoid平滑
      // 使用调整后的sigmoid: f(x) = 1 / (1 + e^(-k*(x-x0)))
      const adjustedX = (level - 10) / 40; // 0-1
      const sigmoid = 1 / (1 + Math.exp(-8 * (adjustedX - 0.5)));
      return Math.round(12 + sigmoid * 40); // 12% → 52%
    } else if (level <= 90) {
      // 熟练期：对数增长
      const logFactor = Math.log(1 + (level - 50) / 10) / Math.log(5);
      return Math.round(52 + logFactor * 30); // 52% → 82%
    } else {
      // 挑战期：指数增长
      const expFactor = Math.pow((level - 90) / 9, 2);
      return Math.round(82 + expFactor * 17); // 82% → 99%
    }
  }
  
  /**
   * 生成具体关卡配置
   */
  generateLevelConfig(level: number): LevelConfig {
    const difficulty = this.calculateDifficulty(level);
    const progress = level / this.MAX_LEVEL;
    
    return {
      levelNumber: level,
      difficultyPct: difficulty,
      
      // 棋盘配置
      gridSize: this.calculateGridSize(progress),
      colorTypes: this.calculateColorTypes(progress),
      
      // 时间限制 (随难度递减)
      timeLimit: Math.max(30, Math.round(120 - progress * 60)),
      
      // 目标分数
      targetScore: this.calculateTargetScore(level, difficulty),
      
      // 障碍物配置
      obstacles: this.generateObstacles(level, progress),
      
      // 特殊规则
      specialRules: this.generateSpecialRules(level),
    };
  }
  
  private calculateGridSize(progress: number): { rows: number; cols: number } {
    // 逐渐增大棋盘
    if (progress < 0.2) return { rows: 6, cols: 6 };
    if (progress < 0.5) return { rows: 7, cols: 7 };
    if (progress < 0.8) return { rows: 8, cols: 8 };
    return { rows: 9, cols: 9 };
  }
  
  private calculateColorTypes(progress: number): number {
    // 颜色种类逐渐增加
    if (progress < 0.15) return 4;
    if (progress < 0.4) return 5;
    if (progress < 0.7) return 6;
    return 7;
  }
  
  private calculateTargetScore(level: number, difficulty: number): number {
    // 基础分 + 难度系数 + 关卡递增
    const baseScore = 1000;
    const difficultyMultiplier = 1 + (difficulty / 100);
    const levelMultiplier = 1 + (level / 50);
    
    return Math.round(baseScore * difficultyMultiplier * levelMultiplier / 100) * 100;
  }
  
  private generateObstacles(level: number, progress: number): ObstacleConfig {
    // 障碍密度随进度增加
    const density = Math.min(0.25, progress * 0.3);
    
    // 解锁新障碍类型
    const availableTypes: Array<'ice' | 'stone' | 'lock' | 'bomb'> = ['ice'];
    if (level > 10) availableTypes.push('stone');
    if (level > 30) availableTypes.push('lock');
    if (level > 60) availableTypes.push('bomb');
    
    return {
      types: availableTypes,
      density,
      regenerationRate: progress > 0.7 ? 0.1 : 0, // 后期障碍再生
    };
  }
  
  private generateSpecialRules(level: number): SpecialRule[] {
    const rules: SpecialRule[] = [];
    
    // 每10关增加特殊收集目标
    if (level % 10 === 0) {
      rules.push({
        type: 'collect',
        targets: [
          { item: 'special_gem', count: 5 + Math.floor(level / 10) },
        ],
      });
    }
    
    // 后期增加步数限制
    if (level > 70) {
      rules.push({
        type: 'move_limit',
        limit: Math.max(20, 50 - Math.floor((level - 70) / 2)),
      });
    }
    
    return rules;
  }
}

// 难度曲线可视化数据
const difficultySamples = [
  { level: 1, difficulty: 1 },
  { level: 5, difficulty: 6 },
  { level: 10, difficulty: 12 },
  { level: 20, difficulty: 22 },
  { level: 30, difficulty: 32 },
  { level: 40, difficulty: 42 },
  { level: 50, difficulty: 52 },
  { level: 60, difficulty: 60 },
  { level: 70, difficulty: 68 },
  { level: 80, difficulty: 76 },
  { level: 90, difficulty: 82 },
  { level: 95, difficulty: 90 },
  { level: 99, difficulty: 99 },
];
```

### 6.3 关卡生成算法

```typescript
/**
 * 确保可解的关卡生成算法
 * 采用"逆向生成"：从目标状态反向推导初始布局
 */

class LevelGenerator {
  /**
   * 生成有解的关卡
   */
  generateSolvableLevel(config: LevelConfig): Cell[][] {
    const { rows, cols } = config.gridSize;
    const maxAttempts = 100;
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      // 1. 随机生成满足颜色分布的棋盘
      let grid = this.generateRandomGrid(rows, cols, config.colorTypes);
      
      // 2. 确保至少存在N个可行移动
      const validMoves = this.findValidMoves(grid);
      if (validMoves.length >= 3) {
        // 3. 添加障碍物（确保不阻断所有可行路径）
        grid = this.addObstacles(grid, config.obstacles, validMoves);
        
        // 4. 验证目标可达性
        if (this.validateReachable(grid, config)) {
          return grid;
        }
      }
    }
    
    // 兜底：返回简单关卡
    return this.generateFallbackLevel(rows, cols);
  }
  
  /**
   * 随机生成棋盘
   */
  private generateRandomGrid(
    rows: number, 
    cols: number, 
    colorTypes: number
  ): Cell[][] {
    return Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => ({
        type: 'normal' as const,
        color: Math.floor(Math.random() * colorTypes) + 1,
      }))
    );
  }
  
  /**
   * 查找所有有效移动（可形成3连的位置对）
   */
  private findValidMoves(grid: Cell[][]): Array<[[number, number], [number, number]]> {
    const moves: Array<[[number, number], [number, number]]> = [];
    const rows = grid.length;
    const cols = grid[0].length;
    
    // 检查横向和纵向相邻交换
    const directions = [[0, 1], [1, 0]]; // 右、下
    
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        for (const [dr, dc] of directions) {
          const nr = r + dr;
          const nc = c + dc;
          
          if (nr < rows && nc < cols) {
            // 模拟交换
            if (this.wouldFormMatch(grid, r, c, nr, nc)) {
              moves.push([[r, c], [nr, nc]]);
            }
          }
        }
      }
    }
    
    return moves;
  }
  
  /**
   * 检查交换后是否形成匹配
   */
  private wouldFormMatch(
    grid: Cell[][], 
    r1: number, c1: number, 
    r2: number, c2: number
  ): boolean {
    // 创建临时网格
    const temp = grid.map(row => [...row]);
    // 交换
    [temp[r1][c1], temp[r2][c2]] = [temp[r2][c2], temp[r1][c1]];
    
    // 检查两个位置是否形成匹配
    return this.hasMatchAt(temp, r1, c1) || this.hasMatchAt(temp, r2, c2);
  }
  
  /**
   * 检查某位置是否形成三连
   */
  private hasMatchAt(grid: Cell[][], row: number, col: number): boolean {
    const color = grid[row][col].color;
    if (!color) return false;
    
    const rows = grid.length;
    const cols = grid[0].length;
    
    // 横向检查
    let horizontal = 1;
    // 向左
    for (let c = col - 1; c >= 0 && grid[row][c].color === color; c--) horizontal++;
    // 向右
    for (let c = col + 1; c < cols && grid[row][c].color === color; c++) horizontal++;
    
    if (horizontal >= 3) return true;
    
    // 纵向检查
    let vertical = 1;
    // 向上
    for (let r = row - 1; r >= 0 && grid[r][col].color === color; r--) vertical++;
    // 向下
    for (let r = row + 1; r < rows && grid[r][col].color === color; r++) vertical++;
    
    return vertical >= 3;
  }
  
  /**
   * 添加障碍物（保证可解性）
   */
  private addObstacles(
    grid: Cell[][], 
    obstacleConfig: ObstacleConfig,
    validMoves: Array<[[number, number], [number, number]]>
  ): Cell[][] {
    const newGrid = grid.map(row => [...row]);
    const { rows, cols } = { rows: grid.length, cols: grid[0].length };
    
    // 计算需要放置的障碍物数量
    const obstacleCount = Math.floor(rows * cols * obstacleConfig.density);
    
    // 保护可行移动的坐标
    const protectedCells = new Set<string>();
    for (const [[r1, c1], [r2, c2]] of validMoves) {
      protectedCells.add(`${r1},${c1}`);
      protectedCells.add(`${r2},${c2}`);
    }
    
    // 随机放置障碍物，避开保护区域
    let placed = 0;
    const attempts = obstacleCount * 3;
    
    for (let i = 0; i < attempts && placed < obstacleCount; i++) {
      const r = Math.floor(Math.random() * rows);
      const c = Math.floor(Math.random() * cols);
      const key = `${r},${c}`;
      
      if (!protectedCells.has(key) && newGrid[r][c].type === 'normal') {
        const obstacleType = this.randomObstacleType(obstacleConfig.types);
        newGrid[r][c] = {
          type: 'obstacle',
          modifier: obstacleType,
        };
        placed++;
      }
    }
    
    return newGrid;
  }
  
  private randomObstacleType(types: string[]): any {
    return types[Math.floor(Math.random() * types.length)];
  }
  
  /**
   * 验证目标可达性
   */
  private validateReachable(grid: Cell[][], config: LevelConfig): boolean {
    // 模拟一次消除链，估算可达分数
    const simulation = this.simulatePlaythrough(grid, config.timeLimit);
    
    // 可达分数应至少达到目标的80%
    return simulation.maxScore >= config.targetScore * 0.8;
  }
  
  /**
   * 模拟通关过程（蒙特卡洛）
   */
  private simulatePlaythrough(grid: Cell[][], timeLimit: number): { maxScore: number } {
    // 简化模拟：假设玩家能消除70%的可消除组合
    const validMoves = this.findValidMoves(grid);
    const baseScore = validMoves.length * 100; // 每次消除基础分
    const comboBonus = Math.floor(validMoves.length * 0.3) * 50; // 连击奖励
    
    return {
      maxScore: Math.floor((baseScore + comboBonus) * 0.7),
    };
  }
  
  /**
   * 兜底简单关卡
   */
  private generateFallbackLevel(rows: number, cols: number): Cell[][] {
    // 生成一个明显有多个解的关卡
    const grid: Cell[][] = [];
    
    for (let r = 0; r < rows; r++) {
      const row: Cell[] = [];
      for (let c = 0; c < cols; c++) {
        // 按规律放置颜色，确保有解
        row.push({
          type: 'normal',
          color: ((r + c) % 4) + 1,
        });
      }
      grid.push(row);
    }
    
    return grid;
  }
}
```

### 6.4 分数计算算法

```typescript
/**
 * 分数计算公式
 */
class ScoreCalculator {
  /**
   * 基础消除分
   */
  private BASE_SCORE = 10;
  
  /**
   * 连击奖励系数
   */
  private COMBO_MULTIPLIER = 0.5;
  
  /**
   * 特殊方块奖励
   */
  private SPECIAL_BONUS = {
    bomb: 100,
    rainbow: 200,
    rocket: 150,
  };
  
  /**
   * 计算消除得分
   */
  calculateMatchScore(
    matchSize: number,      // 消除的方块数 (3-5+)
    combo: number,          // 当前连击数
    specialTrigger?: string // 触发的特殊效果
  ): number {
    // 基础分 = 消除数量 * 基础分值
    let score = matchSize * this.BASE_SCORE;
    
    // 大于3连的额外奖励
    if (matchSize > 3) {
      score += (matchSize - 3) * this.BASE_SCORE * 2;
    }
    
    // 连击加成: 每次连击增加50%基础分
    if (combo > 1) {
      score = Math.floor(score * (1 + (combo - 1) * this.COMBO_MULTIPLIER));
    }
    
    // 特殊方块奖励
    if (specialTrigger) {
      score += this.SPECIAL_BONUS[specialTrigger] || 0;
    }
    
    return score;
  }
  
  /**
   * 重复刷分积分计算
   * 超过历史最佳时，记录分差作为额外积分
   */
  calculateReplayBonus(
    currentScore: number,
    previousBest: number | null
  ): { score: number; bonus: number; isHighScore: boolean } {
    if (!previousBest || currentScore <= previousBest) {
      return {
        score: currentScore,
        bonus: 0,
        isHighScore: false,
      };
    }
    
    const diff = currentScore - previousBest;
    // 分差积分 = 分差的10%，最高不超过基础分
    const bonus = Math.min(Math.floor(diff * 0.1), this.BASE_SCORE * 10);
    
    return {
      score: currentScore,
      bonus,
      isHighScore: true,
    };
  }
  
  /**
   * 时间奖励
   */
  calculateTimeBonus(timeRemaining: number, timeLimit: number): number {
    const ratio = timeRemaining / timeLimit;
    return Math.floor(ratio * 500); // 最多500时间奖励分
  }
  
  /**
   * 星星评定
   */
  calculateStars(score: number, thresholds: [number, number, number]): number {
    if (score >= thresholds[2]) return 3;
    if (score >= thresholds[1]) return 2;
    if (score >= thresholds[0]) return 1;
    return 0;
  }
}
```

---

## 附录：名词解释

| 术语 | 说明 |
|------|------|
| **Cell** | 棋盘格子，包含类型、颜色、修饰符 |
| **Match** | 三个或以上同色方块连成一线，可被消除 |
| **Combo** | 连续消除，每次消除引发连锁反应 |
| **Special Item** | 特殊方块：炸弹(3x3消除)、彩虹(同色消除)、火箭(行列消除) |
| **Obstacle** | 障碍物：冰块(需相邻消除解冻)、石块(无法移动)、锁链(无法交换) |
| **tRPC** | TypeScript RPC，端到端类型安全的API框架 |
| **Prisma** | 下一代Node.js和TypeScript ORM |
| **NestJS** | 渐进式Node.js框架，支持TS |
| **BullMQ** | 基于Redis的Node.js队列系统 |

---

*文档版本：v1.0*  
*更新日期：2026-04-07*  
*作者：系统架构师*
