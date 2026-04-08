# Match3 游戏测试文档

## 测试体系概览

本项目建立了完整的测试体系，涵盖服务端单元测试、API集成测试、WebSocket测试、客户端单元测试和端到端(E2E)测试。

## 目录结构

```
match3-game/
├── server/
│   ├── tests/
│   │   ├── unit/                 # 服务端单元测试
│   │   │   ├── GameEngine.test.ts
│   │   │   ├── ScoreSystem.test.ts
│   │   │   ├── LevelSystem.test.ts
│   │   │   ├── ItemSystem.test.ts
│   │   │   ├── BattleSystem.test.ts
│   │   │   └── LeaderboardSystem.test.ts
│   │   ├── integration/          # API集成测试
│   │   │   ├── api.test.ts
│   │   │   └── websocket.test.ts
│   │   └── fixtures/             # 测试数据
│   │       └── index.ts
│   ├── jest.config.js            # Jest配置
│   └── .env.test                 # 测试环境变量
├── client/
│   ├── tests/
│   │   ├── unit/                 # 客户端单元测试
│   │   │   ├── Board.test.ts
│   │   │   ├── EventEmitter.test.ts
│   │   │   └── GameState.test.ts
│   │   └── e2e/                  # E2E测试
│   │       └── game.spec.ts
│   └── vitest.config.ts          # Vitest配置
├── .github/workflows/
│   └── ci.yml                    # GitHub Actions CI配置
└── docs/
    └── TESTING.md                # 本文件
```

## 服务端测试

### 技术栈
- **测试框架**: Jest + ts-jest
- **覆盖率工具**: Istanbul (内置Jest)
- **HTTP测试**: supertest
- **WebSocket测试**: ws

### 运行测试

```bash
# 进入服务端目录
cd server

# 安装依赖
npm install

# 运行所有测试
npm test

# 仅运行单元测试
npm run test:unit

# 仅运行集成测试
npm run test:integration

# 运行测试并生成覆盖率报告
npm run test:coverage
```

### 测试覆盖率目标

| 类别 | 目标覆盖率 |
|------|-----------|
| 分支(Branches) | ≥ 70% |
| 函数(Functions) | ≥ 70% |
| 行(Lines) | ≥ 70% |
| 语句(Statements) | ≥ 70% |

### 单元测试详情

#### GameEngine.test.ts (游戏核心引擎)
- 棋盘创建和初始化
- 匹配检测（水平、垂直、T型、L型）
- 宝石交换逻辑
- 重力下落机制
- 连锁反应处理
- 道具效果（炸弹、彩虹球）
- 棋盘刷新

#### ScoreSystem.test.ts (积分系统)
- 基础得分计算
- 连击倍数计算
- 连锁反应奖励
- 特殊宝石奖励
- 关卡完成奖励
- 星级计算
- 重复刷分机制
- 玩家分数记录和查询

#### LevelSystem.test.ts (关卡系统)
- 关卡配置生成
- 难度曲线算法
- 障碍物生成
- 时间限制
- 玩家进度管理
- 关卡解锁机制

#### ItemSystem.test.ts (道具系统)
- 道具初始化和管理
- 道具使用（炸弹、刷新、时间延长、提示、彩虹球）
- 道具购买
- 新手礼包
- 每日奖励

#### BattleSystem.test.ts (实时对战)
- 房间创建和管理
- 玩家加入/离开
- 游戏开始/结束
- 回合制逻辑
- 计时器
- 消息处理

#### LeaderboardSystem.test.ts (排行榜)
- 分数更新
- 排行榜查询
- 玩家排名
- 附近排名
- 地区排行榜
- 日榜/周榜
- 数据清理

### 集成测试详情

#### api.test.ts (HTTP API测试)
- 健康检查端点
- 关卡相关API
- 游戏会话API
- 道具API
- 排行榜API
- 分数API
- CORS支持

#### websocket.test.ts (WebSocket测试)
- 连接建立
- Ping/Pong消息
- 房间管理（创建、加入、离开）
- 游戏流程
- 错误处理

## 客户端测试

### 技术栈
- **测试框架**: Vitest
- **覆盖率工具**: v8
- **DOM环境**: jsdom
- **E2E框架**: Playwright

### 运行测试

```bash
# 进入客户端目录
cd client

# 安装依赖
npm install

# 运行单元测试（开发模式）
npm run test

# 运行单元测试（一次性）
npm run test:run

# 运行测试并生成覆盖率报告
npm run test:coverage

# 运行E2E测试
npx playwright test

# 运行特定浏览器的E2E测试
npx playwright test --project=chromium
```

