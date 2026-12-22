export enum Category {
  LIKE = 'liked',
  LIKED_ME = 'like_me',
  MATCHES = 'matches',
}

/* ***** Membership as the admin panel shows and filters it (from the latest subscription). ***** */
export const MEMBERSHIP_STATUSES = [
  'free_trial',
  'trial_expired',
  'subscribed',
  'subscription_expired',
  'never_subscribed',
] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];
