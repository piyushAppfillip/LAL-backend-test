# In-App Purchase Integration

<cite>
**Referenced Files in This Document**
- [index.ts](../../../../src/modules/subscription/in-app-purchase/index.ts)
- [factory.ts](../../../../src/modules/subscription/in-app-purchase/factory.ts)
- [apple-in-app-purchase.ts](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts)
- [google-in-app-purchase.ts](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts)
- [enums.ts](../../../../src/modules/subscription/enums.ts)
- [dto.ts](../../../../src/modules/subscription/dto.ts)
- [model.ts](../../../../src/modules/subscription/model.ts)
- [service.ts](../../../../src/modules/subscription/service.ts)
- [controller.ts](../../../../src/modules/subscription/controller.ts)
- [index.ts](../../../../src/modules/subscription/webhooks/index.ts)
- [factory.ts](../../../../src/modules/subscription/webhooks/factory.ts)
- [google-webhook.ts](../../../../src/modules/subscription/webhooks/google-webhook.ts)
- [env.config.ts](../../../../src/config/env.config.ts)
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

This document explains the in-app purchase integration system, covering Apple App Store and Google Play Store implementations, purchase validation, receipt verification, and subscription lifecycle management. It details the factory pattern used to abstract payment providers, enabling seamless switching between Apple and Google. The document also describes the end-to-end purchase flow, sandbox testing, production deployment, security considerations, practical examples, error handling, debugging techniques, and performance optimization.

## Project Structure

The in-app purchase system resides under the subscription module and is composed of:

- Provider interfaces and implementations for Apple and Google
- A factory to select the appropriate provider per platform
- Subscription domain entities, DTOs, and service/controller orchestration
- Webhook handlers for Google Play subscription events
- Environment configuration and validation

```mermaid
graph TB
subgraph "Subscription Module"
CTRL["SubscriptionController<br/>(controller.ts)"]
SVC["SubscriptionService<br/>(service.ts)"]
ENUMS["Enums<br/>(enums.ts)"]
MODEL["Subscription Model<br/>(model.ts)"]
DTO["DTOs<br/>(dto.ts)"]
end
subgraph "In-App Purchase Providers"
IFACE["InAppPurchase Interface<br/>(in-app-purchase/index.ts)"]
FACT["InAppPurchaseFactory<br/>(in-app-purchase/factory.ts)"]
APPLE["AppleInAppPurchase<br/>(apple-in-app-purchase.ts)"]
GOOGLE["GoogleInAppPurchase<br/>(google-in-app-purchase.ts)"]
end
subgraph "Webhooks"
WH_IFACE["SubscriptionWebhook Interface<br/>(webhooks/index.ts)"]
WH_FACTORY["SubscriptionWebhookFactory<br/>(webhooks/factory.ts)"]
WH_GOOGLE["GoogleWebhookService<br/>(google-webhook.ts)"]
end
ENV["Environment Config<br/>(env.config.ts)"]
CTRL --> SVC
SVC --> FACT
FACT --> APPLE
FACT --> GOOGLE
SVC --> WH_FACTORY
WH_FACTORY --> WH_GOOGLE
SVC --> MODEL
SVC --> DTO
ENUMS --> SVC
ENV -. reads .-> APPLE
ENV -. reads .-> GOOGLE
ENV -. reads .-> WH_GOOGLE
```

**Diagram sources**

