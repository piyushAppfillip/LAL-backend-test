# Delivery Channels & Integration

<cite>
**Referenced Files in This Document**
- [notification.service.ts](../../../src/modules/notification/service.ts)
- [notification.model.ts](../../../src/modules/notification/model.ts)
- [notification.repo.ts](../../../src/modules/notification/repo.ts)
- [notification.controller.ts](../../../src/modules/notification/controller.ts)
- [notification.route.ts](../../../src/modules/notification/route.ts)
- [notification.queue.ts](../../../src/queues/notification/notification.queue.ts)
- [notification.consumer.ts](../../../src/queues/notification/notification.consumer.ts)
- [notification.producer.ts](../../../src/queues/notification/notification.producer.ts)
- [factory.ts](../../../src/queues/notification/factory.ts)
- [notification.handlers.ts](../../../src/queues/notification/notification.handlers.ts)
- [firebase.config.ts](../../../src/config/firebase.config.ts)
- [email.config.ts](../../../src/config/email.config.ts)
- [email.util.ts](../../../src/utils/email.util.ts)
- [email-template.util.ts](../../../src/utils/email-template.util.ts)
- [notification-tokens.service.ts](../../../src/modules/user/notification-tokens/service.ts)
- [notification-tokens.model.ts](../../../src/modules/user/notification-tokens/model.ts)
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

This document explains the notification delivery channels in the LAL platform, focusing on:

- Push notifications via Firebase Admin
- Email delivery through Nodemailer (configured for Gmail SMTP)
- In-app message notifications stored locally in the database

It documents channel-specific implementation patterns, configuration requirements, integration points, token management for push notifications, email template processing, and in-app message persistence. It also covers channel selection logic, delivery attempts, fallback mechanisms, error handling, retry policies, and delivery status tracking.

## Project Structure

The notification system is composed of:

- A queue subsystem (BullMQ) that orchestrates asynchronous jobs
- A factory that selects one or more handlers per job
- Handlers implementing channel-specific logic
- Supporting services for push tokens and in-app persistence
- Utilities for email sending and templating
- A lightweight in-app notification retrieval API

```mermaid
graph TB
subgraph "API Layer"
RC["Route '/all' -> Controller -> Service"]
end
subgraph "Queue Layer"
PQ["Producer adds jobs"]
Q["BullMQ Queue 'notifications'"]
W["Worker consumes jobs"]
FH["Factory resolves handlers"]
end
subgraph "Handlers"
PH["PushNotificationHandler"]
LH["ListNotificationHandler"]
end
subgraph "External Services"
FA["Firebase Admin SDK"]
EM["Nodemailer Transport"]
end
subgraph "Persistence"
NT["NotificationTokens (DB)"]
NB["Notifications (DB)"]
end
RC --> PQ
PQ --> Q
W --> FH
FH --> PH
FH --> LH
PH --> FA
PH --> NT
LH --> NB
EM -. "Other email flows" .- EM
```

**Diagram sources**

