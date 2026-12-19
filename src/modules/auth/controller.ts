import { authService } from './service';
import { Request, Response } from 'express';
import { AUTH_SUCCESS_MESSAGES } from './message';
import { HeaderUtil, MessageUtil } from '@/utils';

class AuthController {
  async signup(req: Request, res: Response): Promise<void> {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await authService.signup(req.body, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(AUTH_SUCCESS_MESSAGES.OTP_SENT, languageCode),
        ...result,
      });
    } catch (error) {
      throw error;
    }
  }

  async completeSignup(req: Request, res: Response): Promise<void> {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await authService.completeSignUp(req.body, languageCode);

      res.status(201).json({
        message: MessageUtil.getLocalizedMessage(
          AUTH_SUCCESS_MESSAGES.SIGNUP_COMPLETED,
          languageCode,
        ),
        ...result,
      });
    } catch (error) {
      throw error;
    }
  }

  async login(req: Request, res: Response): Promise<void> {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await authService.login(req.body, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          AUTH_SUCCESS_MESSAGES.LOGIN_SUCCESSFUL,
          languageCode,
        ),
        ...result,
      });
    } catch (error) {
      throw error;
    }
  }

  async sendLoginCode(req: Request, res: Response): Promise<void> {
    const languageCode = HeaderUtil.getLanguageCode(req);
    const result = await authService.sendLoginCode(req.body, languageCode);

    res.status(200).json({
      message: MessageUtil.getLocalizedMessage(AUTH_SUCCESS_MESSAGES.OTP_SENT, languageCode),
      ...result,
    });
  }

  async loginWithCode(req: Request, res: Response): Promise<void> {
    const languageCode = HeaderUtil.getLanguageCode(req);
    const result = await authService.loginWithCode(req.body, languageCode);

    res.status(200).json({
      message: MessageUtil.getLocalizedMessage(AUTH_SUCCESS_MESSAGES.LOGIN_SUCCESSFUL, languageCode),
      ...result,
    });
  }

  async forgotPassword(req: Request, res: Response): Promise<void> {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await authService.forgotPassword(req.body, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          AUTH_SUCCESS_MESSAGES.PASSWORD_RESET_OTP_SENT,
          languageCode,
        ),
        ...result,
      });
    } catch (error) {
      throw error;
    }
  }

  async resetPassword(req: Request, res: Response): Promise<void> {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);
      await authService.resetPassword(req.body, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          AUTH_SUCCESS_MESSAGES.PASSWORD_UPDATED,
          languageCode,
        ),
      });
    } catch (error) {
      throw error;
    }
  }

  async logout(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      await authService.logout(userId, req.body);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          AUTH_SUCCESS_MESSAGES.LOGOUT_SUCCESSFUL,
          languageCode,
        ),
      });
    } catch (error) {
      throw error;
    }
  }
}

export const authController = new AuthController();
