import express from 'express';
import { Pool } from 'pg';
import { GameEngine, LevelSystem, ItemSystem } from './index';
/**
 * Match3 Game Server
 * 消消乐游戏服务端主入口
 */
export declare class Match3Server {
    app: express.Application;
    private server;
    private dbPool;
    engine: GameEngine;
    levels: LevelSystem;
    items: ItemSystem;
    private sessions;
    constructor(port?: number);
    private setupMiddleware;
    private setupRoutes;
    /**
     * 获取数据库连接池
     */
    getDbPool(): Pool;
    /**
     * 清理资源
     */
    cleanup(): Promise<void>;
}
