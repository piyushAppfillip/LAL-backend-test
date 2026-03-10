import path from 'path';
import { google } from 'googleapis';
import { InAppPurchase, VerifySubscription } from '.';
import serviceAccountKeyOfInAppPurchase from '../../../private-keys/in-app-purchase/lookalikematch-5f22e16df54d.json';

const keyFilePath = path.resolve(
  __dirname,
  '../../../private-keys/in-app-purchase/lookalikematch-5f22e16df54d.json',
);

const auth = new google.auth.GoogleAuth({
  scopes: ['https://www.googleapis.com/auth/androidpublisher'],
  keyFile: keyFilePath,
});

const androidpublisher = google.androidpublisher({ version: 'v3', auth });

export class GoogleInAppPurchase implements InAppPurchase {
  async verifySubscription({
    purchaseToken,
    productId,
  }: {
    purchaseToken?: string;
    productId: string;
  }): Promise<VerifySubscription> {
    if (!purchaseToken) throw new Error('purchaseToken is required for Android');

    const response = await androidpublisher.purchases.subscriptions.get({
      packageName: process.env.GOOGLE_PACKAGE_NAME!,
      subscriptionId: productId,
      token: purchaseToken,
    });

    const data = response.data;

    if (!data.expiryTimeMillis) throw new Error('Invalid Google subscription');
    if (data.paymentState === 0) throw new Error('Google subscription payment is still pending');

    return {
      originalTransactionId: data.orderId!,
      billingCycleStart: data.startTimeMillis
        ? new Date(parseInt(data.startTimeMillis))
        : new Date(),
      billingCycleEnd: new Date(parseInt(data.expiryTimeMillis)),
      isTrial: data.paymentState === 2,
      isTrialTaken: data.paymentState === 2,
      trialEnd: new Date(parseInt(data.expiryTimeMillis)),
      environment: data.purchaseType === 0 ? 'sandbox' : 'production',
      rawResponse: data,
    };
  }

  async cancel(productId: string, purchaseToken: string): Promise<void> {
    try {
      await androidpublisher.purchases.subscriptions.cancel({
        packageName: process.env.GOOGLE_PACKAGE_NAME!,
        subscriptionId: productId,
        token: purchaseToken,
      });
    } catch (err: any) {
      // Log but don't throw — we still mark cancelled locally
      console.error(`[Google IAP] Cancel failed: ${err.message}`);
    }
  }
}
