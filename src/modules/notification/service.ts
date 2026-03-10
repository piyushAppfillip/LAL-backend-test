import { userService } from '../user/service';
import { NotificationType } from '@/constants';
import { notificationRepository } from './repo';
import { DeepPartial, MoreThan } from 'typeorm';
import { BadRequestException } from '@/exceptions';
import { USER_ERROR_MESSAGES } from '../user/message';
import { MessageUtil, RekognitionUtil } from '@/utils';

interface NotificationData {
  senderId?: string;
  recipientId: string;
  title: string;
  description: string;
  type: NotificationType;
}

class NotificationService {
  async getNotifications(userId: string, languageCode: string, filters: { page: number }) {
    /* ***** GET SIMILARITY SCORE / MATCH SCORE FOR NOTIFICATIONS ***** */
    const user = await userService.getUserAndVerifiedPictureById(userId);

    this.validateUserHasVerifiedPicture(user, languageCode);

    const similarUserIds = await RekognitionUtil.searchUsersWithSimilarFaces(
      userId,
      user!.verifiedPicture!.s3Key,
    );

    const similarityMap = new Map(similarUserIds.map((u: any) => [u.userId, u.similarity]));

    /* ***** GET NOTIFICATIONS ***** */
    const { notifications, total } = await notificationRepository.findNotificationsByUserId(
      userId,
      filters,
    );

    const page = filters.page || 1;
    const PAGE_SIZE = 10;
    const totalPages = Math.ceil(total / PAGE_SIZE);

    /* ***** Group notifications by date ***** */
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const toDateOnly = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

    const todayTime = toDateOnly(today);
    const yesterdayTime = toDateOnly(yesterday);

    const grouped: Record<string, any[]> = {};

    notifications.forEach((notification: any) => {
      const createdAt = new Date(notification.createdAt);
      const dateTime = toDateOnly(createdAt);

      const dateKey =
        dateTime === todayTime
          ? 'Today'
          : dateTime === yesterdayTime
            ? 'Yesterday'
            : createdAt.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              });

      if (!grouped[dateKey]) grouped[dateKey] = [];

      grouped[dateKey].push({
        id: notification.id,
        type: notification.type,
        title: notification.title,
        description: notification.description,
        isRead: notification.isRead,
        createdAt: notification.createdAt,
        recipient: {
          id: notification.recipientId,
          fullName: notification.recipientName,
        },
        sender: {
          id: notification.senderId,
          fullName: notification.senderName,
          photoUrl: notification.senderPhoto,
          matchScore: notification.matchScore || similarityMap.get(notification.senderId) || 0,
        },
      });
    });

    /* ***** Flatten with separators ***** */
    const data: any[] = [];
    Object.entries(grouped).forEach(([dateKey, items]) => {
      data.push({ id: `separator-${dateKey}`, title: dateKey, kind: 'separator' });
      data.push(...items);
    });

    return {
      data,
      pagination: {
        page,
        pageSize: PAGE_SIZE,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  async save(data: NotificationData) {
    if (data.type === NotificationType.PROFILE_VIEW) {
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

      const existing = await notificationRepository.findBy({
        sender: { id: data.senderId },
        recipient: { id: data.recipientId },
        type: NotificationType.PROFILE_VIEW,
        createdAt: MoreThan(twentyFourHoursAgo),
      });

      if (existing) {
        await notificationRepository.updateCreatedAt(existing.id);
        return;
      }
    }

    await notificationRepository.save({
      ...(data.senderId && { sender: { id: data.senderId } as DeepPartial<any> }),
      recipient: { id: data.recipientId } as DeepPartial<any>,
      title: data.title,
      description: data.description,
      type: data.type,
    });
  }

  /*   --------------------------------------------------------------------------
   *  PRIVATE METHODS - Validations
   *  --------------------------------------------------------------------------
   */

  private validateUserHasVerifiedPicture(user: any, languageCode: string): void {
    if (!user || !user.hasVerifiedPicture) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.USER_NOT_FOUND, languageCode),
      );
    }
  }
}

export const notificationService = new NotificationService();
