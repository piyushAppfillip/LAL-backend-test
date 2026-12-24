import { userService } from '../user/service';
import { NotificationType } from '@/constants';
import { notificationRepository } from './repo';
import { DeepPartial, MoreThan } from 'typeorm';
import { MessageUtil, RekognitionUtil } from '@/utils';
import { REACTION_NOTIFICATION_MESSAGES } from '../reaction/message';
import { USER_NOTIFICATIONS } from '../user/message';
import { SUBSCRIPTION_NOTIFICATION_MESSAGES } from '../subscription/message';
import { FRIENDS_NOTIFICATION_MESSAGES } from '../friends/message';
import { PLANS_NOTIFICATION_MESSAGES } from '../plans/message';

interface NotificationData {
  senderId?: string;
  senderName?: string;
  recipientId: string;
  title: string;
  description: string;
  type: NotificationType;
}

class NotificationService {
  async getNotifications(
    userId: string,
    languageCode: string,
    filters: { page: number; markRead?: boolean },
  ) {
    /* ***** GET NOTIFICATIONS ***** */
    const { notifications, total } = await notificationRepository.findNotificationsByUserId(
      userId,
      languageCode,
      filters,
    );

    /* ***** GET SIMILARITY SCORE / MATCH SCORE FOR NOTIFICATIONS *****
     * Most rows already carry a score from the saved reaction. Only search faces when one is
     * missing, and only if the user has a verified photo: without one, the list still loads,
     * just without those scores (it used to fail for every unverified user). */
    const similarityMap = await this.getMissingScores(userId, notifications);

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
    if (await this.shouldSkipProfileViewNotification(data)) {
      return;
    }

    const content = this.buildNotificationContent(data);

    await notificationRepository.save({
      ...(data.senderId && { sender: { id: data.senderId } as DeepPartial<any> }),
      recipient: { id: data.recipientId } as DeepPartial<any>,
      ...content,
      type: data.type,
    });
  }

  /*   --------------------------------------------------------------------------
   *  PRIVATE METHODS - Validations
   *  --------------------------------------------------------------------------
   */

  /* ***** Face-search scores for senders whose notification has no saved reaction score. ***** */
  private async getMissingScores(userId: string, notifications: any[]): Promise<Map<string, number>> {
    const needsSearch = notifications.some((n: any) => n.senderId && !n.matchScore);
    if (!needsSearch) return new Map();

    const user = await userService.getUserAndVerifiedPictureById(userId);
    if (!user?.hasVerifiedPicture || !user.verifiedPicture?.s3Key) return new Map();

    const similarUserIds = await RekognitionUtil.searchUsersWithSimilarFaces(
      userId,
      user.verifiedPicture.s3Key,
    );
    return new Map(similarUserIds.map((u: any) => [u.userId, u.similarity]));
  }

  /* ***** Mark some (ids) or all of a user's notifications as read. ***** */
  async markAsRead(userId: string, ids?: string[]) {
    return ids?.length
      ? notificationRepository.markAsReadByIds(userId, ids)
      : notificationRepository.markAllAsRead(userId);
  }

  private async shouldSkipProfileViewNotification(data: NotificationData): Promise<boolean> {
    if (data.type !== NotificationType.PROFILE_VIEW) return false;

    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const existing = await notificationRepository.findBy({
      sender: { id: data.senderId },
      recipient: { id: data.recipientId },
      type: NotificationType.PROFILE_VIEW,
      createdAt: MoreThan(twentyFourHoursAgo),
    });

    if (existing) {
      await notificationRepository.updateCreatedAt(existing.id);
      return true;
    }

    return false;
  }

