import { Request, Response } from 'express';
import { plansService } from './service';
import { toPage } from '@/modules/friends/sql';
import { HeaderUtil, MessageUtil } from '@/utils';
import { PLANS_SUCCESS_MESSAGES } from './message';

const currentUser = (req: Request) => {
  const user = (req as any).user;
  return { id: user?.userId as string, name: (user?.name as string) || '' };
};

class PlansController {
  async getPlans(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await plansService.getPlans(userId, { page: toPage(req.query.page) });

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(PLANS_SUCCESS_MESSAGES.FETCHED, languageCode),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async getPlan(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await plansService.getPlan(userId, req.params.id as string, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(PLANS_SUCCESS_MESSAGES.PLAN_FETCHED, languageCode),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async createPlan(req: Request, res: Response): Promise<void> {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await plansService.createPlan(currentUser(req), req.body, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(PLANS_SUCCESS_MESSAGES.CREATED, languageCode),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async joinPlan(req: Request, res: Response): Promise<void> {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await plansService.joinPlan(
        currentUser(req),
        req.params.id as string,
        languageCode,
      );

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(PLANS_SUCCESS_MESSAGES.JOINED, languageCode),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async leavePlan(req: Request, res: Response): Promise<void> {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await plansService.leavePlan(
        currentUser(req),
        req.params.id as string,
        languageCode,
      );

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(PLANS_SUCCESS_MESSAGES.LEFT, languageCode),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async cancelPlan(req: Request, res: Response): Promise<void> {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await plansService.cancelPlan(
        currentUser(req),
        req.params.id as string,
        languageCode,
      );

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(PLANS_SUCCESS_MESSAGES.CANCELLED, languageCode),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async hidePlan(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await plansService.hidePlan(userId, req.params.id as string, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(PLANS_SUCCESS_MESSAGES.HIDDEN, languageCode),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async getMessages(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await plansService.getMessages(userId, req.params.id as string, languageCode, {
        page: toPage(req.query.page),
      });

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          PLANS_SUCCESS_MESSAGES.MESSAGES_FETCHED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async sendMessage(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await plansService.sendMessage(
        userId,
        req.params.id as string,
        req.body.text,
        languageCode,
      );

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(PLANS_SUCCESS_MESSAGES.MESSAGE_SENT, languageCode),
        result,
      });
    } catch (error) {
      throw error;
    }
  }
}

export const plansController = new PlansController();
