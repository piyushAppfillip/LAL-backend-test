import jwt from 'jsonwebtoken';
import { ENV } from '@/config/env.config';
import { AuthenticatedSocket } from './types';
import { ExtendedError } from 'socket.io/dist/namespace';

export const socketAuthMiddleware = (
  socket: AuthenticatedSocket,
  next: (err?: ExtendedError) => void,
) => {
  try {
    /* ***** Get token from handshake auth or query ***** */
    const token =
      socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    /* ***** Verify token ***** */
    const decoded = jwt.verify(token, ENV.JWT.SECRET) as any;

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
