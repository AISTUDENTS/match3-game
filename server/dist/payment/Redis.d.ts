/**
 * Redis工具类
 * 用于分布式锁和幂等性控制
 */
import Redis from 'ioredis';
import { PaymentConfig } from '../config/payment';
export declare class PaymentRedis {
    private config;
    private redis;
    private connectionPromise;
    constructor(config: PaymentConfig);
    /**
     * 获取Redis连接
     */
    getRedis(): Promise<Redis>;
    /**
     * 关闭连接
     */
    close(): Promise<void>;
    /**
     * 获取分布式锁
     * @param lockKey 锁的key
     * @param ttlSeconds 锁的过期时间(秒)
     * @returns 锁标识，解锁时需要
     */
    acquireLock(lockKey: string, ttlSeconds?: number): Promise<string | null>;
    /**
     * 释放分布式锁
     * @param lockKey 锁的key
     * @param lockValue 锁标识
     */
    releaseLock(lockKey: string, lockValue: string): Promise<boolean>;
    /**
     * 延长锁的过期时间
     */
    extendLock(lockKey: string, lockValue: string, ttlSeconds: number): Promise<boolean>;
    /**
     * 检查幂等性 - 检查操作是否已执行
     * @param idempotencyKey 幂等性key
     * @returns 是否已执行
     */
    checkIdempotency(idempotencyKey: string): Promise<boolean>;
    /**
     * 标记幂等性 - 标记操作已执行
     * @param idempotencyKey 幂等性key
     * @param ttlHours 过期时间(小时)，默认24小时
     */
    markIdempotency(idempotencyKey: string, ttlHours?: number): Promise<void>;
    /**
     * 获取幂等性数据
     */
    getIdempotencyData(idempotencyKey: string): Promise<string | null>;
    /**
     * 设置订单处理状态 (用于防止重复处理回调)
     */
    setOrderProcessing(orderNo: string, status: 'processing' | 'completed' | 'failed', ttlMinutes?: number): Promise<void>;
    /**
     * 获取订单处理状态
     */
    getOrderProcessingStatus(orderNo: string): Promise<string | null>;
    /**
     * 删除订单处理状态
     */
    deleteOrderProcessing(orderNo: string): Promise<void>;
    /**
     * 获取订单号对应的渠道订单号 (缓存)
     */
    cacheChannelOrderNo(orderNo: string, channelOrderNo: string, ttlHours?: number): Promise<void>;
    /**
     * 获取缓存的渠道订单号
     */
    getCachedChannelOrderNo(orderNo: string): Promise<string | null>;
    /**
     * 增加计数器
     */
    incrementCounter(key: string, ttlSeconds?: number): Promise<number>;
    /**
     * 设置用户道具缓存
     */
    setUserItemsCache(userId: string, items: any[], ttlMinutes?: number): Promise<void>;
    /**
     * 获取用户道具缓存
     */
    getUserItemsCache(userId: string): Promise<any[] | null>;
    /**
     * 清除用户道具缓存
     */
    clearUserItemsCache(userId: string): Promise<void>;
}
