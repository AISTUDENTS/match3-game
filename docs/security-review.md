# 消消乐游戏安全审查报告

**审查日期**: 2026-04-07  
**审查范围**: 支付系统、游戏逻辑、对战系统、数据安全  
**审查状态**: ⚠️ 高风险 - 多项安全措施待实现

---

## 1. 支付安全审查

### 1.1 充值接口防篡改

**风险等级**: 🔴 高危

**现状分析**:
- 当前项目处于骨架阶段，`server/src/items/` 目录为空
- 支付模块尚未实现

**安全要求**:
```typescript
// ✅ 推荐的支付验证流程
interface PaymentOrder {
  orderId: string;        // 服务端生成的唯一订单号
  userId: string;
  amount: number;         // 单位：分，整数
  productId: string;
  timestamp: number;
  nonce: string;          // 防重放攻击
  signature: string;      // HMAC-SHA256签名
}

// 服务端签名验证
function verifyPaymentSignature(order: PaymentOrder, secret: string): boolean {
  const payload = `${order.orderId}:${order.userId}:${order.amount}:${order.productId}:${order.timestamp}:${order.nonce}`;
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(order.signature),
    Buffer.from(expectedSig)
  );
}
```

**必须实现的安全控制**:
1. **服务端生成订单**: 客户端只能发起请求，订单金额、商品信息必须由服务端决定
2. **签名验证**: 所有支付相关请求必须携带服务端可验证的签名
3. **金额校验**: 服务端必须二次验证支付金额与商品定价是否匹配
4. **回调验证**: 支付平台回调必须验证来源IP、签名、订单状态

---

### 1.2 积分变动防负数/溢出

**风险等级**: 🔴 高危

**现状分析**:
- 积分系统尚未实现
- 缺少数据类型定义

**安全要求**:
```typescript
// ✅ 安全的积分操作类
class PointsManager {
  private readonly MAX_POINTS = 2_147_483_647;  // int32上限
  private readonly MIN_POINTS = 0;

  async addPoints(userId: string, amount: number): Promise<Result<void>> {
    // 1. 输入验证
    if (!Number.isInteger(amount) || amount <= 0) {
      return { success: false, error: 'INVALID_AMOUNT' };
    }

    return await db.transaction(async (trx) => {
      // 2. 行级锁防止并发问题
      const user = await trx('users')
        .where('id', userId)
        .forUpdate()  // 关键：加锁
        .first('points');

      if (!user) return { success: false, error: 'USER_NOT_FOUND' };

      // 3. 溢出检查
      if (user.points > this.MAX_POINTS - amount) {
        return { success: false, error: 'POINTS_OVERFLOW' };
      }

      const newPoints = user.points + amount;

      // 4. 更新积分
      await trx('users')
        .where('id', userId)
        .update({ points: newPoints });

      // 5. 记录日志
      await trx('points_log').insert({
        userId,
        change: amount,
        balance: newPoints,
        type: 'ADD',
        createdAt: new Date()
      });

      return { success: true };
    });
  }

  async deductPoints(userId: string, amount: number): Promise<Result<void>> {
    if (!Number.isInteger(amount) || amount <= 0) {
      return { success: false, error: 'INVALID_AMOUNT' };
    }

    return await db.transaction(async (trx) => {
      const user = await trx('users')
        .where('id', userId)
        .forUpdate()
        .first('points');

      if (!user) return { success: false, error: 'USER_NOT_FOUND' };

      // 关键：负数检查
      if (user.points < amount) {
        return { success: false, error: 'INSUFFICIENT_POINTS' };
      }

      const newPoints = user.points - amount;

      await trx('users')
        .where('id', userId)
        .update({ points: newPoints });

      await trx('points_log').insert({
        userId,
        change: -amount,
        balance: newPoints,
        type: 'DEDUCT',
        createdAt: new Date()
      });

      return { success: true };
    });
  }
}
```

**关键措施**:
1. 数据库字段使用 `BIGINT` 或 `DECIMAL(20, 0)`
2. 所有积分操作必须在事务中进行
3. 使用 `SELECT FOR UPDATE` 防止并发竞态
4. 操作前后记录完整日志

---

### 1.3 道具购买事务一致性

