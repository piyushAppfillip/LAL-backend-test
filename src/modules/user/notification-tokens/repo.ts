import { EntityManager, Repository } from 'typeorm';
import { NotificationToken } from './model';
import { AppDataSource } from '@/config/data-source';

class NotificationTokenRepository {
  private repository: Repository<NotificationToken>;

  constructor() {
    this.repository = AppDataSource.getRepository(NotificationToken);
  }

  async upsert(userId: string, token: string, manager?: EntityManager) {
    const repo = manager ? manager.getRepository(NotificationToken) : this.repository;

    return repo.upsert(
      { user: { id: userId }, token },
      {
        conflictPaths: ['token'],
        skipUpdateIfNoValuesChanged: true,
      },
    );
  }

  async findTokensByUserId(userId: string): Promise<string[]> {
    const tokens = await this.repository.findBy({ user: { id: userId } });
    return tokens.map((t) => t.token);
  }

  async findByUserId(userId: string) {
    return this.repository.findBy({ user: { id: userId } });
  }

  async deleteByTokenAndUserId(userId: string, token: string) {
    return this.repository.delete({ user: { id: userId }, token });
  }

  async deleteByUserId(userId: string) {
    return this.repository.delete({ user: { id: userId } });
  }
}

export const notificationTokenRepository = new NotificationTokenRepository();
