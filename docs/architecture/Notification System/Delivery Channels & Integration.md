# Delivery Channels & Integration

<cite>
**Referenced Files in This Document**
- [constants.ts](file://src/constants.ts)
- [notification.model.ts](file://src/modules/notification/model.ts)
- [notification.service.ts](file://src/modules/notification/service.ts)
- [notification.controller.ts](file://src/modules/notification/controller.ts)
- [email.util.ts](file://src/utils/email.util.ts)
- [email.config.ts](file://src/config/email.config.ts)
- [firebase.config.ts](file://src/config/firebase.config.ts)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts)
- [factory.ts](file://src/queues/notification/factory.ts)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts)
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
This document explains the notification delivery channels and external integrations in the system. It covers:
- Multi-channel notification routing via push and list channels
- Firebase Admin integration for push notifications
- Email service configuration and utilities
- Notification channel enums and delivery status tracking
- Examples of push notification payloads and email templates
- Error handling, retry policies, and fallback mechanisms for delivery failures

## Project Structure
The notification system is composed of:
- Domain model and service for persisted notifications
- Producer/queue/worker pipeline for asynchronous delivery
- Handlers for push and list channels
- External integrations for Firebase Cloud Messaging and SMTP

```mermaid
graph TB
subgraph "Domain Layer"
M["Notification Model<br/>(typeorm entity)"]
S["Notification Service<br/>(save/get notifications)"]
end
subgraph "Queue Pipeline"
P["Producer<br/>(notification.producer.ts)"]
Q["Queue<br/>(BullMQ)"]
W["Worker Consumer<br/>(notification.consumer.ts)"]
F["Factory<br/>(factory.ts)"]
end
subgraph "Handlers"
PH["Push Handler<br/>(notification.handlers.ts)"]
LH["List Handler<br/>(notification.handlers.ts)"]
end
subgraph "External Integrations"
FC["Firebase Admin<br/>(firebase.config.ts)"]
EC["SMTP Transporter<br/>(email.config.ts)"]
end
P --> Q --> W --> F
F --> PH
F --> LH
PH --> FC
LH --> S
EC -. "separate email utility" .-> EC
```

**Diagram sources**
- [notification.model.ts](file://src/modules/notification/model.ts#L12-L45)
- [notification.service.ts](file://src/modules/notification/service.ts#L110-L134)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L14-L19)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L12)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [factory.ts](file://src/queues/notification/factory.ts#L9-L28)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L46)
- [firebase.config.ts](file://src/config/firebase.config.ts)
- [email.config.ts](file://src/config/email.config.ts#L4-L13)

**Section sources**
- [notification.model.ts](file://src/modules/notification/model.ts#L12-L45)
- [notification.service.ts](file://src/modules/notification/service.ts#L110-L134)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L14-L19)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L12)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [factory.ts](file://src/queues/notification/factory.ts#L9-L28)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L46)
- [firebase.config.ts](file://src/config/firebase.config.ts)
- [email.config.ts](file://src/config/email.config.ts#L4-L13)

## Core Components
- Notification channel enums and types:
  - Channel selector: push, list, both
  - Notification types: profile_view, like, match, message, subscription
- Payload contract for queued notifications:
  - recipientId, type, channel, data { title, body }
- Persistence model:
  - Notification entity with recipient, sender, title, description, type, read flags, timestamps

**Section sources**
- [constants.ts](file://src/constants.ts#L16-L24)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L4-L12)
- [notification.model.ts](file://src/modules/notification/model.ts#L13-L45)

## Architecture Overview
The notification delivery pipeline uses a queue-driven architecture:
- Producers enqueue jobs with channel selection and payload
- A worker consumes jobs and resolves handlers based on channel
- Handlers deliver via Firebase Admin (push) or persist to database (list)
- Retry/backoff and completion/failure retention configured at the queue level

```mermaid
sequenceDiagram
participant Producer as "Producer"
participant Queue as "BullMQ Queue"
participant Worker as "Worker Consumer"
participant Factory as "Handler Factory"
participant Push as "Push Handler"
participant List as "List Handler"
participant Firebase as "Firebase Admin"
participant DB as "Notification Service"
Producer->>Queue : "add job {recipientId, type, channel, data}"
Worker->>Factory : "resolve(channel)"
Factory-->>Worker : "handler list"
Worker->>Push : "handle(payload)"
Push->>Firebase : "send by fcmToken"
Worker->>List : "handle(payload)"
List->>DB : "save notification"
Worker-->>Queue : "acknowledge/completed"
```

**Diagram sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L14-L19)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L12)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [factory.ts](file://src/queues/notification/factory.ts#L24-L27)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L46)
- [firebase.config.ts](file://src/config/firebase.config.ts)
- [notification.service.ts](file://src/modules/notification/service.ts#L110-L134)

## Detailed Component Analysis

### Notification Channel Enums and Routing
- Channel selector:
  - push: Firebase Cloud Messaging
  - list: Store notification in DB
  - both: Execute both handlers concurrently
- Routing logic:
  - Factory resolves handlers based on channel
  - Execution runs all selected handlers in parallel

```mermaid
flowchart TD
Start(["Receive channel"]) --> Check{"Channel?"}
Check --> |push| PushOnly["Run Push Handler"]
Check --> |list| ListOnly["Run List Handler"]
Check --> |both| Both["Run Push Handler + List Handler"]
PushOnly --> End(["Done"])
ListOnly --> End
Both --> End
```

**Diagram sources**
- [factory.ts](file://src/queues/notification/factory.ts#L13-L27)
- [constants.ts](file://src/constants.ts#L24-L24)

**Section sources**
- [constants.ts](file://src/constants.ts#L16-L24)
- [factory.ts](file://src/queues/notification/factory.ts#L9-L28)

### Push Notification Delivery (Firebase Admin)
- Handler fetches recipient’s FCM token from user service
- Sends notification via Firebase Admin Messaging
- Gracefully skips delivery if no token exists
- Logs outcomes for observability

```mermaid
sequenceDiagram
participant Worker as "Worker"
participant Handler as "Push Handler"
participant UserSvc as "User Service"
participant Firebase as "Firebase Admin"
Worker->>Handler : "handle(payload)"
Handler->>UserSvc : "getFcmTokenByUserId(recipientId)"
UserSvc-->>Handler : "fcmToken"
alt "token present"
Handler->>Firebase : "send({ token, notification })"
Firebase-->>Handler : "success"
else "no token"
Handler-->>Worker : "skip"
end
```

**Diagram sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L31)
- [firebase.config.ts](file://src/config/firebase.config.ts)

**Section sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L31)

### List Notification Delivery (Persistence)
- Saves notification to the database using the domain service
- Stores title, description, type, and recipient/sender references
- Used as a fallback or secondary channel

```mermaid
sequenceDiagram
participant Worker as "Worker"
participant Handler as "List Handler"
participant Service as "Notification Service"
Worker->>Handler : "handle(payload)"
Handler->>Service : "save({recipientId, type, title, body})"
Service-->>Handler : "persisted"
```

**Diagram sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L33-L46)
- [notification.service.ts](file://src/modules/notification/service.ts#L110-L134)

**Section sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L33-L46)
- [notification.service.ts](file://src/modules/notification/service.ts#L110-L134)

### Email Service Configuration and Utilities
- SMTP transport is configured via environment-backed settings
- Email utility composes HTML templates for OTP emails
- Expiration windows are derived from environment configuration

```mermaid
flowchart TD
A["EmailUtil.sendOtpEmail"] --> B["Build subject based on action"]
B --> C["Build HTML template with OTP and expiry"]
C --> D["Send via transporter (SMTP)"]
D --> E["Log success"]
```

**Diagram sources**
- [email.util.ts](file://src/utils/email.util.ts#L8-L59)
- [email.config.ts](file://src/config/email.config.ts#L4-L13)

**Section sources**
- [email.util.ts](file://src/utils/email.util.ts#L5-L59)
- [email.config.ts](file://src/config/email.config.ts#L4-L21)

### Queue, Producer, Consumer, and Retry Policy
- Queue:
  - BullMQ queue with exponential backoff and fixed-attempt retries
  - Automatic cleanup of completed and failed jobs
- Producer:
  - Enqueues jobs with standardized payload
- Consumer:
  - Worker processes jobs with concurrency limits and periodic lock renewal
  - Emits lifecycle events for monitoring

```mermaid
flowchart TD
P["Producer"] --> Q["Queue"]
Q --> W["Worker"]
W --> H["Handlers"]
W --> L["Lock Renewal"]
Q --> R["Retry/Backoff"]
Q --> GC["Retention: Completed/Fail"]
```

**Diagram sources**
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L12)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L14-L19)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)

**Section sources**
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L12)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L14-L19)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)

### Delivery Status Tracking and Read Flags
- Persistence model supports read/unread flags and timestamps
- Service aggregates notifications and enriches with match scores and grouping by date
- Read status can be used to track engagement and delivery effectiveness

```mermaid
erDiagram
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
USER ||--o{ NOTIFICATION : "recipient"
USER ||--o{ NOTIFICATION : "sender"
```

**Diagram sources**
- [notification.model.ts](file://src/modules/notification/model.ts#L13-L45)
- [notification.service.ts](file://src/modules/notification/service.ts#L18-L108)

**Section sources**
- [notification.model.ts](file://src/modules/notification/model.ts#L13-L45)
- [notification.service.ts](file://src/modules/notification/service.ts#L18-L108)

### Example Payloads and Templates

- Push notification payload example
  - Fields: recipientId, type, channel, data { title, body }
  - Example path: [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L4-L12)

- Email template example
  - OTP email with action-specific subject and HTML body
  - Example path: [email.util.ts](file://src/utils/email.util.ts#L19-L55)

- External integration notes
  - Firebase Admin Messaging integration configured via Firebase Admin SDK
  - Example path: [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L21-L27)
  - SMTP transport configured via environment-backed settings
  - Example path: [email.config.ts](file://src/config/email.config.ts#L4-L13)

**Section sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L4-L12)
- [email.util.ts](file://src/utils/email.util.ts#L19-L55)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L21-L27)
- [email.config.ts](file://src/config/email.config.ts#L4-L13)

## Dependency Analysis
- Channel resolution depends on constants for channel and type
- Handlers depend on:
  - Push handler: Firebase Admin SDK and user service for tokens
  - List handler: Notification service for persistence
- Queue pipeline depends on Redis connection and BullMQ
- Email utility depends on SMTP transporter and environment configuration

```mermaid
graph LR
C["constants.ts"] --> F["factory.ts"]
C --> P["notification.producer.ts"]
P --> Q["notification.queue.ts"]
Q --> W["notification.consumer.ts"]
W --> F
F --> PH["Push Handler"]
F --> LH["List Handler"]
PH --> FA["firebase.config.ts"]
LH --> NS["notification.service.ts"]
EU["email.util.ts"] --> EC["email.config.ts"]
```

**Diagram sources**
- [constants.ts](file://src/constants.ts#L16-L24)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L28)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L19)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L12)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L31)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L46)
- [firebase.config.ts](file://src/config/firebase.config.ts)
- [notification.service.ts](file://src/modules/notification/service.ts#L1-L151)
- [email.util.ts](file://src/utils/email.util.ts#L1-L61)
- [email.config.ts](file://src/config/email.config.ts#L1-L22)

**Section sources**
- [constants.ts](file://src/constants.ts#L16-L24)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L28)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L19)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L12)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L31)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L46)
- [firebase.config.ts](file://src/config/firebase.config.ts)
- [notification.service.ts](file://src/modules/notification/service.ts#L1-L151)
- [email.util.ts](file://src/utils/email.util.ts#L1-L61)
- [email.config.ts](file://src/config/email.config.ts#L1-L22)

## Performance Considerations
- Concurrency control:
  - Worker lock duration and renewal prevent duplicate processing
  - Limiter restricts jobs per time window to avoid overload
- Retry/backoff:
  - Exponential backoff reduces thundering herd on transient failures
- Cleanup:
  - Retention policies keep queues lean and improve performance over time

**Section sources**
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L15-L23)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L6-L11)

## Troubleshooting Guide
- No FCM token for push:
  - Handler gracefully skips delivery and logs a warning
  - Ensure user tokens are registered and up-to-date
  - Reference: [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L16-L19)
- Firebase Admin errors:
  - Worker emits failure events; inspect logs for detailed errors
  - Reference: [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L43-L45)
- Email delivery issues:
  - Verify SMTP credentials and transporter configuration
  - Reference: [email.config.ts](file://src/config/email.config.ts#L4-L13)
- Queue backpressure:
  - Monitor completed/failed counts and adjust attempts/backoff
  - Reference: [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L6-L11)
- Delivery fallback:
  - Use channel "both" to ensure list persistence even if push fails
  - Reference: [factory.ts](file://src/queues/notification/factory.ts#L19-L21)

**Section sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L16-L19)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L43-L45)
- [email.config.ts](file://src/config/email.config.ts#L4-L13)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L6-L11)
- [factory.ts](file://src/queues/notification/factory.ts#L19-L21)

## Conclusion
The notification system provides robust multi-channel delivery:
- Push via Firebase Admin with graceful token checks
- Persistent storage via list channel for reliability and analytics
- Configurable queue with retry/backoff and retention policies
- Clear separation of concerns and observable lifecycle events
- Practical fallbacks and extensibility for future channels or integrations