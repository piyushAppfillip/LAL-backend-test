# Apple App Store Integration

<cite>
**Referenced Files in This Document**
- [apple-in-app-purchase.ts](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts)
- [google-in-app-purchase.ts](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts)
- [factory.ts](../../../../src/modules/subscription/in-app-purchase/factory.ts)
- [service.ts](../../../../src/modules/subscription/service.ts)
- [controller.ts](../../../../src/modules/subscription/controller.ts)
- [model.ts](../../../../src/modules/subscription/model.ts)
- [enums.ts](../../../../src/modules/subscription/enums.ts)
- [dto.ts](../../../../src/modules/subscription/dto.ts)
- [subscription.scheduler.ts](../../../../src/schedulers/subscription.scheduler.ts)
- [env.config.ts](../../../../src/config/env.config.ts)
- [apple.ts](../../../../src/clients/apple.ts)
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

## Introduction

This document explains the Apple App Store in-app purchase integration implemented in the backend. It focuses on the AppleInAppPurchase class, the receipt validation workflow, sandbox versus production environment handling, automatic retry logic for status code 21007, and how subscription lifecycle data is extracted and persisted. It also covers security considerations around shared secrets, timeout configurations, and debugging techniques for receipt validation issues.

## Project Structure

The Apple integration is part of the subscription module and uses a factory pattern to select the appropriate in-app purchase provider per platform. The flow starts at the controller, goes through the service, and delegates validation to the Apple or Google implementation. A scheduler periodically checks and updates subscription statuses.

```mermaid
graph TB
Controller["SubscriptionController<br/>controller.ts"] --> Service["SubscriptionService<br/>service.ts"]
Service --> Factory["InAppPurchaseFactory<br/>factory.ts"]
Factory --> Apple["AppleInAppPurchase<br/>apple-in-app-purchase.ts"]
Factory --> Google["GoogleInAppPurchase<br/>google-in-app-purchase.ts"]
Apple --> Model["Subscription Model<br/>model.ts"]
Google --> Model
Service --> Scheduler["SubscriptionScheduler<br/>subscription.scheduler.ts"]
Apple -. "environment URL selection" .-> Env["Environment Config<br/>env.config.ts"]
```

**Diagram sources**

