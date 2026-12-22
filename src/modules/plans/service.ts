import { planRoom } from './socket';
import { plansRepository } from './repo';
import { MessageUtil } from '@/utils';
import { CreatePlanDto } from './dto';
import { NotificationType } from '@/constants';
import { getIO } from '@/modules/chat/socket';
import { AppDataSource } from '@/config/data-source';
import { userService } from '@/modules/user/service';
import { BadRequestException, NotFoundException } from '@/exceptions';
import { subscriptionService } from '@/modules/subscription/service';
import { buildPagination, UUID_REGEX } from '@/modules/friends/sql';
import { NotificationProducer } from '@/queues/notification/notification.producer';
import {
  PLANS_ERROR_MESSAGES,
  PLANS_NOTIFICATION_MESSAGES,
  PLAN_SYSTEM_MESSAGES,
} from './message';

const FREE_PLANS_PER_WINDOW = 1;
const PLAN_WINDOW_DAYS = 7;
const MAX_DAYS_AHEAD = 30;
const ENDED_AFTER_HOURS = 2;

interface CurrentUser {
  id: string;
  name: string;
}

class PlansService {
  /* --------------------------------------------------------------------------
   * PUBLIC METHODS - Plans
   * -------------------------------------------------------------------------- */

  async getPlans(userId: string, filters: { page: number }) {
    const page = filters.page || 1;
    const rows = await plansRepository.findPlansPage(userId, page);

    const data = rows.map((row: any) => this.buildPlanItem(row, userId));
    const total = rows.length ? Number(rows[0].totalCount) : 0;

    return { data, pagination: buildPagination(page, total) };
  }

  async getPlan(userId: string, planId: string, languageCode: string) {
    const row = UUID_REGEX.test(planId ?? '')
      ? await plansRepository.findPlanItem(userId, planId)
      : null;

    if (!row) throw this.notFound(languageCode);

    return this.buildPlanItem(row, userId);
  }

