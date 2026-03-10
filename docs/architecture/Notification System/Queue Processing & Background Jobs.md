# Queue Processing & Background Jobs

<cite>
**Referenced Files in This Document**
- [factory.ts](file://src/queues/notification/factory.ts)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts)
- [constants.ts](file://src/constants.ts)
- [redis.config.ts](file://src/config/redis.config.ts)
- [service.ts](file://src/modules/notification/service.ts)
- [message.queue.ts](file://src/queues/message/message.queue.ts)
- [message.producer.ts](file://src/queues/message/message.producer.ts)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts)
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts)
- [app.ts](file://src/app.ts)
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
This document explains the notification queue processing system built with BullMQ. It covers queue configuration, producer methods, consumer workers, factory patterns for handler resolution, notification handlers for push and list channels, retry/backoff behavior, error handling, and integration with the notification service layer. It also includes examples of queue operations, worker lifecycle management, and performance optimization techniques, along with conceptual diagrams to illustrate the flow.

## Project Structure
The notification queue system resides under the queues module and integrates with the notification domain service and Redis-backed BullMQ infrastructure. Supporting queue examples (messages and announcements) are included to demonstrate similar patterns.

```mermaid
graph TB
subgraph "Notification Queue"
NQ["notification.queue.ts"]
NP["notification.producer.ts"]
NC["notification.consumer.ts"]
NF["factory.ts"]
NH["notification.handlers.ts"]
end
subgraph "Domain Services"
NS["service.ts"]
end
subgraph "Infrastructure"
RC["redis.config.ts"]
CT["constants.ts"]
end
subgraph "Other Queues (examples)"
MQ["message.queue.ts"]
MP["message.producer.ts"]
MC["message.consumer.ts"]
AQ["announcement.queue.ts"]
AC["announcement.consumer.ts"]
end
NP --> NQ
NC --> NQ
NC --> NF
NF --> NH
NH --> NS
NQ --> RC
MQ --> RC
MC --> RC
AQ --> RC
AC --> RC
NP --> CT
NC --> CT
```

**Diagram sources**
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L13)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L20)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L29)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L47)
- [service.ts](file://src/modules/notification/service.ts#L1-L151)
- [redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [constants.ts](file://src/constants.ts#L16-L24)
- [message.queue.ts](file://src/queues/message/message.queue.ts#L1-L13)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L121)

**Section sources**
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L13)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L20)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L29)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L47)
- [service.ts](file://src/modules/notification/service.ts#L1-L151)
- [redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [constants.ts](file://src/constants.ts#L16-L24)
- [message.queue.ts](file://src/queues/message/message.queue.ts#L1-L13)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L121)

## Core Components
- Notification queue: BullMQ queue configured with Redis connection and default job options (attempts, exponential backoff, retention).
- Producer: Adds notification jobs to the queue with a payload containing recipient, type, channel, and message data.
- Consumer: Runs a BullMQ worker that processes jobs via a factory-resolved handler set.
- Factory: Resolves one or more handlers based on channel selection and executes them concurrently.
- Handlers: Push notifications via Firebase Cloud Messaging and list notifications via persistence.
- Domain service: Saves notifications to storage and applies deduplication logic for specific types.
- Redis: Shared connection for all queues with client-side retry strategy and health logging.

**Section sources**
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L13)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L20)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L29)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L47)
- [service.ts](file://src/modules/notification/service.ts#L110-L134)
- [redis.config.ts](file://src/config/redis.config.ts#L1-L25)

## Architecture Overview
The notification pipeline is event-driven and asynchronous. Producers enqueue jobs; consumers fetch and process them, delegating to channel-specific handlers. The system supports two delivery channels and a combined “both” mode.

```mermaid
sequenceDiagram
participant Producer as "NotificationProducer"
participant Queue as "BullMQ Queue<br/>notification.queue.ts"
participant Worker as "NotificationConsumer<br/>notification.consumer.ts"
participant Factory as "NotificationHandlerFactory<br/>factory.ts"
participant Push as "PushNotificationHandler<br/>notification.handlers.ts"
participant List as "ListNotificationHandler<br/>notification.handlers.ts"
participant Service as "notificationService<br/>service.ts"
Producer->>Queue : "add('send-notification', payload)"
Worker->>Worker : "processJob(job)"
Worker->>Factory : "execute(payload)"
alt channel = push or both
Factory->>Push : "handle(payload)"
Push->>Service : "save(push payload)"
end
alt channel = list or both
Factory->>List : "handle(payload)"
List->>Service : "save(list payload)"
end
Note over Worker,Service : "Handlers run concurrently via Promise.allSettled"
```

**Diagram sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L14-L19)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L12)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [factory.ts](file://src/queues/notification/factory.ts#L24-L27)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L46)
- [service.ts](file://src/modules/notification/service.ts#L110-L134)

## Detailed Component Analysis

### BullMQ Queue Configuration
- Queue name: notifications
- Connection: shared Redis client
- Default job options:
  - Attempts: 3
  - Backoff: exponential with initial delay
  - Retention: remove completed and failed jobs with counts
- This ensures resilience against transient failures and keeps the queue size manageable.

**Section sources**
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L12)
- [redis.config.ts](file://src/config/redis.config.ts#L4-L7)

### Producer Methods
- Payload shape includes recipient identifier, notification type, channel, and message data (title/body).
- Enqueue operation adds a named job to the queue.
- Console logging confirms queuing.

Example usage pattern:
- Call the producer’s method with a constructed payload to enqueue a notification job.

**Section sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L4-L19)
- [constants.ts](file://src/constants.ts#L16-L24)

### Consumer Workers
- Worker listens to the notifications queue.
- Locking and renewal settings prevent overlapping executions.
- Rate limiting constrains throughput to a fixed number per duration window.
- Events:
  - ready: indicates worker availability
  - completed: successful processing
  - failed: failure with error context
- Lifecycle:
  - Start by invoking the consumer’s initialization method.
  - Stop gracefully via close.

```mermaid
flowchart TD
Start(["Worker Start"]) --> Init["Initialize Worker<br/>with Redis connection,<br/>lock settings, limiter"]
Init --> Ready["Event 'ready'"]
Ready --> Dequeue["Dequeue Job"]
Dequeue --> Process["processJob(job)"]
Process --> Factory["NotificationHandlerFactory.execute(payload)"]
Factory --> Handlers{"Handlers to run?"}
Handlers --> |push/both| Push["PushNotificationHandler.handle"]
Handlers --> |list/both| List["ListNotificationHandler.handle"]
Push --> Done["Completed"]
List --> Done
Done --> Dequeue
Ready --> Stop["stop() closes worker"]
```

**Diagram sources**
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [factory.ts](file://src/queues/notification/factory.ts#L24-L27)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L46)

**Section sources**
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L38-L50)

### Factory Patterns for Queue Management
- Channel resolution:
  - push: runs push handler
  - list: runs list handler
  - both: runs both handlers concurrently
- Execution strategy:
  - Uses concurrent execution to minimize latency when multiple handlers are selected.

```mermaid
classDiagram
class NotificationHandlerFactory {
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
NotificationHandlerFactory --> INotificationHandler : "returns array"
PushNotificationHandler ..|> INotificationHandler
ListNotificationHandler ..|> INotificationHandler
```

**Diagram sources**
- [factory.ts](file://src/queues/notification/factory.ts#L9-L28)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L6-L8)

**Section sources**
- [factory.ts](file://src/queues/notification/factory.ts#L13-L27)

### Notification Handlers for Delivery Channels
- Push handler:
  - Retrieves recipient’s FCM token via user service.
  - Sends a push notification using Firebase Admin SDK.
  - Gracefully skips when no token exists.
- List handler:
  - Persists notification via notification service.
  - Applies deduplication logic for specific types (e.g., profile view) to avoid excessive entries.

```mermaid
flowchart TD
A["Receive payload"] --> B{"Has FCM token?"}
B -- No --> C["Skip push delivery"]
B -- Yes --> D["Send Firebase message"]
D --> E["Log success"]
C --> F["Continue to list handler"]
E --> F
F["Save to notification list"] --> G["Apply deduplication if applicable"]
G --> H["Log completion"]
```

**Diagram sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L46)
- [service.ts](file://src/modules/notification/service.ts#L110-L134)

**Section sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L46)
- [service.ts](file://src/modules/notification/service.ts#L110-L134)

### Retry Mechanisms and Error Handling
- Retry/backoff:
  - Default job options configure attempts and exponential backoff.
- Error handling:
  - Worker emits failed events with job and error details.
  - Handlers log warnings for missing tokens and continue processing other handlers.
- Retention:
  - Completed and failed jobs are retained up to configured counts for observability.

**Section sources**
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L6-L11)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L43-L45)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L16-L18)

### Integration with Notification Service Layer
- The list handler delegates saving to the notification service.
- Deduplication logic prevents redundant notifications for specific types.
- The service coordinates persistence and related validations.

**Section sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L33-L46)
- [service.ts](file://src/modules/notification/service.ts#L110-L134)

### Additional Queue Examples (Message and Announcement)
These examples illustrate complementary patterns:
- Message queue:
  - Buffered batching producer with flush timer and batch size.
  - Worker consumes batches and saves messages.
- Announcement queue:
  - Worker handles two job types: preparation and sending.
  - Preparation queries users in batches and enqueues send jobs with per-batch rate limiting.

```mermaid
sequenceDiagram
participant MP as "MessageProducer"
participant MQ as "message.queue.ts"
participant MC as "MessageConsumer"
participant MS as "messageService"
MP->>MP : "buffer.append()"
MP->>MQ : "flush() addBulk(batch)"
MC->>MS : "saveManyMessages(messages)"
```

**Diagram sources**
- [message.producer.ts](file://src/queues/message/message.producer.ts#L10-L38)
- [message.queue.ts](file://src/queues/message/message.queue.ts#L4-L12)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L25-L28)

**Section sources**
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L34-L95)

## Dependency Analysis
The notification system depends on:
- BullMQ for queueing and worker orchestration
- Redis for persistence of queue state
- Firebase Admin SDK for push delivery
- Domain services for data operations

```mermaid
graph LR
NP["notification.producer.ts"] --> NQ["notification.queue.ts"]
NC["notification.consumer.ts"] --> NQ
NC --> NF["factory.ts"]
NF --> NH["notification.handlers.ts"]
NH --> NS["service.ts"]
NQ --> RC["redis.config.ts"]
NH --> RC
NP --> CT["constants.ts"]
NC --> CT
```

**Diagram sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L20)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L29)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L47)
- [service.ts](file://src/modules/notification/service.ts#L1-L151)
- [redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [constants.ts](file://src/constants.ts#L16-L24)

**Section sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L20)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L29)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L47)
- [service.ts](file://src/modules/notification/service.ts#L1-L151)
- [redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [constants.ts](file://src/constants.ts#L16-L24)

## Performance Considerations
- Concurrency and rate limiting:
  - Notification consumer uses a limiter to cap jobs per time window.
  - Consider scaling horizontally by running multiple worker instances behind a load balancer.
- Locking and renewals:
  - Lock duration and renew interval balance safety and responsiveness.
- Batching:
  - Use batch producers (as seen in the message queue) to reduce overhead.
- Retention:
  - Tune removeOnComplete/removeOnFail counts to balance observability and disk usage.
- Redis client stability:
  - Retry strategy and connection health monitoring improve reliability.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common scenarios and remedies:
- Worker not starting:
  - Verify Redis connectivity and that the consumer initialization method is invoked.
- Jobs stuck or failing repeatedly:
  - Inspect failed events and job data; confirm exponential backoff is functioning.
- Missing push notifications:
  - Confirm recipient has a valid FCM token; handler logs a warning when absent.
- Excessive duplicate notifications:
  - Review list handler’s deduplication logic in the notification service.

**Section sources**
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L38-L50)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L16-L18)
- [service.ts](file://src/modules/notification/service.ts#L110-L134)

## Conclusion
The notification queue processing system leverages BullMQ and Redis to deliver resilient, scalable background processing. The producer-consumer model, factory-based handler resolution, and channel-specific handlers enable flexible delivery strategies. Robust retry/backoff, retention policies, and worker lifecycle management support operational reliability. Integrations with the notification service layer ensure persistence and deduplication where appropriate.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Example Queue Operations
- Enqueue a notification:
  - Use the producer’s method with a properly structured payload.
- Start/stop workers:
  - Initialize the consumer to start and call stop to shut down gracefully.

**Section sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L14-L19)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L36)

### Worker Lifecycle Management
- Initialization:
  - Create a worker bound to the queue with Redis connection and options.
- Event hooks:
  - Subscribe to ready/completed/failed events for observability.
- Shutdown:
  - Close the worker to release resources cleanly.

**Section sources**
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L36)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L38-L50)

### Performance Optimization Techniques
- Tune limiter settings to match capacity and SLAs.
- Use batch producers to reduce job overhead.
- Monitor Redis client health and adjust retry strategy.
- Scale workers horizontally and monitor queue length.

[No sources needed since this section provides general guidance]