**风险等级**: 🟡 中危

**安全要求**:
```typescript
// ✅ 道具购买原子操作
async purchaseItem(userId: string, itemId: string, quantity: number): Promise<Result<void>> {
  const item = await db('items').where('id', itemId).first();
  if (!item) return { success: false, error: 'ITEM_NOT_FOUND' };

  const totalCost = item.price * quantity;

  return await db.transaction(async (trx) => {
    // 1. 扣除积分（带锁）
    const user = await trx('users')
      .where('id', userId)
      .forUpdate()
      .first('points');

    if (user.points < totalCost) {
      throw new Error('INSUFFICIENT_POINTS');  // 触发回滚
    }

    await trx('users')
      .where('id', userId)
      .decrement('points', totalCost);

    // 2. 增加道具
    const existingItem = await trx('user_items')
      .where({ userId, itemId })
      .forUpdate()
      .first();

    if (existingItem) {
      await trx('user_items')
        .where({ userId, itemId })
        .increment('quantity', quantity);
    } else {
      await trx('user_items').insert({
        userId,
        itemId,
        quantity
      });
    }

    // 3. 记录交易
    await trx('purchase_history').insert({
      userId,
      itemId,
      quantity,
      totalCost,
      createdAt: new Date()
    });

    return { success: true };
  });
}
```

---

### 1.4 防重复提交/幂等性

**风险等级**: 🟡 中危

**安全要求**:
```typescript
// ✅ 幂等性控制
class IdempotencyManager {
  // Redis实现：SET key value NX EX 60
  async checkAndLock(idempotencyKey: string, ttlSeconds: number = 60): Promise<boolean> {
    const result = await redis.set(
      `idempotency:${idempotencyKey}`,
      'processing',
      'NX',  // 仅当key不存在时才设置
      'EX', ttlSeconds
    );
    return result === 'OK';
  }

  async markCompleted(idempotencyKey: string, result: any, ttlHours: number = 24): Promise<void> {
    await redis.setex(
      `idempotency:${idempotencyKey}:result`,
      ttlHours * 3600,
      JSON.stringify(result)
    );
  }

  async getResult(idempotencyKey: string): Promise<any | null> {
    const cached = await redis.get(`idempotency:${idempotencyKey}:result`);
    return cached ? JSON.parse(cached) : null;
  }
}

// 使用示例
app.post('/purchase', async (req, res) => {
  const { itemId, idempotencyKey } = req.body;

  // 1. 检查是否已有结果
  const cachedResult = await idempotencyManager.getResult(idempotencyKey);
  if (cachedResult) {
    return res.json(cachedResult);  // 直接返回缓存结果
  }

  // 2. 获取处理锁
  const locked = await idempotencyManager.checkAndLock(idempotencyKey);
  if (!locked) {
    return res.status(429).json({ error: 'REQUEST_PROCESSING' });
  }

  try {
    // 3. 执行业务逻辑
    const result = await purchaseItem(req.userId, itemId);

    // 4. 缓存结果
    await idempotencyManager.markCompleted(idempotencyKey, result);

    return res.json(result);
  } catch (error) {
    // 失败时清除锁，允许重试
    await redis.del(`idempotency:${idempotencyKey}`);
    throw error;
  }
});
```

---

## 2. 游戏安全审查

### 2.1 服务端校验所有移动合法性

**风险等级**: 🔴 高危

**现状分析**:
- `server/src/engine/` 目录为空
- 游戏核心逻辑尚未实现

