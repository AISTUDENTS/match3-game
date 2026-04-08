/**
 * 用户数据访问对象 - 处理数据库操作
 */
import { Pool } from 'pg';
import { User, SafeUserInfo } from './types';
export declare class UserDAO {
    private pool;
    constructor(pool: Pool);
    /**
     * 根据ID查找用户
     */
    findById(id: string): Promise<User | null>;
    /**
     * 根据邮箱查找用户
     */
    findByEmail(email: string): Promise<User | null>;
    /**
     * 根据昵称查找用户
     */
    findByNickname(nickname: string): Promise<User | null>;
    /**
     * 创建新用户
     */
    create(user: Omit<User, 'id' | 'createdAt' | 'updatedAt' | 'pointsBalance' | 'rechargeTotal'>): Promise<User>;
    /**
     * 更新用户信息
     */
    update(id: string, updates: Partial<Omit<User, 'id' | 'createdAt'>>): Promise<User | null>;
    /**
     * 更新最后登录时间
     */
    updateLastLogin(id: string): Promise<void>;
    /**
     * 删除用户
     */
    delete(id: string): Promise<boolean>;
    /**
     * 转换为安全的用户信息（不包含密码）
     */
    toSafeUser(user: User): SafeUserInfo;
}
