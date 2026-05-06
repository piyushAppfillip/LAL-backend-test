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

  /*   --------------------------------------------------------------------------
   *  Revoke Apple Token — call on account deletion
   *  Apple mandates this: https://developer.apple.com/documentation/sign_in_with_apple/revoke_tokens
   *  Revoking forces fresh authorization next login → Apple sends fullName again
   *  --------------------------------------------------------------------------
   */
  static async revokeToken(appleRefreshToken: string): Promise<void> {
    try {
      const clientSecret = this.generateClientSecret();

      // Step 1: Exchange identityToken for refresh_token
      const params = new URLSearchParams({
        client_id: ENV.OAUTH.APPLE.CLIENT_ID,
        client_secret: clientSecret,
        token: appleRefreshToken,
        token_type_hint: 'refresh_token',
      });

      const response = await fetch('https://appleid.apple.com/auth/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
      });

      if (!response.ok) {
        throw new BadRequestException('Failed to revoke Apple token');
      }
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      // Non-blocking — don't fail account deletion if revocation fails
      console.error('Apple token revocation failed:', error);
    }
  }

  /*   --------------------------------------------------------------------------
   *  Exchange authorization code for refresh_token
   *  Call this on first Apple login to get & save the refresh_token
   *  --------------------------------------------------------------------------
   */
  static async getRefreshToken(authorizationCode: string): Promise<string | null> {
    try {
      const clientSecret = this.generateClientSecret();

      const params = new URLSearchParams({
        client_id: ENV.OAUTH.APPLE.CLIENT_ID,
        client_secret: clientSecret,
        code: authorizationCode,
        grant_type: 'authorization_code',
      });

      const response = await fetch('https://appleid.apple.com/auth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
      });

      const data = (await response.json()) as { refresh_token?: string };
      return data.refresh_token ?? null;
    } catch (error) {
      console.error('Failed to get Apple refresh token:', error);
      return null;
    }
  }

  /*   --------------------------------------------------------------------------
   *  Generate Apple client secret (JWT signed with private key)
   *  Required for token exchange and revocation
   *  --------------------------------------------------------------------------
   */
  private static generateClientSecret(): string {
    const privateKey = ENV.OAUTH.APPLE.PRIVATE_KEY.replace(/\\n/g, '\n');

    return jwt.sign({}, privateKey, {
      algorithm: 'ES256',
      expiresIn: '1h',
      audience: 'https://appleid.apple.com',
      issuer: ENV.OAUTH.APPLE.TEAM_ID, // e.g. "ABC1234DEF"
      subject: ENV.OAUTH.APPLE.CLIENT_ID, // e.g. "com.yourapp.bundle"
      keyid: ENV.OAUTH.APPLE.KEY_ID, // e.g. "XYZKEY1234"
    });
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
