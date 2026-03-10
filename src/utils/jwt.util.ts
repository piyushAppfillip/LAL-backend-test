import { ENV } from '@/config/env.config';
import { UnauthorizedException } from '@/exceptions';
import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';

// ============================================================================
// TYPES
// ============================================================================

interface User {
  id: string;
  name: string;
  email: string;
  fcmToken: string | null;
  isMatchNotificationEnabled: boolean;
  isProfileViewNotificationEnabled: boolean;
}

interface TokenPayload {
  email: string;
  userId: string;
}

// ============================================================================
// JWT UTILITY
// ============================================================================

export class JwtUtil {
  static generateToken(user: User, role: string): string {
    const secret = ENV.JWT.SECRET;
    const expiresIn: any = ENV.JWT.EXPIRES_IN;

    if (!secret) {
      throw new Error('JWT_SECRET is not defined');
    }

    const options: SignOptions = {
      expiresIn,
    };

    return jwt.sign(
      {
        userId: user.id,
        name: user.name,
        email: user.email,
        fcmToken: user.fcmToken,
        isMatchNotificationEnabled: user.isMatchNotificationEnabled,
        isProfileViewNotificationEnabled: user.isProfileViewNotificationEnabled,
        role,
      },
      secret,
      options,
    );
  }

  static verifyToken(token: string): TokenPayload {
    const secret = ENV.JWT.SECRET;

    if (!secret) {
      throw new Error('JWT_SECRET is not defined');
    }

    try {
      const decoded = jwt.verify(token, secret) as JwtPayload;
      return decoded as TokenPayload;
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
