# Payment Provider Factory

<cite>
**Referenced Files in This Document**
- [index.ts](../../../../src/modules/subscription/in-app-purchase/index.ts)
- [factory.ts](../../../../src/modules/subscription/in-app-purchase/factory.ts)
- [apple-in-app-purchase.ts](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts)
- [google-in-app-purchase.ts](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts)
- [enums.ts](../../../../src/modules/subscription/enums.ts)
- [service.ts](../../../../src/modules/subscription/service.ts)
- [controller.ts](../../../../src/modules/subscription/controller.ts)
- [route.ts](../../../../src/modules/subscription/route.ts)
- [dto.ts](../../../../src/modules/subscription/dto.ts)
- [message.ts](../../../../src/modules/subscription/message.ts)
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

This document explains the payment provider factory pattern used for in-app subscription validation and cancellation across Apple and Google platforms. It details the InAppPurchase interface contract, provider implementations, factory initialization and selection logic, runtime configuration, and how the abstraction enables seamless switching between providers. It also covers subscription management benefits, unified error handling, consistent response formats, practical usage examples, provider switching scenarios, testing strategies, and extensibility patterns for future providers.

## Project Structure

The payment provider factory resides in the subscription module under in-app-purchase. It integrates with the subscription service and controller, and leverages environment configuration for runtime behavior. Webhook handlers complement the factory for asynchronous state updates (e.g., Google).

```mermaid
graph TB
subgraph "Subscription Module"
A["controller.ts"]
B["service.ts"]
C["route.ts"]
D["in-app-purchase/index.ts"]
E["in-app-purchase/factory.ts"]
F["in-app-purchase/apple-in-app-purchase.ts"]
G["in-app-purchase/google-in-app-purchase.ts"]
H["webhooks/factory.ts"]
I["webhooks/google-webhook.ts"]
J["enums.ts"]
K["dto.ts"]
L["message.ts"]
end
subgraph "Config"
M["env.config.ts"]
end
A --> B
B --> C
B --> E
E --> F
E --> G
B --> H
H --> I
B --> J
A --> K
B --> L
F --> M
G --> M
I --> M
```

**Diagram sources**

