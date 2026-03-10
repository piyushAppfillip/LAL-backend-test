# Subscription Management

<cite>
**Referenced Files in This Document**
- [controller.ts](file://src/modules/subscription/controller.ts)
- [service.ts](file://src/modules/subscription/service.ts)
- [repo.ts](file://src/modules/subscription/repo.ts)
- [model.ts](file://src/modules/subscription/model.ts)
- [route.ts](file://src/modules/subscription/route.ts)
- [dto.ts](file://src/modules/subscription/dto.ts)
- [enums.ts](file://src/modules/subscription/enums.ts)
- [in-app-purchase/index.ts](file://src/modules/subscription/in-app-purchase/index.ts)
- [in-app-purchase/apple-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts)
- [in-app-purchase/google-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/google-in-app-purchase.ts)
- [in-app-purchase/factory.ts](file://src/modules/subscription/in-app-purchase/factory.ts)
- [webhooks/index.ts](file://src/modules/subscription/webhooks/index.ts)
- [webhooks/google-webhook.ts](file://src/modules/subscription/webhooks/google-webhook.ts)
- [webhooks/factory.ts](file://src/modules/subscription/webhooks/factory.ts)
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts)
- [openapi.yaml](file://openapi.yaml)
- [app.ts](file://src/app.ts)
- [server.ts](file://src/server.ts)
- [env.config.ts](file://src/config/env.config.ts)
</cite>

## Update Summary
**Changes Made**
- Added comprehensive documentation for new Google Webhook support with Google Play Developer API integration
- Updated architecture overview to include Google webhook processing alongside RevenueCat events
- Enhanced subscription lifecycle management with expanded Google subscription state handling
- Added new section covering Google webhook factory pattern and notification processing
- Updated in-app purchase validators section to reflect factory pattern approach
- Expanded automated subscription lifecycle management with enhanced trial modal tracking
- Updated dependency analysis to include Google Play Developer API integration
- Added new API endpoint documentation for Google webhook processing

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Google Webhook Integration](#google-webhook-integration)
7. [Factory Pattern Implementation](#factory-pattern-implementation)
8. [Enhanced Trial Modal Tracking](#enhanced-trial-modal-tracking)
9. [Subscription Scheduler Implementation](#subscription-scheduler-implementation)
10. [Automated Subscription Lifecycle Management](#automated-subscription-lifecycle-management)
11. [Dependency Analysis](#dependency-analysis)
12. [Performance Considerations](#performance-considerations)
13. [Troubleshooting Guide](#troubleshooting-guide)
14. [Conclusion](#conclusion)
15. [Appendices](#appendices)

## Introduction
This document describes the Subscription Management module for the Look-A-Like Match platform. It covers the subscription service implementation, payment processing workflows, subscription validation mechanisms for Apple and Google platforms, subscription status tracking, renewal automation, repository patterns, database integration, lifecycle management, API specifications, and operational examples. The system now includes comprehensive Google Play Developer API integration with webhook processing, factory pattern implementations for both in-app purchase validators and webhook handlers, enhanced trial modal tracking capabilities, and an automated subscription scheduler that performs cron-based expiration checks for free trials, active subscriptions, and cancelled subscriptions.

## Project Structure
The subscription module follows a layered architecture with enhanced automated lifecycle management and comprehensive platform support:
- Routes: Expose purchase, cancel, trial modal tracking, and Google webhook endpoints.
- Controller: Handles purchase requests, cancellation requests, trial modal updates, and Google webhook processing.
- Service: Orchestrates purchase validation, cancellation workflows, and Google webhook handling with factory pattern.
- Repository: Provides persistence operations via TypeORM with enhanced query capabilities.
- Model: Defines the subscription entity with comprehensive fields for platform-specific data.
- Validators: Platform-specific payment verification implementations with factory pattern.
- Webhooks: Google Play Developer API integration with comprehensive notification handling.
- Scheduler: Automated subscription lifecycle management via cron-based scheduling.
- DTOs and Enums: Define request validation and enumerated states.

```mermaid
graph TB
subgraph "Subscription Module"
R["Routes '/purchase', '/cancel', '/', '/webhooks/google'"]
C["Controller 'purchase', 'cancel', 'updateIsFreeTrialModalShown', 'listenGoogleWebhookEvents'"]
S["Service 'purchase', 'cancel', 'updateIsTrialModalShownByUserId', 'listenGoogleWebhookEvents'"]
Repo["Repository 'save', 'findByOriginalTransactionId', 'findBySubscriptionIdAndUserId', 'updateIsTrialModalShownByUserId'"]
M["Model 'Subscription'"]
V_F["Factory 'InAppPurchaseFactory'"]
V_A["Validator 'AppleInAppPurchase'"]
V_G["Validator 'GoogleInAppPurchase'"]
W_F["Factory 'SubscriptionWebhookFactory'"]
W_G["Handler 'GoogleWebhookService'"]
Sch["Scheduler 'SubscriptionScheduler'"]
end
R --> C --> S --> Repo --> M
S --> Repo
V_F --> V_A
V_F --> V_G
W_F --> W_G
Sch --> Repo
```

**Diagram sources**
- [route.ts](file://src/modules/subscription/route.ts#L1-L19)
- [controller.ts](file://src/modules/subscription/controller.ts#L1-L64)
- [service.ts](file://src/modules/subscription/service.ts#L1-L177)
- [repo.ts](file://src/modules/subscription/repo.ts#L1-L48)
- [model.ts](file://src/modules/subscription/model.ts#L1-L63)
- [in-app-purchase/factory.ts](file://src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [in-app-purchase/apple-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [in-app-purchase/google-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [webhooks/factory.ts](file://src/modules/subscription/webhooks/factory.ts#L1-L16)
- [webhooks/google-webhook.ts](file://src/modules/subscription/webhooks/google-webhook.ts#L1-L160)
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L1-L162)

**Section sources**
- [route.ts](file://src/modules/subscription/route.ts#L1-L19)
- [controller.ts](file://src/modules/subscription/controller.ts#L1-L64)
- [service.ts](file://src/modules/subscription/service.ts#L1-L177)
- [repo.ts](file://src/modules/subscription/repo.ts#L1-L48)
- [model.ts](file://src/modules/subscription/model.ts#L1-L63)
- [enums.ts](file://src/modules/subscription/enums.ts#L1-L17)
- [dto.ts](file://src/modules/subscription/dto.ts#L1-L36)
- [in-app-purchase/index.ts](file://src/modules/subscription/in-app-purchase/index.ts#L1-L21)
- [in-app-purchase/factory.ts](file://src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [in-app-purchase/apple-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [in-app-purchase/google-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [webhooks/index.ts](file://src/modules/subscription/webhooks/index.ts#L1-L4)
- [webhooks/factory.ts](file://src/modules/subscription/webhooks/factory.ts#L1-L16)
- [webhooks/google-webhook.ts](file://src/modules/subscription/webhooks/google-webhook.ts#L1-L160)
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L1-L162)

## Core Components
- SubscriptionController: Handles purchase requests, cancellation requests, trial modal updates, and Google webhook processing.
- SubscriptionService: Orchestrates purchase validation, cancellation workflows, and Google webhook handling with factory pattern integration.
- SubscriptionRepository: Enhanced persistence operations with transaction support, lookup by original transaction ID, subscription/user pair, and trial modal tracking updates.
- Subscription Model: Comprehensive subscription entity with fields for product ID, platform, status, billing cycles, trial flags, environment, metadata, and enhanced trial modal tracking.
- Validators: Platform-specific verification implementations for Apple and Google IAP with factory pattern resolution.
- Webhooks: Google Play Developer API integration with comprehensive notification handling for subscription lifecycle events.
- Factory Pattern: Centralized factory implementations for both in-app purchase validators and webhook handlers.
- SubscriptionScheduler: Automated subscription lifecycle management via cron-based scheduling with enhanced notification capabilities.
- DTOs and Enums: Enforce request validation and define status/platform/environment enumerations.

Key responsibilities:
- Purchase validation and subscription creation/update
- Cancellation workflows with platform-specific handling
- Trial modal tracking and user preference management
- Google webhook processing and subscription state synchronization
- Subscription lifecycle transitions and status updates
- Persistence and retrieval with transaction support
- Payment provider verification (Apple/Google)
- Status tracking and renewal automation
- Automated expiration management with notification system
- Cron-based subscription monitoring and upgrade notifications

**Section sources**
- [controller.ts](file://src/modules/subscription/controller.ts#L1-L64)
- [service.ts](file://src/modules/subscription/service.ts#L1-L177)
- [repo.ts](file://src/modules/subscription/repo.ts#L1-L48)
- [model.ts](file://src/modules/subscription/model.ts#L1-L63)
- [dto.ts](file://src/modules/subscription/dto.ts#L1-L36)
- [enums.ts](file://src/modules/subscription/enums.ts#L1-L17)
- [in-app-purchase/index.ts](file://src/modules/subscription/in-app-purchase/index.ts#L1-L21)
- [in-app-purchase/factory.ts](file://src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [in-app-purchase/apple-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [in-app-purchase/google-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [webhooks/index.ts](file://src/modules/subscription/webhooks/index.ts#L1-L4)
- [webhooks/factory.ts](file://src/modules/subscription/webhooks/factory.ts#L1-L16)
- [webhooks/google-webhook.ts](file://src/modules/subscription/webhooks/google-webhook.ts#L1-L160)
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L1-L162)

## Architecture Overview
The subscription system integrates with external payment providers via multiple channels including RevenueCat webhooks, Google Play Developer API webhooks, and direct in-app purchase validation. The system supports dual validation approaches: webhook-driven updates and direct purchase verification. Google Play subscriptions utilize comprehensive notification types covering renewals, cancellations, grace periods, payment failures, and expiration states. Apple subscriptions rely on RevenueCat webhooks for status updates. The automated scheduler performs daily expiration checks and sends upgrade notifications for subscriptions expiring within 10 days.

```mermaid
sequenceDiagram
participant RC as "RevenueCat"
participant GP as "Google Play"
participant API as "SubscriptionController"
participant SVC as "SubscriptionService"
participant SCH as "SubscriptionScheduler"
participant REP as "SubscriptionRepository"
participant DB as "Database"
RC->>API : "POST /webhooks/revenuecat"
GP->>API : "POST /webhooks/google"
API->>SVC : "listenGoogleWebhookEvents(payload)"
SVC->>REP : "findByOriginalTransactionId"
REP-->>SVC : "Subscription"
SVC->>REP : "save(...) for purchase/renewal"
SVC->>REP : "update fields for cancellation/expiry"
REP->>DB : "Persist changes"
API-->>RC : "200 Webhook received"
API-->>GP : "200 OK"
SCH->>REP : "checkExpiredSubscriptions()"
REP-->>SCH : "Updated subscriptions"
SCH->>DB : "Batch updates for expired subscriptions"
SCH->>SVC : "notifyUpgradeToPremium()"
SVC->>DB : "Send upgrade notifications"
```

**Diagram sources**
- [route.ts](file://src/modules/subscription/route.ts#L1-L19)
- [controller.ts](file://src/modules/subscription/controller.ts#L1-L64)
- [service.ts](file://src/modules/subscription/service.ts#L1-L177)
- [repo.ts](file://src/modules/subscription/repo.ts#L1-L48)
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L1-L162)

## Detailed Component Analysis

### Subscription Entity and Lifecycle
The Subscription entity captures comprehensive product identifiers, platform, status, billing cycles, trial flags, environment, metadata, and enhanced trial modal tracking. It maintains a many-to-one relationship with the User entity and includes fields for both Apple and Google platform-specific data.

```mermaid
classDiagram
class Subscription {
+string id
+User user
+string productId
+Platform platform
+SubscriptionStatus status
+string originalTransactionId
+string? latestReceipt
+string? purchaseToken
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
class User {
+string id
+string email
+string fullName
}
Subscription --> User : "many-to-one"
```

Lifecycle transitions handled by the service and scheduler with enhanced Google Play integration:
- INITIAL_PURCHASE: Creates a new subscription with ACTIVE status and comprehensive billing/trial fields.
- GOOGLE_RENEWED/RECOVERED/RESTARTED: Updates ACTIVE status with new billing cycle dates and auto-renew status.
- GOOGLE_CANCELED: Marks as CANCELLED with auto-renew disabled and cancelled timestamp.
- GOOGLE_GRACE_PERIOD: Maintains ACTIVE status during grace period with payment failure notice.
- GOOGLE_ON_HOLD: Sets EXPIRED status with auto-renew disabled and immediate expiry.
- GOOGLE_EXPIRED: Sets EXPIRED status for fully expired subscriptions.
- GOOGLE_REVOKED: Sets EXPIRED status with auto-renew disabled and immediate expiry.
- GOOGLE_PAUSED: Sets CANCELLED status with auto-renew disabled and immediate expiry.
- APPLE_WEBHOOK_UPDATES: Standard RevenueCat webhook processing for Apple subscriptions.
- TRIAL_EXPIRATION: Automatically expires free trials via scheduler with modal tracking.

**Diagram sources**
- [model.ts](file://src/modules/subscription/model.ts#L1-L63)
- [enums.ts](file://src/modules/subscription/enums.ts#L1-L17)

**Section sources**
- [model.ts](file://src/modules/subscription/model.ts#L1-L63)
- [service.ts](file://src/modules/subscription/service.ts#L1-L177)
- [enums.ts](file://src/modules/subscription/enums.ts#L1-L17)

### Webhook Endpoints and Controller
The system now supports multiple webhook endpoints including Google Play Developer API webhooks alongside the existing RevenueCat endpoint. The controller handles purchase requests, cancellation requests, trial modal updates, and Google webhook processing.

```mermaid
sequenceDiagram
participant Client as "External Client"
participant Ctrl as "SubscriptionController"
participant Svc as "SubscriptionService"
Client->>Ctrl : "POST /webhooks/google"
Ctrl->>Svc : "listenGoogleWebhookEvents(payload)"
Svc-->>Ctrl : "void"
Ctrl-->>Client : "200 OK"
Client->>Ctrl : "PATCH / (update trial modal)"
Ctrl->>Svc : "updateIsTrialModalShownByUserId(userId, data)"
Svc-->>Ctrl : "void"
Ctrl-->>Client : "200 OK { message : 'isFreeTrialModalShown value updated' }"
```

**Diagram sources**
- [route.ts](file://src/modules/subscription/route.ts#L1-L19)
- [controller.ts](file://src/modules/subscription/controller.ts#L1-L64)
- [service.ts](file://src/modules/subscription/service.ts#L1-L177)

**Section sources**
- [route.ts](file://src/modules/subscription/route.ts#L1-L19)
- [controller.ts](file://src/modules/subscription/controller.ts#L1-L64)

### Subscription Service Logic
The service orchestrates purchase validation, cancellation workflows, and Google webhook handling using factory pattern implementations. It manages transaction boundaries and coordinates with multiple validation providers.

```mermaid
flowchart TD
Start(["Request Received"]) --> Validate["Validate DTO input"]
Validate --> Purchase{"Purchase?"}
Purchase --> |Yes| Factory["InAppPurchaseFactory.get(platform)"]
Purchase --> |No| Cancel{"Cancel?"}
Purchase --> |No| Trial{"Update Trial Modal?"}
Purchase --> |No| GoogleWebhook{"Google Webhook?"}
Factory --> Verify["verifySubscription()"]
Verify --> Existing{"Existing subscription?"}
Existing --> |Yes| ActiveCheck["Check active period"]
ActiveCheck --> |Active| Error["Throw error: already active"]
ActiveCheck --> |Inactive| Renew["Renew existing subscription"]
Existing --> |No| Create["Create new subscription"]
Create --> Save["Save to repository"]
Renew --> Save
Save --> End(["Success"])
Cancel --> FactoryCancel["InAppPurchaseFactory.get(subscription.platform)"]
FactoryCancel --> CancelMethod["cancel() if Android"]
CancelMethod --> Update["Update subscription status to CANCELLED"]
Update --> SaveCancel["Save to repository"]
Trial --> UpdateTrial["updateIsTrialModalShownByUserId()"]
UpdateTrial --> End
GoogleWebhook --> WebhookFactory["SubscriptionWebhookFactory.get(Platform.ANDROID)"]
WebhookFactory --> Handle["handle(googlePayload)"]
Handle --> End
```

**Diagram sources**
- [service.ts](file://src/modules/subscription/service.ts#L1-L177)
- [repo.ts](file://src/modules/subscription/repo.ts#L1-L48)
- [in-app-purchase/factory.ts](file://src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [webhooks/factory.ts](file://src/modules/subscription/webhooks/factory.ts#L1-L16)

**Section sources**
- [service.ts](file://src/modules/subscription/service.ts#L1-L177)
- [repo.ts](file://src/modules/subscription/repo.ts#L1-L48)

### Repository Pattern
The repository encapsulates enhanced persistence operations with transaction support:
- save: Creates and persists a subscription with optional EntityManager support.
- findByOriginalTransactionId: Retrieves a subscription by its original transaction ID with partial matching support.
- findBySubscriptionIdAndUserId: Retrieves a subscription by ID and user ID.
- updateIsTrialModalShownByUserId: Updates trial modal display tracking for user.

```mermaid
classDiagram
class SubscriptionRepository {
-Repository~Subscription~ repository
+constructor()
+save(data, manager?) Subscription
+findByOriginalTransactionId(id, manager?) Subscription
+findBySubscriptionIdAndUserId(id, userId) Subscription
+updateIsTrialModalShownByUserId(userId, data) void
}
```

**Diagram sources**
- [repo.ts](file://src/modules/subscription/repo.ts#L1-L48)

**Section sources**
- [repo.ts](file://src/modules/subscription/repo.ts#L1-L48)

### In-App Purchase Validators
Platform-specific validators implement a shared interface to verify purchases and manage cancellations using a centralized factory pattern.

```mermaid
classDiagram
class InAppPurchase {
<<interface>>
+verifySubscription(input) VerifySubscription
+cancel(productId, purchaseToken) Promise~void~
}
class AppleInAppPurchase {
+verifySubscription({receipt}) VerifySubscription
+cancel() throws Error
-url string
}
class GoogleInAppPurchase {
+verifySubscription({purchaseToken, productId}) VerifySubscription
+cancel(productId, purchaseToken) Promise~void~
}
class InAppPurchaseFactory {
+get(platform) InAppPurchase
}
InAppPurchase <|.. AppleInAppPurchase
InAppPurchase <|.. GoogleInAppPurchase
InAppPurchaseFactory --> AppleInAppPurchase : "returns for IOS"
InAppPurchaseFactory --> GoogleInAppPurchase : "returns for ANDROID"
```

- AppleInAppPurchase:
  - Verifies receipts against Apple endpoints with sandbox/prod URL switching.
  - Handles retry logic for sandbox/prod mismatch detection.
  - Throws if validation fails or no purchase info exists.
  - Cancellation is not supported programmatically; instructs users to cancel via device settings.

- GoogleInAppPurchase:
  - Uses Google Play Developer API to fetch subscription details.
  - Validates expiry time and payment state with comprehensive error handling.
  - Supports programmatic cancellation via Google APIs with error logging.
  - Handles service account authentication and API key management.

**Diagram sources**
- [in-app-purchase/index.ts](file://src/modules/subscription/in-app-purchase/index.ts#L1-L21)
- [in-app-purchase/apple-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [in-app-purchase/google-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [in-app-purchase/factory.ts](file://src/modules/subscription/in-app-purchase/factory.ts#L1-L18)

**Section sources**
- [in-app-purchase/index.ts](file://src/modules/subscription/in-app-purchase/index.ts#L1-L21)
- [in-app-purchase/apple-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [in-app-purchase/google-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [in-app-purchase/factory.ts](file://src/modules/subscription/in-app-purchase/factory.ts#L1-L18)

### Payment Verification Workflows
- Apple:
  - Send base64 receipt data to Apple endpoints with timeout handling.
  - Retry on specific status (21007) indicating sandbox/prod mismatch.
  - Extract latest receipt info and map to verification result with comprehensive field mapping.

- Google:
  - Use purchase token and product ID to query Google Play Developer API.
  - Validate expiry time and payment state with error handling.
  - Optionally cancel subscription via Google APIs with graceful error recovery.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Factory as "InAppPurchaseFactory"
participant Validator as "Platform Validator"
participant Provider as "Provider API"
Client->>Factory : "get(platform)"
Factory-->>Client : "Validator instance"
Client->>Validator : "verifySubscription(...)"
alt Apple
Validator->>Provider : "POST verifyReceipt"
Provider-->>Validator : "Receipt info"
Validator->>Validator : "Retry on status 21007"
else Google
Validator->>Provider : "GET purchases.subscriptions.get"
Provider-->>Validator : "Subscription details"
end
Validator-->>Client : "VerifySubscription result"
```

**Diagram sources**
- [in-app-purchase/factory.ts](file://src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [in-app-purchase/apple-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [in-app-purchase/google-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)

**Section sources**
- [in-app-purchase/apple-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [in-app-purchase/google-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)

### Subscription Validation Mechanisms
- DTO validation ensures platform, productId, and platform-specific tokens/receipts are present when required.
- Enumerations enforce valid status, platform, and environment values.
- Repository lookups ensure updates occur only for existing subscriptions with transaction support.
- Enhanced validation includes duplicate purchase detection and active period conflict checking.

**Section sources**
- [dto.ts](file://src/modules/subscription/dto.ts#L1-L36)
- [enums.ts](file://src/modules/subscription/enums.ts#L1-L17)
- [repo.ts](file://src/modules/subscription/repo.ts#L1-L48)

### Subscription Status Tracking and Renewal Automation
- Status transitions are explicit and persisted per event with comprehensive Google Play state mapping.
- Renewal updates billing cycle start/end timestamps and auto-renew status for Google subscriptions.
- Auto-renew flag is disabled on cancellation for both platforms.
- Expiration sets status to expired without altering billing cycle end.
- Automated scheduler handles expiration for free trials, active subscriptions, and cancelled subscriptions.
- Enhanced notification system sends upgrade reminders for subscriptions expiring within 10 days.

**Section sources**
- [service.ts](file://src/modules/subscription/service.ts#L1-L177)
- [model.ts](file://src/modules/subscription/model.ts#L1-L63)
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L1-L162)

### API Specifications
- Purchase endpoint:
  - Method: POST
  - Path: /purchase
  - Body: PurchaseDto with platform, productId, and platform-specific tokens/receipts
  - Response: 200 with subscription data

- Cancel endpoint:
  - Method: POST
  - Path: /cancel
  - Body: CancelSubscriptionDto with subscriptionId
  - Response: 200 with subscription data

- Trial modal tracking endpoint:
  - Method: PATCH
  - Path: /
  - Body: UpdateIsFreeTrialModalShownDto with boolean flag
  - Response: 200 with success message

- Google webhook endpoint:
  - Method: POST
  - Path: /webhooks/google
  - Body: Google Play Developer API webhook payload
  - Response: 200 OK

**Section sources**
- [route.ts](file://src/modules/subscription/route.ts#L1-L19)
- [dto.ts](file://src/modules/subscription/dto.ts#L1-L36)
- [openapi.yaml](file://openapi.yaml#L1-L747)

### Subscription Modification Workflows
- Purchase verification:
  - Use platform-specific validator to verify receipt/token via factory pattern.
  - On success, persist subscription with ACTIVE status and comprehensive billing/trial fields.
  - Handle duplicate purchase detection and active period conflict resolution.
- Cancellation:
  - For Google, attempt programmatic cancellation via provider API; log failures and continue local update.
  - For Apple, instruct client that cancellation must be performed via device settings.
- Google Webhook Processing:
  - Handle comprehensive Google Play notification types including renewals, cancellations, grace periods, and expirations.
  - Update subscription status, billing cycles, and auto-renew status based on notification type.
- Automated Expiration:
  - Free trials expire automatically when trial_ends_at passes.
  - Active subscriptions expire when current_period_end passes and auto_renew_status is false.
  - Cancelled subscriptions expire when current_period_end passes.
- Trial Modal Tracking:
  - Update user preference for trial modal display with persistent storage.

**Section sources**
- [in-app-purchase/apple-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [in-app-purchase/google-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [webhooks/google-webhook.ts](file://src/modules/subscription/webhooks/google-webhook.ts#L1-L160)
- [service.ts](file://src/modules/subscription/service.ts#L1-L177)
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L1-L162)

### Examples of Subscription Management Operations
- Initial Purchase:
  - Purchase endpoint validates input and uses factory pattern to select appropriate validator.
  - RevenueCat webhook triggers creation of a new subscription with ACTIVE status and comprehensive fields.
  - Google webhook triggers creation/update based on subscription state.
- Renewal:
  - RevenueCat webhook updates ACTIVE status and billing cycle dates.
  - Google webhook updates ACTIVE status with new billing cycle dates and auto-renew status.
- Cancellation:
  - RevenueCat webhook sets CANCELLED status, disables auto-renew, and records cancellation timestamp.
  - Google webhook sets CANCELLED status with auto-renew disabled.
- Expiration:
  - RevenueCat webhook sets EXPIRED status.
  - Google webhook sets EXPIRED status for various expiration scenarios.
- Automated Expiration:
  - Scheduler updates FREE TRIAL status to EXPIRED when trial_ends_at passes.
  - Scheduler updates ACTIVE status to EXPIRED when current_period_end passes and auto_renew_status is false.
  - Scheduler updates CANCELLED status to EXPIRED when current_period_end passes.
- Trial Modal Tracking:
  - User preference updates are stored and can influence future trial offers.

These operations rely on the presence of a subscription record linked to the original transaction ID and utilize the factory pattern for platform-specific implementations.

**Section sources**
- [service.ts](file://src/modules/subscription/service.ts#L1-L177)
- [repo.ts](file://src/modules/subscription/repo.ts#L1-L48)
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L1-L162)

## Google Webhook Integration

### Google Play Developer API Integration
The system now includes comprehensive Google Play Developer API integration for real-time subscription state updates. The GoogleWebhookService handles Pub/Sub message decoding, state validation, and subscription synchronization.

```mermaid
classDiagram
class GoogleWebhookService {
+handle(body) Promise~void~
-private fetchLatestSubscription(subscriptionId, purchaseToken) Promise~any~
}
class GoogleNotificationType {
<<enumeration>>
SUBSCRIPTION_RECOVERED
SUBSCRIPTION_RENEWED
SUBSCRIPTION_CANCELED
SUBSCRIPTION_PURCHASED
SUBSCRIPTION_ON_HOLD
SUBSCRIPTION_IN_GRACE_PERIOD
SUBSCRIPTION_RESTARTED
SUBSCRIPTION_PRICE_CHANGE
SUBSCRIPTION_DEFERRED
SUBSCRIPTION_PAUSED
SUBSCRIPTION_PAUSE_SCHEDULE_CHANGED
SUBSCRIPTION_REVOKED
SUBSCRIPTION_EXPIRED
}
GoogleWebhookService --> GoogleNotificationType : "processes"
```

**Diagram sources**
- [webhooks/google-webhook.ts](file://src/modules/subscription/webhooks/google-webhook.ts#L1-L160)

### Webhook Processing Workflow
The Google webhook processor handles base64-encoded Pub/Sub messages, validates subscription state, and updates local records based on notification types:

```mermaid
sequenceDiagram
participant GCP as "Google Cloud Pub/Sub"
participant Handler as "GoogleWebhookService"
participant API as "Google Play Developer API"
participant Repo as "SubscriptionRepository"
GCP->>Handler : "Base64 encoded message"
Handler->>Handler : "Decode and parse payload"
Handler->>API : "Fetch latest subscription state"
API-->>Handler : "Current subscription data"
Handler->>Repo : "Find by originalTransactionId"
Repo-->>Handler : "Subscription record"
Handler->>Handler : "Switch on notificationType"
Handler->>Repo : "Update subscription fields"
Handler-->>GCP : "200 OK"
```

**Diagram sources**
- [webhooks/google-webhook.ts](file://src/modules/subscription/webhooks/google-webhook.ts#L37-L142)

### Notification Type Handling
The system comprehensively handles all Google Play subscription notification types:

- **SUBSCRIPTION_RENEWED/RECOVERED/RESTARTED**: Set ACTIVE status, enable auto-renew, clear cancelledAt, update billing cycles
- **SUBSCRIPTION_CANCELED**: Set CANCELLED status, disable auto-renew, record cancelledAt timestamp
- **SUBSCRIPTION_PURCHASED**: Initial purchase handling with ACTIVE status
- **SUBSCRIPTION_IN_GRACE_PERIOD**: Maintain ACTIVE status during grace period
- **SUBSCRIPTION_ON_HOLD**: Set EXPIRED status with immediate expiry
- **SUBSCRIPTION_EXPIRED**: Set EXPIRED status for fully expired subscriptions
- **SUBSCRIPTION_REVOKED**: Set EXPIRED status with auto-renew disabled and immediate expiry
- **SUBSCRIPTION_PAUSED**: Set CANCELLED status with immediate expiry

**Section sources**
- [webhooks/google-webhook.ts](file://src/modules/subscription/webhooks/google-webhook.ts#L1-L160)
- [webhooks/factory.ts](file://src/modules/subscription/webhooks/factory.ts#L1-L16)

## Factory Pattern Implementation

### In-App Purchase Factory Pattern
The InAppPurchaseFactory provides centralized platform-specific validator resolution with enhanced error handling and extensibility.

```mermaid
classDiagram
class InAppPurchaseFactory {
+static get(platform) InAppPurchase
}
class InAppPurchase {
<<interface>>
+verifySubscription(input) VerifySubscription
+cancel(productId, purchaseToken) Promise~void~
}
class AppleInAppPurchase {
+verifySubscription({receipt}) VerifySubscription
+cancel() throws Error
}
class GoogleInAppPurchase {
+verifySubscription({purchaseToken, productId}) VerifySubscription
+cancel(productId, purchaseToken) Promise~void~
}
InAppPurchaseFactory --> AppleInAppPurchase : "returns for IOS"
InAppPurchaseFactory --> GoogleInAppPurchase : "returns for ANDROID"
```

**Diagram sources**
- [in-app-purchase/factory.ts](file://src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [in-app-purchase/apple-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [in-app-purchase/google-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)

### Webhook Factory Pattern
The SubscriptionWebhookFactory provides centralized Google webhook handler resolution with platform-specific implementation.

```mermaid
classDiagram
class SubscriptionWebhookFactory {
+static get(platform) SubscriptionWebhook
}
class SubscriptionWebhook {
<<interface>>
+handle(body) Promise~void~
}
class GoogleWebhookService {
+handle(body) Promise~void~
}
SubscriptionWebhookFactory --> GoogleWebhookService : "returns for ANDROID"
```

**Diagram sources**
- [webhooks/factory.ts](file://src/modules/subscription/webhooks/factory.ts#L1-L16)
- [webhooks/google-webhook.ts](file://src/modules/subscription/webhooks/google-webhook.ts#L1-L160)

### Factory Benefits
- **Centralized Resolution**: Single entry point for platform-specific implementations
- **Extensibility**: Easy addition of new platforms or validators
- **Error Handling**: Consistent error handling for unsupported platforms
- **Testability**: Simplified mocking and testing of platform-specific implementations
- **Maintainability**: Reduced code duplication and centralized configuration

**Section sources**
- [in-app-purchase/factory.ts](file://src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [webhooks/factory.ts](file://src/modules/subscription/webhooks/factory.ts#L1-L16)

## Enhanced Trial Modal Tracking

### Trial Modal Management
The system now includes comprehensive trial modal tracking capabilities allowing users to control whether they see trial offer modals. This feature enhances user experience by respecting user preferences.

```mermaid
flowchart TD
User["User Interaction"] --> Modal["Trial Offer Modal"]
Modal --> Show{"Show Modal?"}
Show --> |Yes| Track["Update isTrialModalShown = true"]
Show --> |No| TrackNo["Update isTrialModalShown = false"]
Track --> Persist["Persist to database"]
TrackNo --> Persist
Persist --> Analytics["Analytics Tracking"]
```

**Diagram sources**
- [model.ts](file://src/modules/subscription/model.ts#L51-L52)
- [repo.ts](file://src/modules/subscription/repo.ts#L39-L44)

### Trial Modal Features
- **User Preference Storage**: Tracks whether user has seen trial modal
- **Conditional Display Logic**: Prevents repeated modal displays based on user preference
- **Analytics Integration**: Enables tracking of modal effectiveness
- **Privacy Compliance**: Respects user choice to opt-out of trial offers
- **Database Persistence**: Stores preference with user profile

**Section sources**
- [model.ts](file://src/modules/subscription/model.ts#L51-L52)
- [repo.ts](file://src/modules/subscription/repo.ts#L39-L44)
- [service.ts](file://src/modules/subscription/service.ts#L142-L144)

## Subscription Scheduler Implementation

### Scheduler Architecture
The Subscription Scheduler implements automated subscription lifecycle management through cron-based scheduling with enhanced notification capabilities. It runs daily at midnight UTC and performs expiration checks across three subscription categories while sending upgrade notifications.

```mermaid
classDiagram
class SubscriptionScheduler {
-Static ScheduledTask task
+static start() void
+static stop() void
-private static checkExpiredSubscriptions() Promise~void~
-private static expireTrials(repo, now) Promise~void~
-private static expireActiveSubscriptions(repo, now) Promise~void~
-private static expireCancelledSubscriptions(repo, now) Promise~void~
-private static notifyUpgradeToPremium() Promise~void~
}
class Cron {
+schedule(cronExpression, callback) ScheduledTask
}
SubscriptionScheduler --> Cron : "uses"
```

**Diagram sources**
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L1-L162)

### Enhanced Notification System
The scheduler now includes an upgrade notification system that sends proactive notifications to users whose subscriptions are expiring within 10 days.

```mermaid
sequenceDiagram
participant SCH as "SubscriptionScheduler"
participant DB as "Database"
participant NOTIF as "NotificationProducer"
SCH->>DB : "find subscriptions expiring in 10 days"
DB-->>SCH : "List of expiring subscriptions"
SCH->>NOTIF : "Produce upgrade notifications"
loop For each subscription
NOTIF->>DB : "Send MESSAGE notification"
DB-->>NOTIF : "Notification queued"
end
SCH->>SCH : "Log completion metrics"
```

**Diagram sources**
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L112-L160)

### Scheduler Configuration
- **Schedule**: Runs every 24 hours at midnight UTC (cron expression: `0 0 * * *`)
- **Initialization**: Starts automatically when the application boots
- **Shutdown**: Can be stopped gracefully during application shutdown
- **Logging**: Comprehensive logging for scheduler operations and results
- **Notifications**: Proactive upgrade notifications for expiring subscriptions

**Section sources**
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L1-L162)

### Expiration Logic Categories

#### Free Trial Expiration
The scheduler identifies subscriptions where:
- `is_trial = true` (currently in trial period)
- `trial_ends_at <= now` (trial period has ended)
- `status = 'active'` (subscription is still active)

These subscriptions are updated to:
- `status = 'expired'` (mark as expired)
- `is_trial = false` (clear trial flag)

#### Active Subscription Expiration
The scheduler identifies subscriptions where:
- `current_period_end <= now` (billing period has ended)
- `status = 'active'` (subscription is active)
- `is_trial = false` (not a trial)
- `auto_renew_status = false` (not auto-renewing)

These subscriptions are updated to:
- `status = 'expired'` (mark as expired)

#### Cancelled Subscription Expiration
The scheduler identifies subscriptions where:
- `current_period_end <= now` (billing period has ended)
- `status = 'cancelled'` (subscription is cancelled)

These subscriptions are updated to:
- `status = 'expired'` (mark as expired)

#### Upgrade Notification Logic
The scheduler identifies subscriptions expiring within exactly 10 days:
- **Active Subscriptions**: Where `trial_ends_at` or `current_period_end` falls within 10-day window
- **Notification Type**: MESSAGE notifications with upgrade recommendations
- **Target Audience**: Users whose subscriptions are expiring soon

**Section sources**
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L29-L160)

## Automated Subscription Lifecycle Management

### Daily Expiration Process
The scheduler executes a coordinated batch operation that processes all expiration categories and upgrade notifications simultaneously:

```mermaid
sequenceDiagram
participant SCH as "SubscriptionScheduler"
participant DB as "Database"
participant TRIALS as "expireTrials"
participant ACTIVE as "expireActiveSubscriptions"
participant CANCELLED as "expireCancelledSubscriptions"
participant NOTIF as "notifyUpgradeToPremium"
SCH->>DB : "checkExpiredSubscriptions()"
SCH->>TRIALS : "expireTrials(subscriptionRepo, now)"
SCH->>ACTIVE : "expireActiveSubscriptions(subscriptionRepo, now)"
SCH->>CANCELLED : "expireCancelledSubscriptions(subscriptionRepo, now)"
TRIALS->>DB : "UPDATE subscriptions SET status='expired', is_trial=false WHERE conditions"
ACTIVE->>DB : "UPDATE subscriptions SET status='expired' WHERE conditions"
CANCELLED->>DB : "UPDATE subscriptions SET status='expired' WHERE conditions"
SCH->>NOTIF : "notifyUpgradeToPremium()"
NOTIF->>DB : "Send upgrade notifications to users"
DB-->>SCH : "affected row counts"
SCH->>SCH : "Log completion metrics"
```

**Diagram sources**
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L29-L44)

### Batch Processing Strategy
The scheduler uses `Promise.all()` to execute all operations concurrently:
- **Parallel Execution**: All expiration categories and notifications run simultaneously
- **Atomic Updates**: Each category uses individual UPDATE queries with specific WHERE conditions
- **Efficient Queries**: Uses TypeORM QueryBuilder for optimized database operations
- **Comprehensive Logging**: Provides detailed logging for each category with affected row counts
- **Notification Coordination**: Sends upgrade notifications after expiration processing

### Database Integration
The scheduler integrates directly with the existing subscription repository pattern:
- **Repository Access**: Uses `AppDataSource.getRepository(Subscription)` for database access
- **Query Builder**: Leverages TypeORM QueryBuilder for complex WHERE conditions
- **Type Safety**: Maintains type safety through TypeScript interfaces
- **Connection Pooling**: Utilizes existing database connection pool
- **Notification Integration**: Coordinates with notification producer for user communication

**Section sources**
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L1-L162)
- [model.ts](file://src/modules/subscription/model.ts#L1-L63)

## Dependency Analysis
- Controller depends on Service and DTO validation middleware.
- Service depends on Repository, Enums, Factories, and Notification Producer.
- Repository depends on TypeORM DataSource and Subscription Model.
- Validators depend on platform SDKs, environment variables, and service accounts.
- Webhook Handlers depend on Google Play Developer API and environment configuration.
- Factories resolve validators and handlers by platform with centralized configuration.
- Scheduler depends on node-cron, TypeORM DataSource, and Notification Producer.
- Application bootstraps scheduler during server initialization.

```mermaid
graph LR
Ctrl["Controller"] --> Svc["Service"]
Svc --> Repo["Repository"]
Repo --> Model["Subscription Model"]
Svc --> Enums["Enums"]
Svc --> FactoryA["InAppPurchaseFactory"]
Svc --> FactoryB["SubscriptionWebhookFactory"]
FactoryA --> Apple["AppleInAppPurchase"]
FactoryA --> Google["GoogleInAppPurchase"]
FactoryB --> GoogleWebhook["GoogleWebhookService"]
Sch["SubscriptionScheduler"] --> Cron["node-cron"]
Sch --> Repo
Sch --> Notif["NotificationProducer"]
App["Application"] --> Sch
```

**Diagram sources**
- [controller.ts](file://src/modules/subscription/controller.ts#L1-L64)
- [service.ts](file://src/modules/subscription/service.ts#L1-L177)
- [repo.ts](file://src/modules/subscription/repo.ts#L1-L48)
- [model.ts](file://src/modules/subscription/model.ts#L1-L63)
- [enums.ts](file://src/modules/subscription/enums.ts#L1-L17)
- [in-app-purchase/factory.ts](file://src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [webhooks/factory.ts](file://src/modules/subscription/webhooks/factory.ts#L1-L16)
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L1-L162)

**Section sources**
- [controller.ts](file://src/modules/subscription/controller.ts#L1-L64)
- [service.ts](file://src/modules/subscription/service.ts#L1-L177)
- [repo.ts](file://src/modules/subscription/repo.ts#L1-L48)
- [model.ts](file://src/modules/subscription/model.ts#L1-L63)
- [enums.ts](file://src/modules/subscription/enums.ts#L1-L17)
- [in-app-purchase/factory.ts](file://src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [webhooks/factory.ts](file://src/modules/subscription/webhooks/factory.ts#L1-L16)
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L1-L162)

## Performance Considerations
- Webhook processing is synchronous; consider offloading to a queue for high throughput.
- Apple validation may require retries; ensure timeouts and circuit breaker patterns are considered.
- Google API calls should handle rate limits and transient errors gracefully with service account authentication.
- Database writes are minimal per event; ensure indexes on original_transaction_id and user joins are efficient.
- **Factory Pattern Benefits**: Centralized platform resolution reduces overhead and improves caching.
- **Scheduler Performance**: 
  - Concurrent batch processing minimizes database load
  - Efficient WHERE conditions prevent full table scans
  - Daily execution frequency balances automation with resource usage
  - Query builder optimization ensures SQL efficiency
  - Notification coordination prevents blocking operations
- **Google API Optimization**: Service account authentication reduces API latency and improves reliability.

## Troubleshooting Guide
Common issues and resolutions:
- Subscription not found for original transaction ID:
  - Cause: Event received without a matching subscription record.
  - Resolution: Ensure initial purchase creates the subscription before receiving renewal/cancel/expiry events.
- Apple receipt validation failure:
  - Cause: Provider returned non-zero status or receipt missing.
  - Resolution: Verify receipt data and shared secret; retry on status indicating sandbox/prod mismatch.
- Google subscription invalid or payment pending:
  - Cause: Missing expiry or pending payment state.
  - Resolution: Confirm purchase token and product ID; ensure payment has settled.
- Google webhook processing errors:
  - Cause: Invalid base64 encoding, missing message data, or Google API failures.
  - Resolution: Verify Pub/Sub message format, check service account permissions, and review Google API responses.
- Apple cancellation not supported:
  - Cause: Platform limitation.
  - Resolution: Instruct users to cancel via device settings; do not attempt programmatic cancellation.
- Google cancellation attempts fail:
  - Cause: Provider API error or invalid purchase token.
  - Resolution: Log and continue; the local record remains cancelled.
- Factory pattern errors:
  - Cause: Unsupported platform or missing factory configuration.
  - Resolution: Verify platform enum values and ensure factory has corresponding implementations.
- Scheduler issues:
  - Scheduler not running: Check application startup logs for scheduler initialization messages.
  - No expiration updates: Verify cron schedule is executing and database connections are healthy.
  - Partial expiration: Review individual category logs to identify specific failures.
  - Performance concerns: Monitor database query performance and consider index optimization.
  - Notification failures: Check notification producer configuration and user device tokens.

Operational checks:
- Verify webhook endpoint paths and payload structures for both RevenueCat and Google Play.
- Confirm environment variables for provider credentials, package names, and service account keys.
- Monitor logs for validation errors, provider API responses, and webhook processing results.
- **Factory Pattern Monitoring**:
  - Check factory resolution logs: "Factory.get(platform)" invocations
  - Verify platform-specific implementations are loaded correctly
  - Monitor factory error messages for unsupported platforms
- **Scheduler Monitoring**:
  - Check scheduler startup logs: "📅 Subscription scheduler started — runs every 24h at midnight"
  - Verify daily execution logs: "🕛 Running subscription expiry check..."
  - Monitor expiration counts: "🔔 Expired trials: X subscription(s) updated"
  - Review notification logs: "✅ Upgrade notifications sent: X user(s) notified"
  - Check error logs for scheduler failures and notification delivery issues

**Section sources**
- [service.ts](file://src/modules/subscription/service.ts#L1-L177)
- [in-app-purchase/apple-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [in-app-purchase/google-in-app-purchase.ts](file://src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [webhooks/google-webhook.ts](file://src/modules/subscription/webhooks/google-webhook.ts#L1-L160)
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L1-L162)

## Conclusion
The Subscription Management module provides a comprehensive foundation for handling in-app purchases and subscription lifecycles across multiple platforms. The system now includes robust Google Play Developer API integration with webhook processing, factory pattern implementations for both in-app purchase validators and webhook handlers, enhanced trial modal tracking capabilities, and an automated scheduler with proactive notification system. The addition of Google webhook support significantly expands the system's ability to handle real-time subscription state changes, while the factory pattern approach improves maintainability and extensibility. The enhanced trial modal tracking provides better user experience and privacy compliance. Combined with the automated scheduler's upgrade notification system, this creates a complete subscription lifecycle management solution with minimal manual intervention and comprehensive platform support.

## Appendices

### API Endpoints
- POST /purchase
  - Description: Processes subscription purchases for iOS and Android platforms.
  - Request body: PurchaseDto with platform, productId, and platform-specific tokens/receipts.
  - Responses: 200 with subscription data on success.

- POST /cancel
  - Description: Cancels a user's subscription.
  - Request body: CancelSubscriptionDto with subscriptionId.
  - Responses: 200 with subscription data on success.

- PATCH /
  - Description: Updates trial modal display preference for user.
  - Request body: UpdateIsFreeTrialModalShownDto with boolean flag.
  - Responses: 200 with success message.

- POST /webhooks/google
  - Description: Processes Google Play Developer API webhook notifications.
  - Request body: Google Play webhook payload with base64-encoded message.
  - Responses: 200 OK on successful processing.

### Scheduler Configuration
- **Schedule**: `0 0 * * *` (midnight UTC daily)
- **Categories**: Free trials, active subscriptions, cancelled subscriptions
- **Execution**: Concurrent batch processing with upgrade notification coordination
- **Logging**: Comprehensive operational and performance logging
- **Notifications**: Proactive upgrade reminders for subscriptions expiring within 10 days

### Factory Pattern Configuration
- **InAppPurchaseFactory**: Centralized platform-specific validator resolution
- **SubscriptionWebhookFactory**: Centralized Google webhook handler resolution
- **Supported Platforms**: iOS (Apple), Android (Google)
- **Extensibility**: Easy addition of new platforms or validators

**Section sources**
- [route.ts](file://src/modules/subscription/route.ts#L1-L19)
- [dto.ts](file://src/modules/subscription/dto.ts#L1-L36)
- [subscription.scheduler.ts](file://src/schedulers/subscription.scheduler.ts#L1-L162)
- [in-app-purchase/factory.ts](file://src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [webhooks/factory.ts](file://src/modules/subscription/webhooks/factory.ts#L1-L16)