**安全要求**:
```typescript
// ✅ 服务端移动验证
class GameEngine {
  private board: Gem[][];
  private boardSize: number;

  // 验证移动是否合法
  validateMove(from: Position, to: Position): ValidationResult {
    // 1. 边界检查
    if (!this.isValidPosition(from) || !this.isValidPosition(to)) {
      return { valid: false, error: 'OUT_OF_BOUNDS' };
    }

    // 2. 相邻检查
    if (!this.isAdjacent(from, to)) {
      return { valid: false, error: 'NOT_ADJACENT' };
    }

    // 3. 模拟移动并检查是否产生消除
    const simulatedBoard = this.simulateMove(from, to);
    const matches = this.findMatches(simulatedBoard);

    if (matches.length === 0) {
      return { valid: false, error: 'NO_MATCH' };
    }

    return { valid: true, matches };
  }

  // 处理移动（必须在验证通过后调用）
  async executeMove(userId: string, from: Position, to: Position): Promise<MoveResult> {
    // 关键：服务端重新验证，不信任客户端
    const validation = this.validateMove(from, to);
    if (!validation.valid) {
      await this.logCheatAttempt(userId, 'INVALID_MOVE', { from, to });
      throw new Error('INVALID_MOVE');
    }

    // 执行消除、计算分数
    const score = this.calculateScore(validation.matches);
    this.applyBoardChanges(validation.matches);

    return {
      score,
      matches: validation.matches,
      newGems: this.fillEmptySpaces()
    };
  }
}
```

**关键原则**:
1. **绝不信任客户端**: 所有移动必须在服务端重新验证
2. **状态服务端维护**: 游戏棋盘状态只在服务端维护
3. **客户端仅显示**: 客户端只负责渲染和用户输入

---

### 2.2 防外挂/修改器

**风险等级**: 🔴 高危

**安全要求**:
```typescript
// ✅ 服务端权威架构
class GameSession {
  private state: GameState;
  private moveHistory: MoveRecord[] = [];
  private startTime: number;
  private lastMoveTime: number;

  // 初始化游戏（服务端生成随机棋盘）
  static create(userId: string, level: number): GameSession {
    return new GameSession({
      id: generateUUID(),
      userId,
      board: BoardGenerator.generate(level),  // 服务端生成
      score: 0,
      moves: 0,
      startTime: Date.now()
    });
  }

  // 处理移动
  async processMove(move: ClientMove): Promise<ServerMoveResult> {
    // 1. 时间检查（防加速外挂）
    const now = Date.now();
    const timeSinceLastMove = now - this.lastMoveTime;
    if (timeSinceLastMove < 100) {  // 人类不可能在100ms内完成一次移动
      await this.flagSuspicious(userId, 'SPEED_HACK', { timeSinceLastMove });
    }

    // 2. 移动次数检查
    this.moveHistory.push({
      from: move.from,
      to: move.to,
      timestamp: now,
      clientBoardHash: move.boardHash  // 客户端上报的棋盘哈希
    });

    // 3. 棋盘状态校验
    const serverBoardHash = this.calculateBoardHash();
    if (serverBoardHash !== move.boardHash) {
      // 客户端棋盘与服务端不同步 = 可能使用了修改器
      await this.flagSuspicious(userId, 'BOARD_MISMATCH', {
        expected: serverBoardHash,
        received: move.boardHash
      });
      throw new Error('BOARD_MISMATCH');
    }

    // 4. 执行移动（使用服务端状态）
    const result = this.engine.executeMove(this.userId, move.from, move.to);

    this.lastMoveTime = now;
    return result;
  }
}
```

**防外挂措施清单**:

| 检测类型 | 实现方式 | 风险等级 |
|---------|---------|---------|
| 内存修改 | 服务端维护唯一真实状态 | 🔴 高 |
| 加速外挂 | 移动间隔时间检查 | 🟡 中 |
| 自动脚本 | 人机验证/行为模式分析 | 🟡 中 |
| 棋盘篡改 | 定期同步校验哈希 | 🔴 高 |
| 分数篡改 | 分数完全由服务端计算 | 🔴 高 |

---

### 2.3 分数提交防伪造

**风险等级**: 🔴 高危