- [notification.route.ts:6](../../../src/modules/notification/route.ts#L6)
- [notification.controller.ts:7-29](../../../src/modules/notification/controller.ts#L7-L29)
- [notification.service.ts:18-108](../../../src/modules/notification/service.ts#L18-L108)
- [notification.producer.ts:17-21](../../../src/queues/notification/notification.producer.ts#L17-L21)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [notification.consumer.ts:9-29](../../../src/queues/notification/notification.consumer.ts#L9-L29)
- [factory.ts:13-22](../../../src/queues/notification/factory.ts#L13-L22)
- [notification.handlers.ts:11-51](../../../src/queues/notification/notification.handlers.ts#L11-L51)
- [firebase.config.ts:4-8](../../../src/config/firebase.config.ts#L4-L8)
- [email.config.ts:4-21](../../../src/config/email.config.ts#L4-L21)
- [notification-tokens.service.ts:4-14](../../../src/modules/user/notification-tokens/service.ts#L4-L14)
- [notification-tokens.model.ts:4-15](../../../src/modules/user/notification-tokens/model.ts#L4-L15)
- [notification.model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)

**Section sources**

- [notification.route.ts:6](../../../src/modules/notification/route.ts#L6)
- [notification.controller.ts:7-29](../../../src/modules/notification/controller.ts#L7-L29)
- [notification.service.ts:18-108](../../../src/modules/notification/service.ts#L18-L108)
- [notification.producer.ts:17-21](../../../src/queues/notification/notification.producer.ts#L17-L21)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [notification.consumer.ts:9-29](../../../src/queues/notification/notification.consumer.ts#L9-L29)
- [factory.ts:13-22](../../../src/queues/notification/factory.ts#L13-L22)
- [notification.handlers.ts:11-51](../../../src/queues/notification/notification.handlers.ts#L11-L51)
- [firebase.config.ts:4-8](../../../src/config/firebase.config.ts#L4-L8)
- [email.config.ts:4-21](../../../src/config/email.config.ts#L4-L21)
- [notification-tokens.service.ts:4-14](../../../src/modules/user/notification-tokens/service.ts#L4-L14)
- [notification-tokens.model.ts:4-15](../../../src/modules/user/notification-tokens/model.ts#L4-L15)
- [notification.model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)

## Core Components

- Notification queue and job lifecycle
  - Producer enqueues jobs with channel selection and payload
  - Queue applies default job options (delay, attempts, backoff)
  - Consumer runs workers to execute handlers resolved by the factory
- Channel handlers
  - PushNotificationHandler: resolves tokens and sends via Firebase Admin
  - ListNotificationHandler: persists in-app notifications
- Token and persistence
  - NotificationToken entity stores device tokens per user
  - Notification entity stores in-app messages
  - Repositories/services manage CRUD and queries
- Email utilities
  - Nodemailer configured for SMTP transport
  - Email templates for OTP and customer support

**Section sources**

- [notification.producer.ts:4-14](../../../src/queues/notification/notification.producer.ts#L4-L14)
- [notification.queue.ts:6-12](../../../src/queues/notification/notification.queue.ts#L6-L12)
- [notification.consumer.ts:15-26](../../../src/queues/notification/notification.consumer.ts#L15-L26)
- [factory.ts:9-22](../../../src/queues/notification/factory.ts#L9-L22)
- [notification.handlers.ts:11-51](../../../src/queues/notification/notification.handlers.ts#L11-L51)
- [notification-tokens.service.ts:4-14](../../../src/modules/user/notification-tokens/service.ts#L4-L14)
- [notification-tokens.model.ts:4-15](../../../src/modules/user/notification-tokens/model.ts#L4-L15)
- [notification.model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)
- [email.config.ts:4-21](../../../src/config/email.config.ts#L4-L21)
- [email.util.ts:6-68](../../../src/utils/email.util.ts#L6-L68)

## Architecture Overview

The system uses a queue-driven architecture to decouple producers from delivery channels. Jobs carry channel selection and payload. The factory resolves one or more handlers depending on the requested channel, and handlers execute concurrently. Results are aggregated, and the job is considered successful if at least one handler succeeds.

```mermaid
sequenceDiagram
participant Producer as "Producer"
participant Queue as "BullMQ Queue"
participant Worker as "Worker"
participant Factory as "Handler Factory"
participant Push as "Push Handler"
participant List as "List Handler"
participant Firebase as "Firebase Admin"
participant Tokens as "NotificationTokens"
participant DB as "Notifications"
Producer->>Queue : "add 'send-notification' with {channel, payload}"
Worker->>Factory : "resolve(channel)"
Factory-->>Worker : "[Push], [List], or [Push, List]"
Worker->>Push : "handle(payload)"
Push->>Tokens : "findTokensByUserId(recipientId)"
Tokens-->>Push : "FCM tokens"
Push->>Firebase : "sendEachForMulticast(tokens, notification, data)"
Worker->>List : "handle(payload)"
List->>DB : "save(title, body, type, recipient)"
Worker-->>Queue : "completed (partial success OK)"
```

**Diagram sources**

- [notification.producer.ts:17-21](../../../src/queues/notification/notification.producer.ts#L17-L21)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [notification.consumer.ts:31-37](../../../src/queues/notification/notification.consumer.ts#L31-L37)
- [factory.ts:24-45](../../../src/queues/notification/factory.ts#L24-L45)
- [notification.handlers.ts:11-51](../../../src/queues/notification/notification.handlers.ts#L11-L51)
- [firebase.config.ts:4-8](../../../src/config/firebase.config.ts#L4-L8)
- [notification-tokens.service.ts:8-10](../../../src/modules/user/notification-tokens/service.ts#L8-L10)
- [notification.model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)

## Detailed Component Analysis

### Channel Selection Logic

- Channel values are selected by producers and influence handler resolution:
  - push: executes PushNotificationHandler
  - list: executes ListNotificationHandler
  - both: executes both handlers concurrently
- The factory aggregates settled promises and only fails the job if all handlers fail.

```mermaid
flowchart TD
Start(["Receive payload"]) --> CheckChannel{"channel"}
CheckChannel --> |push| PushOnly["Resolve [Push]"]
CheckChannel --> |list| ListOnly["Resolve [List]"]
CheckChannel --> |both| Both["Resolve [Push, List]"]
PushOnly --> Run["Run handlers concurrently"]
ListOnly --> Run
Both --> Run
Run --> AnySuccess{"Any handler succeeded?"}
AnySuccess --> |Yes| Done(["Mark job completed"])
AnySuccess --> |No| Fail(["Throw error"])
```

**Diagram sources**

- [factory.ts:13-22](../../../src/queues/notification/factory.ts#L13-L22)
- [factory.ts:24-45](../../../src/queues/notification/factory.ts#L24-L45)

**Section sources**

- [factory.ts:13-22](../../../src/queues/notification/factory.ts#L13-L22)
- [factory.ts:24-45](../../../src/queues/notification/factory.ts#L24-L45)

### Push Notifications via Firebase Admin

- Token management
  - Tokens are stored in the NotificationTokens table and retrieved by user ID
  - If no tokens are found, the handler logs and skips delivery
- Delivery
  - Uses Firebase Admin’s multicast messaging to send to all tokens
  - Payload includes notification title/body and optional data fields
- Configuration
  - Firebase Admin SDK initialized with service account credentials

```mermaid
sequenceDiagram
participant Handler as "PushNotificationHandler"
participant Tokens as "NotificationTokenService"
participant Firebase as "Firebase Admin"
Handler->>Tokens : "findTokensByUserId(recipientId)"
Tokens-->>Handler : "[] or [token...]"
alt "No tokens"
Handler-->>Handler : "log and return"
else "Has tokens"
Handler->>Firebase : "sendEachForMulticast(tokens, notification, data)"
Firebase-->>Handler : "results"
Handler-->>Handler : "log success"
end
```

**Diagram sources**

- [notification.handlers.ts:11-35](../../../src/queues/notification/notification.handlers.ts#L11-L35)
- [notification-tokens.service.ts:8-10](../../../src/modules/user/notification-tokens/service.ts#L8-L10)
- [firebase.config.ts:4-8](../../../src/config/firebase.config.ts#L4-L8)

**Section sources**

- [notification.handlers.ts:11-35](../../../src/queues/notification/notification.handlers.ts#L11-L35)
- [notification-tokens.service.ts:4-14](../../../src/modules/user/notification-tokens/service.ts#L4-L14)
- [notification-tokens.model.ts:4-15](../../../src/modules/user/notification-tokens/model.ts#L4-L15)
- [firebase.config.ts:4-8](../../../src/config/firebase.config.ts#L4-L8)

### In-App Message Notifications

- Persistence
  - In-app notifications are saved to the Notifications table with title, description, type, and recipient
  - A dedicated endpoint retrieves paginated notifications grouped by date and marks as read when fetched
- Retrieval
  - Controller delegates to service, which queries the repository and groups results by Today/Yesterday/Older
  - Unread notifications are marked read asynchronously after fetch

```mermaid
sequenceDiagram
participant Client as "Client"
participant Controller as "NotificationController"
participant Service as "NotificationService"
participant Repo as "NotificationRepository"
participant DB as "Notifications"
Client->>Controller : "GET /all?page=N"
Controller->>Service : "getNotifications(userId, lang, filters)"
Service->>Repo : "findNotificationsByUserId(userId, page, limit)"
Repo->>DB : "SELECT ... JOIN users, photos, reactions"
DB-->>Repo : "rows + totalCount"
Repo-->>Service : "{notifications, total}"
Service-->>Controller : "grouped + pagination"
Controller-->>Client : "200 OK"
```

**Diagram sources**

- [notification.controller.ts:7-29](../../../src/modules/notification/controller.ts#L7-L29)
- [notification.service.ts:18-108](../../../src/modules/notification/service.ts#L18-L108)
- [notification.repo.ts:20-68](../../../src/modules/notification/repo.ts#L20-L68)
- [notification.model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)

**Section sources**

- [notification.controller.ts:7-29](../../../src/modules/notification/controller.ts#L7-L29)
- [notification.service.ts:18-108](../../../src/modules/notification/service.ts#L18-L108)
- [notification.repo.ts:20-68](../../../src/modules/notification/repo.ts#L20-L68)
- [notification.model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)

### Email Delivery via Nodemailer

- Configuration
  - SMTP transport configured for Gmail using environment credentials
  - Verification callback logs readiness or errors
- Templates
  - OTP emails and customer support notifications use HTML templates
- Usage
  - EmailUtil exposes methods to send OTP emails and forward support requests to a support mailbox

```mermaid
flowchart TD
A["EmailUtil.sendOtpEmail(...)"] --> B["Build subject + description by action"]
B --> C["Render OTP HTML template"]
C --> D["transporter.sendMail(...)"]
E["EmailUtil.sendCustomerSupportEmail(...)"] --> F["Render support HTML template"]
F --> D
```

**Diagram sources**

- [email.config.ts:4-21](../../../src/config/email.config.ts#L4-L21)
- [email.util.ts:12-48](../../../src/utils/email.util.ts#L12-L48)
- [email.util.ts:53-67](../../../src/utils/email.util.ts#L53-L67)
- [email-template.util.ts:20-36](../../../src/utils/email-template.util.ts#L20-L36)
- [email-template.util.ts:45-69](../../../src/utils/email-template.util.ts#L45-L69)

**Section sources**

- [email.config.ts:4-21](../../../src/config/email.config.ts#L4-L21)
- [email.util.ts:6-68](../../../src/utils/email.util.ts#L6-L68)
- [email-template.util.ts:1-70](../../../src/utils/email-template.util.ts#L1-L70)

### Channel-Specific Implementation Patterns

- Push
  - Token lookup per user
  - Multicast send to all tokens
  - Graceful skip when no tokens
- In-App
  - Save to Notifications table
  - Group and paginate with date separators
  - Mark read on fetch
- Email
  - Template-driven HTML composition
  - Action-based subject and description mapping
  - Dedicated support forwarding

**Section sources**

- [notification.handlers.ts:11-35](../../../src/queues/notification/notification.handlers.ts#L11-L35)
- [notification-tokens.service.ts:8-10](../../../src/modules/user/notification-tokens/service.ts#L8-L10)
- [notification.service.ts:18-108](../../../src/modules/notification/service.ts#L18-L108)
- [notification.repo.ts:20-68](../../../src/modules/notification/repo.ts#L20-L68)
- [email.util.ts:12-48](../../../src/utils/email.util.ts#L12-L48)
- [email-template.util.ts:20-36](../../../src/utils/email-template.util.ts#L20-L36)

### Delivery Attempts, Backoff, and Retry Policies

- Queue defaults
  - Delay: short initial delay
  - Attempts: up to three tries
  - Backoff: exponential with base delay
  - Cleanup: keep recent completed/failed jobs
- Worker concurrency and locking
  - Concurrency: multiple simultaneous jobs
  - Lock duration and renewal to prevent duplicate processing

```mermaid
flowchart TD
Enqueue["Job enqueued"] --> Delay["Initial delay"]
Delay --> Attempt1["Attempt 1"]
Attempt1 --> Success{"Delivered?"}
Success --> |Yes| Complete["Remove on complete"]
Success --> |No| Backoff["Exponential backoff"]
Backoff --> Attempt2["Attempt 2"]
Attempt2 --> Success
Success --> |No| Attempt3["Attempt 3"]
Attempt3 --> Success
Success --> |No| Fail["Remove on fail"]
```

**Diagram sources**

- [notification.queue.ts:6-12](../../../src/queues/notification/notification.queue.ts#L6-L12)
- [notification.consumer.ts:20-26](../../../src/queues/notification/notification.consumer.ts#L20-L26)

**Section sources**

- [notification.queue.ts:6-12](../../../src/queues/notification/notification.queue.ts#L6-L12)
- [notification.consumer.ts:20-26](../../../src/queues/notification/notification.consumer.ts#L20-L26)

### Delivery Status Tracking

- Completed/Failed events logged by the worker
- In-app notifications include read/unread state and timestamps
- Push delivery logs indicate success or skip when no tokens

**Section sources**

- [notification.consumer.ts:44-56](../../../src/queues/notification/notification.consumer.ts#L44-L56)
- [notification.handlers.ts:32-34](../../../src/queues/notification/notification.handlers.ts#L32-L34)
- [notification.repo.ts:70-81](../../../src/modules/notification/repo.ts#L70-L81)
- [notification.model.ts:37-44](../../../src/modules/notification/model.ts#L37-L44)

## Dependency Analysis

- Internal dependencies
  - Notification handlers depend on:
    - NotificationTokenService for push tokens
    - NotificationService for in-app persistence
    - Firebase Admin SDK for push delivery
- External dependencies
  - BullMQ for queueing
  - Nodemailer for email transport
  - Firebase Admin SDK for push messaging
- Cohesion and coupling
  - Handlers are cohesive around a single responsibility
  - Coupling is minimized via service abstractions and environment configuration

```mermaid
graph LR
Factory["Factory"] --> Push["PushNotificationHandler"]
Factory --> List["ListNotificationHandler"]
Push --> Tokens["NotificationTokenService"]
List --> NotifSvc["NotificationService"]
Push --> Firebase["Firebase Admin"]
Email["EmailUtil"] --> Nodemailer["Nodemailer Transport"]
```

**Diagram sources**

- [factory.ts:9-22](../../../src/queues/notification/factory.ts#L9-L22)
- [notification.handlers.ts:11-51](../../../src/queues/notification/notification.handlers.ts#L11-L51)
- [notification-tokens.service.ts:4-14](../../../src/modules/user/notification-tokens/service.ts#L4-L14)
- [notification.service.ts:110-134](../../../src/modules/notification/service.ts#L110-L134)
- [firebase.config.ts:4-8](../../../src/config/firebase.config.ts#L4-L8)
- [email.util.ts:6-68](../../../src/utils/email.util.ts#L6-L68)
- [email.config.ts:4-21](../../../src/config/email.config.ts#L4-L21)

**Section sources**

- [factory.ts:9-22](../../../src/queues/notification/factory.ts#L9-L22)
- [notification.handlers.ts:11-51](../../../src/queues/notification/notification.handlers.ts#L11-L51)
- [notification-tokens.service.ts:4-14](../../../src/modules/user/notification-tokens/service.ts#L4-L14)
- [notification.service.ts:110-134](../../../src/modules/notification/service.ts#L110-L134)
- [firebase.config.ts:4-8](../../../src/config/firebase.config.ts#L4-L8)
- [email.util.ts:6-68](../../../src/utils/email.util.ts#L6-L68)
- [email.config.ts:4-21](../../../src/config/email.config.ts#L4-L21)

## Performance Considerations

- Queue tuning
  - Adjust attempts/backoff to balance reliability and latency
  - Tune concurrency based on downstream service limits (Firebase, DB)
- Handler efficiency
  - Batch push delivery via multicast
  - Minimize DB writes by marking reads asynchronously after fetch
- Scalability
  - Separate queues for different notification types if needed
  - Monitor worker lock renewal to avoid stuck jobs

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Push notifications not delivered
  - Verify tokens exist for the user
  - Check Firebase Admin initialization and credentials
  - Inspect worker “failed” logs for handler exceptions
- In-app notifications missing
  - Confirm repository query returns rows and sets read state
  - Validate grouping logic and pagination parameters
- Email delivery issues
  - Confirm SMTP credentials and service configuration
  - Review template rendering and subject mapping
- Queue not processing
  - Ensure worker is started and connected to Redis
  - Check job attempts and backoff behavior

**Section sources**

- [notification.handlers.ts:17-20](../../../src/queues/notification/notification.handlers.ts#L17-L20)
- [firebase.config.ts:4-8](../../../src/config/firebase.config.ts#L4-L8)
- [notification.consumer.ts:49-51](../../../src/queues/notification/notification.consumer.ts#L49-L51)
- [notification-tokens.service.ts:8-10](../../../src/modules/user/notification-tokens/service.ts#L8-L10)
- [notification.repo.ts:20-68](../../../src/modules/notification/repo.ts#L20-L68)
- [email.config.ts:15-21](../../../src/config/email.config.ts#L15-L21)
- [email.util.ts:12-48](../../../src/utils/email.util.ts#L12-L48)

## Conclusion

The LAL notification system integrates push, in-app, and email channels through a robust queue-driven architecture. Push notifications rely on token-based delivery via Firebase Admin, in-app messages persist locally with read tracking, and email delivery leverages Nodemailer with template-driven content. The factory-based handler pattern enables flexible channel selection and resilient delivery with retries and partial success handling.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Configuration Requirements

- Firebase Admin
  - Service account JSON mounted and loaded during initialization
- Email
  - SMTP user and password from environment
- Queue
  - Redis connection configured for BullMQ

**Section sources**

- [firebase.config.ts:4-8](../../../src/config/firebase.config.ts#L4-L8)
- [email.config.ts:4-21](../../../src/config/email.config.ts#L4-L21)
- [notification.queue.ts:2](../../../src/queues/notification/notification.queue.ts#L2)

### Data Models Overview

```mermaid
erDiagram
USER {
uuid id PK
string email
string full_name
}
NOTIFICATION_TOKEN {
uuid id PK
text token UK
uuid user_id FK
}
NOTIFICATION {
uuid id PK
uuid recipient_id FK
uuid sender_id FK
string title
text description
enum type
boolean is_read
timestamp created_at
timestamp read_at
}
USER ||--o{ NOTIFICATION_TOKEN : "has"
USER ||--o{ NOTIFICATION : "receives"
```

**Diagram sources**

- [notification-tokens.model.ts:4-15](../../../src/modules/user/notification-tokens/model.ts#L4-L15)
- [notification.model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)
