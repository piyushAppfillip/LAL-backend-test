import { EntityManager } from 'typeorm';
import { interestRepository } from './repo';

class InterestService {
  async saveInterests(
    data: {
      userId: string;
      interests: string[];
    },
    manager: EntityManager,
  ): Promise<void> {
    return interestRepository.save(data, manager);
  }
}

export const interestService = new InterestService();
