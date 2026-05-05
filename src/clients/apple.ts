import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';
import { ENV } from '@/config/env.config';
import { BadRequestException } from '@/exceptions/bad-request.exception';

const client = jwksClient({
  jwksUri: 'https://appleid.apple.com/auth/keys',
  cache: true,
  cacheMaxEntries: 5,
  cacheMaxAge: 600000,
});

interface AppleUserPayload {
  sub: string;
  email?: string;
  email_verified?: boolean;
  is_private_email?: boolean;
}

export class AppleAuthService {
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
