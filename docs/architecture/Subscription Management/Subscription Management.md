# Subscription Management

<cite>
**Referenced Files in This Document**
- [controller.ts](../../../src/modules/subscription/controller.ts)
- [service.ts](../../../src/modules/subscription/service.ts)
- [model.ts](../../../src/modules/subscription/model.ts)
- [repo.ts](../../../src/modules/subscription/repo.ts)
- [dto.ts](../../../src/modules/subscription/dto.ts)
- [enums.ts](../../../src/modules/subscription/enums.ts)
- [message.ts](../../../src/modules/subscription/message.ts)
- [route.ts](../../../src/modules/subscription/route.ts)
- [factory.ts](../../../src/modules/subscription/in-app-purchase/factory.ts)
- [apple-in-app-purchase.ts](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts)
- [google-in-app-purchase.ts](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts)
- [factory.ts](../../../src/modules/subscription/webhooks/factory.ts)
- [google-webhook.ts](../../../src/modules/subscription/webhooks/google-webhook.ts)
- [subscription.scheduler.ts](../../../src/schedulers/subscription.scheduler.ts)
- [apple.ts](../../../src/clients/apple.ts)
- [google.ts](../../../src/clients/google.ts)
- [env.config.ts](../../../src/config/env.config.ts)
</cite>

## Table of Contents

