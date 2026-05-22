import jwt from 'jsonwebtoken';
import { MessageUtil } from '@/utils';
import { ENV } from '@/config/env.config';
import { AuthenticatedSocket } from './types';
import { userService } from '@/modules/user/service';
import { ExtendedError } from 'socket.io/dist/namespace';
import { AUTH_MIDDLEWARE_ERROR_MESSAGES } from '@/middlewares/auth.middleware';

export const socketAuthMiddleware = async (
  socket: AuthenticatedSocket,
  next: (err?: ExtendedError) => void,
) => {
  try {
    const languageCode = (socket.handshake.headers['accept-language'] as string) || 'en';

    /* ***** Get token from handshake auth or query ***** */
    const authHeader =
      (socket.handshake.auth?.token as string) ||
      (socket.handshake.headers.authorization as string);

    if (!authHeader) {
      return next(
        new Error(
          MessageUtil.getLocalizedMessage(
            AUTH_MIDDLEWARE_ERROR_MESSAGES.TOKEN_MISSING,
            languageCode,
          ),
        ),
      );
    }

    const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader;

    /* ***** Verify token ***** */
    const decoded = jwt.verify(token, ENV.JWT.SECRET) as any;

    const { isSuspended, hasSubscription } = await userService.getUserAuthStatus(
      decoded.userId,
      languageCode,
    );

    /* ***** Block suspended users entirely ***** */
    if (isSuspended) {
      return next(
        new Error(
          MessageUtil.getLocalizedMessage(
            AUTH_MIDDLEWARE_ERROR_MESSAGES.ACCOUNT_SUSPENDED,
            languageCode,
          ),
        ),
      );
    }

    /* ***** Attach user info to socket ***** */
    socket.userId = decoded.userId || decoded.id;
    socket.user = decoded;

    next();
  } catch (error) {
    console.log('Socket authentication error:', error);
    next(new Error('Authentication error: Invalid token'));
  }
};

export const socketErrorHandlerMiddleware = (
  socket: AuthenticatedSocket,
  next: (err?: ExtendedError) => void,
) => {
  const originalOn = socket.on.bind(socket);

  socket.on = function (event: string, listener: (...args: any[]) => void) {
    const wrappedListener = async (...args: any[]) => {
      try {
        await listener(...args);
      } catch (error) {
        console.error(`Error in event '${event}' for user ${socket.userId}:`, error);

        // Throw error - Socket.IO will emit it as 'error' event automatically
        const errorMessage = error instanceof Error ? error.message : 'An error occurred';
        throw new Error(errorMessage);
      }
    };

    return originalOn(event, wrappedListener);
  };

  next();
};

export const payloadSizeMiddleware = (
  socket: AuthenticatedSocket,
  next: (err?: Error) => void,
): void => {
  socket.use(([event, ...args], nextEvent) => {
    try {
      let payloadSize: number;

      try {
        payloadSize = Buffer.byteLength(JSON.stringify(args), 'utf8');
      } catch {
        return nextEvent();
      }

      const maxSize = 10 * 1024 * 1024; /* ***** 10MB ***** */

      if (payloadSize > maxSize) {
        const receivedMB = (payloadSize / (1024 * 1024)).toFixed(2);
        const maxMB = (maxSize / (1024 * 1024)).toFixed(0);

        console.warn(
          `[Socket] Payload too large on event "${event}": ${receivedMB}MB / ${maxMB}MB max`,
        );

        socket.emit('payload-error', {
          event,
          message: `Payload too large. Max ${maxMB}MB, received ${receivedMB}MB. Upload images via HTTP instead.`,
        });

        return;
      }

      nextEvent();
    } catch (err) {
      console.error('[Socket] payloadSizeMiddleware unexpected error:', err);
      nextEvent();
    }
  });

  next();
};
