import { EntityManager } from 'typeorm';
import { notificationTokenRepository } from './repo';

class NotificationTokenService {
  async updateToken(userId: string, token: string, manager?: EntityManager) {
    await notificationTokenRepository.upsert(userId, token, manager);
  }

  async findTokensByUserId(userId: string) {
    return notificationTokenRepository.findTokensByUserId(userId);
  }

  async deleteByTokenAndUserId(userId: string, token: string) {
    return notificationTokenRepository.deleteByTokenAndUserId(userId, token);
  }
}

export const notificationTokenService = new NotificationTokenService();
