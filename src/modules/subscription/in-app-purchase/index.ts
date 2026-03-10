export interface InAppPurchase {
  verifySubscription(input: {
    receipt?: string;
    purchaseToken?: string;
    productId: string;
  }): Promise<VerifySubscription>;

  cancel(productId: string, purchaseToken: string): Promise<void>;
}

export interface VerifySubscription {
  originalTransactionId: string;
  billingCycleStart: Date;
  billingCycleEnd: Date;
  isTrial: boolean;
  isTrialTaken: boolean;
  trialEnd: Date;
  environment: string;
  rawResponse: Record<string, any>;
}
