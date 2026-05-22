import { Subscription } from './model';
import { AppDataSource } from '@/config/data-source';
import { DeepPartial, EntityManager, ILike, Repository } from 'typeorm';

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

    const baseId = originalTransactionId.includes('..')
      ? originalTransactionId.split('..')[0]
      : originalTransactionId;

    return repository.findOne({
      where: {
        originalTransactionId: ILike(`${baseId}%`),
      },
      relations: ['user'],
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

  async hasActiveSubscription(userId: string): Promise<boolean> {
    const result = await this.repository
      .createQueryBuilder('s')
      .where('s.user_id = :userId', { userId })
      .andWhere('s.status IN (:...statuses)', { statuses: ['active', 'cancelled'] })
      .andWhere('s.current_period_end > NOW()')
      .getOne();

    return !!result;
  }
}

export const subscriptionRepository = new SubscriptionRepository();
