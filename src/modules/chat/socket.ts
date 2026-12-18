import { Server as HTTPServer } from 'http';
import { AuthenticatedSocket } from './types';
import { Server, ServerOptions } from 'socket.io';
import { payloadSizeMiddleware, socketAuthMiddleware } from './middleware';
import { SocketEventHandler, UserActivityStatusEvent } from './events/index';
import { registerPlanSocketHandlers } from '@/modules/plans/socket';

/* ============================================================================
 * SOCKET CONFIGURATION
 * ============================================================================
 */
const SOCKET_CONFIG: Partial<ServerOptions> = {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true,
  },
  transports: ['websocket'],
  maxHttpBufferSize: 1e8,

  /* ***** Keep-alive tuning, prevents transport close errors ***** */
  pingInterval: 10000 /* ***** ping every 10s ***** */,
  pingTimeout: 60000 /* *****  wait 60s for pong before dropping ***** */,
  connectTimeout: 45000 /* ***** more time to establish connection ***** */,

  /* ***** Upgrade & reconnection resilience ***** */
  upgradeTimeout: 30000 /* ***** time allowed to upgrade transport ***** */,
  allowUpgrades: false /* ***** locked to websocket, no mid-session upgrade drops ***** */,
};

class SocketManager {
  private io: Server | null = null;
  private eventHandler: SocketEventHandler | null = null;
  private userActivityStatusEvent: UserActivityStatusEvent | null = null;

  initialize(server: HTTPServer): Server {
    if (this.io) {
      console.warn('Socket.IO already initialized');
      return this.io;
    }

    this.io = new Server(server, SOCKET_CONFIG);
    this.userActivityStatusEvent = new UserActivityStatusEvent();
    this.eventHandler = new SocketEventHandler(this.io);

    this.setupMiddleware();
    this.setupConnectionHandler();

    return this.io;
  }

  getInstance(): Server {
    if (!this.io) {
      throw new Error('Socket.IO not initialized. Call initialize() first.');
    }
    return this.io;
  }

  private setupMiddleware(): void {
    this.io!.use(socketAuthMiddleware);
    this.io!.use(payloadSizeMiddleware);
    // this.io!.use(socketErrorHandlerMiddleware);
  }

  private setupConnectionHandler(): void {
    this.io!.on('connection', (socket: AuthenticatedSocket) => {
      this.handleConnection(socket);
    });
  }

  private async handleConnection(socket: AuthenticatedSocket): Promise<void> {
    console.log(`User connected: ${socket.userId}`);

    if (!socket.userId) {
      socket.emit('error', { message: 'User not authenticated' });
      socket.disconnect();
      return;
    }

    await this.userActivityStatusEvent!.markUserOnline(socket);
    this.eventHandler!.registerHandlers(socket);
    registerPlanSocketHandlers(socket);
    this.setupDisconnectHandler(socket);
    this.setupErrorHandler(socket);
  }

  private setupDisconnectHandler(socket: AuthenticatedSocket): void {
    socket.on('disconnect', async (reason: any) => {
      console.warn(
        `User disconnected: ${socket.userId} | Socket: ${socket.id} | Reason: ${reason}`,
      );

      await this.userActivityStatusEvent!.markUserOffline(socket);
      console.log(`User disconnected: ${socket.userId}`);
    });
  }

  private setupErrorHandler(socket: AuthenticatedSocket): void {
    socket.on('error', (error: any) => {
      console.error(`Socket error for user ${socket.userId}:`, error);
    });
  }
}
const socketManager = new SocketManager();

export const initializeSocket = (server: HTTPServer): Server => {
  return socketManager.initialize(server);
};

export const getIO = (): Server => {
  return socketManager.getInstance();
};
