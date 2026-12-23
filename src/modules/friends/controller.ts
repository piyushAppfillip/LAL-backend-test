import { Request, Response } from 'express';
import { toPage } from './sql';
import { friendsService } from './service';
import { HeaderUtil, MessageUtil } from '@/utils';
import { FRIENDS_INVITE_MESSAGES, FRIENDS_SUCCESS_MESSAGES } from './message';

/* ***** The address people reach this server on, for invite links (Render sits behind a proxy). ***** */
export const publicBaseUrl = (req: Request) => {
  const proto = String(req.headers['x-forwarded-proto'] ?? req.protocol).split(',')[0].trim();
  return `${proto}://${req.get('host')}`;
};

const currentUser = (req: Request) => {
  const user = (req as any).user;
  return { id: user?.userId as string, name: (user?.name as string) || '' };
};

class FriendsController {
  async getProfile(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await friendsService.getProfile(userId);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          FRIENDS_SUCCESS_MESSAGES.PROFILE_FETCHED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async updateProfile(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await friendsService.updateProfile(userId, req.body);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          FRIENDS_SUCCESS_MESSAGES.PROFILE_UPDATED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async getFeed(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await friendsService.getFeed(userId, languageCode, {
        page: toPage(req.query.page),
      });

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(FRIENDS_SUCCESS_MESSAGES.FEED_FETCHED, languageCode),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async sayHello(req: Request, res: Response): Promise<void> {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await friendsService.sayHello(currentUser(req), req.body, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(FRIENDS_SUCCESS_MESSAGES.HELLO_SENT, languageCode),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async getRequests(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await friendsService.getRequests(userId, languageCode, {
        box: (req.query.box as string) || 'in',
        page: toPage(req.query.page),
      });

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          FRIENDS_SUCCESS_MESSAGES.REQUESTS_FETCHED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async acceptRequest(req: Request, res: Response): Promise<void> {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await friendsService.acceptRequest(
        currentUser(req),
        req.params.id as string,
        languageCode,
      );

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          FRIENDS_SUCCESS_MESSAGES.REQUEST_ACCEPTED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async declineRequest(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await friendsService.declineRequest(
        userId,
        req.params.id as string,
        languageCode,
      );

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          FRIENDS_SUCCESS_MESSAGES.REQUEST_DECLINED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async getFriends(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await friendsService.getFriends(userId, languageCode, {
        page: toPage(req.query.page),
      });

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          FRIENDS_SUCCESS_MESSAGES.FRIENDS_FETCHED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async getInvite(req: Request, res: Response): Promise<void> {
    const userId = (req as any).user?.userId;
    const languageCode = HeaderUtil.getLanguageCode(req);
    const result = await friendsService.getInvite(userId, languageCode, publicBaseUrl(req));

    res.status(200).json({
      message: MessageUtil.getLocalizedMessage(FRIENDS_INVITE_MESSAGES.INVITE_FETCHED, languageCode),
      result,
    });
  }

  async redeemInvite(req: Request, res: Response): Promise<void> {
    const languageCode = HeaderUtil.getLanguageCode(req);
    const result = await friendsService.redeemInvite(currentUser(req), req.body.code, languageCode);

    res.status(200).json({
      message: MessageUtil.getLocalizedMessage(
        result.alreadyFriends ? FRIENDS_INVITE_MESSAGES.ALREADY_FRIENDS : FRIENDS_INVITE_MESSAGES.INVITE_USED,
        languageCode,
      ),
      result,
    });
  }

  async getHellosLeft(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await friendsService.getHellosLeft(userId);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          FRIENDS_SUCCESS_MESSAGES.HELLOS_LEFT_FETCHED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }
}

export const friendsController = new FriendsController();
