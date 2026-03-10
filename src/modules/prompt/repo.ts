import { Prompt } from './model';
import { Repository } from 'typeorm';
import { PromptFilters } from './types';
import { AppDataSource } from '@/config/data-source';

class PromptRepository {
  private repository: Repository<Prompt>;

  constructor() {
    this.repository = AppDataSource.getRepository(Prompt);
  }

  async save(data: Partial<Prompt>) {
    const prompt = this.repository.create(data);

    this.repository.save(prompt);
  }

  async findAll(languageCode: string, filters: PromptFilters) {
    const limit = 10;
    const page = filters.page || 1;
    const offset = (page - 1) * limit;

    const query = `
    SELECT 
      COUNT(*) OVER() AS "totalCount",
      p.id,
      CASE 
        WHEN $1 = 'en' THEN p.question_en
        WHEN $1 = 'fr' THEN p.question_fr
        WHEN $1 = 'es' THEN p.question_es
        WHEN $1 = 'ar' THEN p.question_ar
      END AS "question"
    FROM prompts p
    WHERE 
      $2::text IS NULL 
      OR (
        CASE 
          WHEN $1 = 'en' THEN p.question_en
          WHEN $1 = 'fr' THEN p.question_fr
          WHEN $1 = 'es' THEN p.question_es
          WHEN $1 = 'ar' THEN p.question_ar
        END ILIKE '%' || $2 || '%'
      )
    ORDER BY 
      CASE 
        WHEN $1 = 'en' THEN p.question_en
        WHEN $1 = 'fr' THEN p.question_fr
        WHEN $1 = 'es' THEN p.question_es
        WHEN $1 = 'ar' THEN p.question_ar
      END ASC
    LIMIT $3
    OFFSET $4
  `;

    return AppDataSource.query(query, [
      languageCode, // $1
      filters.search ?? null, // $2
      limit, // $3
      offset, // $4
    ]);
  }

  async deleteById(id: string) {
    return this.repository.delete(id);
  }
}

export const promptRepository = new PromptRepository();
