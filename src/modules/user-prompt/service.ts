import { DeepPartial } from 'typeorm';
import { SavePromptDTO } from './dto';
import { saveUserPromptList } from './repo';
import { BadRequestException } from '@/exceptions';
import * as MessageUtil from '@/utils/message.util';
import { USER_PROMPTS_ERROR_MESSAGES } from './message';
import * as GoogleTranslateUtil from '@/utils/google-translate.util';

export const saveUserPrompts = async (
  userId: string,
  data: SavePromptDTO,
  languageCode: string,
) => {
  const promptIds = data.prompts.map((p) => p.promptId);

  const uniquePromptIds = new Set(promptIds);

  if (promptIds.length !== uniquePromptIds.size) {
    throw new BadRequestException(
      MessageUtil.getLocalizedMessage(
        USER_PROMPTS_ERROR_MESSAGES.DUPLICATE_PROMPT_IDS,
        languageCode,
      ),
    );
  }

  const mappedPrompts = data.prompts.map((prompt) => ({
    user: { id: userId } as DeepPartial<any>,
    prompt: { id: prompt.promptId } as DeepPartial<any>,
    answer: prompt.answer,
  }));

  const savedPrompts: any = await saveUserPromptList(mappedPrompts);

  return savedPrompts.map((prompt: any) => ({
    id: prompt.id,
    answer: prompt.answer,
    promptId: prompt.prompt_id,
    userId: prompt.user_id,
  }));
};
