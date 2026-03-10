import { Request } from 'express';

export class HeaderUtil {
  static getLanguageCode(req: Request): string {
    return req.headers['accept-language'] || 'en';
  }
}