### 单元测试详情

#### Board.test.ts (棋盘逻辑)
- 棋盘初始化
- 宝石创建
- 点击处理
- 相邻性检查
- 宝石交换
- 匹配检测
- 重力下落
- 填充空位
- 洗牌
- 道具应用

#### EventEmitter.test.ts (事件系统)
- 事件监听
- 事件移除
- 单次监听
- 多参数传递
- 边缘情况

#### GameState.test.ts (游戏状态)
- 状态初始化
- 关卡管理
- 分数管理
- 步数管理
- 时间管理
- 连击管理
- 宝石选择
- 道具管理
- 货币管理
- 导航
- 暂停/恢复
- 游戏结束

### E2E测试详情

使用Playwright进行端到端测试：

- **主菜单**: 导航、按钮交互
- **关卡选择**: 关卡网格显示、选择
- **游戏棋盘**: 棋盘渲染、UI元素、宝石交互
- **游戏道具**: 道具按钮显示
- **暂停恢复**: 暂停菜单
- **游戏完成**: 胜利/失败界面
- **响应式设计**: 移动端/平板适配
- **性能**: 加载时间、帧率

## CI/CD集成

### GitHub Actions配置

工作流文件: `.github/workflows/ci.yml`

包含以下任务:
1. **服务端单元测试** - 运行所有服务端单元测试
2. **服务端集成测试** - 运行API和WebSocket集成测试
3. **服务端覆盖率** - 生成并上传覆盖率报告
4. **客户端单元测试** - 运行客户端单元测试
5. **客户端覆盖率** - 生成并上传覆盖率报告
6. **E2E测试** - 使用Playwright运行端到端测试
7. **类型检查** - TypeScript类型验证
8. **Lint检查** - 代码风格检查

### 触发条件
- Push到 `main` 或 `develop` 分支
- Pull Request到 `main` 或 `develop` 分支

## 测试环境

### 服务端测试环境
- **Node.js**: >= 18
- **Redis**: 使用内存Redis或mock
- **数据库**: 使用独立测试数据库（如有需要）

### 客户端测试环境
- **Node.js**: >= 18
- **浏览器**: Chromium, Firefox, WebKit (Playwright)

## 最佳实践

### 编写测试的原则
1. **单一职责**: 每个测试只测试一个功能点
2. **独立性**: 测试之间不应相互依赖
3. **可重复性**: 在任何环境下都能重复运行
4. **快速执行**: 测试应该快速完成
5. **清晰命名**: 测试描述应该清晰表达测试目的

### Mock策略
- **Redis**: 使用Jest mock
- **外部API**: 使用nock或直接mock
- **随机数**: 使用固定种子确保可重复
- **时间**: 使用Jest fake timers

### 覆盖率报告
- 服务端: `server/coverage/lcov-report/index.html`
- 客户端: `client/coverage/index.html`

## 故障排除

### 常见问题

#### 服务端测试
```bash
# 如果Redis连接失败，确保Redis已启动或使用mock
docker run -d -p 6379:6379 redis:7-alpine

# 或者在测试中强制使用mock
REDIS_MOCK=true npm test
```

#### 客户端测试
```bash
# 如果Vitest报错，尝试重新安装
rm -rf node_modules package-lock.json
npm install

# E2E测试需要安装浏览器
npx playwright install
```

#### E2E测试
```bash
# 确保服务端已启动
npm run dev:server

# 或者使用webServer自动启动
npx playwright test
```

## 扩展测试

### 添加新测试

1. **服务端单元测试**: 在 `server/tests/unit/` 添加 `.test.ts` 文件
2. **集成测试**: 在 `server/tests/integration/` 添加测试
3. **客户端单元测试**: 在 `client/tests/unit/` 添加 `.test.ts` 文件
4. **E2E测试**: 在 `client/tests/e2e/` 添加 `.spec.ts` 文件

### 测试数据

使用 `server/tests/fixtures/index.ts` 提供的工具函数:
- `createBoardWithHorizontalMatch()`
- `createBoardWithVerticalMatch()`
- `createMockLevelConfig()`
- `createMockMatchResult()`
- 等等

## 持续改进

### 待优化项
- [ ] 增加更多边界情况测试
- [ ] 完善E2E测试覆盖更多场景
- [ ] 添加性能基准测试
- [ ] 增加视觉回归测试
- [ ] 实现测试并行化以加快CI速度
