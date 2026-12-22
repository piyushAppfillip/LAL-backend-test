import axios from 'axios';
import { ENV } from '@/config/env.config';
import { BadRequestException } from '@/exceptions/bad-request.exception';

/* ***** A Google token is only for us if Google made it for one of our client IDs (aud), Google
 * issued it (iss), and the email is verified. Without this, a token any other app got from the
 * same person would log in here as them. ***** */
export function isOurGoogleToken(claims: any, allowed: string[] = ENV.OAUTH.GOOGLE.CLIENT_IDS): boolean {
  return (
    !!claims &&
    allowed.includes(claims.aud) &&
    ['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss) &&
    String(claims.email_verified) === 'true' &&
    !!claims.email
  );
}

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
