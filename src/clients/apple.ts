import axios from 'axios';
import jwt from 'jsonwebtoken';
import { ENV } from '@/config/env.config';
import { BadRequestException } from '@/exceptions/bad-request.exception';

import jwksClient from 'jwks-rsa';

const client = jwksClient({
  jwksUri: 'https://appleid.apple.com/auth/keys',
  cache: true,
  cacheMaxEntries: 5,
  cacheMaxAge: 600000, // 10 minutes
});

interface AppleTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  id_token: string;
}

interface AppleUserPayload {
  sub: string;
  email?: string;
  email_verified?: boolean;
  is_private_email?: boolean;
}

export class AppleAuthService {
  /**
   * Generates a client_secret JWT signed with your Apple private key.
   * Apple requires this instead of a static secret.
   */
  private static generateClientSecret(): string {
    const privateKey = ENV.OAUTH.APPLE.PRIVATE_KEY.replace(/\\n/g, '\n');

    const payload = {
      iss: ENV.OAUTH.APPLE.TEAM_ID, // Your Apple Team ID
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 60 * 60, // 1 hour expiry
      aud: 'https://appleid.apple.com',
      sub: ENV.OAUTH.APPLE.CLIENT_ID,
    };

    return jwt.sign(payload, privateKey, {
      algorithm: 'ES256',
      keyid: ENV.OAUTH.APPLE.KEY_ID,
    });
  }

  /**
   * Exchanges an authorization code for Apple tokens.
   */
  static async exchangeCode(code: string): Promise<AppleTokenResponse> {
    try {
      const clientSecret = this.generateClientSecret();

      const params = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: ENV.OAUTH.APPLE.REDIRECT_URI,
        client_id: ENV.OAUTH.APPLE.CLIENT_ID,
        client_secret: clientSecret,
      });

      const response = await axios({
        method: 'POST',
        url: 'https://appleid.apple.com/auth/token',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        data: params.toString(),
      });

      return response.data as AppleTokenResponse;
    } catch (error) {
      throw new BadRequestException('Unable to exchange code with Apple');
    }
  }

  /**
   * Decodes and returns the user payload from Apple's id_token JWT.
   * The id_token is a signed JWT, decode without verifying for basic use,
   * or verify against Apple's public keys for production security.
   */
  static async verifyToken(identityToken: string): Promise<AppleUserPayload> {
    try {
      const header = jwt.decode(identityToken, { complete: true })?.header;

      if (!header?.kid) {
        throw new BadRequestException('Invalid Apple identity token header');
      }

      const publicKey = await this.getAppleSigningKey(header.kid);

      const decoded = jwt.verify(identityToken, publicKey, {
        algorithms: ['RS256'],
        audience: ENV.OAUTH.APPLE.CLIENT_ID,
        issuer: 'https://appleid.apple.com',
      }) as AppleUserPayload;

      if (!decoded?.sub) {
        throw new BadRequestException('Invalid Apple id_token payload');
      }

      return decoded;
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new BadRequestException('Unable to verify from Apple');
    }
  }

  private static getAppleSigningKey(kid: string): Promise<string> {
    return new Promise((resolve, reject) => {
      client.getSigningKey(kid, (err, key) => {
        if (err) return reject(err);
        resolve(key!.getPublicKey());
      });
    });
  }
}
