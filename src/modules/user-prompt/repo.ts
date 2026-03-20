import { DeepPartial, Repository } from 'typeorm';
import { UserPrompt } from './model';
import { AppDataSource } from '@/config/data-source';

class UserPromptRepository {
  private repository: Repository<UserPrompt>;

  constructor() {
    this.repository = AppDataSource.getRepository(UserPrompt);
  }

  async saveUserPromptList(data: Partial<UserPrompt>[]): Promise<UserPrompt[]> {
    if (data.length === 0) return [];

    const queryBuilder = this.repository.createQueryBuilder();

    const columnsToUpdate = ['answer'];

    const result = await queryBuilder
      .insert()
      .into(UserPrompt)
      .values(data)
      .orUpdate(columnsToUpdate, ['user_id', 'prompt_id'])
      .returning('*')
      .execute();

    return result.raw as UserPrompt[];
  }

  async deleteByIdAndUserId(userId: string, userPromptId: string): Promise<void> {
    await this.repository.delete({
      prompt: { id: userPromptId as DeepPartial<any> },
      user: { id: userId as DeepPartial<any> },
    });
  }
}

export const userPromptRepository = new UserPromptRepository();
