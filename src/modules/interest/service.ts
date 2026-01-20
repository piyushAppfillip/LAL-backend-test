import { save } from './repo';
import { EntityManager } from 'typeorm';

export const saveInterests = async (
  data: {
    userId: string;
    interests: string[];
  },
  manager: EntityManager,
): Promise<void> => {
  return save(data, manager);
};
