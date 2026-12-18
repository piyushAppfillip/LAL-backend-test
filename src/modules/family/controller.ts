import { Request, Response } from 'express';
import { familyService } from './service';
import { HeaderUtil, MessageUtil } from '@/utils';
import { FAMILY_SUCCESS_MESSAGES } from './message';

class FamilyController {
  async getFamily(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const result = await familyService.getFamily(userId);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          FAMILY_SUCCESS_MESSAGES.FAMILY_FETCHED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async addMember(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const file = req.file as Express.Multer.File | undefined;

      const result = await familyService.addMember(userId, req.body, file, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          FAMILY_SUCCESS_MESSAGES.MEMBER_ADDED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async updateMember(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const result = await familyService.updateMember(
        userId,
        req.params.id as string,
        req.body,
        languageCode,
      );

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          FAMILY_SUCCESS_MESSAGES.MEMBER_UPDATED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async replaceMemberPhoto(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const file = req.file as Express.Multer.File | undefined;

      const result = await familyService.replaceMemberPhoto(
        userId,
        req.params.id as string,
        file,
        languageCode,
      );

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          FAMILY_SUCCESS_MESSAGES.MEMBER_PHOTO_UPDATED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async deleteMember(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const result = await familyService.deleteMember(
        userId,
        req.params.id as string,
        languageCode,
      );

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          FAMILY_SUCCESS_MESSAGES.MEMBER_DELETED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async compare(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const result = await familyService.compare(userId, req.body, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(FAMILY_SUCCESS_MESSAGES.COMPARED, languageCode),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async deleteFamily(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const result = await familyService.deleteFamily(userId);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          FAMILY_SUCCESS_MESSAGES.FAMILY_DELETED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }
}

export const familyController = new FamilyController();
