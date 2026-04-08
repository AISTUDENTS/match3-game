import { db } from '../DatabaseManager';

export class FriendDAO {
  async sendRequest(requesterId: string, addresseeId: string) {
    return db.prisma.friend.create({
      data: {
        requesterId,
        addresseeId,
        status: 'PENDING',
      },
    });
  }

  async acceptRequest(requesterId: string, addresseeId: string) {
    return db.prisma.friend.update({
      where: { requesterId_addresseeId: { requesterId, addresseeId } },
      data: { status: 'ACCEPTED' },
    });
  }

  async getFriends(userId: string) {
    return db.prisma.friend.findMany({
      where: {
        OR: [
          { requesterId: userId, status: 'ACCEPTED' },
          { addresseeId: userId, status: 'ACCEPTED' },
        ],
      },
      include: {
        requester: { select: { id: true, nickname: true, avatar: true } },
        addressee: { select: { id: true, nickname: true, avatar: true } },
      },
    });
  }

  async getPendingRequests(userId: string) {
    return db.prisma.friend.findMany({
      where: { addresseeId: userId, status: 'PENDING' },
      include: {
        requester: { select: { id: true, nickname: true, avatar: true } },
      },
    });
  }
}
