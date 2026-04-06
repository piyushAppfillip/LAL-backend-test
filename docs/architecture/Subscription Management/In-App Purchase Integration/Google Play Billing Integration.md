# Google Play Billing Integration

<cite>
**Referenced Files in This Document**
- [google-in-app-purchase.ts](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts)
- [apple-in-app-purchase.ts](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts)
- [factory.ts](../../../../src/modules/subscription/in-app-purchase/factory.ts)
- [index.ts](../../../../src/modules/subscription/in-app-purchase/index.ts)
- [google-webhook.ts](../../../../src/modules/subscription/webhooks/google-webhook.ts)
- [factory.ts](../../../../src/modules/subscription/webhooks/factory.ts)
- [index.ts](../../../../src/modules/subscription/webhooks/index.ts)
- [enums.ts](../../../../src/modules/subscription/enums.ts)
- [model.ts](../../../../src/modules/subscription/model.ts)
- [service.ts](../../../../src/modules/subscription/service.ts)
- [controller.ts](../../../../src/modules/subscription/controller.ts)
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

This document explains the Google Play Store in-app purchase integration implemented in the backend. It covers purchase token validation, subscription verification, receipt processing, and Google Play Developer API integration using a service account. It also documents the webhook-driven subscription lifecycle updates, handling of different purchase types, security considerations, and operational guidance.

## Project Structure

The Google Play integration is organized under the subscription module with clear separation of concerns:

- In-app purchase validators (Android via Google Play, iOS via Apple)
- Webhook handlers for Google Play notifications
- Shared interfaces and factories for platform abstraction
- Domain model and service orchestration
- Controller endpoints for client integrations

```mermaid
graph TB
subgraph "Subscription Module"
SVC["SubscriptionService<br/>purchase(), cancel(), listenGoogleWebhookEvents()"]
CTRL["SubscriptionController<br/>purchase(), cancel(), listenGoogleWebhookEvents()"]
ENUMS["Enums<br/>Platform, SubscriptionStatus, Environment"]
MODEL["Subscription Model<br/>Entity fields for billing cycles, tokens, flags"]
end
subgraph "Validators"
GIP["GoogleInAppPurchase<br/>verifySubscription(), cancel()"]
AIP["AppleInAppPurchase<br/>verifySubscription(), cancel()"]
IFACE["InAppPurchase Interface"]
FACT_IAP["InAppPurchaseFactory"]
end
subgraph "Webhooks"
GW["GoogleWebhookService<br/>handle()"]
SWH_IFACE["SubscriptionWebhook Interface"]
FACT_WEBHOOK["SubscriptionWebhookFactory"]
end
subgraph "External APIs"
GP["Google Play Developer API"]
AX["Apple App Store Receipt Verification"]
end
CTRL --> SVC
SVC --> FACT_IAP
SVC --> FACT_WEBHOOK
FACT_IAP --> GIP
FACT_IAP --> AIP
GIP --> GP
GW --> GP
AIP --> AX
SVC --> MODEL
SVC --> ENUMS
```

**Diagram sources**

