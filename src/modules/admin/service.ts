import { randomUUID } from 'crypto';
import { MembershipStatus } from '@/modules/user/enums';
import { AdminMode, AdminPlanStatus, adminInsights } from './insights';
import { RevenuePeriod, SubscriberStatus, adminMoney } from './money';
import { adminCommunity } from './community';
import { SupportStatus } from '@/modules/customer-support/model';
import { customerSupportService } from '@/modules/customer-support/service';
import { plansService } from '@/modules/plans/service';
import { EntityManager } from 'typeorm';
import { GoogleTranslateUtil } from '@/utils';
import { ReportsFilters } from '../reports/types';
import { AnnouncementDto, PromptDto } from './dto';
import { BadRequestException } from '@/exceptions';
import { reportsService } from '../reports/service';
import { userService } from '@/modules/user/service';
import { AppDataSource } from '@/config/data-source';
import { promptService } from '@/modules/prompt/service';
import { AnnouncementFilters } from '../annoucement/types';
import { announcementService } from '../annoucement/service';
import { announcementQueue } from '@/queues/announcement/announcement.queue';

class AdminService {
  async getDashboardStats(filter: 'monthly' | 'annually', revenue: RevenuePeriod = 'weekly') {
    const [stats, features, money] = await Promise.all([
      userService.getDashboardStats(filter),
      adminInsights.findFeatureStats(),
      adminMoney.dashboardRevenue(revenue),
    ]);
    return { ...(stats ?? {}), ...money, features };
  }

  async getSubscribers(filters: {
    page: number;
    search?: string;
    status?: SubscriberStatus;
    platform?: 'ios' | 'android';
    includeTest?: boolean;
  }) {
    return adminMoney.findSubscribers(filters);
  }

  async getInvites(filters: { page: number; search?: string }) {
    return adminCommunity.findInvites(filters);
  }

  async getBlocks(filters: { page: number; search?: string; active?: boolean }) {
    return adminCommunity.findBlocks(filters);
  }

  async getPushes() {
    return adminCommunity.findPushes();
  }

  async getSupportMessages(filters: { page: number; search?: string; status?: SupportStatus }) {
    return customerSupportService.adminList(filters);
  }

  async setSupportStatus(id: string, status: SupportStatus) {
    return customerSupportService.adminSetStatus(id, status);
  }

  async replySupport(id: string, message: string, adminName?: string) {
    return customerSupportService.adminReply(id, message, adminName ?? 'Admin');
  }

  async getSubscriptionSummary(opts: { includeTest?: boolean; period?: RevenuePeriod }) {
    return adminMoney.findSummary(opts);
  }

  async getUserDetail(userId: string) {
    const user = await adminInsights.findUserDetail(userId);
    if (!user) throw new BadRequestException('User not found');
    const [payments, extras] = await Promise.all([adminMoney.findUserPayments(userId), adminCommunity.findUserExtras(userId)]);
    return { ...user, payments, extras };
  }

  /* ***** Unsuspend from the user page, where there may be no report to close. ***** */
  async unsuspendUserOnly(userId: string) {
    await userService.updateSuspendStatus(userId, false);
    return { ok: true };
  }

  async getPlans(filters: { page: number; search?: string; status?: AdminPlanStatus }) {
    return adminInsights.findPlans(filters);
  }

  async cancelPlan(planId: string) {
    return plansService.adminCancelPlan(planId, 'en');
  }

  async getUsers(filters: {
    page: number;
    search?: string;
    isVerified?: boolean;
    isSuspended?: boolean;
    membershipStatus?: MembershipStatus;
    minAge?: number;
    maxAge?: number;
    gender?: 'male' | 'female';
    startDate?: string;
    endDate?: string;
    mode?: AdminMode;
  }) {
    return userService.getUsers(filters);
  }

  async suspendUser(userId: string) {
    const isUserSuspended = await userService.isUserSuspended(userId);

    if (isUserSuspended) throw new BadRequestException('You have already suspended this user');

    return userService.updateSuspendStatus(userId, true);
  }

  async unsuspendUser(userId: string, reportId: string) {
    return this.executeTransaction(async (manager) => {
      await userService.updateSuspendStatus(userId, false, manager);
      await reportsService.deleteReport(reportId, manager);
    });
  }

  async savePrompt(data: PromptDto) {
    const questionEn = await GoogleTranslateUtil.translateText(data.question, 'en');
    const questionFr = await GoogleTranslateUtil.translateText(data.question, 'fr');
    const questionEs = await GoogleTranslateUtil.translateText(data.question, 'es');
    const questionAr = await GoogleTranslateUtil.translateText(data.question, 'ar');

    return promptService.save({
      questionEn,
      questionFr,
      questionEs,
      questionAr,
    });
  }

  async getPrompts(
    languageCode: string,
    filters: {
      page?: number;
      search?: string;
    },
  ) {
    return promptService.getPrompts(languageCode, filters);
  }

  async updatePrompt(promptId: string, data: PromptDto) {
    return promptService.updatePrompt(promptId, {
      questionEn: data.question,
      questionFr: data.question,
      questionEs: data.question,
      questionAr: data.question,
    });
  }

  async addAnnouncement(data: AnnouncementDto) {
    const announcementId = randomUUID();

    const announcement = await announcementService.save({
      id: announcementId,
      name: data.title,
      description: data.description,
      scheduledTime: new Date(data.scheduledTime),
    });

    await announcementQueue.add(
      'announcement',
      {
        announcementId,
        title: data.title,
        body: data.description,
      },
      {
        delay: data.scheduledTime
          ? Math.max(0, new Date(data.scheduledTime).getTime() - Date.now())
          : 0,
      },
    );

    return announcement;
  }

  async getAnnouncements(filters: AnnouncementFilters) {
    return announcementService.getAll(filters);
  }

  async getReports(filters: ReportsFilters) {
    return reportsService.findAllReports(filters);
  }

  async deletePrompt(promptId: string) {
    return promptService.deletePrompt(promptId);
  }

  async deleteAnnouncement(announcementId: string) {
    return announcementService.deleteAnnouncement(announcementId);
  }

  /*   --------------------------------------------------------------------------
   *  PRIVATE METHODS - Transactional Helper
   *  --------------------------------------------------------------------------
   */
  private async executeTransaction<T>(
    callback: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    const queryRunner = AppDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const result = await callback(queryRunner.manager);
      await queryRunner.commitTransaction();
      return result;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

export const adminService = new AdminService();
