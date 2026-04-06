# Webhook Processing System

<cite>
**Referenced Files in This Document**
- [index.ts](../../../src/modules/subscription/webhooks/index.ts)
- [factory.ts](../../../src/modules/subscription/webhooks/factory.ts)
- [google-webhook.ts](../../../src/modules/subscription/webhooks/google-webhook.ts)
- [controller.ts](../../../src/modules/subscription/controller.ts)
- [service.ts](../../../src/modules/subscription/service.ts)
- [route.ts](../../../src/modules/subscription/route.ts)
- [enums.ts](../../../src/modules/subscription/enums.ts)
- [repo.ts](../../../src/modules/subscription/repo.ts)
- [model.ts](../../../src/modules/subscription/model.ts)
- [google-in-app-purchase.ts](../../../src/modules/subscription/in-app-purchase/google-in-app-purchase.ts)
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

This document explains the webhook processing system for subscription status updates and payment notifications, focusing on the factory pattern implementation for handling different payment provider notifications. It covers Google Play Store webhook processing, including signature verification, notification parsing, and subscription state management. It also documents security measures, the webhook lifecycle, practical examples, error scenarios, retry mechanisms, debugging, monitoring, and payload structures.

## Project Structure

The webhook system resides under the subscription module and integrates with the Express router, controller, service, and repositories. The Google Play webhook handler implements a factory-dispatched interface and interacts with the Google Play Developer API to reconcile subscription states.

```mermaid
graph TB
subgraph "Subscription Module"
R["Route: POST /webhooks/google"]
C["Controller: listenGoogleWebhookEvents"]
S["Service: listenGoogleWebhookEvents"]
F["Factory: SubscriptionWebhookFactory"]
I["Interface: SubscriptionWebhook"]
G["Handler: GoogleWebhookService"]
Repo["Repository: subscriptionRepository"]
Model["Model: Subscription"]
end
R --> C
C --> S
S --> F
F --> G
G --> Repo
Repo --> Model
```

**Diagram sources**

