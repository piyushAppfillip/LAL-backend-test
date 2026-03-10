import { IsBoolean, IsEnum, IsNotEmpty, IsString, IsUUID, ValidateIf } from 'class-validator';
import { Platform } from './enums';

export class PurchaseDto {
  @IsEnum(Platform)
  platform: Platform;

  @IsString()
  @IsNotEmpty()
  productId: string;

  /* ***** Apple: base64 receipt data ***** */
  @ValidateIf((o) => o.platform === Platform.IOS)
  @IsString()
  @IsNotEmpty()
  receipt?: string;

  /* ***** Google: purchase token from Google Play Billing ***** */
  @ValidateIf((o) => o.platform === Platform.ANDROID)
  @IsString()
  @IsNotEmpty()
  purchaseToken?: string;
}

export class CancelSubscriptionDto {
  @IsUUID()
  @IsNotEmpty()
  subscriptionId: string;
}

export class UpdateIsFreeTrialModalShownDto {
  @IsBoolean({ message: 'isFreeTrialModalShown should be boolean' })
  @IsNotEmpty({ message: 'isFreeTrialModalShown is required' })
  isFreeTrialModalShown: boolean;
}
