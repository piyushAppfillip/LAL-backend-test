import jwt, { JwtPayload } from 'jsonwebtoken';
import { Request, Response } from 'express';
import { ENV } from '@/config/env.config';
import { customerSupportService } from './service';
import { HeaderUtil, MessageUtil } from '@/utils';
import { CUSTOMER_SUPPORT_SUCCESS_MESSAGES } from './message';

/* ***** This route is public (people who can't sign in can write too), so the login is read here
 * only when one is sent: then name and email come from the account. ***** */
function signedInUserId(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ') || !ENV.JWT.SECRET) return undefined;
  try {
    const decoded = jwt.verify(header.split(' ')[1], ENV.JWT.SECRET) as JwtPayload;
    return typeof decoded.userId === 'string' ? decoded.userId : undefined;
  } catch {
    return undefined;
  }
}

class CustomerSupportController {
  async sendSupportMessage(req: Request, res: Response): Promise<void> {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);

      const saved = await customerSupportService.sendSupportMessage(req.body, signedInUserId(req));

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          CUSTOMER_SUPPORT_SUCCESS_MESSAGES.SENT,
          languageCode,
        ),
        result: { id: saved.id },
      });
    } catch (error) {
      throw error;
    }
  }
}

export const customerSupportController = new CustomerSupportController();