- [route.ts:16](../../../src/modules/subscription/route.ts#L16)
- [controller.ts:55-65](../../../src/modules/subscription/controller.ts#L55-L65)
- [service.ts:176-179](../../../src/modules/subscription/service.ts#L176-L179)
- [factory.ts:9-15](../../../src/modules/subscription/webhooks/factory.ts#L9-L15)
- [index.ts:1-3](../../../src/modules/subscription/webhooks/index.ts#L1-L3)
- [google-webhook.ts:36-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [model.ts:1-63](../../../src/modules/subscription/model.ts#L1-L63)

**Section sources**

- [route.ts:16](../../../src/modules/subscription/route.ts#L16)
- [controller.ts:55-65](../../../src/modules/subscription/controller.ts#L55-L65)
- [service.ts:176-179](../../../src/modules/subscription/service.ts#L176-L179)
- [factory.ts:9-15](../../../src/modules/subscription/webhooks/factory.ts#L9-L15)
- [index.ts:1-3](../../../src/modules/subscription/webhooks/index.ts#L1-L3)
- [google-webhook.ts:36-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [model.ts:1-63](../../../src/modules/subscription/model.ts#L1-L63)

## Core Components

- SubscriptionWebhook interface defines the contract for webhook handlers.
- SubscriptionWebhookFactory provides platform-specific handlers via a factory.
- GoogleWebhookService implements the Google Play webhook logic, including decoding Pub/Sub messages, fetching latest subscription state from Google, and updating local subscription records.
- Controller and Service orchestrate the webhook flow and delegate to the factory-selected handler.
- Repository and Model encapsulate persistence and schema for subscriptions.

Key responsibilities:

- Decoding and validating incoming webhook payloads.
- Resolving subscriptions via original transaction identifiers.
- Reconciling subscription states against Google’s authoritative data.
- Persisting state changes and logging outcomes.

**Section sources**

- [index.ts:1-3](../../../src/modules/subscription/webhooks/index.ts#L1-L3)
- [factory.ts:9-15](../../../src/modules/subscription/webhooks/factory.ts#L9-L15)
- [google-webhook.ts:36-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)
- [controller.ts:55-65](../../../src/modules/subscription/controller.ts#L55-L65)
- [service.ts:176-179](../../../src/modules/subscription/service.ts#L176-L179)
- [repo.ts:19-34](../../../src/modules/subscription/repo.ts#L19-L34)
- [model.ts:5-62](../../../src/modules/subscription/model.ts#L5-L62)

## Architecture Overview

The webhook pipeline follows a clean separation of concerns:

- HTTP endpoint receives the Google Pub/Sub message.
- Controller delegates to Service.
- Service selects the appropriate handler via Factory.
- Handler decodes the payload, queries Google for authoritative state, resolves the local subscription, applies state transitions, and persists changes.

```mermaid
sequenceDiagram
participant G as "Google Play Pub/Sub"
participant E as "Express Endpoint"
participant Ctrl as "SubscriptionController"
participant Svc as "SubscriptionService"
participant Fac as "SubscriptionWebhookFactory"
participant H as "GoogleWebhookService"
participant Repo as "subscriptionRepository"
participant DB as "Database"
G->>E : "POST /subscription/webhooks/google"
E->>Ctrl : "listenGoogleWebhookEvents(req)"
Ctrl->>Svc : "listenGoogleWebhookEvents(req.body)"
Svc->>Fac : "get(ANDROID)"
Fac-->>Svc : "GoogleWebhookService"
Svc->>H : "handle(body)"
H->>H : "Decode base64, parse JSON"
H->>H : "Fetch latest state from Google"
H->>Repo : "findByOriginalTransactionId(orderId)"
Repo-->>H : "Subscription"
H->>H : "Apply state transition"
H->>Repo : "save(subscription)"
Repo->>DB : "Persist"
H-->>Svc : "Promise resolved"
Svc-->>Ctrl : "OK"
Ctrl-->>E : "200 OK"
```

**Diagram sources**

- [route.ts:16](../../../src/modules/subscription/route.ts#L16)
- [controller.ts:55-65](../../../src/modules/subscription/controller.ts#L55-L65)
- [service.ts:176-179](../../../src/modules/subscription/service.ts#L176-L179)
- [factory.ts:9-15](../../../src/modules/subscription/webhooks/factory.ts#L9-L15)
- [google-webhook.ts:36-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)
- [repo.ts:19-34](../../../src/modules/subscription/repo.ts#L19-L34)

## Detailed Component Analysis

### Google Play Webhook Handler

The GoogleWebhookService handles subscription notifications published by Google Play. It expects a Pub/Sub-wrapped message containing a base64-encoded payload. It decodes the payload, extracts subscription notification fields, re-fetches the latest subscription state from Google, locates the local subscription by original transaction ID, and applies state transitions based on the notification type.

```mermaid
flowchart TD
Start(["Entry: handle(body)"]) --> CheckMsg["Check message.data exists"]
CheckMsg --> |Missing| WarnNoData["Log warning and return"]
CheckMsg --> |Present| Decode["Decode base64 to UTF-8"]
Decode --> Parse["Parse JSON payload"]
Parse --> HasSubNotif{"Has subscriptionNotification?"}
HasSubNotif --> |No| Skip["Log and skip"]
HasSubNotif --> |Yes| Extract["Extract purchaseToken, subscriptionId, notificationType"]
Extract --> Fetch["Call Google API purchases.subscriptions.get()"]
Fetch --> HasOrderId{"Has orderId?"}
HasOrderId --> |No| WarnNoOrder["Log and return"]
HasOrderId --> |Yes| FindSub["Find subscription by originalTransactionId"]
FindSub --> Found{"Found subscription?"}
Found --> |No| WarnNotFound["Log and return"]
Found --> |Yes| Switch["Switch on notificationType"]
Switch --> ActiveStates["Renewed/Recovered/Restarted<br/>Set ACTIVE, renew=true, reset cancellation"]
Switch --> Canceled["Canceled<br/>Set CANCELLED, renew=false, set cancelledAt"]
Switch --> Grace["Grace Period<br/>Stay ACTIVE, log warning"]
Switch --> OnHold["On Hold<br/>Set EXPIRED, renew=false, end billing cycle"]
Switch --> Expired["Expired<br/>Set EXPIRED"]
Switch --> Revoked["Revoked<br/>Set EXPIRED, renew=false, end cycle, set cancelledAt"]
Switch --> Paused["Paused<br/>Set CANCELLED, renew=false, end cycle"]
Switch --> Default["Unhandled type<br/>Log and return"]
ActiveStates --> Save["Save subscription"]
Canceled --> Save
Grace --> Save
OnHold --> Save
Expired --> Save
Revoked --> Save
Paused --> Save
Default --> End(["Exit"])
Save --> Log["Log outcome"]
Log --> End
WarnNoData --> End
Skip --> End
WarnNoOrder --> End
WarnNotFound --> End
```

**Diagram sources**

- [google-webhook.ts:36-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)

**Section sources**

- [google-webhook.ts:36-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)

### Factory Pattern for Webhook Handlers

The SubscriptionWebhookFactory maps platform identifiers to concrete webhook handlers. Currently, Android uses GoogleWebhookService. The factory throws an error if a handler is missing for a given platform.

```mermaid
classDiagram
class SubscriptionWebhook {
<<interface>>
+handle(body : any) Promise~void~
}
class SubscriptionWebhookFactory {
+get(platform : Platform) SubscriptionWebhook
}
class GoogleWebhookService {
+handle(body : any) Promise~void~
-fetchLatestSubscription(subscriptionId : string, purchaseToken : string) Promise~any~
}
class Platform {
<<enum>>
+IOS
+ANDROID
}
SubscriptionWebhookFactory --> GoogleWebhookService : "maps ANDROID"
GoogleWebhookService ..|> SubscriptionWebhook : "implements"
```

**Diagram sources**

- [index.ts:1-3](../../../src/modules/subscription/webhooks/index.ts#L1-L3)
- [factory.ts:9-15](../../../src/modules/subscription/webhooks/factory.ts#L9-L15)
- [google-webhook.ts:36-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)
- [enums.ts:8-11](../../../src/modules/subscription/enums.ts#L8-L11)

**Section sources**

- [factory.ts:9-15](../../../src/modules/subscription/webhooks/factory.ts#L9-L15)
- [index.ts:1-3](../../../src/modules/subscription/webhooks/index.ts#L1-L3)
- [enums.ts:8-11](../../../src/modules/subscription/enums.ts#L8-L11)

### Controller and Service Orchestration

The controller exposes a POST endpoint for Google webhooks and forwards the request body to the service. The service selects the handler via the factory and invokes it. The service also manages transaction boundaries for purchase operations and exposes a method to listen to Google webhook events.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Router as "Route"
participant Controller as "SubscriptionController"
participant Service as "SubscriptionService"
participant Factory as "SubscriptionWebhookFactory"
participant Handler as "GoogleWebhookService"
Client->>Router : "POST /subscription/webhooks/google"
Router->>Controller : "listenGoogleWebhookEvents"
Controller->>Service : "listenGoogleWebhookEvents(req.body)"
Service->>Factory : "get(ANDROID)"
Factory-->>Service : "GoogleWebhookService"
Service->>Handler : "handle(body)"
Handler-->>Service : "done"
Service-->>Controller : "OK"
Controller-->>Client : "200 OK"
```

**Diagram sources**

- [route.ts:16](../../../src/modules/subscription/route.ts#L16)
- [controller.ts:55-65](../../../src/modules/subscription/controller.ts#L55-L65)
- [service.ts:176-179](../../../src/modules/subscription/service.ts#L176-L179)
- [factory.ts:9-15](../../../src/modules/subscription/webhooks/factory.ts#L9-L15)
- [google-webhook.ts:36-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)

**Section sources**

- [controller.ts:55-65](../../../src/modules/subscription/controller.ts#L55-L65)
- [service.ts:176-179](../../../src/modules/subscription/service.ts#L176-L179)
- [route.ts:16](../../../src/modules/subscription/route.ts#L16)

### Subscription State Model and Persistence

The Subscription entity stores platform, status, billing cycles, cancellation timestamps, auto-renew status, trial flags, environment, and metadata. The repository supports saving, finding by original transaction ID (with partial matching), and checking active subscriptions.

```mermaid
erDiagram
SUBSCRIPTIONS {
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
USERS ||--|| SUBSCRIPTIONS : "belongs to"
```

**Diagram sources**

- [model.ts:5-62](../../../src/modules/subscription/model.ts#L5-L62)

**Section sources**

- [model.ts:5-62](../../../src/modules/subscription/model.ts#L5-L62)
- [repo.ts:19-34](../../../src/modules/subscription/repo.ts#L19-L34)

## Dependency Analysis

- Controller depends on Service.
- Service depends on Factory and Repository.
- Factory depends on GoogleWebhookService.
- GoogleWebhookService depends on Repository and Google APIs.
- Repository depends on TypeORM and the Subscription entity.

```mermaid
graph LR
Ctrl["SubscriptionController"] --> Svc["SubscriptionService"]
Svc --> Fac["SubscriptionWebhookFactory"]
Fac --> GWS["GoogleWebhookService"]
GWS --> Repo["subscriptionRepository"]
Repo --> Model["Subscription"]
```

**Diagram sources**

- [controller.ts:55-65](../../../src/modules/subscription/controller.ts#L55-L65)
- [service.ts:176-179](../../../src/modules/subscription/service.ts#L176-L179)
- [factory.ts:9-15](../../../src/modules/subscription/webhooks/factory.ts#L9-L15)
- [google-webhook.ts:36-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [model.ts:1-63](../../../src/modules/subscription/model.ts#L1-L63)

**Section sources**

- [controller.ts:55-65](../../../src/modules/subscription/controller.ts#L55-L65)
- [service.ts:176-179](../../../src/modules/subscription/service.ts#L176-L179)
- [factory.ts:9-15](../../../src/modules/subscription/webhooks/factory.ts#L9-L15)
- [google-webhook.ts:36-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)
- [repo.ts:1-63](../../../src/modules/subscription/repo.ts#L1-L63)
- [model.ts:1-63](../../../src/modules/subscription/model.ts#L1-L63)

## Performance Considerations

- Minimize external API calls by re-fetching only when necessary and caching short-lived data where feasible.
- Batch updates and avoid redundant writes by checking current state before persisting.
- Use database transactions for atomicity when updating related entities.
- Monitor Google API quotas and implement backoff strategies for rate limiting.
- Keep webhook handlers synchronous and lightweight; offload heavy tasks to background jobs if needed.

## Troubleshooting Guide

Common issues and resolutions:

- Missing message data: Ensure the payload includes a base64-encoded message field from Google Pub/Sub.
- Non-subscription notifications: Handler skips payloads without subscription notifications; verify the notification type.
- Missing orderId: If the Google API response lacks an order identifier, the handler logs and exits; confirm the purchase token and subscription ID.
- Subscription not found: If no local subscription matches the original transaction ID, the handler logs and exits; verify transaction deduplication and indexing.
- Unhandled notification types: Unknown types are logged and skipped; update handler to support new types.
- Google API errors: Inspect thrown errors and logs; ensure credentials and package name are configured correctly.
- Endpoint protection: Add authentication and rate limiting at the gateway or middleware level to protect the webhook endpoint.

Operational tips:

- Enable structured logging around decode, fetch, and save steps.
- Add metrics for webhook throughput, error rates, and latency.
- Implement dead-letter queues or retry mechanisms for transient failures.
- Validate payloads against known schemas before processing.

**Section sources**

- [google-webhook.ts:36-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)
- [controller.ts:63-64](../../../src/modules/subscription/controller.ts#L63-L64)

## Conclusion

The webhook processing system leverages a factory pattern to dispatch platform-specific handlers, with Google Play as the primary implementation. It validates incoming payloads, reconciles state with Google’s authoritative API, and persists updates atomically. Robust logging, error handling, and monitoring are essential for reliable operation.

## Appendices

### Supported Event Types and State Transitions

- Renewed/Recovered/Restarted: Set status to active, enable auto-renew, clear cancellation, update billing cycle.
- Canceled: Mark as cancelled, disable auto-renew, record cancellation timestamp.
- Grace Period: Remain active during grace; log warning.
- On Hold: Set expired, disable auto-renew, end billing cycle immediately.
- Expired: Set expired.
- Revoked: Set expired, disable auto-renew, end cycle, set cancellation timestamp.
- Paused: Set cancelled, disable auto-renew, end billing cycle.

**Section sources**

- [google-webhook.ts:76-138](../../../src/modules/subscription/webhooks/google-webhook.ts#L76-L138)

### Payload Structures

- Expected wrapper: Google Pub/Sub message with a base64-encoded payload.
- Decoded payload: Contains a subscription notification object with fields such as subscriptionId, purchaseToken, and notificationType.
- Google API response: Includes orderId, startTimeMillis, expiryTimeMillis, paymentState, and purchaseType.

**Section sources**

- [google-webhook.ts:36-160](../../../src/modules/subscription/webhooks/google-webhook.ts#L36-L160)

### Security Measures

- Endpoint protection: Apply authentication and rate limiting at the ingress or middleware layer.
- Signature verification: Implement HMAC signature validation using shared secrets if required by the provider.
- Least privilege: Restrict Google API permissions to the minimum required scope.
- Secrets management: Store keys and tokens securely and rotate them periodically.

[No sources needed since this section provides general guidance]

### Retry Mechanisms

- Idempotency: Ensure handler logic is idempotent; repeated deliveries should not cause inconsistent state.
- Dead letter queue: Route repeated failures to a queue for manual inspection.
- Backoff: Implement exponential backoff for transient errors from external APIs.

[No sources needed since this section provides general guidance]
