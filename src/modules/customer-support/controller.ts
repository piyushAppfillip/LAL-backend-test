import { Request, Response } from 'express';
import { customerSupportService } from './service';
import { HeaderUtil, MessageUtil } from '@/utils';
import { CUSTOMER_SUPPORT_SUCCESS_MESSAGES } from './message';

class CustomerSupportController {
  async sendSupportMessage(req: Request, res: Response): Promise<void> {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);

      await customerSupportService.sendSupportMessage(req.body);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          CUSTOMER_SUPPORT_SUCCESS_MESSAGES.SENT,
          languageCode,
        ),
      });
    } catch (error) {
      throw error;
    }
  }
}

export const customerSupportController = new CustomerSupportController();
