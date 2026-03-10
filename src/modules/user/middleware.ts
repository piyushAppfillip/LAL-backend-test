import { userService } from './service';
import { USER_ERROR_MESSAGES } from './message';
import { NotFoundException } from '@/exceptions';
import { S3Util, HeaderUtil, MessageUtil } from '@/utils';

export const deleteOldFilesFromS3 = async (req: any, _: any, next: any) => {
  const userId = req.user.userId;
  const languageCode = HeaderUtil.getLanguageCode(req);

  const user = await userService.getUserAndProfilePictureById(userId);

  if (!user)
    throw new NotFoundException(
      MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.USER_NOT_FOUND, languageCode),
    );

  if (user.hasProfilePicture) await S3Util.deleteFolder(`users/${userId}/images`);

  next();
};
