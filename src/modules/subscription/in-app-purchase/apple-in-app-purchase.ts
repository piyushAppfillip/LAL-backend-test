import path from 'path';
import { readFileSync } from 'fs';
import { ENV } from '@/config/env.config';
import { InAppPurchase, VerifySubscription } from '.';
import { SignedDataVerifier, Environment } from '@apple/app-store-server-library';

let verifierInstance: SignedDataVerifier | null = null;

export function getAppleVerifier(): SignedDataVerifier {
  if (verifierInstance) return verifierInstance;

  const appleRootCAs: Buffer[] = [
    readFileSync(path.join(process.cwd(), 'certs/AppleRootCA-G3.cer')),
    readFileSync(path.join(process.cwd(), 'certs/AppleRootCA-G2.cer')),
  ];

  const environment =
    process.env.NODE_ENV === 'production' ? Environment.PRODUCTION : Environment.SANDBOX;

  verifierInstance = new SignedDataVerifier(
    appleRootCAs,
    true /* ***** enableOnlineChecks, verifies certs aren't revoked ***** */,
    Environment.SANDBOX,
    ENV.OAUTH.APPLE.CLIENT_ID /* ***** your bundle ID ***** */,
    Number(ENV.OAUTH.APPLE.APP_ID) /* ***** your appAppleId from App Store Connect ***** */,
  );

  return verifierInstance;
}

export class AppleInAppPurchase implements InAppPurchase {
  async verifySubscription({ receipt }: { receipt?: string }): Promise<VerifySubscription> {
    if (!receipt) throw new Error('JWS token is required for iOS');

    const verifier = getAppleVerifier();

    try {
      // Verify and decode the JWS transaction
      const transaction = await verifier.verifyAndDecodeTransaction(receipt);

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
