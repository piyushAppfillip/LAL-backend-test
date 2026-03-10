export enum SubscriptionStatus {
  ACTIVE = 'active',
  CANCELLED = 'cancelled' /* ***** Cancelled but still active until period end ***** */,
  EXPIRED = 'expired',
  PENDING = 'pending',
}

export enum Platform {
  IOS = 'ios',
  ANDROID = 'android',
}

export enum Environment {
  SANDBOX = 'sandbox',
  PRODUCTION = 'production',
}
