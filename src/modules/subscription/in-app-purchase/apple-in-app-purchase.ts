import axios from 'axios';
import { ENV } from '@/config/env.config';
import { InAppPurchase, VerifySubscription } from '.';

const APPLE_PRODUCTION_URL = 'https://buy.itunes.apple.com/verifyReceipt';
const APPLE_SANDBOX_URL = 'https://sandbox.itunes.apple.com/verifyReceipt';

export class AppleInAppPurchase implements InAppPurchase {
  async verifySubscription({ receipt }: { receipt?: string }): Promise<VerifySubscription> {
    if (!receipt) throw new Error('receipt is required for iOS');

    const body = { 'receipt-data': receipt, password: ENV.OAUTH.APPLE.SHARED_SECRET };

    let res = await axios.post(this.url, body, { timeout: 10_000 });

    /* **** 21007 means a sandbox receipt was sent to production, retry on sandbox ***** */
    if (res.data.status === 21007) {
      res = await axios.post(APPLE_SANDBOX_URL, body, { timeout: 10_000 });
    }

    if (res.data.status !== 0) {
      throw new Error(`Apple receipt validation failed. Status: ${res.data.status}`);
    }

    const info: any[] = res.data.latest_receipt_info;
    if (!info?.length) throw new Error('No purchase info found in Apple receipt');

    const latest = info.sort((a, b) => Number(b.expires_date_ms) - Number(a.expires_date_ms))[0];

    return {
      originalTransactionId: latest.original_transaction_id,
      billingCycleStart: new Date(Number(latest.purchase_date_ms)),
      billingCycleEnd: new Date(Number(latest.expires_date_ms)),
      isTrial: latest.is_trial_period === 'true',
      isTrialTaken: latest.is_trial_period === 'true',
      trialEnd: new Date(Number(latest.expires_date_ms)),
      environment: res.data.environment === 'Sandbox' ? 'sandbox' : 'production',
      rawResponse: res.data,
    };
  }

  async cancel(): Promise<void> {
    throw new Error(
      'Apple subscriptions cannot be cancelled programmatically. User must cancel from iPhone Settings.',
    );
  }

  private get url(): string {
    return process.env.NODE_ENV === 'production' ? APPLE_PRODUCTION_URL : APPLE_SANDBOX_URL;
  }
}