**安全要求**:
```typescript
// ❌ 危险的客户端上报
app.post('/submit-score', (req, res) => {
  const { score } = req.body;  // 客户端可以直接修改！
  await saveScore(req.userId, score);
});

// ✅ 安全的服务端计算
class ScoreManager {
  // 分数只能在游戏过程中累积，不能一次性提交
  async addScore(sessionId: string, moveScore: number): Promise<void> {
    const session = await this.getSession(sessionId);

    // 1. 验证单次移动分数上限
    const maxScorePerMove = this.calculateMaxPossibleScore(session.level);
    if (moveScore > maxScorePerMove) {
      await this.banUser(session.userId, 'SCORE_OVERFLOW');
      throw new Error('INVALID_SCORE');
    }

    // 2. 累加分数
    session.score += moveScore;
    session.moves++;

    // 3. 记录详细日志
    await db('score_log').insert({
      sessionId,
      userId: session.userId,
      moveNumber: session.moves,
      moveScore,
      totalScore: session.score,
      boardState: JSON.stringify(session.board),
      timestamp: new Date()
    });

    await this.saveSession(session);
  }

  // 游戏结束时结算
  async finalizeGame(sessionId: string): Promise<FinalScore> {
    const session = await this.getSession(sessionId);

    // 验证游戏完整性
    const isValid = await this.validateGameIntegrity(session);
    if (!isValid) {
      await this.flagForReview(session);
      throw new Error('GAME_INTEGRITY_FAILED');
    }

    // 保存最终分数
    await db('leaderboard').insert({
      userId: session.userId,
      score: session.score,
      moves: session.moves,
      level: session.level,
      playedAt: new Date(session.startTime)
    });

    return { score: session.score, verified: true };
  }
}
```

---

### 2.4 防刷分机制

**风险等级**: 🟡 中危

**安全要求**:
```typescript
// ✅ 防刷分系统
class AntiCheatSystem {
  // 速率限制
  async checkRateLimit(userId: string): Promise<boolean> {
    const key = `game_rate:${userId}`;
    const count = await redis.incr(key);

    if (count === 1) {
      await redis.expire(key, 3600);  // 1小时窗口
    }

    // 每小时最多30局
    if (count > 30) {
      await this.flagSuspicious(userId, 'RATE_LIMIT_EXCEEDED');
      return false;
    }

    return true;
  }

  // 行为模式分析
  async analyzeBehavior(session: GameSession): Promise<RiskScore> {
    const moves = session.moveHistory;

    // 1. 平均思考时间
    const avgThinkTime = this.calculateAvgThinkTime(moves);
    if (avgThinkTime < 500) {  // 平均每次移动少于500ms
      return { score: 80, reason: 'TOO_FAST' };
    }

    // 2. 移动模式检测（过于规律的间隔可能是脚本）
    const intervalVariance = this.calculateIntervalVariance(moves);
    if (intervalVariance < 0.1) {  // 间隔变化太小
      return { score: 70, reason: 'ROBOT_LIKE_PATTERN' };
    }

    // 3. 胜率异常检测
    const recentWinRate = await this.getRecentWinRate(session.userId, 24);
    if (recentWinRate > 0.95) {  // 95%胜率异常
      return { score: 60, reason: 'ABNORMAL_WIN_RATE' };
    }

    return { score: 0, reason: null };
  }

  // 重复游戏检测（相同棋盘/相同移动序列）
  async detectReplayAttack(session: GameSession): Promise<boolean> {
    const moveHash = crypto.createHash('sha256')
      .update(JSON.stringify(session.moveHistory))
      .digest('hex');

    const exists = await redis.sismember('move_hashes', moveHash);
    if (exists) {
      return true;  // 发现重复游戏
    }

    await redis.sadd('move_hashes', moveHash);
    await redis.expire('move_hashes', 86400);  // 保留24小时
    return false;
  }
}
```

---

## 3. 对战安全审查

### 3.1 WebSocket连接认证

**风险等级**: 🔴 高危

**现状分析**:
- `server/src/battle/` 目录为空

**安全要求**:
```typescript
// ✅ 安全的WebSocket认证
import { WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';

const wss = new WebSocketServer({ port: 8080 });

wss.on('connection', async (ws, req) => {
  try {
    // 1. 从URL参数或header获取token
    const url = new URL(req.url!, `http://${req.headers.host}`);
    const token = url.searchParams.get('token');

    if (!token) {
      ws.close(1008, 'AUTH_REQUIRED');
      return;
    }

    // 2. 验证JWT
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;

    // 3. 检查token是否被吊销
    const isRevoked = await redis.sismember('revoked_tokens', decoded.jti);
    if (isRevoked) {
      ws.close(1008, 'TOKEN_REVOKED');
      return;
    }

    // 4. 单点登录检查
    const currentSession = await redis.get(`ws_session:${decoded.userId}`);
    if (currentSession && currentSession !== decoded.sessionId) {
      // 同一账号在其他地方登录，踢出旧连接
      await kickUserSession(decoded.userId);
    }

    // 5. 绑定用户信息到连接
    (ws as any).userId = decoded.userId;
    (ws as any).sessionId = decoded.sessionId;

    await redis.setex(`ws_session:${decoded.userId}`, 3600, decoded.sessionId);

    ws.on('message', async (data) => {
      // 所有消息处理都可以信任 ws.userId
      await handleGameMessage(ws, data);
    });

  } catch (error) {
    ws.close(1008, 'AUTH_FAILED');
  }
});

