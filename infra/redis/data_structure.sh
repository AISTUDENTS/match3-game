#!/bin/bash
# Redis 数据结构设计文档
# 消消乐游戏 - 缓存层设计

# ============================================
# 1. 排行榜缓存 (Sorted Set)
# ============================================

# 关卡排行榜 - 某关卡的前100名
# Key: leaderboard:level:{level_id}
# Score: 分数 (highest_score)
# Member: 用户ID
ZADD leaderboard:level:1 10000 "user_uuid_1"
ZADD leaderboard:level:1 9500 "user_uuid_2"

# 总榜 - 所有关卡分数总和
# Key: leaderboard:total
ZADD leaderboard:total 50000 "user_uuid_1"

# 地区排行榜
# Key: leaderboard:region:{region_code}
ZADD leaderboard:region:CN 45000 "user_uuid_1"

# 获取前10名
ZREVRANGE leaderboard:level:1 0 9 WITHSCORES

# 获取用户排名
ZREVRANK leaderboard:level:1 "user_uuid_1"

# 更新分数（自动排序）
ZADD leaderboard:level:1 11000 "user_uuid_1"

# 设置过期时间（定期刷新）
EXPIRE leaderboard:level:1 3600  # 1小时


# ============================================
# 2. 在线玩家状态 (Hash + Set)
# ============================================

# 玩家在线状态
# Key: user:online:{user_id}
# Field: last_seen, status(online/playing/matching)
HSET user:online:user_uuid_1 last_seen $(date +%s) status "playing"

# 在线玩家集合（用于统计）
# Key: online:users
SADD online:users "user_uuid_1"

# 匹配中玩家队列
# Key: matching:users (Set)
SADD matching:users "user_uuid_1"

# 设置心跳过期
EXPIRE user:online:user_uuid_1 300  # 5分钟无心跳视为离线


# ============================================
# 3. 对战房间状态 (Hash)
# ============================================

# 房间信息
# Key: room:{room_id}
HSET room:abc123 player1 "user_uuid_1" \
       player2 "user_uuid_2" \
       status "playing" \
       created_at $(date +%s) \
       level_id 5

# 房间玩家映射（通过用户ID找房间）
# Key: user:room:{user_id}
SET user:room:user_uuid_1 "abc123"

# 房间存活时间
EXPIRE room:abc123 1800  # 30分钟


# ============================================
# 4. 会话缓存 (String/Hash)
# ============================================

# JWT Token 黑名单
# Key: token:blacklist:{jti}
SET token:blacklist:jti_uuid_1 "revoked" EX 86400

# 用户会话信息
# Key: session:{user_id}
HSET session:user_uuid_1 \
       token "jwt_token_here" \
       device "iPhone14,2" \
       ip "192.168.1.100" \
       login_at $(date +%s)

# 登录失败次数（防暴力破解）
# Key: login:fail:{ip}
INCR login:fail:192.168.1.100
EXPIRE login:fail:192.168.1.100 3600  # 1小时后重置


# ============================================
# 5. 其他缓存
# ============================================

# 关卡配置缓存（JSON）
# Key: config:level:{level_id}
SET config:level:1 '{"target_score":1000,"moves":20,"time_limit":120}' EX 3600

# 全局配置
# Key: config:global
HSET config:global \
       maintenance_mode "false" \
       max_level "100" \
       version "1.0.0"

# 限流计数器（滑动窗口）
# Key: rate_limit:{api}:{user_id}
ZADD rate_limit:api_play:user_uuid_1 $(date +%s%3N) "request_id_1"
ZREMRANGEBYSCORE rate_limit:api_play:user_uuid_1 0 $(( $(date +%s%3N) - 60000 ))
ZCARD rate_limit:api_play:user_uuid_1  # 最近1分钟请求数


# ============================================
# 6. 消息队列 (List/Stream)
# ============================================

# 排行榜更新队列（异步处理）
LPUSH queue:leaderboard_update '{"user_id":"xxx","level_id":1,"score":1000}'

# 使用Redis Stream处理事件流
XADD events:gameplay * \
       type "level_clear" \
       user_id "user_uuid_1" \
       level_id 1 \
       score 10000 \
       stars 3
