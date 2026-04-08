"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserDAO = void 0;
const DatabaseManager_1 = require("./DatabaseManager");
/**
 * 用户数据访问对象
 * 处理所有用户相关的数据库操作
 */
class UserDAO {
    /**
     * 创建新用户
     */
    async create(data) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.user.create({
            data: {
                nickname: data.nickname,
                avatar: data.avatar,
                region: data.region || 'global',
                coins: 0,
                pointsBalance: 0,
            },
        });
    }
    /**
     * 通过ID获取用户
     */
    async findById(id) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.user.findUnique({ where: { id } });
    }
    /**
     * 通过昵称查找用户
     */
    async findByNickname(nickname) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.user.findFirst({ where: { nickname } });
    }
    /**
     * 更新用户信息
     */
    async update(id, data) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.user.update({
            where: { id },
            data,
        });
    }
    /**
     * 更新用户金币
     */
    async updateCoins(userId, delta) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.user.update({
            where: { id: userId },
            data: {
                coins: {
                    increment: delta,
                },
            },
        });
    }
    /**
     * 更新用户积分
     */
    async updatePoints(userId, delta) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.user.update({
            where: { id: userId },
            data: {
                pointsBalance: {
                    increment: delta,
                },
            },
        });
    }
    /**
     * 更新充值总额
     */
    async addRecharge(userId, amount) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.user.update({
            where: { id: userId },
            data: {
                rechargeTotal: {
                    increment: amount,
                },
            },
        });
    }
    /**
     * 更新最后登录时间
     */
    async updateLastLogin(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.user.update({
            where: { id: userId },
            data: {
                lastLoginAt: new Date(),
            },
        });
    }
    /**
     * 删除用户
     */
    async delete(id) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        return prisma.user.delete({ where: { id } });
    }
    /**
     * 获取用户完整信息（包括关联数据）
     */
    async getUserProfile(userId) {
        const prisma = (0, DatabaseManager_1.getPrisma)();
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                levelProgress: true,
                items: true,
            },
        });
        if (!user)
            return null;
        const { levelProgress, items, ...userData } = user;
        return {
            user: userData,
            progress: levelProgress,
            items,
        };
    }
}
exports.UserDAO = UserDAO;
//# sourceMappingURL=UserDAO.js.map