- [controller.ts:1-69](../../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:28-144](../../../../src/modules/subscription/service.ts#L28-L144)
- [factory.ts:1-18](../../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:7-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L7-L51)
- [google-in-app-purchase.ts:18-66](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L18-L66)
- [model.ts:1-63](../../../../src/modules/subscription/model.ts#L1-L63)
- [subscription.scheduler.ts:8-162](../../../../src/schedulers/subscription.scheduler.ts#L8-L162)
- [env.config.ts:108-197](../../../../src/config/env.config.ts#L108-L197)

**Section sources**

- [controller.ts:1-69](../../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:28-144](../../../../src/modules/subscription/service.ts#L28-L144)
- [factory.ts:1-18](../../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:7-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L7-L51)
- [google-in-app-purchase.ts:18-66](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L18-L66)
- [model.ts:1-63](../../../../src/modules/subscription/model.ts#L1-L63)
- [subscription.scheduler.ts:8-162](../../../../src/schedulers/subscription.scheduler.ts#L8-L162)
- [env.config.ts:108-197](../../../../src/config/env.config.ts#L108-L197)

## Core Components

- AppleInAppPurchase: Implements receipt validation against Apple’s endpoints, handles sandbox/production routing, and manages the special case for status 21007.
- SubscriptionService: Orchestrates purchase flow, validates receipt via factory, persists subscription, and emits notifications.
- SubscriptionController: Exposes HTTP endpoints for purchase and cancellation.
- Subscription Model: Stores billing cycles, trial flags, environment, and raw metadata.
- SubscriptionScheduler: Periodic job to expire trials and subscriptions and send renewal reminders.
- Environment Configuration: Provides runtime configuration for Apple OAuth and other services.

**Section sources**

- [apple-in-app-purchase.ts:7-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L7-L51)
- [service.ts:28-144](../../../../src/modules/subscription/service.ts#L28-L144)
- [controller.ts:6-24](../../../../src/modules/subscription/controller.ts#L6-L24)
- [model.ts:5-62](../../../../src/modules/subscription/model.ts#L5-L62)
- [subscription.scheduler.ts:8-162](../../../../src/schedulers/subscription.scheduler.ts#L8-L162)
- [env.config.ts:108-197](../../../../src/config/env.config.ts#L108-L197)

## Architecture Overview

The Apple integration follows a layered architecture:

- Presentation: Controller receives purchase requests.
- Application: Service validates receipts and persists subscriptions.
- Domain: Factory selects Apple or Google implementation.
- Persistence: Subscription entity stores billing cycle, trial, and environment.
- Scheduling: Scheduler updates statuses and sends notifications.

```mermaid
sequenceDiagram
participant Client as "Client App"
participant Ctrl as "SubscriptionController"
participant Svc as "SubscriptionService"
participant Fac as "InAppPurchaseFactory"
participant Apple as "AppleInAppPurchase"
participant AppleAPI as "Apple VerifyReceipt"
participant DB as "Subscription Model"
Client->>Ctrl : "POST /subscription/purchase"
Ctrl->>Svc : "purchase(userId, dto)"
Svc->>Fac : "get(Platform.IOS)"
Fac-->>Svc : "AppleInAppPurchase"
Svc->>Apple : "verifySubscription({ receipt })"
Apple->>AppleAPI : "POST verifyReceipt (production or sandbox)"
AppleAPI-->>Apple : "{ status, latest_receipt_info, environment }"
Apple-->>Svc : "validated subscription data"
Svc->>DB : "persist subscription (billingCycleStart/End, isTrial, environment)"
DB-->>Svc : "saved subscription"
Svc-->>Ctrl : "subscription"
Ctrl-->>Client : "200 OK with subscription"
```

**Diagram sources**

- [controller.ts:6-24](../../../../src/modules/subscription/controller.ts#L6-L24)
- [service.ts:28-144](../../../../src/modules/subscription/service.ts#L28-L144)
- [factory.ts:11-17](../../../../src/modules/subscription/in-app-purchase/factory.ts#L11-L17)
- [apple-in-app-purchase.ts:8-39](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L8-L39)
- [model.ts:5-62](../../../../src/modules/subscription/model.ts#L5-L62)

## Detailed Component Analysis

### AppleInAppPurchase Implementation

Responsibilities:

- Validates iOS receipts by posting to Apple’s verifyReceipt endpoint.
- Automatically selects production or sandbox URL based on NODE_ENV.
- Uses shared secret via environment variable for receipt verification.
- Handles status code 21007 by retrying on sandbox URL.
- Extracts latest receipt info, sorts by expiration, and returns structured subscription data including trial flags and environment.

Key behaviors:

- Receipt presence validation and error handling.
- Timeout set to 10 seconds for Apple API calls.
- Returns normalized fields: originalTransactionId, billingCycleStart/end, trial flags, environment, and raw response.

```mermaid
flowchart TD
Start(["verifySubscription(receipt)"]) --> CheckReceipt["Check receipt present"]
CheckReceipt --> |Missing| ThrowMissing["Throw 'receipt is required for iOS'"]
CheckReceipt --> |Present| BuildBody["Build body with receipt-data and shared secret"]
BuildBody --> PostProd["POST to production verifyReceipt"]
PostProd --> StatusCheck{"status == 0?"}
StatusCheck --> |No| ThrowValidation["Throw validation error with status"]
StatusCheck --> |Yes| LatestInfo["Extract latest_receipt_info"]
LatestInfo --> HasInfo{"Has items?"}
HasInfo --> |No| ThrowNoInfo["Throw 'No purchase info found'"]
HasInfo --> |Yes| SortExpiry["Sort by expires_date_ms desc"]
SortExpiry --> ReturnData["Return normalized subscription data"]
PostProd --> Status21007{"status == 21007?"}
Status21007 --> |Yes| PostSandbox["POST to sandbox verifyReceipt"]
PostSandbox --> StatusCheck
Status21007 --> |No| StatusCheck
```

**Diagram sources**

- [apple-in-app-purchase.ts:8-39](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L8-L39)

**Section sources**

- [apple-in-app-purchase.ts:7-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L7-L51)

### Receipt Verification Workflow

End-to-end flow:

- Controller receives purchase request and extracts platform/productId/receipt.
- Service resolves Apple implementation via factory and calls verifySubscription.
- Apple implementation posts to Apple’s verifyReceipt endpoint.
- On success, latest receipt info is selected and normalized.
- Service persists subscription with billing cycle, trial flags, and environment.

```mermaid
sequenceDiagram
participant Ctrl as "Controller"
participant Svc as "Service"
participant Fac as "Factory"
participant Impl as "AppleInAppPurchase"
participant API as "Apple verifyReceipt"
participant Repo as "Subscription Repository"
Ctrl->>Svc : "purchase(dto)"
Svc->>Fac : "get(Platform.IOS)"
Fac-->>Svc : "Impl"
Svc->>Impl : "verifySubscription({ receipt })"
Impl->>API : "POST receipt"
API-->>Impl : "status, latest_receipt_info, environment"
Impl-->>Svc : "normalized subscription"
Svc->>Repo : "save(subscription)"
Repo-->>Svc : "saved"
Svc-->>Ctrl : "subscription"
```

**Diagram sources**

- [controller.ts:6-24](../../../../src/modules/subscription/controller.ts#L6-L24)
- [service.ts:28-144](../../../../src/modules/subscription/service.ts#L28-L144)
- [factory.ts:11-17](../../../../src/modules/subscription/in-app-purchase/factory.ts#L11-L17)
- [apple-in-app-purchase.ts:8-39](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L8-L39)
- [model.ts:5-62](../../../../src/modules/subscription/model.ts#L5-L62)

**Section sources**

- [controller.ts:6-24](../../../../src/modules/subscription/controller.ts#L6-L24)
- [service.ts:28-144](../../../../src/modules/subscription/service.ts#L28-L144)
- [factory.ts:11-17](../../../../src/modules/subscription/in-app-purchase/factory.ts#L11-L17)
- [apple-in-app-purchase.ts:8-39](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L8-L39)
- [model.ts:5-62](../../../../src/modules/subscription/model.ts#L5-L62)

### Sandbox vs Production Environment Handling

- URL selection: The Apple implementation chooses production or sandbox based on NODE_ENV.
- Automatic retry: When Apple responds with status 21007, the implementation retries on the sandbox endpoint.
- Environment field: The returned environment is mapped to either “sandbox” or “production”.

Operational notes:

- Ensure NODE_ENV is set appropriately during deployment.
- The shared secret is included in the verification request body.

**Section sources**

- [apple-in-app-purchase.ts:47-49](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L47-L49)
- [apple-in-app-purchase.ts:15-18](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L15-L18)
- [apple-in-app-purchase.ts:36](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L36)

### Shared Secret Configuration

- The Apple shared secret is read from the environment variable APPLE_SHARED_SECRET and included in the verifyReceipt request body.
- Environment validation ensures required Apple OAuth variables are present for other Apple-related flows; however, the shared secret is specifically used for receipt validation.

Security considerations:

- Store APPLE_SHARED_SECRET securely in your environment.
- Restrict access to environment variables and logs.
- Rotate secrets periodically and monitor for misuse.

**Section sources**

- [apple-in-app-purchase.ts:11](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L11)
- [env.config.ts:41-47](../../../../src/config/env.config.ts#L41-L47)

### Subscription Lifecycle Management

- Billing cycle tracking: Service persists billingCycleStart and billingCycleEnd derived from receipt data.
- Trial period detection: isTrial/isTrialTaken flags are set based on receipt info.
- Environment differentiation: environment field indicates whether the receipt came from sandbox or production.
- Renewal and expiration: Scheduler updates statuses for expired trials, active no-renew subscriptions, and cancelled subscriptions past their billing period.

```mermaid
stateDiagram-v2
[*] --> Active
Active --> Expired : "billingCycleEnd passed<br/>or trialEnd passed"
Active --> Cancelled : "user cancels (iOS via webhook)"
Cancelled --> Expired : "billingCycleEnd passed"
```

**Diagram sources**

- [model.ts:33-43](../../../../src/modules/subscription/model.ts#L33-L43)
- [subscription.scheduler.ts:49-106](../../../../src/schedulers/subscription.scheduler.ts#L49-L106)

**Section sources**

- [model.ts:33-58](../../../../src/modules/subscription/model.ts#L33-L58)
- [subscription.scheduler.ts:29-106](../../../../src/schedulers/subscription.scheduler.ts#L29-L106)

### Practical Examples and Error Handling

- Missing receipt: Throws a clear error indicating receipt is required for iOS.
- Validation failure: Throws an error containing the Apple status code.
- No purchase info: Throws an error when latest_receipt_info is empty.
- Duplicate purchase: Service prevents duplicate purchases for the same originalTransactionId.
- Cancellation: Apple subscriptions cannot be cancelled programmatically; users cancel via device settings, and webhooks update the database.

**Section sources**

- [apple-in-app-purchase.ts:9](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L9)
- [apple-in-app-purchase.ts:20-22](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L20-L22)
- [apple-in-app-purchase.ts:24-25](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L24-L25)
- [service.ts:43-75](../../../../src/modules/subscription/service.ts#L43-L75)
- [service.ts:146-170](../../../../src/modules/subscription/service.ts#L146-L170)

### Security Considerations

- Shared secret: Ensure APPLE_SHARED_SECRET is stored securely and not logged.
- Environment variables: Validate required environment variables at startup.
- Apple OAuth (separate from receipt validation): Uses ES256-signed JWT with team, client, and key identifiers; ensure private key and key ID are configured correctly.

**Section sources**

- [apple-in-app-purchase.ts:11](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L11)
- [env.config.ts:41-47](../../../../src/config/env.config.ts#L41-L47)
- [apple.ts:26-41](../../../../src/clients/apple.ts#L26-L41)

### Timeout Configurations

- Apple API calls use a 10-second timeout to prevent hanging requests.

**Section sources**

- [apple-in-app-purchase.ts:13](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L13)

### Debugging Techniques

- Inspect raw response: The raw Apple response is stored in the metadata field of the Subscription entity.
- Environment logs: Scheduler logs affected rows and completion status.
- Error messages: Validation errors include Apple status codes for quick diagnosis.

**Section sources**

- [model.ts:60](../../../../src/modules/subscription/model.ts#L60)
- [subscription.scheduler.ts:30-44](../../../../src/schedulers/subscription.scheduler.ts#L30-L44)
- [apple-in-app-purchase.ts:20-22](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L20-L22)

## Dependency Analysis

The Apple integration depends on:

- Environment configuration for URLs and credentials.
- Factory pattern to resolve platform-specific implementations.
- Service orchestration to persist validated data.
- Scheduler to manage lifecycle transitions.

```mermaid
graph LR
Env["env.config.ts"] --> Apple["apple-in-app-purchase.ts"]
Factory["factory.ts"] --> Apple
Factory --> Google["google-in-app-purchase.ts"]
Service["service.ts"] --> Factory
Service --> Model["model.ts"]
Scheduler["subscription.scheduler.ts"] --> Model
Controller["controller.ts"] --> Service
```

**Diagram sources**

- [env.config.ts:108-197](../../../../src/config/env.config.ts#L108-L197)
- [factory.ts:1-18](../../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:7-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L7-L51)
- [google-in-app-purchase.ts:18-66](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L18-L66)
- [service.ts:28-144](../../../../src/modules/subscription/service.ts#L28-L144)
- [model.ts:5-62](../../../../src/modules/subscription/model.ts#L5-L62)
- [subscription.scheduler.ts:8-162](../../../../src/schedulers/subscription.scheduler.ts#L8-L162)
- [controller.ts:6-24](../../../../src/modules/subscription/controller.ts#L6-L24)

**Section sources**

- [factory.ts:1-18](../../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [service.ts:28-144](../../../../src/modules/subscription/service.ts#L28-L144)
- [model.ts:5-62](../../../../src/modules/subscription/model.ts#L5-L62)
- [subscription.scheduler.ts:8-162](../../../../src/schedulers/subscription.scheduler.ts#L8-L162)
- [controller.ts:6-24](../../../../src/modules/subscription/controller.ts#L6-L24)
- [env.config.ts:108-197](../../../../src/config/env.config.ts#L108-L197)

## Performance Considerations

- Network timeouts: 10 seconds for Apple API calls reduce latency risk.
- Sorting latest receipt info: Sorting by expiration date is O(n log n); ensure latest_receipt_info is reasonably sized.
- Database writes: Transactional persistence minimizes race conditions during purchase.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Missing receipt: Ensure the client sends a non-empty receipt for iOS.
- Validation failure: Check Apple status codes returned in the error message; address invalid receipt or expired subscription.
- Sandbox receipt in production: The system automatically retries on sandbox; confirm environment configuration and receipt source.
- No purchase info: Verify receipt integrity and that the receipt contains latest_receipt_info.
- Duplicate purchase: Prevent reusing the same originalTransactionId for different accounts.
- Cancellation: For Apple, rely on user-initiated cancellations and webhook updates; do not expect programmatic cancellation.

**Section sources**

- [apple-in-app-purchase.ts:9](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L9)
- [apple-in-app-purchase.ts:20-22](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L20-L22)
- [apple-in-app-purchase.ts:15-18](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L15-L18)
- [apple-in-app-purchase.ts:24-25](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L24-L25)
- [service.ts:43-75](../../../../src/modules/subscription/service.ts#L43-L75)
- [service.ts:146-170](../../../../src/modules/subscription/service.ts#L146-L170)

## Conclusion

The Apple App Store integration leverages a clean separation of concerns: the controller handles requests, the service orchestrates validation and persistence, and the Apple implementation encapsulates receipt verification, environment handling, and automatic sandbox retry for status 21007. Subscription lifecycle management is supported by persistent billing cycle data, trial flags, and a scheduler that updates statuses and sends renewal notifications. Security is addressed through secure handling of shared secrets and environment variables, while timeouts and error handling improve reliability.
