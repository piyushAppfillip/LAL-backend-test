import { randomUUID } from 'crypto';
import { friendsRepository } from './repo';
import { NotificationType } from '@/constants';
import * as UserMapper from '@/modules/user/mapper';
import { userService } from '@/modules/user/service';
import { MessageUtil, RekognitionUtil } from '@/utils';
import { EncryptionUtil } from '@/utils/encryption.util';
import { SayHelloDto, UpdateFriendProfileDto } from './dto';
import { BadRequestException, NotFoundException } from '@/exceptions';
import { messageService } from '@/modules/chat/message/service';
import { MessageStatus, MessageType } from '@/modules/chat/message/enums';
import { subscriptionService } from '@/modules/subscription/service';
import { conversationService } from '@/modules/chat/conversation/service';
import { buildPagination, UUID_REGEX } from './sql';
import { NotificationProducer } from '@/queues/notification/notification.producer';
import { FRIENDS_ERROR_MESSAGES, FRIENDS_NOTIFICATION_MESSAGES } from './message';
import { FriendFeedQuery, FriendPreferences, FriendPrompt, FriendRequestBox } from './types';

const FREE_HELLOS_PER_DAY = 5;
const HELLO_WINDOW_HOURS = 24;

const PREFERENCE_KEYS: (keyof FriendPreferences)[] = [
  'who',
  'age',
  'km',
  'where',
  'alike',
  'min',
  'likes',
  'langs',
  'verified',
];

interface CurrentUser {
  id: string;
  name: string;
}

class FriendsService {
  /* --------------------------------------------------------------------------
   * PUBLIC METHODS - Friends profile
   * -------------------------------------------------------------------------- */

  async getProfile(userId: string) {
    const profile = await friendsRepository.findProfileByUserId(userId);
    return this.buildProfileResponse(profile);
  }

  async updateProfile(userId: string, data: UpdateFriendProfileDto) {
    const current = this.buildProfileResponse(await friendsRepository.findProfileByUserId(userId));

    /* ***** Preferences are merged key by key, so the app can send only what changed.
     * A key sent as null is cleared. Unknown keys are dropped. ***** */
    const preferences: FriendPreferences = { ...current.preferences };
    if (data.preferences) {
      for (const key of PREFERENCE_KEYS) {
        const value = (data.preferences as any)[key];
        if (value === undefined) continue;
        if (value === null) delete preferences[key];
        else (preferences as any)[key] = value;
      }
    }

    const saved = await friendsRepository.upsertProfile(userId, {
      todo: data.todo ? data.todo.map((t) => t.trim()).filter(Boolean) : current.todo,
      prompts: data.prompts
        ? data.prompts.map((p) => ({ question: p.question.trim(), answer: p.answer.trim() }))
        : current.prompts,
      isHidden: data.isHidden ?? current.isHidden,
      preferences,
    });

    return this.buildProfileResponse(saved);
  }

  /* --------------------------------------------------------------------------
   * PUBLIC METHODS - Feed
   * -------------------------------------------------------------------------- */