- [controller.ts:1-69](../../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:1-211](../../../../src/modules/subscription/service.ts#L1-L211)
- [enums.ts:1-17](../../../../src/modules/subscription/enums.ts#L1-L17)
- [model.ts:1-63](../../../../src/modules/subscription/model.ts#L1-L63)
- [dto.ts:1-36](../../../../src/modules/subscription/dto.ts#L1-L36)
- [index.ts:1-21](../../../../src/modules/subscription/in-app-purchase/index.ts#L1-L21)
- [factory.ts:1-18](../../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:1-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [index.ts:1-4](../../../../src/modules/subscription/webhooks/index.ts#L1-L4)
- [factory.ts:1-16](../../../../src/modules/subscription/webhooks/factory.ts#L1-L16)
- [google-webhook.ts:1-160](../../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L160)
- [env.config.ts:1-198](../../../../src/config/env.config.ts#L1-L198)

**Section sources**

- [controller.ts:1-69](../../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:1-211](../../../../src/modules/subscription/service.ts#L1-L211)
- [enums.ts:1-17](../../../../src/modules/subscription/enums.ts#L1-L17)
- [model.ts:1-63](../../../../src/modules/subscription/model.ts#L1-L63)
- [dto.ts:1-36](../../../../src/modules/subscription/dto.ts#L1-L36)
- [index.ts:1-21](../../../../src/modules/subscription/in-app-purchase/index.ts#L1-L21)
- [factory.ts:1-18](../../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:1-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [index.ts:1-4](../../../../src/modules/subscription/webhooks/index.ts#L1-L4)
- [factory.ts:1-16](../../../../src/modules/subscription/webhooks/factory.ts#L1-L16)
- [google-webhook.ts:1-160](../../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L160)
- [env.config.ts:1-198](../../../../src/config/env.config.ts#L1-L198)

## Core Components

- InAppPurchase interface defines the contract for verifying subscriptions and cancelling them where supported.
- VerifySubscription shape standardizes returned fields across providers, including billing cycle dates, trial flags, environment, and raw provider response.
- InAppPurchaseFactory selects the correct provider implementation based on platform.
- AppleInAppPurchase validates receipts against Apple endpoints, handles sandbox/production routing, and manages retry logic for receipt environment mismatches.
- GoogleInAppPurchase validates subscriptions via Google APIs using a service account, checks payment state, and supports programmatic cancellation.
- SubscriptionService orchestrates purchase validation, deduplication, creation/updating of subscription records, notifications, and Google webhook dispatch.
- SubscriptionController exposes endpoints for initiating purchases, cancellations, updating trial modal state, and receiving Google webhook events.
- SubscriptionWebhookFactory and GoogleWebhookService handle Google Play Pub/Sub messages, reconcile subscription states, and persist updates.
- Enums define platform, subscription status, and environment values.
- DTOs validate incoming purchase requests and enforce platform-specific fields.
- Subscription entity stores product identifiers, platform, status, billing cycles, tokens, trial flags, environment, and raw metadata.

**Section sources**

- [index.ts:1-21](../../../../src/modules/subscription/in-app-purchase/index.ts#L1-L21)
- [factory.ts:1-18](../../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:1-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [enums.ts:1-17](../../../../src/modules/subscription/enums.ts#L1-L17)
- [dto.ts:1-36](../../../../src/modules/subscription/dto.ts#L1-L36)
- [model.ts:1-63](../../../../src/modules/subscription/model.ts#L1-L63)
- [service.ts:1-211](../../../../src/modules/subscription/service.ts#L1-L211)
- [controller.ts:1-69](../../../../src/modules/subscription/controller.ts#L1-L69)
- [index.ts:1-4](../../../../src/modules/subscription/webhooks/index.ts#L1-L4)
- [factory.ts:1-16](../../../../src/modules/subscription/webhooks/factory.ts#L1-L16)
- [google-webhook.ts:1-160](../../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L160)

## Architecture Overview

The system follows a provider abstraction pattern with factories to decouple platform-specific logic from the business service. Purchase requests flow from the controller to the service, which validates the receipt/token via the selected provider, persists or updates subscription records, and triggers notifications. Google Play events are handled asynchronously via webhooks.

```mermaid
sequenceDiagram
participant Client as "Client App"
participant Ctrl as "SubscriptionController"
participant Svc as "SubscriptionService"
participant Factory as "InAppPurchaseFactory"
participant Prov as "Provider (Apple/Google)"
participant Repo as "SubscriptionRepository"
participant Notif as "NotificationProducer"
Client->>Ctrl : "POST /subscription/purchase"
Ctrl->>Svc : "purchase(userId, body)"
Svc->>Factory : "get(platform)"
Factory-->>Svc : "provider instance"
Svc->>Prov : "verifySubscription(receipt|purchaseToken, productId)"
Prov-->>Svc : "VerifySubscription"
Svc->>Repo : "findByOriginalTransactionId(...)"
alt "Existing subscription"
Svc->>Repo : "save(updated subscription)"
else "New subscription"
Svc->>Notif : "produce(notification)"
Svc->>Repo : "save(new subscription)"
end
Svc-->>Ctrl : "Subscription"
Ctrl-->>Client : "Success"
```

**Diagram sources**

- [controller.ts:7-24](../../../../src/modules/subscription/controller.ts#L7-L24)
- [service.ts:29-144](../../../../src/modules/subscription/service.ts#L29-L144)
- [factory.ts:11-17](../../../../src/modules/subscription/in-app-purchase/factory.ts#L11-L17)
- [apple-in-app-purchase.ts:8-39](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L8-L39)
- [google-in-app-purchase.ts:19-51](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L19-L51)
- [model.ts:1-63](../../../../src/modules/subscription/model.ts#L1-L63)

## Detailed Component Analysis

### Provider Abstraction and Factory Pattern

The InAppPurchase interface defines the provider contract. The factory maps platform values to concrete implementations, enabling runtime selection and easy extension for additional platforms.

```mermaid
classDiagram
class InAppPurchase {
+verifySubscription(input) VerifySubscription
+cancel(productId, purchaseToken) void
}
class AppleInAppPurchase {
+verifySubscription(input) VerifySubscription
+cancel(productId, purchaseToken) void
-url string
}
class GoogleInAppPurchase {
+verifySubscription(input) VerifySubscription
+cancel(productId, purchaseToken) void
}
class InAppPurchaseFactory {
+get(platform) InAppPurchase
}
InAppPurchase <|.. AppleInAppPurchase
InAppPurchase <|.. GoogleInAppPurchase
InAppPurchaseFactory --> AppleInAppPurchase : "ios"
InAppPurchaseFactory --> GoogleInAppPurchase : "android"
```

**Diagram sources**

- [index.ts:1-21](../../../../src/modules/subscription/in-app-purchase/index.ts#L1-L21)
- [factory.ts:6-17](../../../../src/modules/subscription/in-app-purchase/factory.ts#L6-L17)
- [apple-in-app-purchase.ts:7-49](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L7-L49)
- [google-in-app-purchase.ts:18-65](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L18-L65)

**Section sources**

- [index.ts:1-21](../../../../src/modules/subscription/in-app-purchase/index.ts#L1-L21)
- [factory.ts:1-18](../../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:1-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)

### Apple App Store Integration

- Receipt verification endpoint selection depends on environment; includes fallback to sandbox when Apple returns a specific status indicating a sandbox receipt sent to production.
- Validates that the receipt exists and that the provider response indicates success.
- Extracts the latest receipt info and maps it to the standardized VerifySubscription structure, including trial flags and environment.
- Programmatic cancellation is not supported; the implementation throws an error directing users to cancel via device settings.

```mermaid
flowchart TD
Start(["verifySubscription(receipt)"]) --> CheckReceipt["Check receipt present"]
CheckReceipt --> PostReq["POST to Apple endpoint"]
PostReq --> StatusCheck{"status == 0?"}
StatusCheck --> |No| ThrowErr["Throw validation error"]
StatusCheck --> |Yes| LatestInfo["Select latest receipt info"]
LatestInfo --> MapFields["Map to VerifySubscription"]
MapFields --> EnvCheck{"environment == Sandbox?"}
EnvCheck --> |Yes| SetEnv["Set environment = 'sandbox'"]
EnvCheck --> |No| SetProd["Set environment = 'production'"]
SetEnv --> Return["Return VerifySubscription"]
SetProd --> Return
ThrowErr --> End(["Exit"])
Return --> End
```

**Diagram sources**

- [apple-in-app-purchase.ts:8-39](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L8-L39)

**Section sources**

- [apple-in-app-purchase.ts:1-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)

### Google Play Integration

- Uses Google APIs with a service account key to verify subscriptions and fetch latest state.
- Validates presence of purchase token and required fields, and checks payment state to prevent processing pending payments.
- Supports programmatic cancellation via Google’s API, with defensive error logging to avoid blocking local state updates.
- Maps Google response fields to VerifySubscription, including trial flags derived from payment state and environment detection.

```mermaid
flowchart TD
Start(["verifySubscription(purchaseToken, productId)"]) --> CheckToken["Check purchaseToken present"]
CheckToken --> CallAPI["Call Google Subscriptions.get(...)"]
CallAPI --> ValidateResp{"Has expiryTimeMillis?"}
ValidateResp --> |No| ThrowInvalid["Throw invalid subscription error"]
ValidateResp --> |Yes| CheckPayment{"paymentState != pending?"}
CheckPayment --> |No| ThrowPending["Throw pending payment error"]
CheckPayment --> |Yes| MapFields["Map to VerifySubscription"]
MapFields --> EnvCheck{"purchaseType == 0?"}
EnvCheck --> |Yes| SetSandbox["Set environment = 'sandbox'"]
EnvCheck --> |No| SetProd["Set environment = 'production'"]
SetSandbox --> Return["Return VerifySubscription"]
SetProd --> Return
ThrowInvalid --> End(["Exit"])
ThrowPending --> End
Return --> End
```

**Diagram sources**

- [google-in-app-purchase.ts:19-51](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L19-L51)

**Section sources**

- [google-in-app-purchase.ts:1-66](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)

### Subscription Lifecycle Orchestration

- Purchase flow:
  - Controller receives request and delegates to service.
  - Service selects provider via factory, validates receipt/token, and checks for duplicate transactions.
  - Creates or updates subscription records, sets status to active, and optionally sends notifications.
- Cancellation flow:
  - Service marks subscription as cancelled, disables auto-renew, and attempts Google cancellation if applicable.
- Webhook handling:
  - Google webhook handler decodes Pub/Sub messages, re-fetches latest subscription state, and updates local status accordingly.

```mermaid
sequenceDiagram
participant Ctrl as "SubscriptionController"
participant Svc as "SubscriptionService"
participant Repo as "SubscriptionRepository"
participant WH_F as "SubscriptionWebhookFactory"
participant WH_G as "GoogleWebhookService"
Ctrl->>Svc : "listenGoogleWebhookEvents(body)"
Svc->>WH_F : "get(ANDROID)"
WH_F-->>Svc : "GoogleWebhookService"
Svc->>WH_G : "handle(decodedPayload)"
WH_G->>Repo : "findByOriginalTransactionId(orderId)"
WH_G->>WH_G : "fetchLatestSubscription(...)"
WH_G->>Repo : "save(updated subscription)"
```

**Diagram sources**

- [controller.ts:55-65](../../../../src/modules/subscription/controller.ts#L55-L65)
- [service.ts:176-179](../../../../src/modules/subscription/service.ts#L176-L179)
- [factory.ts:9-15](../../../../src/modules/subscription/webhooks/factory.ts#L9-L15)
- [google-webhook.ts:37-142](../../../../src/modules/subscription/webhooks/google-webhook.ts#L37-L142)

**Section sources**

- [controller.ts:1-69](../../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:146-179](../../../../src/modules/subscription/service.ts#L146-L179)
- [google-webhook.ts:1-160](../../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L160)

### Data Model and Validation

- Subscription entity captures product identifiers, platform, status, billing cycles, tokens, trial flags, environment, and raw metadata.
- DTOs enforce platform-specific fields and ensure required values are present for each platform.

```mermaid
erDiagram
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
USER {
uuid id PK
}
USER ||--o{ SUBSCRIPTION : "owns"
```

**Diagram sources**

- [model.ts:5-62](../../../../src/modules/subscription/model.ts#L5-L62)

**Section sources**

- [model.ts:1-63](../../../../src/modules/subscription/model.ts#L1-L63)
- [dto.ts:1-36](../../../../src/modules/subscription/dto.ts#L1-L36)

## Dependency Analysis

- Coupling:
  - SubscriptionService depends on InAppPurchaseFactory and SubscriptionWebhookFactory to delegate to platform-specific implementations.
  - Providers depend on external services (Apple and Google APIs) and environment variables.
- Cohesion:
  - Each provider encapsulates platform-specific logic, keeping the service layer clean.
- External dependencies:
  - Apple receipt verification via iTunes endpoints.
  - Google Android Publisher API via service account credentials.
  - Environment configuration validation ensures required keys are present.

```mermaid
graph LR
SVC["SubscriptionService"] --> F_IAP["InAppPurchaseFactory"]
SVC --> F_WH["SubscriptionWebhookFactory"]
F_IAP --> APPLE["AppleInAppPurchase"]
F_IAP --> GOOGLE["GoogleInAppPurchase"]
APPLE --> APPLE_API["Apple iTunes Endpoint"]
GOOGLE --> GOOGLE_API["Google AndroidPublisher API"]
SVC --> MODEL["Subscription Model"]
SVC --> DTO["PurchaseDto"]
ENUMS["Enums"] --> SVC
ENV["env.config.ts"] -.-> APPLE
ENV -.-> GOOGLE
ENV -.-> WH_GOOGLE["GoogleWebhookService"]
```

**Diagram sources**

- [service.ts:16-17](../../../../src/modules/subscription/service.ts#L16-L17)
- [factory.ts:6-17](../../../../src/modules/subscription/in-app-purchase/factory.ts#L6-L17)
- [apple-in-app-purchase.ts:4-5](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L4-L5)
- [google-in-app-purchase.ts:11-16](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L11-L16)
- [enums.ts:1-17](../../../../src/modules/subscription/enums.ts#L1-L17)
- [env.config.ts:108-197](../../../../src/config/env.config.ts#L108-L197)

**Section sources**

- [service.ts:16-17](../../../../src/modules/subscription/service.ts#L16-L17)
- [factory.ts:1-18](../../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:1-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [enums.ts:1-17](../../../../src/modules/subscription/enums.ts#L1-L17)
- [env.config.ts:1-198](../../../../src/config/env.config.ts#L1-L198)

## Performance Considerations

- Provider timeouts: Apple verification uses a fixed timeout to avoid long-blocking calls.
- Deduplication: Purchase validation checks original transaction IDs to prevent duplicate processing.
- Batch reconciliation: Google webhook re-fetches latest state from the provider API to ensure accuracy.
- Transaction boundaries: All purchase operations occur inside a database transaction to maintain consistency.
- Environment routing: Apple automatically retries on sandbox when a sandbox receipt is detected in production.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Missing receipt or purchase token:
  - Apple requires a receipt; Google requires a purchase token. Validation errors are thrown when missing.
- Apple sandbox receipt sent to production:
  - The provider retries verification against the sandbox endpoint when Apple returns a specific status.
- Pending Google payments:
  - Verification rejects pending payment states; wait for payment completion or resolve payment issues.
- Duplicate Google Play purchases:
  - If another user attempts to reuse a purchase token, the system throws a duplicate purchase error.
- Google cancellation failures:
  - Programmatic cancellation logs errors but does not block local state updates.
- Webhook decoding:
  - Google webhooks arrive via Pub/Sub with base64-encoded payloads; ensure proper decoding before processing.
- Environment configuration:
  - Missing required environment variables cause immediate startup failure; confirm all required keys are set.

**Section sources**

- [apple-in-app-purchase.ts:9-22](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L9-L22)
- [google-in-app-purchase.ts:26-37](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L26-L37)
- [service.ts:48-75](../../../../src/modules/subscription/service.ts#L48-L75)
- [google-webhook.ts:38-48](../../../../src/modules/subscription/webhooks/google-webhook.ts#L38-L48)
- [env.config.ts:69-74](../../../../src/config/env.config.ts#L69-L74)

## Conclusion

The in-app purchase integration leverages a robust provider abstraction and factory pattern to support Apple and Google seamlessly. The system validates receipts and subscriptions, enforces environment-aware behavior, and maintains accurate subscription states through webhooks. With clear separation of concerns, transactional persistence, and strong validation, the implementation is resilient and extensible.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Practical Examples

- Purchase initiation (Apple):
  - Client sends platform, productId, and receipt.
  - Backend verifies receipt, deduplicates, creates/updates subscription, and notifies the user.

- Purchase initiation (Google):
  - Client sends platform, productId, and purchaseToken.
  - Backend verifies subscription via Google API, deduplicates, creates/updates subscription, and notifies the user.

- Receipt verification (Apple):
  - Provider posts receipt to Apple endpoint, handles sandbox fallback, and returns standardized fields.

- Receipt verification (Google):
  - Provider queries Google API with purchaseToken, validates payment state, and returns standardized fields.

- Error handling:
  - Missing inputs, invalid states, and provider errors are surfaced with explicit messages.
  - Webhook handler gracefully handles malformed or non-subscription messages.

**Section sources**

- [controller.ts:7-24](../../../../src/modules/subscription/controller.ts#L7-L24)
- [service.ts:29-144](../../../../src/modules/subscription/service.ts#L29-L144)
- [apple-in-app-purchase.ts:8-39](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L8-L39)
- [google-in-app-purchase.ts:19-51](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L19-L51)
- [google-webhook.ts:37-142](../../../../src/modules/subscription/webhooks/google-webhook.ts#L37-L142)

### Sandbox Testing and Production Deployment

- Sandbox testing:
  - Apple: Use sandbox receipts; the provider automatically retries on sandbox when needed.
  - Google: Use test accounts and purchase tokens; environment is determined from provider fields.

- Production deployment:
  - Ensure environment variables are configured and validated at startup.
  - Use production endpoints for Apple and Google APIs.

**Section sources**

- [apple-in-app-purchase.ts:47-49](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L47-L49)
- [google-webhook.ts:48-55](../../../../src/modules/subscription/webhooks/google-webhook.ts#L48-L55)
- [env.config.ts:108-197](../../../../src/config/env.config.ts#L108-L197)

### Security Considerations

- Environment validation: Required environment variables are enforced at startup.
- Provider secrets: Apple shared secret and Google service account key are used securely; ensure they are stored and accessed according to best practices.
- Webhook authenticity: Google webhooks are decoded from base64; ensure upstream Pub/Sub configuration is correct and secure.

**Section sources**

- [env.config.ts:69-74](../../../../src/config/env.config.ts#L69-L74)
- [google-webhook.ts:44-46](../../../../src/modules/subscription/webhooks/google-webhook.ts#L44-L46)
