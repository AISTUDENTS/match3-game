import { BattleRecord } from '../generated/prisma';
/**
 * 对战记录数据访问对象
 */
export declare class BattleRecordDAO {
    private readonly CACHE_PREFIX;
    private readonly CACHE_TTL;
    private getCacheKeyUser;
    private getCacheKeyStats;
    /**
     * 创建对战记录
     */
    create(data: {
        roomId: string;
        player1Id: string;
        player2Id: string;
        winnerId?: string;
        player1Score: number;
        player2Score: number;
        duration?: number;
    }): Promise<BattleRecord>;
    /**
     * 获取用户对战历史
     */
    getUserHistory(userId: string, options?: {
        limit?: number;
        offset?: number;
    }): Promise<{
        records: BattleRecord[];
        total: number;
    }>;
    /**
     * 获取对战统计
     */
    getUserStats(userId: string): Promise<{
        totalGames: number;
        wins: number;
        losses: number;
        draws: number;
        winRate: number;
    }>;
    /**
     * 获取房间对战记录
     */
    getByRoomId(roomId: string): Promise<BattleRecord | null>;
    /**
     * 获取用户最近对战
     */
    getRecentBattle(userId: string): Promise<BattleRecord | null>;
}