  async getFeed(userId: string, languageCode: string, filters: { page: number }) {
    const page = filters.page || 1;
    const { preferences } = await this.getProfile(userId);

    /* ***** Look-alike mode: only people from my similar-faces search, best score first ***** */
    let alikeIds: string[] | null = null;
    const scores = new Map<string, number>();

    if (preferences.alike) {
      const me = await userService.getUserAndVerifiedPictureById(userId);

      if (!me?.hasVerifiedPicture || !me.verifiedPicture?.s3Key) {
        throw new BadRequestException(
          MessageUtil.getLocalizedMessage(
            FRIENDS_ERROR_MESSAGES.VERIFIED_PHOTO_REQUIRED,
            languageCode,
          ),
        );
      }

      const matches = await RekognitionUtil.searchUsersWithSimilarFaces(
        userId,
        me.verifiedPicture.s3Key,
      );

      const minScore = preferences.min ?? 0;
      alikeIds = [];
      for (const match of matches as any[]) {
        if (!match.userId || (match.similarity ?? 0) < minScore || scores.has(match.userId)) continue;
        scores.set(match.userId, match.similarity ?? 0);
        alikeIds.push(match.userId);
      }

      if (!alikeIds.length) return { data: [], pagination: buildPagination(page, 0) };
    }

    const [minAge, maxAge] = Array.isArray(preferences.age) ? preferences.age : [null, null];

    const query: FriendFeedQuery = {
      userId,
      page,
      gender: preferences.who === 'Women' ? 'female' : preferences.who === 'Men' ? 'male' : null,
      minAge: minAge ?? null,
      maxAge: maxAge ?? null,
      where: preferences.where ?? null,
      km: preferences.km ?? null,
      likes: preferences.likes?.length ? preferences.likes : null,
      langs: preferences.langs?.length ? preferences.langs : null,
      verifiedOnly: preferences.verified === true,
      alikeIds,
    };

    const rows = await friendsRepository.findFeedPage(query);
    const people = await this.findPublicUsersMap(
      rows.map((r: any) => r.userId),
      languageCode,
    );

    const data = rows
      .filter((row: any) => people.has(row.userId))
      .map((row: any) => ({
        ...(preferences.alike && { matchScore: scores.get(row.userId) ?? 0 }),
        ...people.get(row.userId),
        sharedInterests: Number(row.sharedInterests) || 0,
        todo: row.todo ?? [],
        friendPrompts: row.friendPrompts ?? [],
      }));

    const total = rows.length ? Number(rows[0].totalCount) : 0;
    return { data, pagination: buildPagination(page, total) };
  }

  /* --------------------------------------------------------------------------
   * PUBLIC METHODS - Hellos
   * -------------------------------------------------------------------------- */

