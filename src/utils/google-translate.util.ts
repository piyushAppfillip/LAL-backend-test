import { ENV } from '@/config/env.config';
import { v2 } from '@google-cloud/translate';

export class GoogleTranslateUtil {
  private static client = new v2.Translate({ key: ENV.GOOGLE.TRANSLATE_API_KEY });

  static async translateText(text: string, targetLang: string): Promise<string> {
    try {
      const [translation] = await GoogleTranslateUtil.client.translate(text, targetLang);
      return translation;
    } catch (error) {
      console.error('Translation failed:', error);
      return text;
    }
  }
}
