import { mediaService } from './service';
import { Request, Response } from 'express';
import { HeaderUtil } from '@/utils/header.util';

class MediaController {
  getPresignedUrls = async (req: Request, res: Response): Promise<Response> => {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const { files } = req.body;

      const urls = await mediaService.getPresignedUrls(userId, files, languageCode);

      return res.status(200).json({ success: true, data: urls });
    } catch (error) {
      throw error;
    }
  };
}

export const mediaController = new MediaController();
