import { DeepPartial } from 'typeorm';
import { SavePromptDTO } from './dto';
import { MessageUtil } from '@/utils';
import { userPromptRepository } from './repo';
import { BadRequestException } from '@/exceptions';
import { USER_PROMPTS_ERROR_MESSAGES } from './message';

class UserPromptService {
  async saveUserPrompts(userId: string, data: SavePromptDTO, languageCode: string) {
    const mappedPrompts = this.mapAndValidatePrompts(userId, data, languageCode);
    const savedPrompts = await userPromptRepository.saveUserPromptList(mappedPrompts);

    return this.formatPromptResponse(savedPrompts);
  }

  async deletePromptAnswer(userId: string, userPromptId: string) {
    return userPromptRepository.deleteByIdAndUserId(userId, userPromptId);
  }

  private mapAndValidatePrompts(
    userId: string,
    data: SavePromptDTO,
    languageCode: string,
  ): Partial<any>[] {
    const mappedPrompts: any[] = [];
    const seenPromptIds = new Set<string>();

    data.prompts.forEach((prompt) => {
      if (seenPromptIds.has(prompt.promptId)) {
        throw new BadRequestException(
          MessageUtil.getLocalizedMessage(
            USER_PROMPTS_ERROR_MESSAGES.DUPLICATE_PROMPT_IDS,
            languageCode,
          ),
        );
      }

      seenPromptIds.add(prompt.promptId);

      mappedPrompts.push({
        user: { id: userId } as DeepPartial<any>,
        prompt: { id: prompt.promptId } as DeepPartial<any>,
        answer: prompt.answer,
      });
    });

    return mappedPrompts;
  }

  private formatPromptResponse(prompts: any[]) {
    return prompts.map((prompt) => ({
      id: prompt.id,
      answer: prompt.answer,
      promptId: prompt.prompt_id,
      userId: prompt.user_id,
    }));
  }
}

export const userPromptService = new UserPromptService();
