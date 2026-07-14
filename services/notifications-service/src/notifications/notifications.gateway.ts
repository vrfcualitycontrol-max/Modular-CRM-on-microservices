import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { Injectable, Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
  },
})
@Injectable()
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationsGateway.name);

  // Mapping userId -> socketIds[]
  private activeConnections = new Map<string, string[]>();

  constructor(private readonly jwtService: JwtService) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.query?.token ||
        client.handshake.headers?.authorization?.split(' ')[1];

      if (!token) {
        this.logger.warn(`Connection refused: No token provided on socket ${client.id}`);
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token);
      const userId = payload.sub;

      if (!userId) {
        this.logger.warn(`Connection refused: Invalid payload on socket ${client.id}`);
        client.disconnect();
        return;
      }

      client.data = { userId };
      
      const userSockets = this.activeConnections.get(userId) || [];
      userSockets.push(client.id);
      this.activeConnections.set(userId, userSockets);

      this.logger.log(`User ${userId} connected on socket ${client.id}. Total active sockets: ${userSockets.length}`);
    } catch (e) {
      this.logger.error(`WebSocket auth failed on socket ${client.id}: ${e.message}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.data?.userId;
    if (userId) {
      const userSockets = this.activeConnections.get(userId) || [];
      const updated = userSockets.filter((sid) => sid !== client.id);
      if (updated.length > 0) {
        this.activeConnections.set(userId, updated);
      } else {
        this.activeConnections.delete(userId);
      }
      this.logger.log(`User ${userId} disconnected on socket ${client.id}`);
    }
  }

  sendToUser(userId: string, event: string, data: any) {
    const socketIds = this.activeConnections.get(userId);
    if (socketIds && socketIds.length > 0) {
      for (const sid of socketIds) {
        this.server.to(sid).emit(event, data);
      }
      this.logger.log(`Sent event ${event} to user ${userId} via ${socketIds.length} sockets`);
      return true;
    }
    this.logger.warn(`Cannot send event ${event} to user ${userId}: User offline`);
    return false;
  }
}
