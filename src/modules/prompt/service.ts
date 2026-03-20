import { Prompt } from './model';
import { PromptFilters } from './types';
import { promptRepository } from './repo';

class PromptService {
  async save(prompt: Partial<Prompt>) {
    return promptRepository.save(prompt);
  }

  async getPrompts(languageCode: string, filters: PromptFilters, userId?: string) {
    const prompts = await promptRepository.findAll(languageCode, filters, userId);

    return this.formatPromptsResponse(prompts, filters);
  }

  async updatePrompt(promptId: string, prompt: Partial<Prompt>) {
    return promptRepository.updateById(promptId, prompt);
  }

  async deletePrompt(promptId: string) {
    return promptRepository.deleteById(promptId);
  }

  /* --------------------------------------------------------------------------
   * PRIVATE METHODS - Response Builders
   * --------------------------------------------------------------------------
   */

  private formatPromptsResponse(prompts: any[], filters: PromptFilters) {
    /* ***** Format prompt items ***** */
    const hasValidData = prompts.length && prompts[0]?.id !== null;
    const data = hasValidData
      ? prompts.map((prompt: any) => ({
          id: prompt.id,
          question: prompt.question,
        }))
      : [];

    /* ***** Build pagination ***** */
    const PAGE_SIZE = 10;
    const total = prompts.length ? Number(prompts[0].totalCount) : 0;
    const page = filters.page || 1;
    const totalPages = Math.ceil(total / PAGE_SIZE);

    const pagination = {
      page,
      pageSize: PAGE_SIZE,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    };

    return {
      data,
      pagination,
    };
  }
}

export const promptService = new PromptService();
