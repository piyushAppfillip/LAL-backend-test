import { notificationTokenRepository } from './repo';

class NotificationTokenService {
  async updateToken(userId: string, token: string) {
    await notificationTokenRepository.upsert(userId, token);
  }

  async findTokensByUserId(userId: string) {
    return notificationTokenRepository.findTokensByUserId(userId);
  }

  async deleteByTokenAndUserId(userId: string, token: string) {
    return notificationTokenRepository.deleteByTokenAndUserId(userId, token);
  }
}

export const notificationTokenService = new NotificationTokenService();
