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

  async findAll(languageCode: string, filters: PromptFilters, userId?: string) {
    const limit = 10;
    const page = filters.page || 1;
    const offset = (page - 1) * limit;

    const query = `
    SELECT 
      COUNT(*) OVER() AS "totalCount",
      p.id,
      CASE 
        WHEN $2 = 'en' THEN p.question_en
        WHEN $2 = 'fr' THEN p.question_fr
        WHEN $2 = 'es' THEN p.question_es
        WHEN $2 = 'ar' THEN p.question_ar
      END AS "question"
    FROM prompts p
    WHERE 
      ($1::uuid IS NULL OR NOT EXISTS (
        SELECT 1 FROM user_prompts up
        WHERE up.prompt_id = p.id
        AND up.user_id = $1
      ))
      AND (
        $3::text IS NULL 
        OR (
          CASE 
            WHEN $2 = 'en' THEN p.question_en
            WHEN $2 = 'fr' THEN p.question_fr
            WHEN $2 = 'es' THEN p.question_es
            WHEN $2 = 'ar' THEN p.question_ar
          END ILIKE '%' || $3 || '%'
        )
      )
    ORDER BY 
      CASE 
        WHEN $2 = 'en' THEN p.question_en
        WHEN $2 = 'fr' THEN p.question_fr
        WHEN $2 = 'es' THEN p.question_es
        WHEN $2 = 'ar' THEN p.question_ar
      END ASC
    LIMIT $4
    OFFSET $5
  `;

    return AppDataSource.query(query, [
      userId ?? null, // $1
      languageCode, // $2
      filters.search ?? null, // $3
      limit, // $4
      offset, // $5
    ]);
  }

  async updateById(id: string, data: Partial<Prompt>) {
    const query = `
    UPDATE prompts
    SET
      question_en = COALESCE($2, question_en),
      question_fr = COALESCE($3, question_fr),
      question_es = COALESCE($4, question_es),
      question_ar = COALESCE($5, question_ar)
    WHERE id = $1
    RETURNING id, question_en AS "questionEn", question_fr AS "questionFr", question_es AS "questionEs", question_ar AS "questionAr"
  `;

    const result = await AppDataSource.query(query, [
      id, // $1
      data.questionEn ?? null, // $2
      data.questionFr ?? null, // $3
      data.questionEs ?? null, // $4
      data.questionAr ?? null, // $5
    ]);

    return result[0] ?? null;
  }

  async deleteById(id: string) {
    const count = await this.repository.count();

    if (count <= 3) {
      throw new Error('Cannot delete: minimum of 3 prompts must be maintained');
    }

    return this.repository.delete(id);
  }
}

export const promptRepository = new PromptRepository();
