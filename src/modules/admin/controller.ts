import { HeaderUtil } from '@/utils';
import { adminService } from './service';
import { MEMBERSHIP_STATUSES, MembershipStatus } from '@/modules/user/enums';
import { ADMIN_MODES, AdminMode, AdminPlanStatus, PLAN_STATUSES } from './insights';
import { REVENUE_PERIODS, RevenuePeriod, SUBSCRIBER_STATUSES, SubscriberStatus } from './money';
import { SUPPORT_STATUSES, SupportStatus } from '@/modules/customer-support/model';

const flag = (v?: string) => (v === 'true' ? true : v === 'false' ? false : undefined);
const period = (v?: string) => (REVENUE_PERIODS.includes(v as RevenuePeriod) ? (v as RevenuePeriod) : undefined);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const badId = (res: Response) => res.status(400).json({ message: 'Invalid id' });
import { Request, Response } from 'express';

class AdminController {
  async getDashboardStats(req: Request, res: Response) {
    try {
      /* ***** The admin panel sends occupationUseage (sic); accept both spellings. ***** */
      const filter =
        ((req.query.occupationUsage ?? req.query.occupationUseage) as 'monthly' | 'annually') || 'annually';
      const revenue = period(req.query.revenue as string) ?? 'weekly';

      const result = await adminService.getDashboardStats(filter, revenue);

      res.status(200).json({
        message: 'Dashboard stats retrieved successfully',
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async getUsers(req: Request, res: Response) {
    try {
      const q = req.query as Record<string, string | undefined>;
      /* ***** A filter that is not sent means "any": a missing isVerified used to become false,
       * so the list only showed unverified users. ***** */
      const bool = (v?: string) => (v === 'true' ? true : v === 'false' ? false : undefined);
      const num = (v?: string) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : undefined);
      const day = (v?: string) => (v && !Number.isNaN(Date.parse(v)) ? v : undefined);
      const GENDERS: Record<string, 'male' | 'female'> = { men: 'male', male: 'male', women: 'female', female: 'female' };

      const filters = {
        page: Math.max(1, num(q.page) ?? 1),
        isVerified: bool(q.isVerified),
        isSuspended: bool(q.isSuspended),
        search: q.search ? String(q.search) : undefined,
        membershipStatus: MEMBERSHIP_STATUSES.includes(q.membershipStatus as MembershipStatus)
          ? (q.membershipStatus as MembershipStatus)
          : undefined,
        minAge: num(q.minAge),
        maxAge: num(q.maxAge),
        gender: GENDERS[String(q.gender ?? '').toLowerCase()],
        startDate: day(q.startDate),
        endDate: day(q.endDate),
        mode: ADMIN_MODES.includes(q.mode as AdminMode) ? (q.mode as AdminMode) : undefined,
      };

      const result = await adminService.getUsers(filters);

      res.status(200).json({
        message: 'List of all users retrieved successfully',
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async getUserDetail(req: Request, res: Response) {
    const userId = String(req.params.userId);
    if (!UUID.test(userId)) return badId(res);
    const result = await adminService.getUserDetail(userId);
    res.status(200).json({ message: 'User retrieved successfully', result });
  }

  async unsuspendUserOnly(req: Request, res: Response) {
    const userId = String(req.params.userId);
    if (!UUID.test(userId)) return badId(res);
    const result = await adminService.unsuspendUserOnly(userId);
    res.status(200).json({ message: 'User unsuspended', result });
  }

  async getInvites(req: Request, res: Response) {
    const q = req.query as Record<string, string | undefined>;
    const result = await adminService.getInvites({ page: Math.max(1, Number(q.page) || 1), search: q.search ? String(q.search).slice(0, 100) : undefined });
    res.status(200).json({ message: 'Invites retrieved successfully', result });
  }

  async getBlocks(req: Request, res: Response) {
    const q = req.query as Record<string, string | undefined>;
    const result = await adminService.getBlocks({
      page: Math.max(1, Number(q.page) || 1),
      search: q.search ? String(q.search).slice(0, 100) : undefined,
      active: flag(q.active),
    });
    res.status(200).json({ message: 'Blocks retrieved successfully', result });
  }

  async getPushes(_req: Request, res: Response) {
    const result = await adminService.getPushes();
    res.status(200).json({ message: 'Push notifications retrieved successfully', result });
  }

  async getSupportMessages(req: Request, res: Response) {
    const q = req.query as Record<string, string | undefined>;
    const result = await adminService.getSupportMessages({
      page: Math.max(1, Number(q.page) || 1),
      search: q.search ? String(q.search).slice(0, 100) : undefined,
      status: SUPPORT_STATUSES.includes(q.status as SupportStatus) ? (q.status as SupportStatus) : undefined,
    });
    res.status(200).json({ message: 'Support messages retrieved successfully', result });
  }

  async setSupportStatus(req: Request, res: Response) {
    const id = String(req.params.id);
    if (!UUID.test(id)) return badId(res);
    const status = req.body?.status;
    if (!SUPPORT_STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });
    const result = await adminService.setSupportStatus(id, status);
    res.status(200).json({ message: 'Support message updated', result });
  }

  async replySupport(req: Request, res: Response) {
    const id = String(req.params.id);
    if (!UUID.test(id)) return badId(res);
    const result = await adminService.replySupport(id, String(req.body.message), (req as any).user?.name);
    res.status(200).json({ message: 'Reply sent', result });
  }

  async getSubscribers(req: Request, res: Response) {
    const q = req.query as Record<string, string | undefined>;
    const result = await adminService.getSubscribers({
      page: Math.max(1, Number(q.page) || 1),
      search: q.search ? String(q.search).slice(0, 100) : undefined,
      status: SUBSCRIBER_STATUSES.includes(q.status as SubscriberStatus) ? (q.status as SubscriberStatus) : undefined,
      platform: q.platform === 'ios' || q.platform === 'android' ? q.platform : undefined,
      includeTest: flag(q.includeTest),
    });
    res.status(200).json({ message: 'Subscribers retrieved successfully', result });
  }

  async getSubscriptionSummary(req: Request, res: Response) {
    const q = req.query as Record<string, string | undefined>;
    const result = await adminService.getSubscriptionSummary({ includeTest: flag(q.includeTest), period: period(q.period) });
    res.status(200).json({ message: 'Subscription summary retrieved successfully', result });
  }

  async getPlans(req: Request, res: Response) {
    const q = req.query as Record<string, string | undefined>;
    const page = Math.max(1, Number(q.page) || 1);
    const status = PLAN_STATUSES.includes(q.status as AdminPlanStatus) ? (q.status as AdminPlanStatus) : undefined;
    const result = await adminService.getPlans({ page, search: q.search ? String(q.search) : undefined, status });
    res.status(200).json({ message: 'Plans retrieved successfully', result });
  }

  async cancelPlan(req: Request, res: Response) {
    const planId = String(req.params.planId);
    if (!UUID.test(planId)) return badId(res);
    const result = await adminService.cancelPlan(planId);
    res.status(200).json({ message: 'Plan cancelled', result });
  }

  async suspendUser(req: Request, res: Response) {
    try {
      await adminService.suspendUser(req.params.userId as string);

      res.status(200).json({
        message: `User with id ${req.params.userId} has been suspended`,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async unsuspendUser(req: Request, res: Response) {
    try {
      await adminService.unsuspendUser(req.params.userId as string, req.params.reportId as string);

      res.status(200).json({
        message: `User with id ${req.params.userId} has been unsuspended`,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async addAnnouncement(req: Request, res: Response) {
    try {
      const result = await adminService.addAnnouncement(req.body);

      res.status(200).json({
        message: 'Announcement has been added successfully',
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async getAnnouncements(req: Request, res: Response) {
    try {
      const { page = '1', search } = req.query;

      const filters = {
        page: Number(page),
        search: typeof search === 'string' ? search : undefined,
      };

      const result = await adminService.getAnnouncements(filters);

      res.status(200).json({
        message: 'List of all announcements retrieved successfully',
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async savePrompt(req: Request, res: Response) {
    try {
      const result = await adminService.savePrompt(req.body);

      res.status(200).json({
        message: 'Prompt has been saved successfully',
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async getPrompts(req: Request, res: Response) {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);

      const { page = '1', search } = req.query;

      const filters = {
        page: Number(page),
        search: search as string | undefined,
      };

      const result = await adminService.getPrompts(languageCode, filters);

      res.status(200).json({
        message: 'List of all prompts',
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async updatePrompt(req: Request, res: Response) {
    try {
      await adminService.updatePrompt(req.params.id as string, req.body);

      res.status(200).json({
        message: 'Prompt has been updated successfully',
      });
    } catch (err: any) {
      throw err;
    }
  }

  async getReports(req: Request, res: Response) {
    try {
      const { page = '1', search } = req.query;

      const filters = {
        page: Number(page),
        search: search as string | undefined,
      };

      const result = await adminService.getReports(filters);

      res.status(200).json({
        message: 'List of all reports',
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async deletePrompt(req: Request, res: Response) {
    try {
      await adminService.deletePrompt(req.params.id as string);

      res.status(200).json({
        message: 'Prompt has been deleted successfully',
      });
    } catch (err: any) {
      throw err;
    }
  }

  async deleteAnnouncement(req: Request, res: Response) {
    try {
      await adminService.deleteAnnouncement(req.params.id as string);

      res.status(200).json({
        message: 'Announcement has been deleted successfully',
      });
    } catch (err: any) {
      throw err;
    }
  }
}

export const adminController = new AdminController();
