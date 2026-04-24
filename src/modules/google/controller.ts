import { HeaderUtil } from '@/utils';
import { googleService } from './service';
import { Request, Response } from 'express';

class GoogleController {
  async translate(req: Request, res: Response) {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await googleService.translate(req.body.text, languageCode);

      res.status(200).json({
        result: {
          translatedText: result,
        },
      });
    } catch (error) {
      throw error;
    }
  }
}

export const googleController = new GoogleController();
