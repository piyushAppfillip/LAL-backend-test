import { Subscription } from './model';
import { AppDataSource } from '@/config/data-source';
import { DeepPartial, EntityManager, Like, Repository } from 'typeorm';

class SubscriptionRepository {
  private repository: Repository<Subscription>;

  constructor() {
    this.repository = AppDataSource.getRepository(Subscription);
  }

  async save(data: Partial<Subscription>, manager?: EntityManager): Promise<Subscription> {
    const repository = manager ? manager.getRepository(Subscription) : this.repository;

    const subscription = repository.create(data);
    return repository.save(subscription);
  }

  async findByOriginalTransactionId(
    originalTransactionId: string,
    manager?: EntityManager,
  ): Promise<Subscription | null> {
    const repository = manager ? manager.getRepository(Subscription) : this.repository;

    return repository.findOne({
      where: {
        originalTransactionId: Like(`${originalTransactionId}%`),
      },
    });
  }

  async findBySubscriptionIdAndUserId(
    subscriptionId: string,
    userId: string,
  ): Promise<Subscription | null> {
    return this.repository.findOne({ where: { id: subscriptionId, user: { id: userId } } });
  }

  async updateIsTrialModalShownByUserId(userId: string, data: any): Promise<void> {
    await this.repository.update(
      { user: { id: userId } as DeepPartial<any> },
      { isTrialModalShown: data.isFreeTrialModalShown },
    );
  }
}

export const subscriptionRepository = new SubscriptionRepository();
