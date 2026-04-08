import { UserItem } from '../generated/prisma';
/**
 * 道具数据访问对象
 */
export declare class UserItemDAO {
    private readonly CACHE_PREFIX;
    private readonly CACHE_TTL;
    private getCacheKey;
    /**
     * 获取用户所有道具
     */
    findByUser(userId: string): Promise<UserItem[]>;
    /**
     * 获取特定道具数量
     */
    getItemQuantity(userId: string, itemType: string): Promise<number>;
    /**
     * 增加道具数量
     */
    addItem(userId: string, itemType: string, quantity: number): Promise<UserItem>;
    /**
     * 消耗道具
     */
    consumeItem(userId: string, itemType: string, quantity?: number): Promise<{
        success: boolean;
        remaining: number;
        item?: UserItem;
    }>;
    /**
     * 批量添加道具
     */
    addItems(userId: string, items: {
        itemType: string;
        quantity: number;
    }[]): Promise<void>;
    /**
     * 初始化新手道具
     */
    initializeStarterPack(userId: string): Promise<void>;
}
