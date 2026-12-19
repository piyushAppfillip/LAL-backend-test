import { ENV } from '@/config/env.config';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { HeaderUtil, MessageUtil } from '@/utils';
import { Request, Response, NextFunction } from 'express';
import { userService } from '@/modules/user/service';
import { subscriptionService } from '@/modules/subscription/service';

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    name: string;
    email: string;
    fcmToken: string;
    isMatchNotificationEnabled: boolean;
    isProfileViewNotificationEnabled: boolean;
    role: 'admin' | 'user';
  };
}

export const AUTH_MIDDLEWARE_ERROR_MESSAGES = {
  TOKEN_MISSING: {
    en: 'Authorization token missing',
    fr: "Jeton d'autorisation manquant",
    es: 'Falta el token de autorización',
    ar: 'رمز التفويض مفقود',
  },
  JWT_SECRET_NOT_CONFIGURED: {
    en: 'JWT_SECRET not configured',
    fr: 'JWT_SECRET non configuré',
    es: 'JWT_SECRET no configurado',
    ar: 'لم يتم تكوين JWT_SECRET',
  },
  INVALID_OR_EXPIRED_TOKEN: {
    en: 'Invalid or expired token',
    fr: 'Jeton invalide ou expiré',
    es: 'Token inválido o expirado',
    ar: 'رمز غير صالح أو منتهي الصلاحية',
  },
  UNAUTHORIZED: {
    en: 'Unauthorized',
    fr: 'Non autorisé',
    es: 'No autorizado',
    ar: 'غير مصرح',
  },
  ADMIN_ACCESS_REQUIRED: {
    en: 'Admin access required',
    fr: 'Accès administrateur requis',
    es: 'Se requiere acceso de administrador',
    ar: 'يتطلب وصول المسؤول',
  },
  USER_ACCESS_REQUIRED: {
    en: 'User access required',
    fr: 'Accès utilisateur requis',
    es: 'Se requiere acceso de usuario',
    ar: 'يتطلب وصول المستخدم',
  },
  ACCOUNT_SUSPENDED: {
    en: 'Your account has been suspended',
    fr: 'Votre compte a été suspendu',
    es: 'Tu cuenta ha sido suspendida',
    ar: 'تم تعليق حسابك',
  },
  NO_SUBSCRIPTION: {
    en: 'You do not have an active subscription',
    fr: "Vous n'avez pas d'abonnement actif",
    es: 'No tienes una suscripción activa',
    ar: 'ليس لديك اشتراك نشط',
  },
};

const ADMIN_ROUTES = [/(?:\/api)?\/admin\/*/];
const PUBLIC_ROUTES = [
  /(?:\/api)?\/subscription\/webhooks\/google/,
  /(?:\/api)?\/subscription\/webhooks\/apple/,
  /(?:\/api)?\/otp\/test-push/,
  /(?:\/api)?\/debug-sentry/,
  /(?:\/api)?\/auth\/login/,
  /(?:\/api)?\/auth\/code/,
  /(?:\/api)?\/auth\/signup/,
  /(?:\/api)?\/auth\/complete-signup/,
  /(?:\/api)?\/auth\/forgot-password/,
  /(?:\/api)?\/auth\/reset-password/,
  /(?:\/api)?\/otp\/verify/,
  /(?:\/api)?\/otp\/resend/,
  /(?:\/api)?\/customer-support(\/.*)?/,
];

const SUBSCRIPTION_EXEMPT_ROUTES = [
  /(?:\/api)?\/admin\/.*/,
  /(?:\/api)?\/auth\/.*/,
  /(?:\/api)?\/otp\/.*/,
  /(?:\/api)?\/subscription\/.*/,
  /(?:\/api)?\/user\/onboarding/,
  /(?:\/api)?\/customer-support(\/.*)?/,
  /(?:\/api)?\/user-profile\/personal-details/,
  /(?:\/api)?\/lifestyle-preference/,
  /(?:\/api)?\/dating-preference/,
  /(?:\/api)?\/user\/pictures\/upload/,
  /(?:\/api)?\/user\/verify/,
];

