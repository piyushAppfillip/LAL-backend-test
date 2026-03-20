import { Role } from '@/modules/auth/enums';
import { IsNotEmpty, IsString, ValidateIf } from 'class-validator';

export class NotificationTokenDto {
  @ValidateIf((o) => o.role === Role.User)
  @IsString({ message: 'FCM token must be a string' })
  @IsNotEmpty({ message: 'FCM token is required' })
  fcmToken!: string;
}