  async createPlan(host: CurrentUser, data: CreatePlanDto, languageCode: string) {
    /* ***** Start time: in the future, at most 30 days ahead ***** */
    const startsAt = new Date(data.startsAt);
    const now = Date.now();
    if (
      Number.isNaN(startsAt.getTime()) ||
      startsAt.getTime() <= now ||
      startsAt.getTime() > now + MAX_DAYS_AHEAD * 24 * 60 * 60 * 1000
    ) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(PLANS_ERROR_MESSAGES.INVALID_START, languageCode),
      );
    }

    /* ***** Free users: 1 plan per rolling 7 days ***** */
    const isSubscribed = await subscriptionService.hasActiveSubscription(host.id);
    if (!isSubscribed) {
      const created = await plansRepository.countPlansCreatedSince(host.id, PLAN_WINDOW_DAYS);
      if (created >= FREE_PLANS_PER_WINDOW) {
        throw new BadRequestException(
          MessageUtil.getLocalizedMessage(PLANS_ERROR_MESSAGES.PLAN_LIMIT, languageCode),
        );
      }
    }

    const location = await plansRepository.findHostLocation(host.id);
    const pinned = data.lat != null && data.lng != null;

    const planId = await AppDataSource.transaction(async (manager) => {
      const id = await plansRepository.insertPlan(
        {
          hostId: host.id,
          title: data.title,
          todo: data.todo,
          kind: data.kind || null,
          startsAt,
          spot: data.spot,
          city: location?.city ?? null,
          country: location?.country ?? null,
          lat: pinned ? data.lat! : location?.lat ?? null,
          lng: pinned ? data.lng! : location?.lng ?? null,
          size: data.size,
          text: data.text || null,
        },
        manager,
      );

      await plansRepository.insertMessage(id, null, PLAN_SYSTEM_MESSAGES.LIVE, manager);
      await plansRepository.insertMember(id, host.id, manager);

      return id;
    });

    return this.getPlan(host.id, planId, languageCode);
  }

  async joinPlan(user: CurrentUser, planId: string, languageCode: string) {
    this.validatePlanId(planId, languageCode);

    /* ***** Visibility (host blocked / removed -> not found) ***** */
    const visible = await plansRepository.findPlanItem(user.id, planId);
    if (!visible) throw this.notFound(languageCode);

    const name = user.name || (await plansRepository.findSmallUser(user.id))?.fullName || '';

    const { plan, message } = await AppDataSource.transaction(async (manager) => {
      const plan = await plansRepository.findPlanForUpdate(planId, manager);
      if (!plan) throw this.notFound(languageCode);

      if (plan.status !== 'active') {
        throw this.badRequest(PLANS_ERROR_MESSAGES.PLAN_CANCELLED, languageCode);
      }
      if (plan.hostId === user.id) {
        throw this.badRequest(PLANS_ERROR_MESSAGES.OWN_PLAN, languageCode);
      }
      if (new Date(plan.startsAt).getTime() < Date.now() - ENDED_AFTER_HOURS * 60 * 60 * 1000) {
        throw this.badRequest(PLANS_ERROR_MESSAGES.PLAN_ENDED, languageCode);
      }
      if (await plansRepository.isMember(planId, user.id, manager)) {
        throw this.badRequest(PLANS_ERROR_MESSAGES.ALREADY_JOINED, languageCode);
      }
      if ((await plansRepository.countMembers(planId, manager)) >= plan.size) {
        throw this.badRequest(PLANS_ERROR_MESSAGES.PLAN_FULL, languageCode);
      }

      const message = await plansRepository.insertMessage(
        planId,
        null,
        PLAN_SYSTEM_MESSAGES.JOINED(name),
        manager,
      );
      await plansRepository.insertMember(planId, user.id, manager);

      return { plan, message };
    });

    this.emitPlanMessage(planId, this.buildMessage({ ...message, senderId: null }));
    await this.notifyHostJoined(user.id, name, plan.hostId, planId);

    return this.getPlan(user.id, planId, languageCode);
  }

  async leavePlan(user: CurrentUser, planId: string, languageCode: string) {
    this.validatePlanId(planId, languageCode);

    const plan = await plansRepository.findPlanById(planId);
    if (!plan) throw this.notFound(languageCode);

    if (plan.hostId === user.id) {
      throw this.badRequest(PLANS_ERROR_MESSAGES.HOST_CANNOT_LEAVE, languageCode);
    }

    const name = user.name || (await plansRepository.findSmallUser(user.id))?.fullName || '';

    const message = await AppDataSource.transaction(async (manager) => {
      const removed = await plansRepository.deleteMember(planId, user.id, manager);
      if (!removed) throw this.badRequest(PLANS_ERROR_MESSAGES.NOT_A_MEMBER, languageCode);

      return plansRepository.insertMessage(planId, null, PLAN_SYSTEM_MESSAGES.LEFT(name), manager);
    });

    this.emitPlanMessage(planId, this.buildMessage({ ...message, senderId: null }));

    return { ok: true };
  }

  async cancelPlan(host: CurrentUser, planId: string, languageCode: string) {
    this.validatePlanId(planId, languageCode);

    const plan = await plansRepository.findPlanById(planId);
    if (!plan) throw this.notFound(languageCode);

    if (plan.hostId !== host.id) {
      throw this.badRequest(PLANS_ERROR_MESSAGES.ONLY_HOST, languageCode);
    }

    /* ***** Idempotent: a second DELETE is ok, but members are only notified once ***** */
    const cancelled = await plansRepository.cancelPlan(planId, host.id);
    if (cancelled) {
      const memberIds = await plansRepository.findMemberIds(planId);
      const name = host.name || (await plansRepository.findSmallUser(host.id))?.fullName || '';

      await Promise.all(
        memberIds
          .filter((id) => id !== host.id)
          .map((memberId) => this.notifyMemberCancelled(host.id, name, memberId, planId)),
      );
    }

    return { ok: true };
  }

  /* ***** Admin removes a plan: cancelled as if by its host, and members are told the same way. ***** */
  async adminCancelPlan(planId: string, languageCode: string) {
    this.validatePlanId(planId, languageCode);

    const plan = await plansRepository.findPlanById(planId);
    if (!plan) throw this.notFound(languageCode);

    const cancelled = await plansRepository.cancelPlan(planId, plan.hostId);
    if (cancelled) {
      const memberIds = await plansRepository.findMemberIds(planId);
      const name = (await plansRepository.findSmallUser(plan.hostId))?.fullName || '';
      await Promise.all(
        memberIds
          .filter((id) => id !== plan.hostId)
          .map((memberId) => this.notifyMemberCancelled(plan.hostId, name, memberId, planId)),
      );
    }

    return { ok: true, alreadyCancelled: !cancelled };
  }

  async hidePlan(userId: string, planId: string, languageCode: string) {
    this.validatePlanId(planId, languageCode);

    const plan = await plansRepository.findPlanById(planId);
    if (!plan) throw this.notFound(languageCode);

    await plansRepository.hidePlan(planId, userId);

    return { ok: true };
  }

  /* --------------------------------------------------------------------------
   * PUBLIC METHODS - Plan chat
   * -------------------------------------------------------------------------- */

  async getMessages(userId: string, planId: string, languageCode: string, filters: { page: number }) {
    await this.validateMember(userId, planId, languageCode);

    const page = filters.page || 1;
    const rows = await plansRepository.findMessagesPage(planId, page);

    /* ***** Pages go newest -> oldest, each page reads oldest -> newest ***** */
    const data = rows
      .slice()
      .reverse()
      .map((row: any) =>
        this.buildMessage({
          id: row.id,
          text: row.text,
          createdAt: row.createdAt,
          senderId: row.senderId,
          senderName: row.senderName,
          senderPhoto: row.senderPhoto,
        }),
      );

    await plansRepository.updateLastReadAt(planId, userId);

    const total = rows.length ? Number(rows[0].totalCount) : 0;
    return { data, pagination: buildPagination(page, total) };
  }

  async sendMessage(userId: string, planId: string, text: string, languageCode: string) {
    await this.validateMember(userId, planId, languageCode);

    const plan = await plansRepository.findPlanById(planId);
    if (!plan) throw this.notFound(languageCode);
    if (plan.status !== 'active') {
      throw this.badRequest(PLANS_ERROR_MESSAGES.PLAN_CANCELLED, languageCode);
    }

    const saved = await plansRepository.insertMessage(planId, userId, text);
    await plansRepository.updateLastReadAt(planId, userId);

    const sender = await plansRepository.findSmallUser(userId);
    const message = this.buildMessage({
      ...saved,
      senderId: userId,
      senderName: sender?.fullName ?? null,
      senderPhoto: sender?.photo ?? null,
    });

    this.emitPlanMessage(planId, message);

    return message;
  }

  /* --------------------------------------------------------------------------
   * PRIVATE METHODS - Validations
   * -------------------------------------------------------------------------- */

  private validatePlanId(planId: string, languageCode: string) {
    if (!UUID_REGEX.test(planId ?? '')) throw this.notFound(languageCode);
  }

  private async validateMember(userId: string, planId: string, languageCode: string) {
    this.validatePlanId(planId, languageCode);

    /* ***** Host blocked / removed -> plan is not found for this user ***** */
    const plan = await plansRepository.findPlanItem(userId, planId);
    if (!plan) throw this.notFound(languageCode);

    if (!plan.joined) throw this.badRequest(PLANS_ERROR_MESSAGES.NOT_A_MEMBER, languageCode);
  }

  private notFound(languageCode: string) {
    return new NotFoundException(
      MessageUtil.getLocalizedMessage(PLANS_ERROR_MESSAGES.NOT_FOUND, languageCode),
    );
  }

  private badRequest(message: Record<string, string>, languageCode: string) {
    return new BadRequestException(MessageUtil.getLocalizedMessage(message, languageCode));
  }

  /* --------------------------------------------------------------------------
   * PRIVATE METHODS - Realtime & notifications
   * -------------------------------------------------------------------------- */

  /* ***** Best effort: the HTTP response is the source of truth. The sender also gets the event,
   * so the app should de-duplicate by message id. ***** */
  private emitPlanMessage(planId: string, message: any) {
    try {
      getIO().to(planRoom(planId)).emit('plan-message', { planId, message });
    } catch (error) {
      console.error('plan-message emit skipped:', (error as Error)?.message);
    }
  }

  private async notifyHostJoined(
    joinerId: string,
    joinerName: string,
    hostId: string,
    planId: string,
  ) {
    try {
      const settings = await userService.getNotificationSettingsOfUser(hostId);
      const lang = settings?.preferredLang || 'en';

      await NotificationProducer.produce({
        senderId: joinerId,
        senderName: joinerName,
        recipientId: hostId,
        type: NotificationType.PLAN_JOINED,
        channel: 'both',
        data: {
          planId,
          title: `${joinerName}`,
          body: `${joinerName} ${MessageUtil.getLocalizedMessage(PLANS_NOTIFICATION_MESSAGES.PLAN_JOINED.BODY, lang)}`,
        },
      });
    } catch (error) {
      console.error('Failed to queue plan_joined notification:', error);
    }
  }

  private async notifyMemberCancelled(
    hostId: string,
    hostName: string,
    memberId: string,
    planId: string,
  ) {
    try {
      const settings = await userService.getNotificationSettingsOfUser(memberId);
      const lang = settings?.preferredLang || 'en';

      await NotificationProducer.produce({
        senderId: hostId,
        senderName: hostName,
        recipientId: memberId,
        type: NotificationType.PLAN_CANCELLED,
        channel: 'both',
        data: {
          planId,
          title: MessageUtil.getLocalizedMessage(PLANS_NOTIFICATION_MESSAGES.PLAN_CANCELLED.TITLE, lang),
          body: `${hostName} ${MessageUtil.getLocalizedMessage(PLANS_NOTIFICATION_MESSAGES.PLAN_CANCELLED.BODY, lang)}`,
        },
      });
    } catch (error) {
      console.error('Failed to queue plan_cancelled notification:', error);
    }
  }

  /* --------------------------------------------------------------------------
   * PRIVATE METHODS - Response Builders
   * -------------------------------------------------------------------------- */

  private buildPlanItem(row: any, userId: string) {
    const mine = row.hostId === userId;
    const joined = row.joined === true;

    return {
      id: row.id,
      title: row.title,
      todo: row.todo,
      kind: row.kind,
      startsAt: row.startsAt,
      city: row.city,
      country: row.country,
      size: Number(row.size),
      text: row.text,
      status: row.status,
      going: Number(row.going) || 0,
      host: { id: row.hostId, fullName: row.hostName, photo: row.hostPhoto ?? null },
      members: row.members ?? [],
      joined,
      mine,
      spot: joined || mine ? row.spot : null,
      lat: (joined || mine) && row.lat != null ? Number(row.lat) : null,
      lng: (joined || mine) && row.lng != null ? Number(row.lng) : null,
      unread: Number(row.unread) || 0,
      createdAt: row.createdAt,
    };
  }

  private buildMessage(row: {
    id: string;
    text: string;
    createdAt: Date;
    senderId: string | null;
    senderName?: string | null;
    senderPhoto?: string | null;
  }) {
    return {
      id: row.id,
      text: row.text,
      createdAt: row.createdAt,
      sender: row.senderId
        ? { id: row.senderId, fullName: row.senderName ?? null, photo: row.senderPhoto ?? null }
        : null,
    };
  }
}

export const plansService = new PlansService();
