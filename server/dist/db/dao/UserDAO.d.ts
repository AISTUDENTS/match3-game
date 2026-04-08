import { User, LevelProgress, UserItem } from './generated/prisma';
/**
 * 用户数据访问对象
 * 处理所有用户相关的数据库操作
 */
export declare class UserDAO {
    /**
     * 创建新用户
     */
    create(data: {
        nickname: string;
        avatar?: string;
        region?: string;
    }): Promise<User>;
    /**
     * 通过ID获取用户
     */
    findById(id: string): Promise<User | null>;
    /**
     * 通过昵称查找用户
     */
    findByNickname(nickname: string): Promise<User | null>;
    /**
     * 更新用户信息
     */
    update(id: string, data: Partial<Pick<User, 'nickname' | 'avatar' | 'region' | 'isActive'>>): Promise<User>;
    /**
     * 更新用户金币
     */
    updateCoins(userId: string, delta: number): Promise<User>;
    /**
     * 更新用户积分
     */
    updatePoints(userId: string, delta: number): Promise<User>;
    /**
     * 更新充值总额
     */
    addRecharge(userId: string, amount: number): Promise<User>;
    /**
     * 更新最后登录时间
     */
    updateLastLogin(userId: string): Promise<User>;
    /**
     * 删除用户
     */
    delete(id: string): Promise<User>;
    /**
     * 获取用户完整信息（包括关联数据）
     */
    getUserProfile(userId: string): Promise<{
        user: User;
        progress: LevelProgress[];
        items: UserItem[];
    } | null>;
}