- [controller.ts:1-69](../../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:1-211](../../../../src/modules/subscription/service.ts#L1-L211)
- [route.ts:1-19](../../../../src/modules/subscription/route.ts#L1-L19)
- [index.ts:1-21](../../../../src/modules/subscription/in-app-purchase/index.ts#L1-L21)
- [factory.ts:1-18](../../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:1-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [factory.ts:1-16](../../../../src/modules/subscription/webhooks/factory.ts#L1-L16)
- [google-webhook.ts:1-160](../../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L160)
- [enums.ts:1-17](../../../../src/modules/subscription/enums.ts#L1-L17)
- [dto.ts:1-36](../../../../src/modules/subscription/dto.ts#L1-L36)
- [message.ts:1-73](../../../../src/modules/subscription/message.ts#L1-L73)
- [env.config.ts:1-198](../../../../src/config/env.config.ts#L1-L198)

**Section sources**

- [controller.ts:1-69](../../../../src/modules/subscription/controller.ts#L1-L69)
- [service.ts:1-211](../../../../src/modules/subscription/service.ts#L1-L211)
- [route.ts:1-19](../../../../src/modules/subscription/route.ts#L1-L19)
- [index.ts:1-21](../../../../src/modules/subscription/in-app-purchase/index.ts#L1-L21)
- [factory.ts:1-18](../../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [enums.ts:1-17](../../../../src/modules/subscription/enums.ts#L1-L17)
- [dto.ts:1-36](../../../../src/modules/subscription/dto.ts#L1-L36)
- [message.ts:1-73](../../../../src/modules/subscription/message.ts#L1-L73)
- [env.config.ts:1-198](../../../../src/config/env.config.ts#L1-L198)

## Core Components

- InAppPurchase interface defines the contract for verification and cancellation across providers.
- InAppPurchaseFactory selects the appropriate provider based on platform.
- AppleInAppPurchase implements Apple receipt validation and environment-aware endpoints.
- GoogleInAppPurchase implements Google subscriptions validation and cancellation via the Android Publisher API.
- SubscriptionService orchestrates purchase/cancellation flows using the factory.
- Webhook handlers (Google) keep subscription states synchronized.

Key responsibilities:

- Abstraction of provider differences behind a single interface.
- Consistent verification outputs and cancellation semantics.
- Unified error handling and response formats.
- Runtime configuration via environment variables.

**Section sources**

- [index.ts:1-21](../../../../src/modules/subscription/in-app-purchase/index.ts#L1-L21)
- [factory.ts:1-18](../../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:1-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [service.ts:1-211](../../../../src/modules/subscription/service.ts#L1-L211)
- [enums.ts:1-17](../../../../src/modules/subscription/enums.ts#L1-L17)

## Architecture Overview

The factory pattern decouples the subscription service from provider-specific logic. The service requests a provider via the factory using the platform identifier, then delegates verification and cancellation to the selected implementation. Webhooks complement the flow for asynchronous state changes (e.g., Google).

```mermaid
sequenceDiagram
participant Client as "Client"
participant Controller as "SubscriptionController"
participant Service as "SubscriptionService"
participant Factory as "InAppPurchaseFactory"
participant Provider as "InAppPurchase Provider"
participant Repo as "SubscriptionRepository"
Client->>Controller : "POST /subscription/purchase"
Controller->>Service : "purchase(userId, data)"
Service->>Factory : "get(platform)"
Factory-->>Service : "provider instance"
Service->>Provider : "verifySubscription({receipt|purchaseToken, productId})"
Provider-->>Service : "VerifySubscription"
Service->>Repo : "save(...)"
Repo-->>Service : "Subscription"
Service-->>Controller : "Subscription"
Controller-->>Client : "200 OK"
```

**Diagram sources**

- [controller.ts:6-24](../../../../src/modules/subscription/controller.ts#L6-L24)
- [service.ts:28-144](../../../../src/modules/subscription/service.ts#L28-L144)
- [factory.ts:11-17](../../../../src/modules/subscription/in-app-purchase/factory.ts#L11-L17)
- [index.ts:1-21](../../../../src/modules/subscription/in-app-purchase/index.ts#L1-L21)

## Detailed Component Analysis

### InAppPurchase Interface Contract

Defines the provider contract for verification and cancellation:

- verifySubscription: Validates a receipt or purchase token and returns normalized subscription details.
- cancel: Cancels a subscription when supported by the provider.

Consistent output shape ensures uniform handling downstream.

**Section sources**

- [index.ts:1-21](../../../../src/modules/subscription/in-app-purchase/index.ts#L1-L21)

### InAppPurchaseFactory

Static factory that maps platform identifiers to provider instances. Throws if no provider is registered for the given platform.

Selection logic:

- Platform.IOS → AppleInAppPurchase
- Platform.ANDROID → GoogleInAppPurchase

**Section sources**

- [factory.ts:1-18](../../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [enums.ts:8-11](../../../../src/modules/subscription/enums.ts#L8-L11)

### AppleInAppPurchase Implementation

Responsibilities:

- Validates Apple receipts using the Apple endpoint.
- Handles sandbox vs production environments.
- Implements retry logic for receipt validation status 21007.
- Returns a normalized VerifySubscription object.
- Throws on cancellation attempts (not supported programmatically).

Environment and configuration:

- Uses Apple shared secret and environment detection for endpoint selection.

**Section sources**

- [apple-in-app-purchase.ts:1-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [env.config.ts:41-46](../../../../src/config/env.config.ts#L41-L46)

### GoogleInAppPurchase Implementation

Responsibilities:

- Validates Google subscriptions via the Android Publisher API using a service account key.
- Normalizes subscription data into VerifySubscription.
- Supports cancellation via the Google API with defensive error handling.

Environment and configuration:

- Requires Google package name and service account key file path.

**Section sources**

- [google-in-app-purchase.ts:1-66](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [env.config.ts:38-40](../../../../src/config/env.config.ts#L38-L40)

### SubscriptionService Integration

Key flows:

- Purchase: Selects provider via factory, validates receipt/token, persists normalized subscription data, and emits notifications.
- Cancel: Selects provider and performs provider-specific cancellation (Google via API; Apple handled via webhooks).
- Webhook: Delegates Google webhook handling to a dedicated handler.

```mermaid
flowchart TD
Start(["Cancel Subscription"]) --> LoadSub["Load subscription by ID and user"]
LoadSub --> Found{"Found and not cancelled?"}
Found --> |No| Error["Throw error"]
Found --> |Yes| CheckPlatform{"Platform == ANDROID?"}
CheckPlatform --> |Yes| CallCancel["Call provider.cancel(productId, purchaseToken)"]
CheckPlatform --> |No| MarkCancelled["Mark as cancelled locally"]
CallCancel --> Save["Save subscription state"]
MarkCancelled --> Save
Save --> End(["Done"])
```

**Diagram sources**

- [service.ts:146-170](../../../../src/modules/subscription/service.ts#L146-L170)
- [factory.ts:11-17](../../../../src/modules/subscription/in-app-purchase/factory.ts#L11-L17)

**Section sources**

- [service.ts:28-170](../../../../src/modules/subscription/service.ts#L28-L170)
- [controller.ts:26-39](../../../../src/modules/subscription/controller.ts#L26-L39)

### Webhook Integration (Google)

The Google webhook handler:

- Decodes Pub/Sub base64 payload.
- Parses subscription notifications.
- Re-fetches latest subscription state from Google API.
- Updates local subscription statuses according to notification types.

```mermaid
sequenceDiagram
participant Google as "Google Play"
participant Handler as "GoogleWebhookService"
participant Repo as "SubscriptionRepository"
Google->>Handler : "Pub/Sub message (base64)"
Handler->>Handler : "Decode and parse payload"
Handler->>Handler : "fetchLatestSubscription()"
Handler->>Repo : "findByOriginalTransactionId()"
Repo-->>Handler : "Subscription"
Handler->>Handler : "Switch on notificationType"
Handler->>Repo : "save(updated subscription)"
```

**Diagram sources**

- [google-webhook.ts:36-160](../../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)
- [factory.ts:1-16](../../../../src/modules/subscription/webhooks/factory.ts#L1-L16)

**Section sources**

- [google-webhook.ts:1-160](../../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L160)
- [service.ts:176-179](../../../../src/modules/subscription/service.ts#L176-L179)

## Dependency Analysis

- SubscriptionService depends on InAppPurchaseFactory and repository utilities.
- Providers depend on external APIs and environment configuration.
- Webhook handlers depend on Google APIs and environment configuration.
- DTOs and messages define request/response contracts and localization.

```mermaid
graph LR
Service["SubscriptionService"] --> Factory["InAppPurchaseFactory"]
Factory --> Apple["AppleInAppPurchase"]
Factory --> Google["GoogleInAppPurchase"]
Service --> WebhookFactory["SubscriptionWebhookFactory"]
WebhookFactory --> GoogleWebhook["GoogleWebhookService"]
Apple --> Env["env.config.ts"]
Google --> Env
GoogleWebhook --> Env
```

**Diagram sources**

- [service.ts:17-17](../../../../src/modules/subscription/service.ts#L17-L17)
- [factory.ts:1-18](../../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [apple-in-app-purchase.ts:1-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L1-L51)
- [google-in-app-purchase.ts:1-66](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L1-L66)
- [factory.ts:1-16](../../../../src/modules/subscription/webhooks/factory.ts#L1-L16)
- [google-webhook.ts:1-160](../../../../src/modules/subscription/webhooks/google-webhook.ts#L1-L160)
- [env.config.ts:1-198](../../../../src/config/env.config.ts#L1-L198)

**Section sources**

- [service.ts:17-17](../../../../src/modules/subscription/service.ts#L17-L17)
- [factory.ts:1-18](../../../../src/modules/subscription/in-app-purchase/factory.ts#L1-L18)
- [factory.ts:1-16](../../../../src/modules/subscription/webhooks/factory.ts#L1-L16)
- [env.config.ts:1-198](../../../../src/config/env.config.ts#L1-L198)

## Performance Considerations

- Network latency: Both Apple and Google endpoints introduce latency; consider timeouts and retries (Apple retry on status 21007).
- Idempotency: Purchase and renewal logic checks for existing transactions to avoid duplicates.
- Batch updates: Webhooks re-fetch latest state to ensure consistency.
- Caching: Consider caching provider responses where safe and appropriate.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Missing environment variables: Ensure Apple and Google credentials are configured.
- Apple validation failures: Verify receipt data and shared secret; handle status 21007 by retrying sandbox endpoint.
- Google invalid subscription: Confirm purchase token, product ID, and package name.
- Cancellation errors (Google): Provider logs and continues local cancellation; investigate API errors.
- Duplicate purchases (Android): Enforce per-user linkage and detect existing transactions.

**Section sources**

- [env.config.ts:10-74](../../../../src/config/env.config.ts#L10-L74)
- [apple-in-app-purchase.ts:15-22](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L15-L22)
- [google-in-app-purchase.ts:25-37](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L25-L37)
- [service.ts:43-106](../../../../src/modules/subscription/service.ts#L43-L106)
- [google-webhook.ts:59-74](../../../../src/modules/subscription/webhooks/google-webhook.ts#L59-L74)

## Conclusion

The factory pattern cleanly abstracts provider differences, enabling seamless switching between Apple and Google payment systems. The InAppPurchase interface and normalized VerifySubscription output unify validation and cancellation logic, while environment-driven configuration supports development and production parity. The combination of synchronous validation and asynchronous webhooks ensures robust subscription lifecycle management.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Practical Usage Examples

- Purchase flow:
  - Client sends platform, productId, and either receipt (iOS) or purchaseToken (Android).
  - Controller delegates to service; service selects provider via factory and validates.
  - On success, service persists normalized subscription data and emits notifications.

- Provider switching scenario:
  - Change platform in request DTO to switch provider without altering service logic.
  - Factory resolves the correct provider automatically.

- Testing strategies:
  - Unit tests for provider implementations using mocked HTTP clients.
  - Integration tests validating end-to-end purchase and cancellation flows.
  - Webhook tests simulating Pub/Sub payloads and verifying state transitions.

**Section sources**

- [route.ts:8-16](../../../../src/modules/subscription/route.ts#L8-L16)
- [dto.ts:4-23](../../../../src/modules/subscription/dto.ts#L4-L23)
- [service.ts:28-144](../../../../src/modules/subscription/service.ts#L28-L144)

### Extensibility Patterns

To add a new provider:

- Implement the InAppPurchase interface.
- Register the provider in the factory mapping.
- Ensure environment configuration is in place.
- Add any necessary webhook handlers and integrate via factories.
- Maintain backward compatibility by preserving the interface contract and response normalization.

**Section sources**

- [index.ts:1-21](../../../../src/modules/subscription/in-app-purchase/index.ts#L1-L21)
- [factory.ts:6-9](../../../../src/modules/subscription/in-app-purchase/factory.ts#L6-L9)
- [enums.ts:8-11](../../../../src/modules/subscription/enums.ts#L8-L11)