// 心跳检测连接有效性
setInterval(async () => {
  wss.clients.forEach(async (ws) => {
    if (!(ws as any).isAlive) {
      ws.terminate();
      return;
    }
    (ws as any).isAlive = false;
    ws.ping();
  });
}, 30000);
```

---

### 3.2 防作弊（移动超时、非法操作）

**风险等级**: 🔴 高危

**安全要求**:
```typescript
// ✅ 对战房间安全控制
class BattleRoom {
  private players: Map<string, PlayerState>;
  private currentTurn: string;
  private turnStartTime: number;
  private readonly TURN_TIMEOUT = 30000;  // 30秒超时
  private gameState: 'waiting' | 'playing' | 'finished';

  constructor(roomId: string) {
    this.roomId = roomId;
    this.players = new Map();
    this.gameState = 'waiting';
  }

  async handleMove(playerId: string, move: MoveData): Promise<void> {
    // 1. 验证游戏状态
    if (this.gameState !== 'playing') {
      throw new Error('GAME_NOT_STARTED');
    }

    // 2. 验证轮到该玩家
    if (this.currentTurn !== playerId) {
      await this.logCheat(playerId, 'NOT_YOUR_TURN');
      throw new Error('NOT_YOUR_TURN');
    }

    // 3. 验证移动是否超时
    const elapsed = Date.now() - this.turnStartTime;
    if (elapsed > this.TURN_TIMEOUT) {
      // 超时，强制结束回合
      await this.handleTimeout(playerId);
      return;
    }

    // 4. 服务端重新验证移动合法性
    const validation = this.gameEngine.validateMove(move.from, move.to);
    if (!validation.valid) {
      await this.logCheat(playerId, 'INVALID_MOVE', { move });
      // 第一次警告，第二次判负
      await this.addStrike(playerId);
      throw new Error('INVALID_MOVE');
    }

    // 5. 执行移动
    const result = this.gameEngine.executeMove(move.from, move.to);

    // 6. 广播给所有玩家（包含完整游戏状态）
    this.broadcast({
      type: 'MOVE_RESULT',
      playerId,
      move,
      result,
      nextTurn: this.getNextPlayer(),
      timestamp: Date.now()
    });

    // 7. 切换回合
    this.switchTurn();
  }

  // 防止客户端时间篡改：以服务端时间为准
  private startTurnTimer(): void {
    this.turnStartTime = Date.now();

    // 服务端强制超时
    setTimeout(() => {
      if (Date.now() - this.turnStartTime >= this.TURN_TIMEOUT) {
        this.handleTimeout(this.currentTurn);
      }
    }, this.TURN_TIMEOUT + 1000);  // 给网络延迟留余量
  }
}
```

---

### 3.3 房间权限验证

**风险等级**: 🟡 中危

**安全要求**:
```typescript
// ✅ 房间权限控制
class RoomManager {
  private rooms: Map<string, BattleRoom>;

  async createRoom(hostId: string, config: RoomConfig): Promise<RoomInfo> {
    const roomId = generateRoomId();

    await db('rooms').insert({
      id: roomId,
      hostId,
      config: JSON.stringify(config),
      createdAt: new Date(),
      status: 'waiting'
    });

    return { roomId, hostId, joinCode: this.generateJoinCode(roomId) };
  }

