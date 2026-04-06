# Subscription Scheduler

<cite>
**Referenced Files in This Document**
- [subscription.scheduler.ts](../../../src/schedulers/subscription.scheduler.ts)
- [service.ts](../../../src/modules/subscription/service.ts)
- [controller.ts](../../../src/modules/subscription/controller.ts)
- [model.ts](../../../src/modules/subscription/model.ts)
- [enums.ts](../../../src/modules/subscription/enums.ts)
- [repo.ts](../../../src/modules/subscription/repo.ts)
- [dto.ts](../../../src/modules/subscription/dto.ts)
- [factory.ts](../../../src/modules/subscription/in-app-purchase/factory.ts)
- [apple-in-app-purchase.ts](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts)
- [google-in-app-purchase.ts](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts)
- [factory.ts](../../../src/modules/subscription/webhooks/factory.ts)
- [google-webhook.ts](../../../src/modules/subscription/webhooks/google-webhook.ts)
- [notification.producer.ts](../../../src/queues/notification/notification.producer.ts)
- [constants.ts](../../../src/constants.ts)
- [package.json](../../../package.json)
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

This document describes the subscription scheduling system that automates billing cycles, renewal processing, and subscription expiration handling. It covers the scheduler implementation using cron-based triggers, subscription renewal workflows, grace period management, automatic renewal processing, expiration handling, account deactivation and cleanup, configuration and monitoring, and operational reliability and recovery procedures. Practical examples illustrate scheduled tasks, renewal processing, and lifecycle automation.

## Project Structure

The subscription scheduling system spans several modules:

- Scheduler: a cron-based task runner that checks for expiring subscriptions and sends renewal reminders.
- Subscription domain: purchase, cancellation, and state transitions.
- Webhooks: Google Play subscription notifications integrated via Pub/Sub.
- Notifications: asynchronous queue-based messaging for user alerts.
- Persistence: TypeORM entity and repository for subscription records.

```mermaid
graph TB
subgraph "Scheduler"
SCH["SubscriptionScheduler<br/>cron schedule"]
end
subgraph "Subscription Domain"
SVC["SubscriptionService"]
CTRL["SubscriptionController"]
REPO["SubscriptionRepository"]
MODEL["Subscription Model"]
ENUMS["Enums"]
end
subgraph "External Integrations"
IAPF["InAppPurchaseFactory"]
IAP_APP["AppleInAppPurchase"]
IAP_G["GoogleInAppPurchase"]
WHF["SubscriptionWebhookFactory"]
WH_G["GoogleWebhookService"]
end
subgraph "Notifications"
NP["NotificationProducer"]
CONST["NotificationType Constants"]
end
SCH --> REPO
SVC --> REPO
CTRL --> SVC
SVC --> IAPF
IAPF --> IAP_APP
IAPF --> IAP_G
WHF --> WH_G
WH_G --> REPO
SCH --> NP
NP --> CONST
REPO --> MODEL
SVC --> ENUMS
```

**Diagram sources**

- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)
- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [controller.ts:1-69](../../../src/modules/subscription/controller.ts#L1-L69)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [model.ts:1-63](../../../src/modules/subscription/model.ts#L1-L63)
- [enums.ts:1-17](../../../src/modules/subscription/enums.ts#L1-L17)
- [factory.ts:1-18](../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:1-51](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [factory.ts:1-16](../../../src/modules/subscription/webhooks/factory.ts#L1-L16)
- [google-webhook.ts:1-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L160)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [constants.ts:1-109](../../../src/constants.ts#L1-L109)

**Section sources**

- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)
- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [controller.ts:1-69](../../../src/modules/subscription/controller.ts#L1-L69)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [model.ts:1-63](../../../src/modules/subscription/model.ts#L1-L63)
- [enums.ts:1-17](../../../src/modules/subscription/enums.ts#L1-L17)
- [factory.ts:1-18](../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:1-51](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [factory.ts:1-16](../../../src/modules/subscription/webhooks/factory.ts#L1-L16)
- [google-webhook.ts:1-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L160)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [constants.ts:1-109](../../../src/constants.ts#L1-L109)

## Core Components

- SubscriptionScheduler: runs daily at midnight UTC to expire trials, active non-renewing subscriptions, and cancelled subscriptions past their billing period end; sends renewal upgrade notifications 10 days before expiry.
- SubscriptionService: orchestrates purchases, renewal detection, cancellation, and webhook ingestion; emits subscription-related notifications.
- SubscriptionRepository: persistence layer for subscriptions with helpers for active checks and modal flags.
- In-App Purchase Factories: platform-specific verification and cancellation flows for Apple and Google.
- Webhook Handlers: Google Play Pub/Sub notifications mapped to subscription state transitions.
- NotificationProducer: queues subscription and message notifications for downstream processing.

**Section sources**

- [subscription.scheduler.ts:8-162](../../../src/schedulers/subscription.scheduler.ts#L8-L162)
- [service.ts:28-211](../../../src/modules/subscription/service.ts#L28-L211)
- [repo.ts:5-63](../../../src/modules/subscription/repo.ts#L5-L63)
- [factory.ts:1-18](../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [google-webhook.ts:36-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)
- [notification.producer.ts:16-22](../../../src/queues/notification/notification.producer.ts#L16-L22)

## Architecture Overview

The scheduler coordinates three primary tasks:

- Expiration checks for trials, active non-renewing, and cancelled subscriptions.
- Upcoming-expiry notifications to prompt premium upgrades.
- Integration with external systems for real-time state updates.

```mermaid
sequenceDiagram
participant Cron as "node-cron"
participant Scheduler as "SubscriptionScheduler"
participant Repo as "SubscriptionRepository"
participant DB as "PostgreSQL"
participant Producer as "NotificationProducer"
Cron->>Scheduler : "Daily midnight UTC tick"
Scheduler->>Repo : "Expire trials (trial_ends_at <= now)"
Repo->>DB : "UPDATE subscriptions SET status=EXPIRED"
Scheduler->>Repo : "Expire active non-renew (period_end <= now, auto_renew=false)"
Repo->>DB : "UPDATE subscriptions SET status=EXPIRED"
Scheduler->>Repo : "Expire cancelled (period_end <= now)"
Repo->>DB : "UPDATE subscriptions SET status=EXPIRED"
Scheduler->>Repo : "Find expiring in 10 days"
Repo->>DB : "SELECT subscriptions JOIN users"
Scheduler->>Producer : "Produce MESSAGE notifications per user"
Producer-->>Scheduler : "Queued"
```

**Diagram sources**

- [subscription.scheduler.ts:11-162](../../../src/schedulers/subscription.scheduler.ts#L11-L162)
- [repo.ts:50-59](../../../src/modules/subscription/repo.ts#L50-L59)
- [notification.producer.ts:16-22](../../../src/queues/notification/notification.producer.ts#L16-L22)

## Detailed Component Analysis

### SubscriptionScheduler

Responsibilities:

- Start/stop cron job that runs daily at midnight UTC.
- Expire trials, active non-renewing subscriptions, and cancelled subscriptions past their billing period end.
- Send renewal upgrade notifications 10 days before expiry.

Key behaviors:

- Uses a single ScheduledTask instance; safe to start/stop.
- Parallelizes expiration checks via Promise.all.
- Calculates 10-day window in UTC and queries subscriptions with active or trial periods ending within that range.
- Emits MESSAGE notifications via NotificationProducer.

Operational notes:

- Logs completion and errors for observability.
- Graceful error handling prevents cascading failures.

**Section sources**

- [subscription.scheduler.ts:8-162](../../../src/schedulers/subscription.scheduler.ts#L8-L162)

#### Expiration Logic Flow

```mermaid
flowchart TD
Start(["Scheduler Tick"]) --> BuildRepo["Get SubscriptionRepository"]
BuildRepo --> Parallel["Run all expiration checks in parallel"]
Parallel --> Trials["Expire trials: trial_ends_at <= now AND status=ACTIVE"]
Parallel --> ActiveNoRenew["Expire active non-renew: period_end <= now AND auto_renew=false"]
Parallel --> Cancelled["Expire cancelled: period_end <= now AND status=CANCELLED"]
Trials --> Done["Log completion"]
ActiveNoRenew --> Done
Cancelled --> Done
```

**Diagram sources**

- [subscription.scheduler.ts:29-106](../../../src/schedulers/subscription.scheduler.ts#L29-L106)

#### Upcoming Expiry Notification Flow

```mermaid
flowchart TD
Start(["Scheduler Tick"]) --> CalcWindow["Compute 10-day window (UTC)"]
CalcWindow --> Query["Query subscriptions expiring in window"]
Query --> Found{"Any matches?"}
Found --> |No| LogNone["Log no expirations"]
Found --> |Yes| Loop["For each subscription"]
Loop --> Produce["Produce MESSAGE notification"]
Produce --> Next["Next subscription"]
Next --> Loop
LogNone --> End(["Done"])
Loop --> End
```

**Diagram sources**

- [subscription.scheduler.ts:112-160](../../../src/schedulers/subscription.scheduler.ts#L112-L160)

### SubscriptionService

Responsibilities:

- Purchase orchestration with platform-specific verification.
- Renewal detection and notification emission.
- Cancellation with platform-specific handling.
- Webhook ingestion for Google Play.

Key behaviors:

- Uses a transactional wrapper to ensure atomicity across persistence and notifications.
- Detects duplicate Google Play purchases and active subscriptions in the current billing cycle.
- Emits subscription-related notifications upon purchase and renewal.
- Cancels Google subscriptions via API; Apple cancellations must be handled by the user.

**Section sources**

- [service.ts:28-211](../../../src/modules/subscription/service.ts#L28-L211)

#### Purchase and Renewal Flow

```mermaid
sequenceDiagram
participant Client as "Client"
participant Controller as "SubscriptionController"
participant Service as "SubscriptionService"
participant Factory as "InAppPurchaseFactory"
participant IAP as "Apple/Google IAP"
participant Repo as "SubscriptionRepository"
participant UserSvc as "UserService"
participant Producer as "NotificationProducer"
Client->>Controller : "POST purchase"
Controller->>Service : "purchase(userId, data)"
Service->>Factory : "get(platform)"
Factory-->>Service : "Apple/Google IAP"
Service->>IAP : "verifySubscription(receipt/token)"
IAP-->>Service : "validated data"
Service->>UserSvc : "getNotificationSettings(userId)"
Service->>Repo : "findByOriginalTransactionId"
alt Existing subscription in current period
Repo-->>Service : "existing subscription"
Service-->>Controller : "throw error"
else New or renewed subscription
Repo-->>Service : "save(updated/new)"
Service->>Producer : "SUBSCRIPTION notification"
Producer-->>Service : "queued"
Service-->>Controller : "subscription"
end
```

**Diagram sources**

- [controller.ts:6-24](../../../src/modules/subscription/controller.ts#L6-L24)
- [service.ts:28-144](../../../src/modules/subscription/service.ts#L28-L144)
- [factory.ts:11-17](../../../src/modules/subscription/in-app-purchase/factory.ts#L11-L17)
- [apple-in-app-purchase.ts:7-39](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L7-L39)
- [google-in-app-purchase.ts:18-51](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L18-L51)
- [repo.ts:19-34](../../../src/modules/subscription/repo.ts#L19-L34)
- [notification.producer.ts:16-22](../../../src/queues/notification/notification.producer.ts#L16-L22)

### Google Webhook Integration

Responsibilities:

- Decode and parse Google Play Pub/Sub messages.
- Fetch latest subscription state from Google API.
- Map notification types to internal subscription state transitions.

Key behaviors:

- Handles multiple notification types including renewed, recovered, restarted, canceled, on-hold, grace period, expired, revoked, paused, and others.
- Persists state changes atomically via repository.

**Section sources**

- [google-webhook.ts:36-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)

#### Google Webhook State Transitions

```mermaid
flowchart TD
Receive["Receive Pub/Sub message"] --> Decode["Decode base64 payload"]
Decode --> Parse["Parse JSON"]
Parse --> Fetch["Fetch latest state from Google API"]
Fetch --> Find["Find subscription by originalTransactionId"]
Find --> Switch{"notificationType"}
Switch --> |RENEWED/RECOVERED/RESTARTED| Active["Set status=ACTIVE, autoRenew=true, reset cancelledAt"]
Switch --> |CANCELED| Cancelled["Set status=CANCELLED, autoRenew=false, set cancelledAt"]
Switch --> |IN_GRACE_PERIOD| Grace["Set status=ACTIVE (grace)"]
Switch --> |ON_HOLD| ExpiredHold["Set status=EXPIRED, autoRenew=false, end period now"]
Switch --> |EXPIRED| Expired["Set status=EXPIRED"]
Switch --> |REVOKED| Revoked["Set status=EXPIRED, autoRenew=false, end period now, set cancelledAt"]
Switch --> |PAUSED| Paused["Set status=CANCELLED, autoRenew=false, end period now"]
Active --> Save["Save subscription"]
Cancelled --> Save
Grace --> Save
ExpiredHold --> Save
Expired --> Save
Revoked --> Save
Paused --> Save
Save --> Done["Log and exit"]
```

**Diagram sources**

- [google-webhook.ts:36-142](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L142)

### Subscription Data Model and Enums

The Subscription entity captures billing cycles, trial flags, renewal settings, and environment metadata. Enums define status, platform, and environment values.

```mermaid
classDiagram
class Subscription {
+string id
+string productId
+Platform platform
+SubscriptionStatus status
+string originalTransactionId
+string? latestReceipt
+string? purchaseToken
+Date billingCycleStart
+Date billingCycleEnd
+Date? cancelledAt
+boolean autoRenewStatus
+boolean isTrial
+boolean isTrialTaken
+boolean isTrialModalShown
+Date? trialEndsAt
+string environment
+Record~string, any~? metadata
}
class SubscriptionStatus {
<<enum>>
+ACTIVE
+CANCELLED
+EXPIRED
+PENDING
}
class Platform {
<<enum>>
+IOS
+ANDROID
}
class Environment {
<<enum>>
+SANDBOX
+PRODUCTION
}
Subscription --> SubscriptionStatus : "uses"
Subscription --> Platform : "uses"
```

**Diagram sources**

- [model.ts:5-63](../../../src/modules/subscription/model.ts#L5-L63)
- [enums.ts:1-17](../../../src/modules/subscription/enums.ts#L1-L17)

**Section sources**

- [model.ts:1-63](../../../src/modules/subscription/model.ts#L1-L63)
- [enums.ts:1-17](../../../src/modules/subscription/enums.ts#L1-L17)

### Notification Types and Producer

NotificationProducer adds subscription and message notifications to the queue. NotificationType includes subscription-related categories.

**Section sources**

- [notification.producer.ts:16-22](../../../src/queues/notification/notification.producer.ts#L16-L22)
- [constants.ts:18-26](../../../src/constants.ts#L18-L26)

## Dependency Analysis

External dependencies and integrations:

- node-cron: scheduling engine for the subscription scheduler.
- googleapis: Google Play Publisher API for subscription verification and cancellation.
- axios: Apple receipt verification.
- BullMQ: background job queue for notifications.

```mermaid
graph TB
SCH["SubscriptionScheduler"] --> CRON["node-cron"]
SVC["SubscriptionService"] --> IAPF["InAppPurchaseFactory"]
IAPF --> AX["axios"]
IAPF --> GA["googleapis"]
WHG["GoogleWebhookService"] --> GA
NP["NotificationProducer"] --> BULL["BullMQ Queue"]
```

**Diagram sources**

- [subscription.scheduler.ts:1-2](../../../src/schedulers/subscription.scheduler.ts#L1-L2)
- [service.ts:16-17](../../../src/modules/subscription/service.ts#L16-L17)
- [apple-in-app-purchase.ts:1-2](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L2)
- [google-in-app-purchase.ts:1-4](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L4)
- [google-webhook.ts:1-4](../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L4)
- [notification.producer.ts:1-2](../../../src/queues/notification/notification.producer.ts#L1-L2)
- [package.json:39-59](../../../package.json#L39-L59)

**Section sources**

- [package.json:29-62](../../../package.json#L29-L62)

## Performance Considerations

- Scheduler efficiency: The scheduler performs three UPDATE operations in parallel and a single SELECT with JOINs; ensure appropriate database indexing on status, trial_ends_at, current_period_end, and originalTransactionId.
- Notification throughput: Offloads user notifications to a queue to avoid blocking the scheduler.
- External API latency: Apple and Google verification calls are network-bound; consider timeouts and retries at the factory level.
- Timezone handling: All calculations use UTC to prevent daylight saving and timezone drift issues.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Scheduler not running: Verify cron schedule and process logs; ensure NODE_ENV and time zone settings align with expectations.
- Expiration not updating: Confirm database connectivity, indexes, and that billingCycleEnd and trial_ends_at are populated during purchase.
- Duplicate Google Play purchase errors: Ensure originalTransactionId uniqueness and proper handling of partial IDs.
- Apple cancellation errors: Apple subscriptions cannot be cancelled programmatically; instruct users to cancel via device settings.
- Google webhook mismatches: Validate Pub/Sub message decoding and that originalTransactionId matches stored subscriptions.

**Section sources**

- [subscription.scheduler.ts:11-162](../../../src/schedulers/subscription.scheduler.ts#L11-L162)
- [service.ts:48-75](../../../src/modules/subscription/service.ts#L48-L75)
- [google-webhook.ts:36-142](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L142)

## Conclusion

The subscription scheduling system combines a daily cron job with platform-specific verification and webhook-driven state updates to manage billing cycles, renewals, and expirations. It supports grace periods, user notifications, and maintains robust state transitions for both Apple and Google platforms. Proper configuration, monitoring, and alerting ensure reliability and smooth operation.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Scheduler Configuration and Monitoring

- Schedule: Daily at midnight UTC using node-cron.
- Logging: Console logs for start/stop, completion, and errors.
- Monitoring: Integrate logs with centralized logging; add metrics around affected rows and notification counts.

**Section sources**

- [subscription.scheduler.ts:11-27](../../../src/schedulers/subscription.scheduler.ts#L11-L27)
- [subscription.scheduler.ts:40-44](../../../src/schedulers/subscription.scheduler.ts#L40-L44)
- [subscription.scheduler.ts:156-160](../../../src/schedulers/subscription.scheduler.ts#L156-L160)

### Practical Examples

- Scheduled task: Daily expiration checks and 10-day renewal notifications.
- Renewal processing: Purchase flow detects existing active subscriptions in the current billing cycle and reuses them.
- Lifecycle automation: Google webhook updates status to ACTIVE, CANCELLED, EXPIRED, or grace depending on notification type.

**Section sources**

- [subscription.scheduler.ts:11-162](../../../src/schedulers/subscription.scheduler.ts#L11-L162)
- [service.ts:28-144](../../../src/modules/subscription/service.ts#L28-L144)
- [google-webhook.ts:76-142](../../../src/modules/subscription/webhooks/google-webhook.ts#L76-L142)

### Reliability, Fault Tolerance, and Recovery

- Idempotent operations: Scheduler updates are conditional on status and dates; repeated runs are safe.
- Graceful error handling: Try/catch blocks around database updates and notifications; continue processing remaining items.
- Recovery: On failure, inspect logs and re-run the scheduler; ensure external APIs are reachable.

**Section sources**

- [subscription.scheduler.ts:41-43](../../../src/schedulers/subscription.scheduler.ts#L41-L43)
- [subscription.scheduler.ts:157-159](../../../src/schedulers/subscription.scheduler.ts#L157-L159)
