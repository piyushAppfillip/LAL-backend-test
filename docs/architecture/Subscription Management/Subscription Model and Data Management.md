# Subscription Model and Data Management

<cite>
**Referenced Files in This Document**
- [model.ts](../../../src/modules/subscription/model.ts)
- [dto.ts](../../../src/modules/subscription/dto.ts)
- [enums.ts](../../../src/modules/subscription/enums.ts)
- [repo.ts](../../../src/modules/subscription/repo.ts)
- [service.ts](../../../src/modules/subscription/service.ts)
- [controller.ts](../../../src/modules/subscription/controller.ts)
- [route.ts](../../../src/modules/subscription/route.ts)
- [subscription.scheduler.ts](../../../src/schedulers/subscription.scheduler.ts)
- [factory.ts](../../../src/modules/subscription/in-app-purchase/factory.ts)
- [apple-in-app-purchase.ts](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts)
- [google-in-app-purchase.ts](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts)
- [factory.ts](../../../src/modules/subscription/webhooks/factory.ts)
- [google-webhook.ts](../../../src/modules/subscription/webhooks/google-webhook.ts)
- [message.ts](../../../src/modules/subscription/message.ts)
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

This document provides comprehensive data model documentation for the subscription system. It covers the subscription entity and its relationships, field definitions, and data types including status, billing cycles, and environment. It documents the repository pattern implementation for data access, DTO structures and validation rules, business logic constraints, enums for status and platform management, and database schema relationships with users and external payment records. It also includes database schema diagrams, validation and indexing strategies, performance considerations, subscription lifecycle management, and retention/archival policies.

## Project Structure

The subscription module follows a layered architecture:

- Data Access Layer: TypeORM entity and repository
- Business Logic Layer: Service orchestrating purchases, cancellations, and webhooks
- Presentation Layer: Controller and routes
- Integrations: In-app purchase validators and webhook handlers
- Scheduling: Cron-based expiration checks and notifications

```mermaid
graph TB
subgraph "Presentation"
R["Route '/subscription'"]
C["SubscriptionController"]
end
subgraph "Business Logic"
Svc["SubscriptionService"]
Repo["SubscriptionRepository"]
end
subgraph "Data Access"
Ent["Subscription Entity"]
DS["TypeORM DataSource"]
end
subgraph "Integrations"
IAPF["InAppPurchaseFactory"]
AAP["AppleInAppPurchase"]
GAP["GoogleInAppPurchase"]
WHF["SubscriptionWebhookFactory"]
GWS["GoogleWebhookService"]
end
subgraph "Scheduling"
Sch["SubscriptionScheduler"]
end
R --> C
C --> Svc
Svc --> Repo
Svc --> IAPF
Svc --> WHF
IAPF --> AAP
IAPF --> GAP
WHF --> GWS
Repo --> DS
Svc --> DS
Sch --> DS
DS --> Ent
```

**Diagram sources**