  async joinRoom(userId: string, roomId: string, joinCode?: string): Promise<void> {
    const room = await db('rooms').where('id', roomId).first();

    if (!room) throw new Error('ROOM_NOT_FOUND');
    if (room.status !== 'waiting') throw new Error('ROOM_ALREADY_STARTED');

    // 1. 检查房间容量
    const playerCount = await db('room_players').where('roomId', roomId).count();
    if (playerCount >= 2) throw new Error('ROOM_FULL');

    // 2. 私密房间需要验证码
    if (room.isPrivate && room.joinCode !== joinCode) {
      await this.logSuspicious(userId, 'WRONG_JOIN_CODE', { roomId });
      throw new Error('WRONG_JOIN_CODE');
    }

    // 3. 检查是否被禁止加入
    const isBanned = await db('room_bans')
      .where({ roomId, userId })
      .first();
    if (isBanned) throw new Error('BANNED_FROM_ROOM');

    // 4. 加入房间
    await db('room_players').insert({
      roomId,
      userId,
      joinedAt: new Date()
    });
  }

  async kickPlayer(hostId: string, roomId: string, targetUserId: string): Promise<void> {
    const room = await db('rooms').where('id', roomId).first();

    // 只有房主可以踢人
    if (room.hostId !== hostId) {
      throw new Error('NOT_HOST');
    }

    // 不能踢自己
    if (targetUserId === hostId) {
      throw new Error('CANNOT_KICK_SELF');
    }

    await db('room_players')
      .where({ roomId, userId: targetUserId })
      .delete();

    // 加入黑名单防止重新加入
    await db('room_bans').insert({
      roomId,
      userId: targetUserId,
      bannedAt: new Date()
    });
  }
}
```

---

## 4. 数据安全审查

### 4.1 SQL注入防护

**风险等级**: 🔴 高危

**安全要求**:
```typescript
// ❌ 危险的字符串拼接
app.get('/user', async (req, res) => {
  const { id } = req.query;
  const user = await db.raw(`SELECT * FROM users WHERE id = '${id}'`);  // 注入风险！
});

// ❌ 危险的模板字符串
const query = `SELECT * FROM users WHERE name = '${userInput}'`;

// ✅ 使用参数化查询
app.get('/user', async (req, res) => {
  const { id } = req.query;
  const user = await db('users').where('id', id).first();  // Knex自动转义
});

// ✅ 使用占位符
await db.raw('SELECT * FROM users WHERE id = ? AND status = ?', [userId, status]);

// ✅ 输入验证 + 白名单
const ALLOWED_COLUMNS = ['id', 'username', 'email', 'created_at'];

app.get('/users', async (req, res) => {
  let { sortBy = 'id', order = 'asc' } = req.query;

  // 白名单验证
  if (!ALLOWED_COLUMNS.includes(sortBy)) {
    return res.status(400).json({ error: 'INVALID_SORT_COLUMN' });
  }

  order = order === 'desc' ? 'desc' : 'asc';  // 只允许 asc/desc

  const users = await db('users')
    .orderBy(sortBy, order)
    .limit(100);

  res.json(users);
});
```

**必须遵守的规则**:
1. 永远不要将用户输入直接拼接到SQL中
2. 使用ORM或查询构建器（Knex/TypeORM/Prisma）
3. 对动态列名使用白名单验证
4. 定期进行SQL注入扫描

---

### 4.2 XSS防护

**风险等级**: 🟡 中危

**安全要求**:
```typescript
// ❌ 危险的直接输出
app.get('/profile', (req, res) => {
  res.send(`<h1>Welcome ${req.query.name}!</h1>`);  // XSS风险
});

// ✅ 转义输出
import DOMPurify from 'isomorphic-dompurify';

// 服务端存储前清理
function sanitizeInput(input: string): string {
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong'],  // 仅允许安全标签
    ALLOWED_ATTR: []
  });
}

// 用户昵称保存
await db('users').where('id', userId).update({
  nickname: sanitizeInput(nickname)
});

// ✅ 前端渲染时转义
// React/Vue 等框架默认转义，但使用 dangerouslySetInnerHTML 时需要小心
function UserProfile({ user }: { user: User }) {
  return (
    <div>
      <h1>{user.nickname}</h1>  {/* ✅ 自动转义 */}
      <div dangerouslySetInnerHTML={{ __html: user.bio }} />  {/* ⚠️ 确保bio已清理 */}
    </div>
  );
}

