export interface SubscriptionWebhook {
  handle(body: any): Promise<void>;
}
