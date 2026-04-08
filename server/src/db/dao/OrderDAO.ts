import { db } from '../DatabaseManager';

export class OrderDAO {
  private generateOrderNo(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `ORD${timestamp}${random}`;
  }

  async create(data: {
    userId: string;
    orderType: any;
    amount: number;
    currency?: string;
    metadata?: any;
  }) {
    return db.prisma.order.create({
      data: {
        orderNo: this.generateOrderNo(),
        userId: data.userId,
        orderType: data.orderType,
        amount: data.amount,
        currency: data.currency || 'CNY',
        metadata: data.metadata,
      },
    });
  }

  async findByOrderNo(orderNo: string) {
    return db.prisma.order.findUnique({ where: { orderNo } });
  }

  async completeOrder(orderNo: string) {
    return db.prisma.order.update({
      where: { orderNo },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });
  }
}
