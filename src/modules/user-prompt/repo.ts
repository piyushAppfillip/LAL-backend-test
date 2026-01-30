import { UserPrompt } from './model';
import { AppDataSource } from '@/config/data-source';

export const UserPromptRepository = AppDataSource.getRepository(UserPrompt);

export const saveUserPromptList = async (data: Partial<UserPrompt>[]): Promise<UserPrompt[]> => {
  if (data.length === 0) return [];

  const queryBuilder = UserPromptRepository.createQueryBuilder();

  const columnsToUpdate = ['answer'];

  const result = await queryBuilder
    .insert()
    .into(UserPrompt)
    .values(data)
    .orUpdate(columnsToUpdate, ['user_id', 'prompt_id'])
    .returning('*')
    .execute();

  return result.raw as UserPrompt[];
};