- [route.ts:1-19](../../../src/modules/subscription/route.ts#L1-L19)
- [controller.ts:1-69](../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [model.ts:1-63](../../../src/modules/subscription/model.ts#L1-L63)
- [factory.ts:1-18](../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:1-51](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [factory.ts:1-16](../../../src/modules/subscription/webhooks/factory.ts#L1-L16)
- [google-webhook.ts:1-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L160)
- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)

**Section sources**

- [route.ts:1-19](../../../src/modules/subscription/route.ts#L1-L19)
- [controller.ts:1-69](../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [model.ts:1-63](../../../src/modules/subscription/model.ts#L1-L63)
- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)

## Core Components

- Subscription Entity: Defines the subscription record with fields for product identifiers, platform, status, billing cycle timestamps, cancellation metadata, trial flags, environment, and raw metadata.
- Enums: SubscriptionStatus, Platform, Environment define allowed values and states.
- DTOs: PurchaseDto, CancelSubscriptionDto, UpdateIsFreeTrialModalShownDto enforce request validation.
- Repository: Provides persistence and optimized queries (e.g., indexed lookup by original transaction ID, active subscription checks).
- Service: Orchestrates purchase verification, user onboarding, duplicate detection, notifications, and cancellation.
- Controller and Routes: Expose REST endpoints for purchase, cancellation, updating trial modal flag, and Google webhook ingestion.
- Scheduler: Periodically expires trials and subscriptions and sends renewal reminders.
- Integrations: Factory-based selection of platform-specific in-app purchase validators and Google webhook handler.

**Section sources**

- [model.ts:1-63](../../../src/modules/subscription/model.ts#L1-L63)
- [enums.ts:1-17](../../../src/modules/subscription/enums.ts#L1-L17)
- [dto.ts:1-36](../../../src/modules/subscription/dto.ts#L1-L36)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [controller.ts:1-69](../../../src/modules/subscription/controller.ts#L1-L69)
- [route.ts:1-19](../../../src/modules/subscription/route.ts#L1-L19)
- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)

## Architecture Overview

The subscription system integrates external payment platforms (Apple and Google) via platform-specific validators and webhooks. Purchases are verified, normalized, and persisted. Subscriptions are monitored for expiration and renewal events, with notifications to users.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route"
participant Ctrl as "SubscriptionController"
participant Svc as "SubscriptionService"
participant IAPF as "InAppPurchaseFactory"
participant IAP as "InAppPurchase"
participant Repo as "SubscriptionRepository"
participant DB as "Database"
Client->>Route : POST /subscription/purchase
Route->>Ctrl : purchase(req)
Ctrl->>Svc : purchase(userId, body, lang)
Svc->>IAPF : get(platform)
IAPF-->>Svc : InAppPurchase impl
Svc->>IAP : verifySubscription(...)
IAP-->>Svc : {validated fields}
Svc->>Repo : save({...})
Repo->>DB : INSERT/UPDATE
DB-->>Repo : OK
Repo-->>Svc : Subscription
Svc-->>Ctrl : Subscription
Ctrl-->>Client : 200 OK + subscription
```

**Diagram sources**

- [route.ts:8](../../../src/modules/subscription/route.ts#L8)
- [controller.ts:7-24](../../../src/modules/subscription/controller.ts#L7-L24)
- [service.ts:29-144](../../../src/modules/subscription/service.ts#L29-L144)
- [factory.ts:11-16](../../../src/modules/subscription/in-app-purchase/factory.ts#L11-L16)
- [apple-in-app-purchase.ts:8-39](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L8-L39)
- [google-in-app-purchase.ts:18-51](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L18-L51)
- [repo.ts:12-17](../../../src/modules/subscription/repo.ts#L12-L17)

## Detailed Component Analysis

### Subscription Entity and Data Model

The Subscription entity encapsulates:

- Identity: UUID id
- Relationship: Many-to-one to User via user_id with cascade delete
- Product and Platform: productId, platform (enum)
- Status and Lifecycle: status (enum), billingCycleStart/end, cancelledAt, autoRenewStatus
- Trial Flags: isTrial, isTrialTaken, isTrialModalShown, trialEndsAt
- Environment: environment (enum-like string)
- Receipt and Tokens: originalTransactionId (indexed), latestReceipt, purchaseToken
- Metadata: raw provider response stored as jsonb

```mermaid
erDiagram
USER {
uuid id PK
string email
string username
}
SUBSCRIPTION {
uuid id PK
uuid user_id FK
string product_id
enum platform
enum status
string original_transaction_id
text latest_receipt
varchar purchase_token
timestamptz current_period_start
timestamptz current_period_end
timestamptz cancelled_at
boolean auto_renew_status
boolean is_trial
boolean is_trial_taken
boolean is_trial_modal_shown
timestamptz trial_ends_at
string environment
jsonb metadata
}
USER ||--o{ SUBSCRIPTION : "owns"
```

**Diagram sources**

- [model.ts:5-62](../../../src/modules/subscription/model.ts#L5-L62)

**Section sources**

- [model.ts:1-63](../../../src/modules/subscription/model.ts#L1-L63)

### Repository Pattern Implementation

Responsibilities:

- Save: Create and persist subscription records
- Find by original transaction ID: Supports partial matching via ILike to handle provider variations
- Find by subscriptionId and userId: Ensures ownership
- Update trial modal flag per user
- Active subscription check: Aggregates status and time window

Optimization highlights:

- Indexed originalTransactionId for fast lookup
- Query builder usage for efficient status/time filtering

**Section sources**

- [repo.ts:12-17](../../../src/modules/subscription/repo.ts#L12-L17)
- [repo.ts:19-34](../../../src/modules/subscription/repo.ts#L19-L34)
- [repo.ts:36-41](../../../src/modules/subscription/repo.ts#L36-L41)
- [repo.ts:43-48](../../../src/modules/subscription/repo.ts#L43-L48)
- [repo.ts:50-59](../../../src/modules/subscription/repo.ts#L50-L59)

### DTO Structures and Validation Rules

- PurchaseDto
  - platform: enum (IOS/ANDROID)
  - productId: string, required
  - receipt: string, required for IOS
  - purchaseToken: string, required for ANDROID
- CancelSubscriptionDto
  - subscriptionId: UUID, required
- UpdateIsFreeTrialModalShownDto
  - isFreeTrialModalShown: boolean, required

Validation ensures platform-specific fields are present and types are correct.

**Section sources**

- [dto.ts:4-23](../../../src/modules/subscription/dto.ts#L4-L23)
- [dto.ts:25-29](../../../src/modules/subscription/dto.ts#L25-L29)
- [dto.ts:31-35](../../../src/modules/subscription/dto.ts#L31-L35)

### Business Logic Constraints and Workflows

- Purchase workflow
  - Select platform validator via factory
  - Verify subscription via provider APIs
  - Detect duplicates by originalTransactionId and cross-check user ownership
  - Enforce “already active in current period” constraint
  - On renewal, send renewal notification if enabled
  - Persist validated fields including billing cycles, trial flags, environment, and raw metadata
- Cancellation workflow
  - Validate ownership and current status
  - For Android, attempt programmatic cancellation via Google API
  - Set status to CANCELLED, disable auto-renew, record cancelledAt
- Trial and expiration lifecycle
  - Scheduler updates status to EXPIRED when trial or billing period ends
  - Grace period handling for payment failures (Android)
  - Notifications 10 days prior to expiration

```mermaid
flowchart TD
Start(["Purchase Request"]) --> Validate["Validate DTO"]
Validate --> SelectIAP["Select In-App Purchase Validator"]
SelectIAP --> Verify["Verify Provider Receipt/Token"]
Verify --> Exists{"Duplicate Original Tx ID?"}
Exists --> |Yes| OwnerCheck{"Same User?"}
OwnerCheck --> |No| ErrorDup["Throw Duplicate Purchase Error"]
OwnerCheck --> |Yes| ActiveCheck{"Active in Current Period?"}
ActiveCheck --> |Yes| ErrorActive["Throw Active Exists Error"]
ActiveCheck --> |No| RenewOrNew["Renew Existing or Create New"]
RenewOrNew --> Persist["Persist Subscription Fields"]
Persist --> Notify["Send Subscription Notification"]
Notify --> Done(["Success"])
ErrorDup --> Done
ErrorActive --> Done
```

**Diagram sources**

- [service.ts:29-144](../../../src/modules/subscription/service.ts#L29-L144)
- [dto.ts:4-23](../../../src/modules/subscription/dto.ts#L4-L23)

**Section sources**

- [service.ts:29-144](../../../src/modules/subscription/service.ts#L29-L144)
- [message.ts:16-41](../../../src/modules/subscription/message.ts#L16-L41)

### Enums for Status, Platform, and Environment

- SubscriptionStatus: ACTIVE, CANCELLED, EXPIRED, PENDING
- Platform: IOS, ANDROID
- Environment: SANDBOX, PRODUCTION

These enums govern state transitions and platform-specific behavior.

**Section sources**

- [enums.ts:1-17](../../../src/modules/subscription/enums.ts#L1-L17)

### In-App Purchase Integrations

- Factory selects Apple or Google validator based on platform
- Apple validator posts receipt to Apple endpoints (with sandbox fallback) and parses latest receipt info
- Google validator uses Android Publisher API to fetch subscription state and parse trial/payment state

```mermaid
classDiagram
class InAppPurchaseFactory {
+get(platform) : InAppPurchase
}
class InAppPurchase {
<<interface>>
+verifySubscription(input) : VerifySubscription
+cancel(productId, purchaseToken) : void
}
class AppleInAppPurchase {
+verifySubscription(input) : VerifySubscription
+cancel() : void
}
class GoogleInAppPurchase {
+verifySubscription(input) : VerifySubscription
+cancel(productId, purchaseToken) : void
}
InAppPurchaseFactory --> AppleInAppPurchase : "IOS"
InAppPurchaseFactory --> GoogleInAppPurchase : "ANDROID"
InAppPurchase <|.. AppleInAppPurchase
InAppPurchase <|.. GoogleInAppPurchase
```

**Diagram sources**

- [factory.ts:11-16](../../../src/modules/subscription/in-app-purchase/factory.ts#L11-L16)
- [apple-in-app-purchase.ts:7-45](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L7-L45)
- [google-in-app-purchase.ts:18-64](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L18-L64)

**Section sources**

- [factory.ts:1-18](../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:1-51](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)

### Webhook Handling (Google)

- Receives Pub/Sub messages, decodes base64 payload
- Maps notification types to status transitions
- Re-fetches latest state from Google API to reconcile
- Updates subscription fields and persists

```mermaid
sequenceDiagram
participant GPlay as "Google Play"
participant GW as "GoogleWebhookService"
participant Repo as "SubscriptionRepository"
participant DB as "Database"
GPlay->>GW : POST webhook payload
GW->>GW : decode + parse notification
GW->>GW : fetchLatestSubscription()
GW->>Repo : findByOriginalTransactionId(orderId)
Repo->>DB : SELECT
DB-->>Repo : Subscription
Repo-->>GW : Subscription
GW->>GW : apply status mapping
GW->>Repo : save(subscription)
Repo->>DB : UPDATE
```

**Diagram sources**

- [google-webhook.ts:37-142](../../../src/modules/subscription/webhooks/google-webhook.ts#L37-L142)
- [repo.ts:19-34](../../../src/modules/subscription/repo.ts#L19-L34)

**Section sources**

- [google-webhook.ts:1-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L160)

### Scheduler and Lifecycle Management

- Daily midnight tasks:
  - Expire trials past trial_ends_at
  - Expire active subscriptions past current_period_end without auto_renew
  - Expire cancelled subscriptions past current_period_end
- 10-day pre-expiry notifications to users for renewal

```mermaid
flowchart TD
Tick["00:00 UTC Daily"] --> Check["checkExpiredSubscriptions()"]
Check --> Trials["expireTrials()"]
Check --> Actives["expireActiveSubscriptions()"]
Check --> Cancelled["expireCancelledSubscriptions()"]
PreNotify["Compute 10-day window"] --> Query["Query expiring subscriptions"]
Query --> Notify["Produce notifications"]
```

**Diagram sources**

- [subscription.scheduler.ts:11-44](../../../src/schedulers/subscription.scheduler.ts#L11-L44)
- [subscription.scheduler.ts:49-106](../../../src/schedulers/subscription.scheduler.ts#L49-L106)
- [subscription.scheduler.ts:112-160](../../../src/schedulers/subscription.scheduler.ts#L112-L160)

**Section sources**

- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)

## Dependency Analysis

- Controller depends on Service
- Service depends on Repository, Factories, and Notification producer
- Repository depends on TypeORM DataSource and Subscription entity
- Factories select platform-specific implementations
- Scheduler depends on Repository and Notification producer

```mermaid
graph LR
Ctrl["Controller"] --> Svc["Service"]
Svc --> Repo["Repository"]
Svc --> IAPF["InAppPurchaseFactory"]
Svc --> WHF["WebhookFactory"]
Repo --> DS["DataSource"]
DS --> Ent["Subscription Entity"]
IAPF --> AAP["AppleInAppPurchase"]
IAPF --> GAP["GoogleInAppPurchase"]
WHF --> GWS["GoogleWebhookService"]
Svc --> Notif["NotificationProducer"]
Sch["Scheduler"] --> Repo
Sch --> Notif
```

**Diagram sources**

- [controller.ts:1-69](../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [factory.ts:1-18](../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [factory.ts:1-16](../../../src/modules/subscription/webhooks/factory.ts#L1-L16)
- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)

**Section sources**

- [controller.ts:1-69](../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)

## Performance Considerations

- Indexing
  - originalTransactionId is indexed to accelerate deduplication and lookup
- Query Patterns
  - Repository uses query builder for efficient status/time filtering
  - Scheduler leverages batch updates to minimize round trips
- Transactions
  - Service wraps purchase logic in a transaction to maintain consistency
- External Calls
  - Provider verifications and webhooks are asynchronous and logged; consider timeouts and retries where appropriate
- Notifications
  - Batched notification sending to reduce overhead

**Section sources**

- [model.ts:24](../../../src/modules/subscription/model.ts#L24)
- [repo.ts:50-59](../../../src/modules/subscription/repo.ts#L50-L59)
- [service.ts:190-207](../../../src/modules/subscription/service.ts#L190-L207)
- [subscription.scheduler.ts:34-44](../../../src/schedulers/subscription.scheduler.ts#L34-L44)

## Troubleshooting Guide

Common issues and resolutions:

- Duplicate Google Play purchase
  - Symptom: Error indicating purchase already linked to another account
  - Cause: Same purchaseToken reused across accounts
  - Resolution: Ensure single-account binding per Google Play account
- Active subscription exists in current period
  - Symptom: Error when attempting to purchase while active in the same billing period
  - Cause: Overlapping billing cycles
  - Resolution: Wait until the current period ends or renew appropriately
- Subscription not found or already cancelled
  - Symptom: Errors during cancellation
  - Cause: Missing record or already cancelled state
  - Resolution: Verify subscriptionId and status before cancellation
- Apple cancellation
  - Symptom: Programmatic cancellation not supported
  - Cause: Apple requires user-initiated cancellation
  - Resolution: Instruct users to cancel in iPhone Settings; rely on webhooks for state updates
- Google webhook handling
  - Symptom: Missed or inconsistent state updates
  - Cause: Missing orderId or invalid subscription data
  - Resolution: Re-fetch latest state from Google API and validate payload

**Section sources**

- [message.ts:16-41](../../../src/modules/subscription/message.ts#L16-L41)
- [service.ts:146-170](../../../src/modules/subscription/service.ts#L146-L170)
- [apple-in-app-purchase.ts:41-44](../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L41-L44)
- [google-webhook.ts:67-74](../../../src/modules/subscription/webhooks/google-webhook.ts#L67-L74)

## Conclusion

The subscription system is designed around a robust entity model, strict validation via DTOs, and a factory-driven integration layer for platform-specific providers. The repository encapsulates persistence and query logic, while the service coordinates business rules, notifications, and lifecycle management. A scheduler ensures timely expiration and renewal reminders. Together, these components provide a scalable and maintainable foundation for managing subscriptions across Apple and Google platforms.

## Appendices

### Database Schema Notes

- The Subscription entity references a User via user_id with cascade delete, ensuring referential integrity.
- Index on originalTransactionId supports high-cardinality lookups for deduplication.
- Timestamps for billing cycles and trial periods enable precise lifecycle tracking.
- Environment and metadata fields support provider-specific nuances and future extensibility.

**Section sources**

- [model.ts:10-12](../../../src/modules/subscription/model.ts#L10-L12)
- [model.ts:24](../../../src/modules/subscription/model.ts#L24)

### Data Retention and Archiving Policies

- Expiration policy: Subscriptions transition to EXPIRED when trial or billing period ends without renewal.
- Grace period handling: During payment failures, status may remain ACTIVE until grace period ends.
- Archival recommendation: Consider moving expired records older than X months to archival storage for cost optimization while retaining keys for audit and compliance.

[No sources needed since this section provides general guidance]
