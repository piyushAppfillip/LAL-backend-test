import axios from 'axios';
import { ENV } from '@/config/env.config';
import { BadRequestException } from '@/exceptions/bad-request.exception';

export class GoogleAuthService {
  static async verifyToken(idToken: string) {
    try {
      const response = await axios({
        method: 'POST',
        url: ENV.OAUTH.GOOGLE.API_URL,
        params: {
          id_token: idToken,
        },
      });

      return response;
    } catch (error) {
      throw new BadRequestException('Unable to verify from google');
    }
  }
}
