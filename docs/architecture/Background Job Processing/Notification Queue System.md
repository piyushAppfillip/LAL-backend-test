# Notification Queue System

<cite>
**Referenced Files in This Document**
- [factory.ts](file://src/queues/notification/factory.ts)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts)
- [notification.handlers.ts](file://src/queues/notification/nutification.handlers.ts)
- [constants.ts](file://src/constants.ts)
- [firebase.config.ts](file://src/config/firebase.config.ts)
- [email.config.ts](file://src/config/email.config.ts)
- [email.util.ts](file://src/utils/email.util.ts)
- [service.ts](file://src/modules/notification/service.ts)
- [repo.ts](file://src/modules/notification/repo.ts)
- [model.ts](file://src/modules/notification/model.ts)
- [service.ts](file://src/modules/user/service.ts)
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
This document describes the notification queue system architecture, focusing on the factory pattern for creating notification handlers, queue configuration, and consumer behavior. It explains how producers enqueue notifications, how handlers are registered per notification type, and how errors are handled. The processing pipeline covers push notifications via Firebase Admin, email notifications via an SMTP provider, and in-app notifications stored in the database. Guidance is included for implementing custom notification handlers, monitoring delivery metrics, and troubleshooting failures. Integration points with Firebase Admin and email service providers are documented.

## Project Structure
The notification system is organized around a queue abstraction, a producer that enqueues jobs, a consumer that processes jobs, and handlers that implement specific delivery channels. Supporting modules include notification persistence, Firebase Admin initialization, and email transport configuration.

```mermaid
graph TB
subgraph "Queues"
Q["notification.queue.ts<br/>BullMQ Queue"]
P["notification.producer.ts<br/>NotificationProducer"]
C["notification.consumer.ts<br/>NotificationConsumer"]
end
subgraph "Handlers"
F["factory.ts<br/>NotificationHandlerFactory"]
PH["notification.handlers.ts<br/>PushNotificationHandler"]
LH["notification.handlers.ts<br/>ListNotificationHandler"]
end
subgraph "Integration"
FB["firebase.config.ts<br/>Firebase Admin"]
EM["email.config.ts<br/>SMTP Transport"]
end
subgraph "Domain"
NS["modules/notification/service.ts<br/>NotificationService"]
NR["modules/notification/repo.ts<br/>NotificationRepository"]
NM["modules/notification/model.ts<br/>Notification Entity"]
US["modules/user/service.ts<br/>UserService"]
end
P --> Q
C --> Q
C --> F
F --> PH
F --> LH
PH --> FB
PH --> US
LH --> NS
NS --> NR
NR --> NM
EM -. optional .-> Email["EmailUtil (external)"]
```

**Diagram sources**
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L13)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L20)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L29)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L47)
- [firebase.config.ts](file://src/config/firebase.config.ts#L1-L9)
- [email.config.ts](file://src/config/email.config.ts#L1-L22)
- [service.ts](file://src/modules/notification/service.ts#L1-L151)
- [repo.ts](file://src/modules/notification/repo.ts#L1-L106)
- [model.ts](file://src/modules/notification/model.ts#L1-L46)
- [service.ts](file://src/modules/user/service.ts#L508-L520)

**Section sources**
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L13)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L20)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L29)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L47)
- [constants.ts](file://src/constants.ts#L16-L24)
- [firebase.config.ts](file://src/config/firebase.config.ts#L1-L9)
- [email.config.ts](file://src/config/email.config.ts#L1-L22)
- [service.ts](file://src/modules/notification/service.ts#L1-L151)
- [repo.ts](file://src/modules/notification/repo.ts#L1-L106)
- [model.ts](file://src/modules/notification/model.ts#L1-L46)
- [service.ts](file://src/modules/user/service.ts#L508-L520)

## Core Components
- Notification payload and channels: The payload carries recipient identity, notification type, channel selection, and title/body content. Channels support push, list, or both.
- Producer: Enqueues jobs into the BullMQ queue with a standardized job name.
- Consumer: Runs a BullMQ worker that processes jobs with concurrency limits and locks, emitting lifecycle events.
- Factory: Resolves one or more handlers based on the channel and executes them concurrently.
- Handlers:
  - PushNotificationHandler: Sends push notifications via Firebase Admin using the recipient’s FCM token retrieved from the user service.
  - ListNotificationHandler: Persists notifications to the database via the notification service/repository.
- Persistence: Notification entity, repository, and service manage storage, grouping, pagination, and deduplication logic.

**Section sources**
- [constants.ts](file://src/constants.ts#L16-L24)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L20)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L29)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L47)
- [service.ts](file://src/modules/notification/service.ts#L110-L134)
- [repo.ts](file://src/modules/notification/repo.ts#L14-L18)
- [model.ts](file://src/modules/notification/model.ts#L12-L45)

## Architecture Overview
The system uses a queue-first design. Producers enqueue notification jobs; consumers fetch and process them. The factory selects handlers based on channel configuration and executes them in parallel. Push notifications integrate with Firebase Admin, while in-app notifications are persisted to the database.

```mermaid
sequenceDiagram
participant Producer as "NotificationProducer"
participant Queue as "BullMQ Queue"
participant Consumer as "NotificationConsumer"
participant Factory as "NotificationHandlerFactory"
participant Push as "PushNotificationHandler"
participant List as "ListNotificationHandler"
participant UserSvc as "UserService"
participant Firebase as "Firebase Admin"
participant NotifSvc as "NotificationService"
participant Repo as "NotificationRepository"
Producer->>Queue : "add('send-notification', payload)"
Consumer->>Queue : "fetch job"
Consumer->>Factory : "execute(payload)"
alt Channel = push or both
Factory->>Push : "handle(payload)"
Push->>UserSvc : "getFcmTokenByUserId(recipientId)"
Push->>Firebase : "send(token, notification)"
end
alt Channel = list or both
Factory->>List : "handle(payload)"
List->>NotifSvc : "save({recipientId, type, data})"
NotifSvc->>Repo : "save(notification)"
end
Consumer-->>Queue : "mark completed/failed"
```

**Diagram sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L14-L19)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L12)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [factory.ts](file://src/queues/notification/factory.ts#L24-L27)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L46)
- [service.ts](file://src/modules/user/service.ts#L508-L520)
- [firebase.config.ts](file://src/config/firebase.config.ts#L4-L6)
- [service.ts](file://src/modules/notification/service.ts#L110-L134)
- [repo.ts](file://src/modules/notification/repo.ts#L14-L18)

## Detailed Component Analysis

### Notification Handler Factory Pattern
The factory resolves one or more handlers depending on the configured channel and runs them concurrently. It supports:
- push: Executes only the push handler.
- list: Executes only the list handler.
- both: Executes both handlers in parallel.

```mermaid
classDiagram
class NotificationHandlerFactory {
-push : PushNotificationHandler
-list : ListNotificationHandler
+resolve(channel) INotificationHandler[]
+execute(payload) Promise~void~
}
class INotificationHandler {
<<interface>>
+handle(payload) Promise~void~
}
class PushNotificationHandler {
+handle(payload) Promise~void~
}
class ListNotificationHandler {
+handle(payload) Promise~void~
}
NotificationHandlerFactory --> INotificationHandler : "returns"
INotificationHandler <|.. PushNotificationHandler
INotificationHandler <|.. ListNotificationHandler
```

**Diagram sources**
- [factory.ts](file://src/queues/notification/factory.ts#L9-L28)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L6-L8)

**Section sources**
- [factory.ts](file://src/queues/notification/factory.ts#L9-L28)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L6-L46)

### Queue Configuration and Backoff
The queue is configured with:
- Retries: up to three attempts.
- Backoff: exponential with a base delay.
- Cleanup: keeps recent successful and failed jobs for observability.
- Redis connection: centralized via configuration.

```mermaid
flowchart TD
Start(["Queue Initialization"]) --> Config["Configure Redis connection"]
Config --> Defaults["Set default job options:<br/>attempts=3,<br/>backoff=exponential,<br/>removeOnComplete/removeOnFail"]
Defaults --> Ready(["Queue Ready"])
```

**Diagram sources**
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L12)

**Section sources**
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L12)

### Producer Implementation
The producer defines the payload contract and enqueues jobs with a fixed job name. It logs queued events for visibility.

```mermaid
flowchart TD
A["Build payload"] --> B["notificationQueue.add('send-notification', payload)"]
B --> C["Log queued event"]
C --> D["Return"]
```

**Diagram sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L14-L19)

**Section sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L20)

### Consumer and Handler Registration
The consumer:
- Creates a worker bound to the queue.
- Applies concurrency and locking parameters.
- Registers event handlers for lifecycle events.
- Delegates job processing to the factory.

```mermaid
sequenceDiagram
participant Worker as "Worker"
participant Events as "Event Handlers"
participant Factory as "NotificationHandlerFactory"
Worker->>Worker : "lockDuration, lockRenewTime, limiter"
Worker->>Events : "register 'ready', 'completed', 'failed'"
Worker->>Factory : "processJob(payload)"
Factory-->>Worker : "Promise.allSettled(handlers)"
```

**Diagram sources**
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [factory.ts](file://src/queues/notification/factory.ts#L24-L27)

**Section sources**
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)

### Push Notifications via Firebase Admin
Push notifications are delivered using Firebase Admin Messaging. The handler:
- Retrieves the recipient’s FCM token via the user service.
- Skips delivery if no token exists.
- Sends the notification payload to the token.
- Logs outcomes.

```mermaid
flowchart TD
Start(["Push Handler Entry"]) --> GetUser["Get FCM token by userId"]
GetUser --> HasToken{"Token present?"}
HasToken --> |No| Skip["Log warning and skip"]
HasToken --> |Yes| Send["Send to FCM token"]
Send --> Done(["Log success"])
Skip --> Done
```

**Diagram sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L31)
- [firebase.config.ts](file://src/config/firebase.config.ts#L4-L6)
- [service.ts](file://src/modules/user/service.ts#L508-L520)

**Section sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L31)
- [firebase.config.ts](file://src/config/firebase.config.ts#L1-L9)
- [service.ts](file://src/modules/user/service.ts#L508-L520)

### In-App Notifications via Database
In-app notifications are persisted to the database. The handler:
- Calls the notification service to save the notification.
- The service applies deduplication rules for specific types and persists the record.

```mermaid
flowchart TD
Start(["List Handler Entry"]) --> Save["notificationService.save({recipientId, type, data})"]
Save --> Dedup{"Deduplicate?"}
Dedup --> |Yes| Update["Update existing record timestamp"]
Dedup --> |No| Insert["Create new notification record"]
Update --> Done(["Log success"])
Insert --> Done
```

**Diagram sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L33-L46)
- [service.ts](file://src/modules/notification/service.ts#L110-L134)
- [repo.ts](file://src/modules/notification/repo.ts#L14-L18)

**Section sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L33-L46)
- [service.ts](file://src/modules/notification/service.ts#L110-L134)
- [repo.ts](file://src/modules/notification/repo.ts#L14-L18)
- [model.ts](file://src/modules/notification/model.ts#L12-L45)

### Email Notifications (Optional Integration)
Email delivery is supported via an SMTP transport and an email utility. While not invoked by the notification queue handlers, it demonstrates how email could be integrated similarly.

```mermaid
sequenceDiagram
participant Caller as "Module"
participant Email as "EmailUtil"
participant SMTP as "Nodemailer Transport"
Caller->>Email : "sendOtpEmail(email, action, otp)"
Email->>SMTP : "sendMail(options)"
SMTP-->>Email : "success/error"
Email-->>Caller : "Promise resolved/rejected"
```

**Diagram sources**
- [email.util.ts](file://src/utils/email.util.ts#L8-L59)
- [email.config.ts](file://src/config/email.config.ts#L4-L21)

**Section sources**
- [email.util.ts](file://src/utils/email.util.ts#L1-L61)
- [email.config.ts](file://src/config/email.config.ts#L1-L22)

### Implementing Custom Notification Handlers
To add a new delivery channel:
1. Define a new handler class implementing the handler interface.
2. Add resolution logic in the factory to include the handler for the appropriate channel(s).
3. Register the handler in the factory’s execution path so it runs alongside existing handlers.

```mermaid
classDiagram
class INotificationHandler {
<<interface>>
+handle(payload) Promise~void~
}
class MyNewHandler {
+handle(payload) Promise~void~
}
INotificationHandler <|.. MyNewHandler
class NotificationHandlerFactory {
+resolve(channel) INotificationHandler[]
+execute(payload) Promise~void~
}
NotificationHandlerFactory --> INotificationHandler : "returns"
NotificationHandlerFactory --> MyNewHandler : "include when channel requires"
```

**Diagram sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L6-L8)
- [factory.ts](file://src/queues/notification/factory.ts#L13-L27)

**Section sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L6-L8)
- [factory.ts](file://src/queues/notification/factory.ts#L13-L27)

## Dependency Analysis
The notification system exhibits low coupling between channels and high cohesion within handlers. Dependencies include:
- Firebase Admin for push notifications.
- User service for retrieving FCM tokens.
- Notification service/repository for persistence.
- BullMQ for queueing and worker lifecycle.
- Redis for queue backend.

```mermaid
graph LR
Producer["Producer"] --> Queue["BullMQ Queue"]
Consumer["Consumer"] --> Factory["Factory"]
Factory --> Push["Push Handler"]
Factory --> List["List Handler"]
Push --> UserSvc["User Service"]
Push --> Firebase["Firebase Admin"]
List --> NotifSvc["Notification Service"]
NotifSvc --> Repo["Notification Repository"]
Repo --> Model["Notification Entity"]
Consumer --> Redis["Redis"]
Queue --> Redis
```

**Diagram sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L20)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L13)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L29)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L47)
- [service.ts](file://src/modules/user/service.ts#L508-L520)
- [firebase.config.ts](file://src/config/firebase.config.ts#L1-L9)
- [service.ts](file://src/modules/notification/service.ts#L1-L151)
- [repo.ts](file://src/modules/notification/repo.ts#L1-L106)
- [model.ts](file://src/modules/notification/model.ts#L1-L46)

**Section sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L20)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L29)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L47)
- [service.ts](file://src/modules/user/service.ts#L508-L520)
- [firebase.config.ts](file://src/config/firebase.config.ts#L1-L9)
- [service.ts](file://src/modules/notification/service.ts#L1-L151)
- [repo.ts](file://src/modules/notification/repo.ts#L1-L106)
- [model.ts](file://src/modules/notification/model.ts#L1-L46)

## Performance Considerations
- Concurrency and rate limiting: The consumer applies a limiter to cap throughput, preventing overload during bursts.
- Locking: Short lock durations and renewal reduce contention and improve responsiveness.
- Retry/backoff: Exponential backoff reduces load on downstream systems during transient failures.
- Cleanup policies: Removing old completed and failed jobs prevents queue bloat.
- Deduplication: The notification service avoids redundant entries for frequent events.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and remedies:
- Missing FCM token for push notifications:
  - Symptom: Warning logged and push skipped.
  - Action: Ensure the user has a valid token stored and retrievable via the user service.
- Firebase Admin errors:
  - Symptom: Errors emitted by the consumer on failure.
  - Action: Verify Firebase credentials and network connectivity; confirm token validity.
- Queue backlog:
  - Symptom: Jobs remain pending.
  - Action: Scale workers, adjust limiter, or increase lock renew time.
- Duplicate in-app notifications:
  - Symptom: Repeated entries for the same event.
  - Action: Rely on service-level deduplication; ensure proper type and time window logic.
- Monitoring:
  - Use consumer events for “completed” and “failed” to track delivery rates and failures.

**Section sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L16-L18)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L43-L45)
- [service.ts](file://src/modules/notification/service.ts#L110-L125)

## Conclusion
The notification queue system leverages a clean separation of concerns: producers enqueue, consumers process, and handlers implement delivery channels. The factory pattern enables flexible channel routing, while BullMQ provides robust queue semantics. Push notifications integrate with Firebase Admin, and in-app notifications persist to the database. Extensibility is straightforward by adding new handlers and updating the factory. Monitoring via consumer events and queue cleanup policies ensures operational reliability.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Notification Types and Channels
- Notification types: profile_view, like, match, message, subscription.
- Channels: push, list, both.

**Section sources**
- [constants.ts](file://src/constants.ts#L16-L24)

### Example: Implementing a Custom Handler
Steps:
1. Create a handler class implementing the handler interface.
2. Add logic to deliver the notification via the chosen medium.
3. Extend the factory to include the handler for relevant channels.
4. Test with the consumer to ensure it runs alongside existing handlers.

**Section sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L6-L8)
- [factory.ts](file://src/queues/notification/factory.ts#L13-L27)

### Monitoring Delivery Rates
- Track “completed” and “failed” events from the consumer.
- Observe queue depth and job latency.
- Use logs for per-job outcomes and warnings.

**Section sources**
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L39-L49)