1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Conclusion](#conclusion)
10. [Appendices](#appendices)

## Introduction

This document describes the subscription management system for the LAL platform. It covers in-app purchase integration with Apple App Store and Google Play Store, purchase validation and receipt verification, subscription lifecycle management, webhook processing for payment notifications, the subscription scheduler for automated billing cycles and renewal processing, and subscription expiration handling. It also documents the subscription model, pricing tiers, feature access control, provider integrations, sandbox testing, production deployment, webhook security, practical subscription flows, fraud prevention, refunds, analytics, reporting, revenue tracking, and customer management.

## Project Structure

The subscription module is organized around a clean separation of concerns:

- Controller: HTTP endpoints for purchase, cancellation, trial modal updates, and Google webhook ingestion.
- Service: Business logic for purchase validation, duplicate detection, transactional persistence, cancellation, and webhook dispatch.
- Model: TypeORM entity representing subscription records and their lifecycle fields.
- Repository: Data access methods for saving, querying, and checking active subscriptions.
- DTOs: Input validation for purchase, cancellation, and UI flag updates.
- Enums: Subscription status, platform, and environment.
- Messages: Localized success, error, and notification messages.
- Factories: Platform-specific factories for in-app purchase validators and webhook handlers.
- Providers: Apple and Google client implementations for external verification.
- Scheduler: Cron-based job to expire trials, active non-renewing subscriptions, and cancelled subscriptions, and to send renewal reminders.

```mermaid
graph TB
subgraph "Subscription Module"
C["Controller<br/>controller.ts"]
Svc["Service<br/>service.ts"]
M["Model<br/>model.ts"]
R["Repository<br/>repo.ts"]
D["DTOs<br/>dto.ts"]
E["Enums<br/>enums.ts"]
Msg["Messages<br/>message.ts"]
RF["Route<br/>route.ts"]
F_IAP["IAP Factory<br/>in-app-purchase/factory.ts"]
F_W["Webhook Factory<br/>webhooks/factory.ts"]
AppleIAP["Apple IAP<br/>apple-in-app-purchase.ts"]
GoogleIAP["Google IAP<br/>google-in-app-purchase.ts"]
GWH["Google Webhook<br/>google-webhook.ts"]
end
subgraph "External Systems"
Apple["Apple App Store"]
GooglePlay["Google Play Store"]
GooglePubSub["Google Cloud Pub/Sub"]
end
C --> Svc
Svc --> F_IAP
F_IAP --> AppleIAP
F_IAP --> GoogleIAP
Svc --> R
Svc --> M
Svc --> D
Svc --> E
Svc --> Msg
RF --> C
GWH --> R
AppleIAP --> Apple
GoogleIAP --> GooglePlay
GWH --> GooglePubSub
```

**Diagram sources**

- [controller.ts:1-69](../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [model.ts:1-63](../../../src/modules/subscription/model.ts#L1-L63)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [dto.ts:1-36](../../../src/modules/subscription/dto.ts#L1-L36)
- [enums.ts:1-17](../../../src/modules/subscription/enums.ts#L1-L17)
- [message.ts:1-73](../../../src/modules/subscription/message.ts#L1-L73)
- [route.ts:1-19](../../../src/modules/subscription/route.ts#L1-L19)
- [factory.ts:1-18](../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:1-51](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [factory.ts:1-16](../../../src/modules/subscription/webhooks/factory.ts#L1-L16)
- [google-webhook.ts:1-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L160)

**Section sources**

- [controller.ts:1-69](../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [model.ts:1-63](../../../src/modules/subscription/model.ts#L1-L63)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [dto.ts:1-36](../../../src/modules/subscription/dto.ts#L1-L36)
- [enums.ts:1-17](../../../src/modules/subscription/enums.ts#L1-L17)
- [message.ts:1-73](../../../src/modules/subscription/message.ts#L1-L73)
- [route.ts:1-19](../../../src/modules/subscription/route.ts#L1-L19)
- [factory.ts:1-18](../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:1-51](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [factory.ts:1-16](../../../src/modules/subscription/webhooks/factory.ts#L1-L16)
- [google-webhook.ts:1-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L160)

## Core Components

- Subscription Controller: Exposes endpoints for initiating purchases, cancelling subscriptions, updating trial modal flags, and receiving Google webhook events.
- Subscription Service: Orchestrates purchase validation, duplicate detection, transactional persistence, cancellation, and webhook dispatch. Manages notifications and localized messaging.
- Subscription Model: Defines subscription lifecycle fields including status, billing cycle dates, trial flags, environment, and metadata.
- Subscription Repository: Provides save, lookup by original transaction ID, user-subscription lookup, and active subscription checks.
- DTOs: Validate incoming purchase requests (platform, product ID, receipt or purchase token), cancellation requests, and UI flags.
- Enums: Define status, platform, and environment values used across the system.
- Messages: Provide localized success, error, and notification messages for user feedback.
- Factories: Select appropriate in-app purchase validator or webhook handler based on platform.
- Providers: Apple and Google clients for external verification and token handling.
- Scheduler: Daily cron job to expire trials, active non-renewing subscriptions, and cancelled subscriptions, and to send renewal reminders.

**Section sources**

- [controller.ts:1-69](../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [model.ts:1-63](../../../src/modules/subscription/model.ts#L1-L63)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [dto.ts:1-36](../../../src/modules/subscription/dto.ts#L1-L36)
- [enums.ts:1-17](../../../src/modules/subscription/enums.ts#L1-L17)
- [message.ts:1-73](../../../src/modules/subscription/message.ts#L1-L73)
- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)

## Architecture Overview

The subscription system integrates with Apple and Google via platform-specific validators. Purchases are validated against the respective stores, persisted transactionally, and notifications are produced. Webhooks from Google are decoded and mapped to subscription states. A scheduler periodically evaluates subscription expirations and sends renewal reminders.

```mermaid
sequenceDiagram
participant Client as "Client App"
participant Ctrl as "SubscriptionController"
participant Svc as "SubscriptionService"
participant IAPF as "InAppPurchaseFactory"
participant Apple as "AppleInAppPurchase"
participant Google as "GoogleInAppPurchase"
participant Repo as "SubscriptionRepository"
participant DB as "PostgreSQL"
Client->>Ctrl : POST /subscription/purchase
Ctrl->>Svc : purchase(userId, payload)
Svc->>IAPF : get(platform)
alt Platform == iOS
IAPF-->>Apple : AppleInAppPurchase
Svc->>Apple : verifySubscription(receipt, productId)
Apple-->>Svc : validated
else Platform == Android
IAPF-->>Google : GoogleInAppPurchase
Svc->>Google : verifySubscription(purchaseToken, productId)
Google-->>Svc : validated
end
Svc->>Repo : save(validated subscription)
Repo->>DB : INSERT/UPDATE
DB-->>Repo : OK
Repo-->>Svc : Subscription
Svc-->>Ctrl : Subscription
Ctrl-->>Client : { message, subscription }
```

**Diagram sources**

- [controller.ts:7-24](../../../src/modules/subscription/controller.ts#L7-L24)
- [service.ts:29-144](../../../src/modules/subscription/service.ts#L29-L144)
- [factory.ts:11-17](../../../src/modules/subscription/in-app-purchase/factory.ts#L11-L17)
- [apple-in-app-purchase.ts:8-39](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L8-L39)
- [google-in-app-purchase.ts:18-51](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L18-L51)
- [repo.ts:12-17](../../../src/modules/subscription/repo.ts#L12-L17)

**Section sources**

- [controller.ts:1-69](../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [factory.ts:1-18](../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:1-51](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)

## Detailed Component Analysis

### Subscription Model

The Subscription entity captures the lifecycle of a subscription, including platform, product ID, status, billing cycle boundaries, trial flags, environment, and raw provider metadata.

```mermaid
classDiagram
class Subscription {
+string id
+User user
+string productId
+Platform platform
+SubscriptionStatus status
+string originalTransactionId
+string latestReceipt
+string purchaseToken
+Date billingCycleStart
+Date billingCycleEnd
+Date cancelledAt
+boolean autoRenewStatus
+boolean isTrial
+boolean isTrialTaken
+boolean isTrialModalShown
+Date trialEndsAt
+string environment
+Record~string, any~ metadata
}
class Platform {
<<enum>>
+ios
+android
}
class SubscriptionStatus {
<<enum>>
+active
+cancelled
+expired
+pending
}
Subscription --> Platform : "uses"
Subscription --> SubscriptionStatus : "uses"
```

**Diagram sources**

- [model.ts:1-63](../../../src/modules/subscription/model.ts#L1-L63)
- [enums.ts:1-17](../../../src/modules/subscription/enums.ts#L1-L17)

**Section sources**

- [model.ts:1-63](../../../src/modules/subscription/model.ts#L1-L63)
- [enums.ts:1-17](../../../src/modules/subscription/enums.ts#L1-L17)

### Purchase Flow and Validation

- Endpoint: POST /subscription/purchase validates DTO and delegates to service.
- Service:
  - Selects platform-specific validator via factory.
  - Validates receipt or purchase token against provider APIs.
  - Detects duplicates by original transaction ID and user ownership.
  - Persists subscription with billing cycle dates, trial flags, environment, and raw metadata.
  - Sends subscription-started notifications when applicable.
- Apple:
  - Verifies receipts against production or sandbox endpoints depending on environment.
  - Handles status 21007 to retry on sandbox when necessary.
- Google:
  - Uses Android Publisher API to fetch subscription state.
  - Enforces payment state rules and expiry time presence.

```mermaid
flowchart TD
Start(["POST /subscription/purchase"]) --> Validate["Validate DTO"]
Validate --> HasErrors{"Validation errors?"}
HasErrors --> |Yes| ReturnErr["Return error"]
HasErrors --> |No| SelectValidator["Select IAP Validator by Platform"]
SelectValidator --> ApplePath{"iOS?"}
ApplePath --> |Yes| VerifyApple["Verify Apple Receipt"]
ApplePath --> |No| VerifyGoogle["Verify Google Purchase Token"]
VerifyApple --> AppleOK{"Valid?"}
VerifyGoogle --> GoogleOK{"Valid?"}
AppleOK --> |No| ReturnErr
GoogleOK --> |No| ReturnErr
AppleOK --> |Yes| Dedup["Lookup by originalTransactionId"]
GoogleOK --> |Yes| Dedup
Dedup --> Duplicate{"Duplicate exists?"}
Duplicate --> |Yes| DiffUser{"Same user?"}
DiffUser --> |No| ReturnDupErr["Return duplicate purchase error"]
DiffUser --> |Yes| CurrentPeriod{"Active in current period?"}
CurrentPeriod --> |Yes| ReturnActiveErr["Return active subscription exists error"]
CurrentPeriod --> |No| SaveExisting["Save updated billing cycle"]
Duplicate --> |No| SaveNew["Create new subscription record"]
SaveExisting --> Notify["Send subscription renewed notification"]
SaveNew --> Notify
Notify --> Done(["Return subscription"])
```

**Diagram sources**

- [route.ts:8-8](../../../src/modules/subscription/route.ts#L8-L8)
- [controller.ts:7-24](../../../src/modules/subscription/controller.ts#L7-L24)
- [service.ts:29-144](../../../src/modules/subscription/service.ts#L29-L144)
- [factory.ts:11-17](../../../src/modules/subscription/in-app-purchase/factory.ts#L11-L17)
- [apple-in-app-purchase.ts:8-39](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L8-L39)
- [google-in-app-purchase.ts:18-51](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L18-L51)
- [repo.ts:19-34](../../../src/modules/subscription/repo.ts#L19-L34)

**Section sources**

- [route.ts:1-19](../../../src/modules/subscription/route.ts#L1-L19)
- [controller.ts:1-69](../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [dto.ts:1-36](../../../src/modules/subscription/dto.ts#L1-L36)
- [factory.ts:1-18](../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:1-51](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)

### Cancellation and Auto-Renew Control

- Endpoint: POST /subscription/cancel validates DTO and delegates to service.
- Service:
  - Loads subscription by ID and user.
  - For Android, attempts programmatic cancellation via Google API.
  - Updates status to cancelled, disables auto-renew, sets cancelled timestamp.
- Notes:
  - Apple subscriptions cannot be cancelled programmatically; users cancel via device settings, and status updates come through webhooks.

```mermaid
sequenceDiagram
participant Client as "Client App"
participant Ctrl as "SubscriptionController"
participant Svc as "SubscriptionService"
participant Repo as "SubscriptionRepository"
participant Google as "GoogleInAppPurchase"
Client->>Ctrl : POST /subscription/cancel
Ctrl->>Svc : cancel(userId, dto)
Svc->>Repo : findBySubscriptionIdAndUserId(dto.subscriptionId, userId)
Repo-->>Svc : Subscription
alt Platform == Android and has purchaseToken
Svc->>Google : cancel(productId, purchaseToken)
Google-->>Svc : OK
end
Svc->>Repo : save(updated subscription)
Repo-->>Svc : Subscription
Svc-->>Ctrl : Subscription
Ctrl-->>Client : { message, subscription }
```

**Diagram sources**

- [route.ts:9-9](../../../src/modules/subscription/route.ts#L9-L9)
- [controller.ts:26-39](../../../src/modules/subscription/controller.ts#L26-L39)
- [service.ts:146-170](../../../src/modules/subscription/service.ts#L146-L170)
- [repo.ts:36-41](../../../src/modules/subscription/repo.ts#L36-L41)
- [google-in-app-purchase.ts:53-64](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L53-L64)

**Section sources**

- [route.ts:1-19](../../../src/modules/subscription/route.ts#L1-L19)
- [controller.ts:1-69](../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [google-in-app-purchase.ts:1-66](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)

### Webhook Processing (Google Play)

- Endpoint: POST /subscription/webhooks/google receives Google Cloud Pub/Sub messages.
- Handler:
  - Decodes base64-encoded message and parses payload.
  - Fetches latest subscription state from Google API using subscriptionId and purchaseToken.
  - Maps notification types to status transitions (renewed, recovered, restarted, canceled, on-hold, grace period, expired, revoked, paused).
  - Persists state updates and logs outcomes.

```mermaid
sequenceDiagram
participant GCP as "Google Cloud Pub/Sub"
participant Ctrl as "SubscriptionController"
participant Svc as "SubscriptionService"
participant WHF as "SubscriptionWebhookFactory"
participant GWH as "GoogleWebhookService"
participant Repo as "SubscriptionRepository"
participant Google as "Android Publisher API"
GCP->>Ctrl : POST /subscription/webhooks/google
Ctrl->>Svc : listenGoogleWebhookEvents(body)
Svc->>WHF : get(Android)
WHF-->>GWH : GoogleWebhookService
GWH->>GWH : decode base64 and parse payload
GWH->>Google : purchases.subscriptions.get(subscriptionId, token)
Google-->>GWH : latest subscription data
GWH->>Repo : findByOriginalTransactionId(orderId)
Repo-->>GWH : Subscription
GWH->>Repo : save(updated subscription)
GWH-->>Ctrl : OK
```

**Diagram sources**

- [route.ts:16-16](../../../src/modules/subscription/route.ts#L16-L16)
- [controller.ts:55-65](../../../src/modules/subscription/controller.ts#L55-L65)
- [service.ts:176-179](../../../src/modules/subscription/service.ts#L176-L179)
- [factory.ts:9-15](../../../src/modules/subscription/webhooks/factory.ts#L9-L15)
- [google-webhook.ts:36-142](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L142)
- [repo.ts:19-34](../../../src/modules/subscription/repo.ts#L19-L34)

**Section sources**

- [route.ts:1-19](../../../src/modules/subscription/route.ts#L1-L19)
- [controller.ts:1-69](../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [factory.ts:1-16](../../../src/modules/subscription/webhooks/factory.ts#L1-L16)
- [google-webhook.ts:1-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L160)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)

### Subscription Scheduler (Automated Billing Cycles and Expiration)

- Runs daily at midnight UTC.
- Tasks:
  - Expire trials whose trial ends have passed.
  - Expire active, non-renewing subscriptions whose billing cycle ended.
  - Expire cancelled subscriptions whose billing period ended.
  - Send renewal reminder notifications to users whose subscriptions are expiring in exactly 10 days.

```mermaid
flowchart TD
Start(["Scheduler Start"]) --> Midnight["Daily at 00:00 UTC"]
Midnight --> Check["checkExpiredSubscriptions()"]
Check --> Trials["expireTrials()"]
Check --> ActiveNoRenew["expireActiveSubscriptions()"]
Check --> Cancelled["expireCancelledSubscriptions()"]
Check --> Notify["notifyUpgradeToPremium()"]
Notify --> Users["Find users expiring in 10 days"]
Users --> NotifyUsers["Produce MESSAGE notifications"]
Trials --> End(["Completed"])
ActiveNoRenew --> End
Cancelled --> End
NotifyUsers --> End
```

**Diagram sources**

- [subscription.scheduler.ts:11-161](../../../src/schedulers/subscription.scheduler.ts#L11-L161)

**Section sources**

- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)

### Feature Access Control Based on Subscription Status

- Active subscriptions (including trial periods) grant full access until the end of the billing cycle.
- Grace period indicates temporary access while payment is being resolved.
- On-hold status removes access immediately.
- Expired subscriptions revoke access.
- Cancelled subscriptions remain valid until the end of the current billing period.

**Section sources**

- [enums.ts:1-17](../../../src/modules/subscription/enums.ts#L1-L17)
- [google-webhook.ts:76-138](../../../src/modules/subscription/webhooks/google-webhook.ts#L76-L138)
- [subscription.scheduler.ts:49-106](../../../src/schedulers/subscription.scheduler.ts#L49-L106)

### Pricing Tiers and Product IDs

- Product IDs are provided per-platform and stored on the subscription record.
- Apple uses receipt verification and derives billing cycle timestamps from latest receipt info.
- Google uses purchase token verification and reads start/expiry timestamps and payment state from the publisher API.

**Section sources**

- [dto.ts:4-23](../../../src/modules/subscription/dto.ts#L4-L23)
- [apple-in-app-purchase.ts:24-38](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L24-L38)
- [google-in-app-purchase.ts:39-50](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L39-L50)

### Fraud Prevention and Duplicate Detection

- Duplicate purchase detection:
  - Prevents the same original transaction ID from being associated with multiple user accounts.
  - Prevents multiple active subscriptions in the same billing period for the same user.
- Google webhook re-fetch:
  - Ensures the latest authoritative state is applied by querying the publisher API again.

**Section sources**

- [service.ts:43-75](../../../src/modules/subscription/service.ts#L43-L75)
- [google-webhook.ts:59-65](../../../src/modules/subscription/webhooks/google-webhook.ts#L59-L65)

### Refund Processing and Revocation Handling

- Revoked subscriptions are marked expired, auto-renew disabled, billing cycle end set to now, and cancelled timestamp recorded.
- Cancellations (user-initiated) preserve access until the end of the current billing period.

**Section sources**

- [google-webhook.ts:119-125](../../../src/modules/subscription/webhooks/google-webhook.ts#L119-L125)
- [service.ts:157-169](../../../src/modules/subscription/service.ts#L157-L169)

### Subscription Analytics, Reporting, and Revenue Tracking

- Metadata capture:
  - Raw provider responses are stored in the metadata field for auditability and analytics.
- Notifications:
  - Localized success and renewal notifications are produced for user engagement.
- Scheduler-driven insights:
  - Daily expiration checks and renewal reminders support operational reporting.

**Section sources**

- [model.ts:60-61](../../../src/modules/subscription/model.ts#L60-L61)
- [service.ts:108-122](../../../src/modules/subscription/service.ts#L108-L122)
- [subscription.scheduler.ts:112-160](../../../src/schedulers/subscription.scheduler.ts#L112-L160)

### Customer Subscription Management

- Trial modal flag updates enable UI-driven opt-in/out experiences.
- Cancellation endpoints allow users to manage auto-renewal (Android) or rely on device settings (Apple).

**Section sources**

- [route.ts:10-14](../../../src/modules/subscription/route.ts#L10-L14)
- [controller.ts:41-53](../../../src/modules/subscription/controller.ts#L41-L53)
- [service.ts:172-174](../../../src/modules/subscription/service.ts#L172-L174)
- [service.ts:157-169](../../../src/modules/subscription/service.ts#L157-L169)

## Dependency Analysis

The subscription module exhibits strong cohesion around purchase, validation, persistence, and lifecycle management. External dependencies include:

- Apple App Store (receipt verification).
- Google Play Store (publisher API and Cloud Pub/Sub).
- PostgreSQL via TypeORM for persistence.
- Redis-backed notification queue for user alerts.

```mermaid
graph TB
Svc["SubscriptionService"]
Repo["SubscriptionRepository"]
Apple["AppleInAppPurchase"]
Google["GoogleInAppPurchase"]
GWH["GoogleWebhookService"]
DB["PostgreSQL"]
Redis["Redis"]
Svc --> Apple
Svc --> Google
Svc --> Repo
Repo --> DB
Svc --> Redis
GWH --> Google
GWH --> Repo
```

**Diagram sources**

- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [apple-in-app-purchase.ts:1-51](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [google-webhook.ts:1-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L160)

**Section sources**

- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [apple-in-app-purchase.ts:1-51](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [google-webhook.ts:1-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L160)

## Performance Considerations

- Transactional persistence ensures atomicity for purchase and renewal updates.
- Batch-like operations in the scheduler (using query builder updates) minimize round-trips.
- Webhook handler re-fetches latest state to avoid stale updates.
- Environment-aware endpoints (Apple sandbox vs production) reduce retries and latency.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Purchase validation failures:
  - Apple: Verify receipt endpoint selection and shared secret configuration.
  - Google: Confirm package name, product ID, and purchase token correctness.
- Duplicate purchase errors:
  - Ensure original transaction ID uniqueness and correct user association.
- Webhook decoding issues:
  - Confirm base64 payload and subscription notification presence.
- Scheduler not running:
  - Verify cron schedule and environment timezone settings.
- Cancellation not reflected:
  - For Android, confirm Google API credentials and permissions; note Apple cancellations require user action.

**Section sources**

- [apple-in-app-purchase.ts:13-18](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L13-L18)
- [google-in-app-purchase.ts:28-32](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L28-L32)
- [service.ts:48-75](../../../src/modules/subscription/service.ts#L48-L75)
- [google-webhook.ts:38-55](../../../src/modules/subscription/webhooks/google-webhook.ts#L38-L55)
- [subscription.scheduler.ts:11-20](../../../src/schedulers/subscription.scheduler.ts#L11-L20)

## Conclusion

The LAL subscription system integrates Apple and Google in-app purchases with robust validation, duplication checks, and webhook-driven state synchronization. A scheduler automates expiration handling and renewal reminders, while notifications enhance user engagement. The design emphasizes transactional integrity, extensibility via factories, and operational safety through environment-aware endpoints and metadata retention.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Provider Integration Details

- Apple:
  - Receipt verification against production or sandbox endpoints.
  - Shared secret configured via environment variables.
- Google:
  - Android Publisher API access via service account key.
  - Package name and product ID required for verification and cancellation.
- OAuth clients:
  - Apple and Google OAuth clients support external identity verification elsewhere in the system.

**Section sources**

- [apple-in-app-purchase.ts:4-49](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L4-L49)
- [google-in-app-purchase.ts:6-16](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L6-L16)
- [env.config.ts:42-46](../../../src/config/env.config.ts#L42-L46)
- [env.config.ts:159-165](../../../src/config/env.config.ts#L159-L165)
- [apple.ts:26-41](../../../src/clients/apple.ts#L26-L41)
- [google.ts:6-20](../../../src/clients/google.ts#L6-L20)
