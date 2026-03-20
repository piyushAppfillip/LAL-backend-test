import { reportsService } from './service';
import { Request, Response } from 'express';
import { REPORT_USER_SUCCESS_MESSAGES } from './message';
import { HeaderUtil, MessageUtil, S3Util } from '@/utils';

class ReportsController {
  async createReport(req: Request, res: Response) {
    const reporterId = (req as any).user.userId;
    const languageCode = HeaderUtil.getLanguageCode(req);

    try {
      const { reportedId, reason, description } = req.body;

      const files = (req.files as Express.MulterS3.File[]) ?? [];
      const media = files.map((f) => f.key);

      const report = await reportsService.createReport(
        { reporterId, reportedId, reason, description, media },
        languageCode,
      );

      return res.status(201).json({
        message: MessageUtil.getLocalizedMessage(
          REPORT_USER_SUCCESS_MESSAGES.REPORTED,
          languageCode,
        ),
        data: report,
      });
    } catch (error: any) {
      await S3Util.deleteFolder(`users/${reporterId}/reports`);
      throw error;
    }
  }
}

export const reportsController = new ReportsController();
