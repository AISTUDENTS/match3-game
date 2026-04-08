import { db } from '../DatabaseManager';

export class UserItemDAO {
  async findByUser(userId: string) {
    return db.prisma.userItem.findMany({ where: { userId } });
  }

  async getItemQuantity(userId: string, itemType: string): Promise<number> {
    const item = await db.prisma.userItem.findUnique({
      where: { userId_itemType: { userId, itemType } },
    });
    return item?.quantity || 0;
  }

  async addItem(userId: string, itemType: string, quantity: number) {
    return db.prisma.userItem.upsert({
      where: { userId_itemType: { userId, itemType } },
      update: { quantity: { increment: quantity } },
      create: { userId, itemType, quantity },
    });
  }

  async consumeItem(userId: string, itemType: string, quantity: number = 1) {
    return db.prisma.$transaction(async (tx) => {
      const item = await tx.userItem.findUnique({
        where: { userId_itemType: { userId, itemType } },
      });

      if (!item || item.quantity < quantity) {
        return { success: false, remaining: item?.quantity || 0 };
      }

      const updated = await tx.userItem.update({
        where: { userId_itemType: { userId, itemType } },
        data: { quantity: { decrement: quantity } },
      });

      return { success: true, remaining: updated.quantity, item: updated };
    });
  }

  async initializeStarterPack(userId: string): Promise<void> {
    const items = [
      { itemType: 'BOMB', quantity: 3 },
      { itemType: 'REFRESH', quantity: 3 },
      { itemType: 'TIME_EXTEND', quantity: 3 },
      { itemType: 'HINT', quantity: 5 },
      { itemType: 'RAINBOW', quantity: 1 },
    ];

    for (const item of items) {
      await db.prisma.userItem.upsert({
        where: { userId_itemType: { userId, itemType: item.itemType } },
        update: { quantity: { increment: item.quantity } },
        create: { userId, itemType: item.itemType, quantity: item.quantity },
      });
    }
  }
}