  async sayHello(sender: CurrentUser, data: SayHelloDto, languageCode: string) {
    const { receiverId } = data;
    const message = data.message.trim();

    if (sender.id === receiverId) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(FRIENDS_ERROR_MESSAGES.CANNOT_HELLO_YOURSELF, languageCode),
      );
    }

    if (!message) {
      throw new BadRequestException('message must be 1 to 200 characters');
    }

    await this.validateUserReachable(sender.id, receiverId, languageCode);

    /* ***** Already said hi (whatever happened to it) ***** */
    const existing = await friendsRepository.findRequest(sender.id, receiverId);
    if (existing) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(FRIENDS_ERROR_MESSAGES.ALREADY_SAID_HI, languageCode),
      );
    }

    /* ***** They already said hi to me: a hello back accepts theirs ***** */
    const reverse = await friendsRepository.findRequest(receiverId, sender.id);
    if (reverse?.status === 'pending') {
      const { request, conversationId } = await this.acceptRequest(sender, reverse.id, languageCode);

      /* ***** What I typed goes in right after their hello ***** */
      await this.saveChatMessage(conversationId, sender.id, receiverId, message);

      return { request };
    }

    if (reverse?.status === 'accepted') {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(FRIENDS_ERROR_MESSAGES.ALREADY_FRIENDS, languageCode),
      );
    }

    /* ***** Daily limit for free users ***** */
    const left = await this.getHellosLeft(sender.id);
    if (left.left !== null && left.left <= 0) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(FRIENDS_ERROR_MESSAGES.HELLO_LIMIT, languageCode),
      );
    }

    let request;
    try {
      request = await friendsRepository.createRequest(sender.id, receiverId, message);
    } catch (error: any) {
      /* ***** unique (sender_id, receiver_id): a double tap ***** */
      if (error?.code === '23505') {
        throw new BadRequestException(
          MessageUtil.getLocalizedMessage(FRIENDS_ERROR_MESSAGES.ALREADY_SAID_HI, languageCode),
        );
      }
      throw error;
    }

    await this.notifyHello(sender, receiverId);

    return { request: this.buildRequestResponse(request) };
  }

  async getHellosLeft(userId: string): Promise<{ left: number | null }> {
    const isSubscribed = await subscriptionService.hasActiveSubscription(userId);
    if (isSubscribed) return { left: null };

    const used = await friendsRepository.countHellosSince(userId, HELLO_WINDOW_HOURS);
    return { left: Math.max(0, FREE_HELLOS_PER_DAY - used) };
  }

  async getRequests(
    userId: string,
    languageCode: string,
    filters: { box: string; page: number },
  ) {
    if (filters.box !== 'in' && filters.box !== 'out') {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(FRIENDS_ERROR_MESSAGES.INVALID_BOX, languageCode),
      );
    }

    const page = filters.page || 1;
    const rows = await friendsRepository.findPendingRequestsPage(
      userId,
      filters.box as FriendRequestBox,
      page,
    );
    const people = await this.findPublicUsersMap(
      rows.map((r: any) => r.otherUserId),
      languageCode,
    );

    const data = rows.map((row: any) => ({
      id: row.id,
      message: row.message,
      status: row.status,
      createdAt: row.createdAt,
      user: people.get(row.otherUserId) ?? null,
    }));

    const total = rows.length ? Number(rows[0].totalCount) : 0;
    return { data, pagination: buildPagination(page, total) };
  }

  async acceptRequest(receiver: CurrentUser, requestId: string, languageCode: string) {
    const request = await this.findRequestForReceiver(receiver.id, requestId, languageCode);

    await this.validateUserReachable(receiver.id, request.senderId, languageCode);

    const accepted = await friendsRepository.respondToPending(request.id, receiver.id, 'accepted');
    if (!accepted) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(FRIENDS_ERROR_MESSAGES.ALREADY_RESPONDED, languageCode),
      );
    }

    /* ***** Open (or reuse) the chat, and put the hello in it as the first message ***** */
    const conversation = await conversationService.createConversation(receiver.id, {
      recipientId: request.senderId,
    });
    const conversationId: string = conversation.conversationId;

    await this.saveChatMessage(conversationId, request.senderId, receiver.id, request.message);

    await friendsRepository.updateConversationId(request.id, conversationId);
    accepted.conversationId = conversationId;

    await this.notifyAccepted(receiver, request.senderId, conversationId);

    return { request: this.buildRequestResponse(accepted), conversationId };
  }

  async declineRequest(receiverId: string, requestId: string, languageCode: string) {
    const request = await this.findRequestForReceiver(receiverId, requestId, languageCode);

    const declined = await friendsRepository.respondToPending(request.id, receiverId, 'declined');
    if (!declined) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(FRIENDS_ERROR_MESSAGES.ALREADY_RESPONDED, languageCode),
      );
    }

    return { request: this.buildRequestResponse(declined) };
  }

  async getFriends(userId: string, languageCode: string, filters: { page: number }) {
    const page = filters.page || 1;
    const rows = await friendsRepository.findFriendsPage(userId, page);
    const people = await this.findPublicUsersMap(
      rows.map((r: any) => r.otherUserId),
      languageCode,
    );

    const data = rows.map((row: any) => ({
      user: people.get(row.otherUserId) ?? null,
      conversationId: row.conversationId,
      since: row.since,
    }));

    const total = rows.length ? Number(rows[0].totalCount) : 0;
    return { data, pagination: buildPagination(page, total) };
  }

  /* --------------------------------------------------------------------------
   * PRIVATE METHODS - Chat
   * -------------------------------------------------------------------------- */

  /* ***** Saved straight to the messages table (encrypted, like the socket path does through the
   * message queue), so it is in GET /message/:conversationId for both users right away. ***** */
  private async saveChatMessage(
    conversationId: string,
    senderId: string,
    receiverId: string,
    text: string,
  ) {
    return messageService.saveMessage({
      conversationId,
      senderId,
      receiverId,
      message: {
        id: randomUUID(),
        type: MessageType.TEXT,
        status: MessageStatus.SENT,
        content: EncryptionUtil.encrypt(text),
        createdAt: new Date(),
      },
    });
  }

  /* --------------------------------------------------------------------------
   * PRIVATE METHODS - Validations
   * -------------------------------------------------------------------------- */

  private async validateUserReachable(userId: string, otherUserId: string, languageCode: string) {
    const { exists, visible } = await friendsRepository.findUserVisibility(userId, otherUserId);

    if (!exists) {
      throw new NotFoundException(
        MessageUtil.getLocalizedMessage(FRIENDS_ERROR_MESSAGES.USER_NOT_FOUND, languageCode),
      );
    }

    if (!visible) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(FRIENDS_ERROR_MESSAGES.USER_UNAVAILABLE, languageCode),
      );
    }
  }

  private async findRequestForReceiver(userId: string, requestId: string, languageCode: string) {
    const request = UUID_REGEX.test(requestId ?? '')
      ? await friendsRepository.findRequestById(requestId)
      : null;

    /* ***** Someone else's hello looks the same as a missing one ***** */
    if (!request || (request.receiverId !== userId && request.senderId !== userId)) {
      throw new NotFoundException(
        MessageUtil.getLocalizedMessage(FRIENDS_ERROR_MESSAGES.REQUEST_NOT_FOUND, languageCode),
      );
    }

    if (request.receiverId !== userId) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(FRIENDS_ERROR_MESSAGES.ONLY_RECEIVER, languageCode),
      );
    }

    if (request.status !== 'pending') {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(FRIENDS_ERROR_MESSAGES.ALREADY_RESPONDED, languageCode),
      );
    }

    return request;
  }

  /* --------------------------------------------------------------------------
   * PRIVATE METHODS - Notifications
   * -------------------------------------------------------------------------- */

  private async notifyHello(sender: CurrentUser, receiverId: string) {
    try {
      const settings = await userService.getNotificationSettingsOfUser(receiverId);
      if (settings && settings.isLikeNotificationEnabled === false) return;

      const lang = settings?.preferredLang || 'en';

      await NotificationProducer.produce({
        senderId: sender.id,
        senderName: sender.name,
        recipientId: receiverId,
        type: NotificationType.FRIEND_REQUEST,
        channel: 'both',
        data: {
          title: `${sender.name}`,
          body: `${sender.name} ${MessageUtil.getLocalizedMessage(FRIENDS_NOTIFICATION_MESSAGES.FRIEND_REQUEST.BODY, lang)}`,
        },
      });
    } catch (error) {
      console.error('Failed to queue friend_request notification:', error);
    }
  }

  private async notifyAccepted(receiver: CurrentUser, senderId: string, conversationId: string) {
    try {
      const settings = await userService.getNotificationSettingsOfUser(senderId);
      if (settings && settings.isMatchNotificationEnabled === false) return;

      const lang = settings?.preferredLang || 'en';

      await NotificationProducer.produce({
        senderId: receiver.id,
        senderName: receiver.name,
        recipientId: senderId,
        type: NotificationType.FRIEND_ACCEPTED,
        channel: 'both',
        data: {
          conversationId,
          title: `${receiver.name}`,
          body: `${receiver.name} ${MessageUtil.getLocalizedMessage(FRIENDS_NOTIFICATION_MESSAGES.FRIEND_ACCEPTED.BODY, lang)}`,
        },
      });
    } catch (error) {
      console.error('Failed to queue friend_accepted notification:', error);
    }
  }

  /* --------------------------------------------------------------------------
   * PRIVATE METHODS - Response Builders
   * -------------------------------------------------------------------------- */

  private async findPublicUsersMap(userIds: string[], languageCode: string) {
    const rows = await friendsRepository.findPublicUsersByIds(
      [...new Set(userIds.filter(Boolean))],
      languageCode,
    );

    const map = new Map<string, any>();
    for (const row of rows) {
      map.set(row.userId, {
        ...UserMapper.transformPublicUserResponse(row),
        languages: row.languages?.length ? row.languages : null,
      });
    }
    return map;
  }

  private buildProfileResponse(profile: any) {
    return {
      todo: (profile?.todo ?? []) as string[],
      prompts: (profile?.prompts ?? []) as FriendPrompt[],
      isHidden: profile?.isHidden === true,
      preferences: (profile?.preferences ?? {}) as FriendPreferences,
    };
  }

  private buildRequestResponse(request: any) {
    return {
      id: request.id,
      senderId: request.senderId,
      receiverId: request.receiverId,
      message: request.message,
      status: request.status,
      conversationId: request.conversationId ?? null,
      createdAt: request.createdAt,
      respondedAt: request.respondedAt ?? null,
    };
  }
}

export const friendsService = new FriendsService();