// ✅ Content Security Policy
app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",  // 尽量避免 unsafe-inline
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "connect-src 'self' wss:",
    "frame-ancestors 'none'",  // 防止点击劫持
  ].join('; '));
  next();
});
```

---

### 4.3 敏感数据加密

**风险等级**: 🔴 高危

**安全要求**:
```typescript
import crypto from 'crypto';

// ✅ 数据库敏感字段加密
class DataEncryption {
  private algorithm = 'aes-256-gcm';
  private key: Buffer;

  constructor(masterKey: string) {
    // 从环境变量读取主密钥，使用PBKDF2派生加密密钥
    this.key = crypto.pbkdf2Sync(masterKey, 'salt', 100000, 32, 'sha256');
  }

  encrypt(text: string): EncryptedData {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(this.algorithm, this.key, iv);

    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();  // GCM模式需要认证标签

    return {
      iv: iv.toString('hex'),
      data: encrypted,
      authTag: authTag.toString('hex')
    };
  }

  decrypt(encryptedData: EncryptedData): string {
    const decipher = crypto.createDecipheriv(
      this.algorithm,
      this.key,
      Buffer.from(encryptedData.iv, 'hex')
    );
    decipher.setAuthTag(Buffer.from(encryptedData.authTag, 'hex'));

    let decrypted = decipher.update(encryptedData.data, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }
}

// 使用示例：加密用户手机号
const encryption = new DataEncryption(process.env.MASTER_KEY!);

await db('users').insert({
  id: userId,
  username: 'player1',
  phoneEncrypted: JSON.stringify(encryption.encrypt('+86-13800138000'))
});
```

**敏感数据分级**:

| 数据类型 | 存储要求 | 传输要求 |
|---------|---------|---------|
| 密码 | bcrypt/argon2哈希，加盐 | 仅传输哈希值 |
| 手机号 | AES-256-GCM加密存储 | TLS 1.3 |
| 支付信息 | 使用支付平台token，不存储原始数据 | PCI DSS合规 |
| 游戏记录 | 明文存储，但需完整性保护 | TLS |
| 聊天记录 | 加密存储 | E2E加密（可选） |

---

## 5. 安全实施检查清单

### 必须完成（上线前）

- [ ] **支付系统**
  - [ ] 实现服务端订单生成和签名验证
  - [ ] 积分操作为事务 + 行级锁
  - [ ] 幂等性控制（Redis实现）

- [ ] **游戏安全**
  - [ ] 所有移动服务端重新验证
  - [ ] 游戏状态完全服务端维护
  - [ ] 分数由服务端计算，禁止客户端上报

- [ ] **对战系统**
  - [ ] WebSocket JWT认证
  - [ ] 移动超时检测
  - [ ] 房间权限控制

- [ ] **数据安全**
  - [ ] 所有SQL使用参数化查询
  - [ ] CSP头配置
  - [ ] 敏感字段加密

### 建议实施（上线后30天内）

- [ ] 接入专业反作弊服务（如Easy Anti-Cheat）
- [ ] 实现行为分析系统
- [ ] 添加实时监控告警
- [ ] 定期安全审计

---

## 6. 风险评估总结

| 风险类别 | 最高风险等级 | 主要威胁 | 优先级 |
|---------|-------------|---------|-------|
| 支付安全 | 🔴 高危 | 订单篡改、积分负数 | P0 |
| 游戏安全 | 🔴 高危 | 外挂、分数伪造 | P0 |
| 对战安全 | 🔴 高危 | 作弊、未授权访问 | P0 |
| 数据安全 | 🔴 高危 | SQL注入、数据泄露 | P0 |

**总体评估**: 当前项目处于早期阶段，安全模块尚未实现。建议在开发过程中**同步实施**上述安全措施，而非事后补丁。

---

## 7. 参考资源

1. [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
2. [CWE Top 25](https://cwe.mitre.org/top25/)
3. [PCI DSS合规指南](https://www.pcisecuritystandards.org/)
4. [WebSocket Security](https://devcenter.heroku.com/articles/websocket-security)

---

*报告生成时间: 2026-04-07 22:40*  
*审查人: Security Review Agent*
