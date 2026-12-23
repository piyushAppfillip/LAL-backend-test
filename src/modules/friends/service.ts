import { randomInt, randomUUID } from 'crypto';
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
import { FRIENDS_ERROR_MESSAGES, FRIENDS_INVITE_MESSAGES, FRIENDS_NOTIFICATION_MESSAGES } from './message';
import { FriendFeedQuery, FriendPreferences, FriendPrompt, FriendRequestBox } from './types';

const FREE_HELLOS_PER_DAY = 5;

/* ***** Invite codes: 6 characters with no look-alike letters (no 0/O, 1/I/L). ***** */
const INVITE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const INVITE_LENGTH = 6;
const INVITE_CODE_REGEX = /^[A-Z0-9]{4,12}$/;
const INVITE_USES_PER_DAY = 20;
export const normalizeInviteCode = (code: unknown) => String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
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

  /* --------------------------------------------------------------------------
   * PUBLIC METHODS - Invites
   * -------------------------------------------------------------------------- */

  /* ***** My code (made on first use), my link and who joined with it. ***** */
  async getInvite(userId: string, languageCode: string, baseUrl: string) {
    const invite = (await friendsRepository.findInviteByUserId(userId)) ?? (await this.createInvite(userId));
    const uses = await friendsRepository.findInviteUses(userId);
    const people = await this.findPublicUsersMap(uses.map((u) => u.inviteeId), languageCode);

    return {
      code: invite.code,
      link: `${baseUrl}/i/${invite.code}`,
      joined: uses
        .map((u) => ({ user: people.get(u.inviteeId) ?? null, since: u.since }))
        .filter((u) => u.user),
    };
  }

  /* ***** Someone types (or opens a link with) a friend's code: they become friends straight away. ***** */
  async redeemInvite(me: CurrentUser, rawCode: string, languageCode: string) {
    const code = normalizeInviteCode(rawCode);
    const notFound = () =>
      new NotFoundException(MessageUtil.getLocalizedMessage(FRIENDS_INVITE_MESSAGES.NOT_FOUND, languageCode));

    if (!INVITE_CODE_REGEX.test(code)) throw notFound();

    /* ***** Stops anyone guessing codes ***** */
    const usedToday = await friendsRepository.countInviteUsesSince(me.id, 24);
    if (usedToday >= INVITE_USES_PER_DAY) {
      throw new BadRequestException(MessageUtil.getLocalizedMessage(FRIENDS_INVITE_MESSAGES.LIMIT, languageCode));
    }

    const invite = await friendsRepository.findInviteByCode(code);
    if (!invite) throw notFound();

    const inviterId = invite.userId;
    if (inviterId === me.id) {
      throw new BadRequestException(MessageUtil.getLocalizedMessage(FRIENDS_INVITE_MESSAGES.OWN_CODE, languageCode));
    }

    /* ***** Blocked, removed or suspended: the code looks like a wrong one ***** */
    const { exists, visible } = await friendsRepository.findUserVisibility(me.id, inviterId);
    if (!exists || !visible) throw notFound();

    const people = await this.findPublicUsersMap([inviterId], languageCode);
    const friend = people.get(inviterId) ?? null;

    const mine = await friendsRepository.findRequest(me.id, inviterId);
    const theirs = await friendsRepository.findRequest(inviterId, me.id);
    const done = [mine, theirs].find((r) => r?.status === 'accepted');

    if (done) {
      await friendsRepository.saveInviteUse(inviterId, me.id);
      return { alreadyFriends: true, friend, conversationId: done.conversationId };
    }

    /* ***** Open (or reuse) the chat ***** */
    const conversation = await conversationService.createConversation(me.id, { recipientId: inviterId });
    const conversationId: string = conversation.conversationId;
    const hello = MessageUtil.getLocalizedMessage(FRIENDS_INVITE_MESSAGES.HELLO, languageCode);

    if (theirs?.status === 'pending') {
      /* ***** They had already said hi to me: that hello starts the chat ***** */
      await friendsRepository.markAcceptedByInvite(theirs.id);
      await friendsRepository.updateConversationId(theirs.id, conversationId);
      await this.saveChatMessage(conversationId, inviterId, me.id, theirs.message);
    } else if (mine) {
      /* ***** My earlier hello (waiting, or declined) becomes the friendship ***** */
      await friendsRepository.markAcceptedByInvite(mine.id);
      await friendsRepository.updateConversationId(mine.id, conversationId);
      await this.saveChatMessage(conversationId, me.id, inviterId, mine.status === 'pending' ? mine.message : hello);
    } else {
      const request = await friendsRepository.createAcceptedInviteRequest(me.id, inviterId, hello);
      await friendsRepository.updateConversationId(request.id, conversationId);
      await this.saveChatMessage(conversationId, me.id, inviterId, hello);
    }

    await friendsRepository.saveInviteUse(inviterId, me.id);
    await this.notifyInviteUsed(me, inviterId, conversationId);

    return { alreadyFriends: false, friend, conversationId };
  }

  /* ***** For the public invite page. ***** */
  async getInviterFirstName(rawCode: string): Promise<string | null> {
    const code = normalizeInviteCode(rawCode);
    if (!INVITE_CODE_REGEX.test(code)) return null;
    return friendsRepository.findInviterFirstName(code);
  }

  private async createInvite(userId: string) {
    for (let i = 0; i < 8; i++) {
      const code = Array.from({ length: INVITE_LENGTH }, () => INVITE_ALPHABET[randomInt(INVITE_ALPHABET.length)]).join('');
      const made = await friendsRepository.createInvite(userId, code);
      if (made) return made;
      /* ***** Another request made this user's code at the same moment ***** */
      const existing = await friendsRepository.findInviteByUserId(userId);
      if (existing) return existing;
    }
    throw new Error('Could not make an invite code');
  }

  private async notifyInviteUsed(invitee: CurrentUser, inviterId: string, conversationId: string) {
    try {
      const settings = await userService.getNotificationSettingsOfUser(inviterId);
      if (settings && settings.isMatchNotificationEnabled === false) return;

      const lang = settings?.preferredLang || 'en';

      await NotificationProducer.produce({
        senderId: invitee.id,
        senderName: invitee.name,
        recipientId: inviterId,
        type: NotificationType.FRIEND_ACCEPTED,
        channel: 'both',
        data: {
          conversationId,
          title: `${invitee.name}`,
          body: `${invitee.name} ${MessageUtil.getLocalizedMessage(FRIENDS_INVITE_MESSAGES.JOINED_BODY, lang)}`,
        },
      });
    } catch (error) {
      console.error('Failed to queue invite notification:', error);
    }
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