  /*   --------------------------------------------------------------------------
   *  PRIVATE METHODS - Builders
   *  --------------------------------------------------------------------------
   */
  private buildNotificationContent(data: NotificationData) {
    switch (data.type) {
      case NotificationType.LIKE:
        return this.buildLikeContent(data);

      case NotificationType.MATCH:
        return this.buildMatchContent(data);

      case NotificationType.SUBSCRIPTION_STARTED:
      case NotificationType.SUBSCRIPTION_RENEWED:
        return this.buildSubscriptionContent(data);

      case NotificationType.PROFILE_VIEW:
        return this.buildProfileViewContent(data);

      case NotificationType.FRIEND_REQUEST:
        return this.buildSenderActionContent(data, FRIENDS_NOTIFICATION_MESSAGES.FRIEND_REQUEST.BODY);

      case NotificationType.FRIEND_ACCEPTED:
        return this.buildSenderActionContent(
          data,
          FRIENDS_NOTIFICATION_MESSAGES.FRIEND_ACCEPTED.BODY,
        );

      case NotificationType.PLAN_JOINED:
        return this.buildSenderActionContent(data, PLANS_NOTIFICATION_MESSAGES.PLAN_JOINED.BODY);

      case NotificationType.PLAN_CANCELLED:
        return this.buildMultilingualContent({
          titleBuilder: (lang) =>
            MessageUtil.getLocalizedMessage(PLANS_NOTIFICATION_MESSAGES.PLAN_CANCELLED.TITLE, lang),
          descriptionBuilder: (lang) =>
            `${data.senderName || ''} ${MessageUtil.getLocalizedMessage(
              PLANS_NOTIFICATION_MESSAGES.PLAN_CANCELLED.BODY,
              lang,
            )}`.trim(),
        });

      /* ***** Admin answered a Help message: the reply is shown as written. ***** */
      case NotificationType.SUPPORT_REPLY: {
        const TITLE: Record<string, string> = { en: 'Reply from support', fr: 'Réponse du support', es: 'Respuesta de soporte', ar: 'رد من الدعم' };
        return this.buildMultilingualContent({
          titleBuilder: (lang) => TITLE[lang] ?? TITLE.en,
          descriptionBuilder: () => String(data.description ?? ''),
        });
      }

      default:
        throw new Error(`Unsupported notification type: ${data.type}`);
    }
  }

  private buildLikeContent(data: NotificationData) {
    return this.buildMultilingualContent({
      title: data.title,
      descriptionBuilder: (lang) =>
        `${data.senderName} ${MessageUtil.getLocalizedMessage(
          REACTION_NOTIFICATION_MESSAGES.LIKED_PROFILE.BODY,
          lang,
        )}`,
    });
  }

  private buildMatchContent(data: NotificationData) {
    return this.buildMultilingualContent({
      titleBuilder: (lang) =>
        MessageUtil.getLocalizedMessage(REACTION_NOTIFICATION_MESSAGES.MATCH.TITLE, lang),

      descriptionBuilder: (lang) =>
        MessageUtil.getLocalizedMessage(REACTION_NOTIFICATION_MESSAGES.MATCH.BODY.PART_1, lang) +
        ' ' +
        (data.senderName || '') +
        MessageUtil.getLocalizedMessage(REACTION_NOTIFICATION_MESSAGES.MATCH.BODY.PART_2, lang),
    });
  }

  private buildSubscriptionContent(data: NotificationData) {
    const key =
      data.type === NotificationType.SUBSCRIPTION_STARTED
        ? SUBSCRIPTION_NOTIFICATION_MESSAGES.SUBSCRIPTION_STARTED
        : SUBSCRIPTION_NOTIFICATION_MESSAGES.SUBSCRIPTION_RENEWED;

    return this.buildMultilingualContent({
      titleBuilder: (lang) => MessageUtil.getLocalizedMessage(key.TITLE, lang),
      descriptionBuilder: (lang) => MessageUtil.getLocalizedMessage(key.BODY, lang),
    });
  }

  private buildProfileViewContent(data: NotificationData) {
    const senderName = data.senderName || 'Someone';

    return this.buildMultilingualContent({
      title: senderName,
      descriptionBuilder: (lang) =>
        `${senderName} ${MessageUtil.getLocalizedMessage(
          USER_NOTIFICATIONS.PROFILE_VIEWED_NOTIFICATION.BODY,
          lang,
        )}`,
    });
  }

  /* ***** "<sender name> <localized action>", titled with the sender's name (titles are varchar(32)). ***** */
  private buildSenderActionContent(data: NotificationData, body: Record<string, string>) {
    const senderName = data.senderName || 'Someone';

    return this.buildMultilingualContent({
      title: senderName.slice(0, 32),
      descriptionBuilder: (lang) => `${senderName} ${MessageUtil.getLocalizedMessage(body, lang)}`,
    });
  }

  private buildMultilingualContent({
    title,
    titleBuilder,
    descriptionBuilder,
  }: {
    title?: string;
    titleBuilder?: (lang: string) => string;
    descriptionBuilder: (lang: string) => string;
  }) {
    const langs = ['en', 'es', 'ar', 'fr'] as const;

    const result: any = {};

    langs.forEach((lang) => {
      const suffix = lang.charAt(0).toUpperCase() + lang.slice(1);

      result[`title${suffix}`] = titleBuilder ? titleBuilder(lang) : (title ?? '');

      result[`description${suffix}`] = descriptionBuilder(lang) ?? '';
    });

    return result;
  }
}

export const notificationService = new NotificationService();