const isPublicRoute = (path: string): boolean => {
  return PUBLIC_ROUTES.some((pattern) => pattern.test(path));
};

const isAdminRoute = (path: string): boolean => {
  return ADMIN_ROUTES.some((pattern) => pattern.test(path));
};

const isExemptRoute = (path: string): boolean => {
  return SUBSCRIPTION_EXEMPT_ROUTES.some((pattern) => pattern.test(path));
};

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  if (isPublicRoute(req.originalUrl)) {
    return next();
  }

  const languageCode = HeaderUtil.getLanguageCode(req);
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({
      message: MessageUtil.getLocalizedMessage(
        AUTH_MIDDLEWARE_ERROR_MESSAGES.TOKEN_MISSING,
        languageCode,
      ),
    });
  }

  const token = authHeader.split(' ')[1];
  const secret = ENV.JWT.SECRET;

  if (!secret) {
    return res.status(500).json({
      message: MessageUtil.getLocalizedMessage(
        AUTH_MIDDLEWARE_ERROR_MESSAGES.JWT_SECRET_NOT_CONFIGURED,
        languageCode,
      ),
    });
  }

  try {
    const languageCode = HeaderUtil.getLanguageCode(req);

    const decoded = jwt.verify(token, secret) as JwtPayload;

    const { isSuspended, hasSubscription } = await userService.getUserAuthStatus(
      decoded.userId,
      languageCode,
    );

    if (isSuspended && !isExemptRoute(req.originalUrl)) {
      return res.status(403).json({
        message: MessageUtil.getLocalizedMessage(
          AUTH_MIDDLEWARE_ERROR_MESSAGES.ACCOUNT_SUSPENDED,
          languageCode,
        ),
      });
    }

    // if (!hasSubscription && !isSubscriptionExemptRoute(req.originalUrl)) {
    //   return res.status(403).json({
    //     message: MessageUtil.getLocalizedMessage(
    //       AUTH_MIDDLEWARE_ERROR_MESSAGES.NO_SUBSCRIPTION,
    //       languageCode,
    //     ),
    //   });
    // }

    req.user = {
      userId: decoded.userId,
      name: decoded.name,
      email: decoded.email,
      fcmToken: decoded.fcmToken,
      isMatchNotificationEnabled: decoded.isMatchNotificationEnabled,
      isProfileViewNotificationEnabled: decoded.isProfileViewNotificationEnabled,
      role: decoded.role,
    };

    next();
  } catch {
    return res.status(401).json({
      message: MessageUtil.getLocalizedMessage(
        AUTH_MIDDLEWARE_ERROR_MESSAGES.INVALID_OR_EXPIRED_TOKEN,
        languageCode,
      ),
    });
  }
};

export const authorize = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (isPublicRoute(req.originalUrl)) {
    return next();
  }

  const languageCode = HeaderUtil.getLanguageCode(req);

  if (!req.user) {
    return res.status(401).json({
      message: MessageUtil.getLocalizedMessage(
        AUTH_MIDDLEWARE_ERROR_MESSAGES.UNAUTHORIZED,
        languageCode,
      ),
    });
  }

  const { role } = req.user;

  if (isAdminRoute(req.path)) {
    if (role !== 'admin') {
      return res.status(403).json({
        message: MessageUtil.getLocalizedMessage(
          AUTH_MIDDLEWARE_ERROR_MESSAGES.ADMIN_ACCESS_REQUIRED,
          languageCode,
        ),
      });
    }
    return next();
  }

  if (role !== 'user') {
    return res.status(403).json({
      message: MessageUtil.getLocalizedMessage(
        AUTH_MIDDLEWARE_ERROR_MESSAGES.USER_ACCESS_REQUIRED,
        languageCode,
      ),
    });
  }

  next();
};
