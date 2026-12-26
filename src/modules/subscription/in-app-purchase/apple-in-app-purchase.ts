import path from 'path';
import { readFileSync } from 'fs';
import { ENV } from '@/config/env.config';
import { InAppPurchase, VerifySubscription } from '.';
import { SignedDataVerifier, Environment } from '@apple/app-store-server-library';

const verifiers: Partial<Record<Environment, SignedDataVerifier>> = {};

export function getAppleVerifier(environment: Environment = Environment.PRODUCTION): SignedDataVerifier {
  const had = verifiers[environment];
  if (had) return had;

  const appleRootCAs: Buffer[] = [
    readFileSync(path.join(process.cwd(), 'certs/AppleRootCA-G3.cer')),
    readFileSync(path.join(process.cwd(), 'certs/AppleRootCA-G2.cer')),
  ];

  const verifier = new SignedDataVerifier(
    appleRootCAs,
    true /* ***** enableOnlineChecks, verifies certs aren't revoked ***** */,
    environment,
    ENV.OAUTH.APPLE.CLIENT_ID /* ***** your bundle ID ***** */,
    Number(ENV.OAUTH.APPLE.APP_ID) /* ***** your appAppleId from App Store Connect ***** */,
  );
  verifiers[environment] = verifier;
  return verifier;
}

/* ***** Real App Store purchases are signed for production; TestFlight and App Review buy in the sandbox,
 * even against the live server. Try production first, then the sandbox. ***** */
export async function verifyWithApple<T>(check: (verifier: SignedDataVerifier) => Promise<T>): Promise<T> {
  try {
    return await check(getAppleVerifier(Environment.PRODUCTION));
  } catch (production) {
    try {
      return await check(getAppleVerifier(Environment.SANDBOX));
    } catch {
      throw production;
    }
  }
}

export class AppleInAppPurchase implements InAppPurchase {
  async verifySubscription({ receipt }: { receipt?: string }): Promise<VerifySubscription> {
    if (!receipt) throw new Error('JWS token is required for iOS');

    try {
      // Verify and decode the JWS transaction
      const transaction = await verifyWithApple(v => v.verifyAndDecodeTransaction(receipt));

      return {
        originalTransactionId: transaction.originalTransactionId!,
        billingCycleStart: new Date(transaction.purchaseDate!),
        billingCycleEnd: new Date(transaction.expiresDate!),
        isTrial: transaction.offerType === 1, // Introductory offer
        isTrialTaken: transaction.offerType === 1,
        trialEnd: new Date(transaction.expiresDate!),
        environment: transaction.environment === 'Sandbox' ? 'sandbox' : 'production',
        rawResponse: transaction,
      };
    } catch (error: any) {
      throw new Error(`JWS verification failed: ${error.message}`);
    }
  }

  async cancel(): Promise<void> {
    throw new Error(
      'Apple subscriptions cannot be cancelled programmatically. User must cancel from iPhone Settings.',
    );
  }
}
