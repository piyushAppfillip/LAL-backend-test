import { EntityManager } from 'typeorm';
import { languageRepository } from './repo';

class LanguageService {
  async saveLanguages(
    data: {
      userId: string;
      languages: string[];
    },
    manager: EntityManager,
  ): Promise<void> {
    return languageRepository.save(data, manager);
  }
}

export const languageService = new LanguageService();