- [service.ts:28-211](../../../../src/modules/subscription/service.ts#L28-L211)
- [controller.ts:6-69](../../../../src/modules/subscription/controller.ts#L6-L69)
- [enums.ts:1-17](../../../../src/modules/subscription/enums.ts#L1-L17)
- [model.ts:5-63](../../../../src/modules/subscription/model.ts#L5-L63)
- [google-in-app-purchase.ts:18-65](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L18-L65)
- [apple-in-app-purchase.ts:7-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L7-L51)
- [factory.ts:11-17](../../../../src/modules/subscription/in-app-purchase/factory.ts#L11-L17)
- [google-webhook.ts:36-160](../../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)
- [factory.ts:9-15](../../../../src/modules/subscription/webhooks/factory.ts#L9-L15)

**Section sources**

- [service.ts:28-211](../../../../src/modules/subscription/service.ts#L28-L211)
- [controller.ts:6-69](../../../../src/modules/subscription/controller.ts#L6-L69)
- [enums.ts:1-17](../../../../src/modules/subscription/enums.ts#L1-L17)
- [model.ts:5-63](../../../../src/modules/subscription/model.ts#L5-L63)

## Core Components

- GoogleInAppPurchase: Validates Google Play subscriptions using the Google Play Developer API with a service account, returning normalized subscription details.
- AppleInAppPurchase: Validates Apple receipts via Apple’s verification endpoints, handling sandbox/production routing.
- GoogleWebhookService: Processes Google Play Pub/Sub notifications, reconciles local state, and updates subscription records.
- SubscriptionService: Orchestrates purchase validation, deduplication, and lifecycle transitions; coordinates with repositories and notification producers.
- SubscriptionController: Exposes HTTP endpoints for purchase initiation, cancellation, and webhook event ingestion.
- Factories: Platform-agnostic factories select the appropriate validator or webhook handler.

**Section sources**

- [google-in-app-purchase.ts:18-65](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L18-L65)
- [apple-in-app-purchase.ts:7-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L7-L51)
- [google-webhook.ts:36-160](../../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)
- [service.ts:28-211](../../../../src/modules/subscription/service.ts#L28-L211)
- [controller.ts:6-69](../../../../src/modules/subscription/controller.ts#L6-L69)
- [factory.ts:11-17](../../../../src/modules/subscription/in-app-purchase/factory.ts#L11-L17)
- [factory.ts:9-15](../../../../src/modules/subscription/webhooks/factory.ts#L9-L15)

## Architecture Overview

The system integrates with Google Play Developer API and Apple App Store via dedicated validators. Subscriptions are represented by a domain model with billing cycle dates, purchase tokens, and flags. Webhooks keep local state synchronized with Google’s authoritative source.

```mermaid
sequenceDiagram
participant Client as "Client App"
participant Controller as "SubscriptionController"
participant Service as "SubscriptionService"
participant Factory as "InAppPurchaseFactory"
participant Validator as "GoogleInAppPurchase"
participant DevAPI as "Google Play Developer API"
participant Repo as "SubscriptionRepository"
Client->>Controller : POST /subscription/purchase
Controller->>Service : purchase(userId, payload)
Service->>Factory : get(platform=ANDROID)
Factory-->>Service : GoogleInAppPurchase
Service->>Validator : verifySubscription({productId, purchaseToken})
Validator->>DevAPI : purchases.subscriptions.get(package, subId, token)
DevAPI-->>Validator : Subscription data
Validator-->>Service : {originalTransactionId, billingCycleStart/end,<br/>isTrial, environment, rawResponse}
Service->>Repo : findByOriginalTransactionId(...)
alt Existing subscription
Service->>Repo : save(updated fields)
else New subscription
Service->>Repo : save(new entity)
end
Service-->>Controller : Subscription
Controller-->>Client : {subscription}
```

**Diagram sources**

- [controller.ts:7-24](../../../../src/modules/subscription/controller.ts#L7-L24)
- [service.ts:29-144](../../../../src/modules/subscription/service.ts#L29-L144)
- [factory.ts:11-17](../../../../src/modules/subscription/in-app-purchase/factory.ts#L11-L17)
- [google-in-app-purchase.ts:18-51](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L18-L51)

## Detailed Component Analysis

### GoogleInAppPurchase Implementation

- Purpose: Validate Google Play subscriptions using the Google Play Developer API with a service account.
- Key behaviors:
  - Requires purchaseToken and productId.
  - Calls purchases.subscriptions.get with packageName, subscriptionId, and token.
  - Enforces expiry presence and payment state checks.
  - Normalizes response into VerifySubscription with billing cycle dates, trial flags, environment, and raw data.

```mermaid
classDiagram
class InAppPurchase {
+verifySubscription(input) VerifySubscription
+cancel(productId, purchaseToken) void
}
class GoogleInAppPurchase {
+verifySubscription(input) VerifySubscription
+cancel(productId, purchaseToken) void
}
InAppPurchase <|.. GoogleInAppPurchase
```

**Diagram sources**

- [index.ts:1-21](../../../../src/modules/subscription/in-app-purchase/index.ts#L1-L21)
- [google-in-app-purchase.ts:18-65](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L18-L65)

**Section sources**

- [google-in-app-purchase.ts:18-51](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L18-L51)

### Purchase Validation Workflow

- Input: productId and purchaseToken for Android; receipt for iOS.
- Validation steps:
  - Fetch latest subscription state from Google Play Developer API.
  - Check expiry and payment state.
  - Map to VerifySubscription fields.
  - Deduplicate by originalTransactionId and update or create subscription record.

```mermaid
flowchart TD
Start(["Start"]) --> CheckToken["Check purchaseToken present"]
CheckToken --> |Missing| ErrToken["Throw error"]
CheckToken --> |Present| CallAPI["Call purchases.subscriptions.get"]
CallAPI --> ParseResp["Parse response data"]
ParseResp --> HasExpiry{"Has expiryTimeMillis?"}
HasExpiry --> |No| ErrInvalid["Throw invalid subscription"]
HasExpiry --> |Yes| PaymentState{"paymentState == pending?"}
PaymentState --> |Yes| ErrPending["Throw pending payment"]
PaymentState --> |No| MapFields["Map to VerifySubscription"]
MapFields --> End(["Return validated subscription"])
```

**Diagram sources**

- [google-in-app-purchase.ts:25-51](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L25-L51)

**Section sources**

- [google-in-app-purchase.ts:25-51](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L25-L51)

### Subscription Webhook Handling

- Purpose: Keep local subscription state aligned with Google’s authoritative state.
- Steps:
  - Decode base64 Pub/Sub message.
  - Extract subscriptionNotification fields.
  - Re-fetch latest state from Google Play Developer API.
  - Find local subscription by originalTransactionId.
  - Apply state transitions based on notificationType (renewed, canceled, on-hold, expired, etc.).
  - Persist updated subscription.

```mermaid
sequenceDiagram
participant PubSub as "Google Pub/Sub"
participant Handler as "GoogleWebhookService"
participant DevAPI as "Google Play Developer API"
participant Repo as "SubscriptionRepository"
PubSub->>Handler : Base64-encoded payload
Handler->>Handler : decode + parse
Handler->>DevAPI : purchases.subscriptions.get(package, subId, token)
DevAPI-->>Handler : Latest subscription data
Handler->>Repo : findByOriginalTransactionId(orderId)
Repo-->>Handler : Subscription
Handler->>Handler : Switch(notificationType)
Handler->>Repo : save(updated subscription)
```

**Diagram sources**

- [google-webhook.ts:36-160](../../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)

**Section sources**

- [google-webhook.ts:36-160](../../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)

### Handling One-Time Purchases vs Subscriptions

- Current implementation focuses on subscriptions:
  - GoogleInAppPurchase supports subscription verification and cancellation.
  - AppleInAppPurchase supports receipt verification for auto-renewable subscriptions.
- One-time purchases are not handled in the current codebase; they would require a separate path similar to subscriptions but without recurring billing cycle fields.

**Section sources**

- [google-in-app-purchase.ts:18-65](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L18-L65)
- [apple-in-app-purchase.ts:7-51](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L7-L51)

### Purchase Token Processing and Cancellation Detection

- Purchase token processing:
  - GoogleInAppPurchase verifies purchaseToken against Google Play Developer API.
  - SubscriptionService deduplicates by originalTransactionId and updates billing cycles.
- Cancellation detection:
  - Webhook handles SUBSCRIPTION_CANCELED and other terminal states.
  - SubscriptionService marks local cancellation and disables auto-renew.

**Section sources**

- [google-in-app-purchase.ts:25-51](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L25-L51)
- [google-webhook.ts:76-138](../../../../src/modules/subscription/webhooks/google-webhook.ts#L76-L138)
- [service.ts:146-170](../../../../src/modules/subscription/service.ts#L146-L170)

## Dependency Analysis

- Platform abstraction:
  - InAppPurchaseFactory selects GoogleInAppPurchase for Android and AppleInAppPurchase for iOS.
  - SubscriptionWebhookFactory selects GoogleWebhookService for Android.
- External dependencies:
  - Google Play Developer API via googleapis with service account authentication.
  - Apple receipt verification via HTTPS endpoints.
- Internal dependencies:
  - SubscriptionService depends on repositories and factories.
  - Controller delegates to Service.

```mermaid
graph LR
FactoryIAP["InAppPurchaseFactory"] --> GoogleIAP["GoogleInAppPurchase"]
FactoryIAP --> AppleIAP["AppleInAppPurchase"]
FactoryWebhook["SubscriptionWebhookFactory"] --> GoogleWebhook["GoogleWebhookService"]
Service["SubscriptionService"] --> FactoryIAP
Service --> FactoryWebhook
Controller["SubscriptionController"] --> Service
GoogleIAP --> GoogleAPI["Google Play Developer API"]
AppleIAP --> AppleAPI["Apple Receipt Verification"]
```

**Diagram sources**

- [factory.ts:11-17](../../../../src/modules/subscription/in-app-purchase/factory.ts#L11-L17)
- [factory.ts:9-15](../../../../src/modules/subscription/webhooks/factory.ts#L9-L15)
- [service.ts:16-17](../../../../src/modules/subscription/service.ts#L16-L17)
- [controller.ts:2-3](../../../../src/modules/subscription/controller.ts#L2-L3)

**Section sources**

- [factory.ts:11-17](../../../../src/modules/subscription/in-app-purchase/factory.ts#L11-L17)
- [factory.ts:9-15](../../../../src/modules/subscription/webhooks/factory.ts#L9-L15)
- [service.ts:16-17](../../../../src/modules/subscription/service.ts#L16-L17)
- [controller.ts:2-3](../../../../src/modules/subscription/controller.ts#L2-L3)

## Performance Considerations

- Minimize redundant API calls:
  - Use the webhook to reconcile state instead of polling Google Play Developer API.
  - Cache short-lived responses only if necessary; rely on webhook for timely updates.
- Batch and deduplicate:
  - Deduplicate by originalTransactionId to avoid duplicate subscriptions.
- Network timeouts:
  - Configure reasonable timeouts for external API calls; handle retries gracefully.
- Concurrency:
  - Use database transactions for purchase and webhook updates to prevent race conditions.

## Troubleshooting Guide

- Missing environment variables:
  - Ensure GOOGLE_PACKAGE_NAME is set for Google Play integration.
  - Ensure service account key path resolves correctly.
- Purchase token errors:
  - Verify purchaseToken validity and productId mapping.
  - Confirm the token belongs to the configured package name.
- Payment state issues:
  - Pending payments are rejected; wait for payment completion.
- Webhook decoding failures:
  - Confirm Pub/Sub message contains base64 data and parses to JSON.
  - Ensure subscriptionNotification exists and contains required fields.
- Cancellation handling:
  - Google cancel via API is attempted; failures are logged but local cancellation proceeds.

**Section sources**

- [env.config.ts:10-74](../../../../src/config/env.config.ts#L10-L74)
- [google-in-app-purchase.ts:25-37](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L25-L37)
- [google-webhook.ts:37-65](../../../../src/modules/subscription/webhooks/google-webhook.ts#L37-L65)
- [service.ts:159-163](../../../../src/modules/subscription/service.ts#L159-L163)

## Conclusion

The backend implements a robust Google Play billing integration with explicit service account authentication, strict validation of purchase tokens, and a webhook-driven reconciliation mechanism. The design cleanly separates platform-specific logic behind shared interfaces and factories, enabling straightforward extension for one-time purchases and additional platforms.

## Appendices

### Environment Variables and Credentials

- Required environment variables for Google Play:
  - GOOGLE_PACKAGE_NAME: Android package name used for API calls.
  - Service account key file path resolved from code; ensure file accessibility.
- Apple credentials:
  - Apple receipt verification uses a shared secret; configure accordingly.

**Section sources**

- [env.config.ts:10-74](../../../../src/config/env.config.ts#L10-L74)
- [google-in-app-purchase.ts:6-9](../../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts#L6-L9)
- [google-webhook.ts:24-27](../../../../src/modules/subscription/webhooks/google-webhook.ts#L24-L27)

### Data Model Fields for Subscriptions

- Key fields used for billing cycles, tokens, flags, and environment:
  - productId, platform, status, originalTransactionId, latestReceipt, purchaseToken, billingCycleStart, billingCycleEnd, cancelledAt, autoRenewStatus, isTrial, isTrialTaken, trialEndsAt, environment, metadata.

**Section sources**

- [model.ts:14-61](../../../../src/modules/subscription/model.ts#L14-L61)
