import { Request, Response } from 'express';
import { lookalikeService } from './service';
import { HeaderUtil, MessageUtil } from '@/utils';
import { LOOKALIKE_SUCCESS_MESSAGES } from './message';
import { parseSimilarFacesFilters } from '@/modules/user/dto';

class LookalikeController {
  async scan(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const file = req.file as Express.Multer.File | undefined;

      /* ***** Filters may come in the query or as (multipart / JSON) body fields ***** */
      const filters = parseSimilarFacesFilters({
        ...(req.query as Record<string, any>),
        ...((req.body as Record<string, any>) ?? {}),
      });

      const result = await lookalikeService.scan(userId, file, filters, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(LOOKALIKE_SUCCESS_MESSAGES.SCANNED, languageCode),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async facePoints(req: Request, res: Response): Promise<void> {
    const userId = (req as any).user?.userId;
    const languageCode = HeaderUtil.getLanguageCode(req);

    const result = await lookalikeService.facePoints(
      userId,
      req.file as Express.Multer.File | undefined,
      req.query.memberId as string | undefined,
      languageCode,
    );

    res.status(200).json({ result });
  }

  async listScans(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const { page = '1' } = req.query;

      const result = await lookalikeService.listScans(userId, { page: Number(page) });

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          LOOKALIKE_SUCCESS_MESSAGES.SCANS_FETCHED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async getScanPage(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const filters = parseSimilarFacesFilters(req.query as Record<string, any>);

      const result = await lookalikeService.getScanPage(
        userId,
        req.params.id as string,
        filters,
        languageCode,
      );

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          LOOKALIKE_SUCCESS_MESSAGES.SCAN_FETCHED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async deleteScan(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const result = await lookalikeService.deleteScan(
        userId,
        req.params.id as string,
        languageCode,
      );

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          LOOKALIKE_SUCCESS_MESSAGES.SCAN_DELETED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async deleteAllScans(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const result = await lookalikeService.deleteAllScans(userId);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          LOOKALIKE_SUCCESS_MESSAGES.SCANS_DELETED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }
}

export const lookalikeController = new LookalikeController();
