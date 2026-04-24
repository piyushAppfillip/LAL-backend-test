import { GoogleTranslateUtil } from '@/utils';

class GoogleService {
  async translate(text: string, targetLang: string): Promise<string> {
    return GoogleTranslateUtil.translateText(text, targetLang);
  }
}

export const googleService = new GoogleService();
