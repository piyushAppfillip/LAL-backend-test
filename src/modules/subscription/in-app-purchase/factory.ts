import { InAppPurchase } from '.';
import { Platform } from '../enums';
import { AppleInAppPurchase } from './apple-in-app-purchase';
import { GoogleInAppPurchase } from './google-in-app-purchase';

const inAppPurchases: Record<Platform, InAppPurchase> = {
  [Platform.IOS]: new AppleInAppPurchase(),
  [Platform.ANDROID]: new GoogleInAppPurchase(),
};

export class InAppPurchaseFactory {
  static get(platform: Platform): InAppPurchase {
    const validator = inAppPurchases[platform];
    if (!validator) throw new Error(`No validator found for platform: ${platform}`);
    return validator;
  }
}
