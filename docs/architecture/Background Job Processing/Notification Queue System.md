# Notification Queue System

<cite>
**Referenced Files in This Document**
- [constants.ts](../../../src/constants.ts)
- [notification.producer.ts](../../../src/queues/notification/notification.producer.ts)
- [notification.queue.ts](../../../src/queues/notification/notification.queue.ts)
- [factory.ts](../../../src/queues/notification/factory.ts)
- [notification.handlers.ts](../../../src/queues/notification/notification.handlers.ts)
- [notification.consumer.ts](../../../src/queues/notification/notification.consumer.ts)
- [firebase.config.ts](../../../src/config/firebase.config.ts)
- [redis.config.ts](../../../src/config/redis.config.ts)
- [service.ts](../../../src/modules/notification/service.ts)
- [service.ts](../../../src/modules/user/notification-tokens/service.ts)
- [app.ts](../../../src/app.ts)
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

This document describes the notification queue system responsible for multi-channel notification delivery. It covers the producer that enqueues notifications, the consumer that processes jobs, the handler factory pattern that selects channel-specific processors, and the channel implementations for push notifications and in-app lists. It also documents routing logic, handler selection, delivery confirmation, error handling, retry mechanisms, and performance optimization strategies. Practical examples illustrate how to create notifications, register handlers, and run delivery workflows.

## Project Structure

The notification queue system is organized around a small set of cohesive modules:

- Producer: builds and enqueues notification payloads into a Redis-backed BullMQ queue.
- Queue: defines queue defaults, retries, and retention policies.
- Factory: resolves channel-specific handlers and orchestrates concurrent execution.
- Handlers: channel-specific implementations for push and list channels.
- Consumer: runs a BullMQ worker to process jobs and emit completion/failed events.
- Integrations: Firebase Admin SDK for push delivery and internal services for persistence and token storage.

```mermaid
graph TB
subgraph "Producer"
NP["NotificationProducer"]
end
subgraph "Queue"
NQ["notificationQueue"]
end
subgraph "Worker"
NC["NotificationConsumer"]
end
subgraph "Orchestration"
NF["NotificationHandlerFactory"]
end
subgraph "Handlers"
PH["PushNotificationHandler"]
LH["ListNotificationHandler"]
end
subgraph "Integrations"
FB["Firebase Admin"]
NS["notificationService"]
NT["notificationTokenService"]
end
NP --> NQ
NC --> NQ
NC --> NF
NF --> PH
NF --> LH
PH --> FB
PH --> NT
LH --> NS
```

**Diagram sources**

- [notification.producer.ts:16-21](../../../src/queues/notification/notification.producer.ts#L16-L21)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [notification.consumer.ts:6-57](../../../src/queues/notification/notification.consumer.ts#L6-L57)
- [factory.ts:9-46](../../../src/queues/notification/factory.ts#L9-L46)
- [notification.handlers.ts:11-51](../../../src/queues/notification/notification.handlers.ts#L11-L51)
- [firebase.config.ts:1-8](../../../src/config/firebase.config.ts#L1-L8)
- [service.ts:110-134](../../../src/modules/notification/service.ts#L110-L134)
- [service.ts:3-15](../../../src/modules/user/notification-tokens/service.ts#L3-L15)

**Section sources**

- [notification.producer.ts:16-21](../../../src/queues/notification/notification.producer.ts#L16-L21)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [notification.consumer.ts:6-57](../../../src/queues/notification/notification.consumer.ts#L6-L57)
- [factory.ts:9-46](../../../src/queues/notification/factory.ts#L9-L46)
- [notification.handlers.ts:11-51](../../../src/queues/notification/notification.handlers.ts#L11-L51)
- [firebase.config.ts:1-8](../../../src/config/firebase.config.ts#L1-L8)
- [redis.config.ts:4-11](../../../src/config/redis.config.ts#L4-L11)

## Core Components

- NotificationPayload: Defines the shape of a notification job, including sender, recipient, type, channel, and arbitrary data.
- NotificationProducer: Adds jobs to the queue with a standardized name and payload.
- notificationQueue: BullMQ queue configured with default job options including attempts, backoff, and retention.
- NotificationHandlerFactory: Resolves channel-specific handlers and executes them concurrently, aggregating results and throwing only if all fail.
- Handlers:
  - PushNotificationHandler: Retrieves device tokens and sends push notifications via Firebase Admin Messaging.
  - ListNotificationHandler: Persists notifications to the in-app list via the notification service.
- NotificationConsumer: Runs a BullMQ worker to process jobs, logs lifecycle events, and exposes stop/close.

**Section sources**

- [notification.producer.ts:4-14](../../../src/queues/notification/notification.producer.ts#L4-L14)
- [notification.producer.ts:16-21](../../../src/queues/notification/notification.producer.ts#L16-L21)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [factory.ts:9-46](../../../src/queues/notification/factory.ts#L9-L46)
- [notification.handlers.ts:11-51](../../../src/queues/notification/notification.handlers.ts#L11-L51)
- [notification.consumer.ts:6-57](../../../src/queues/notification/notification.consumer.ts#L6-L57)

## Architecture Overview

The system uses Redis via BullMQ to decouple producers from consumers. Producers enqueue jobs with a fixed name and typed payload. Consumers run continuously, picking up jobs and delegating to a factory that selects appropriate handlers based on the channel. Handlers implement channel-specific logic and integrate with external services (Firebase) or internal services (database persistence).

```mermaid
sequenceDiagram
participant Producer as "NotificationProducer"
participant Queue as "notificationQueue"
participant Worker as "NotificationConsumer"
participant Factory as "NotificationHandlerFactory"
participant Push as "PushNotificationHandler"
participant List as "ListNotificationHandler"
participant Firebase as "Firebase Admin"
participant DB as "notificationService"
Producer->>Queue : "add('send-notification', payload)"
Worker->>Queue : "pop job"
Worker->>Factory : "execute(payload)"
alt channel = 'push' or 'both'
Factory->>Push : "handle(payload)"
Push->>Firebase : "sendEachForMulticast(tokens, notification, data)"
end
alt channel = 'list' or 'both'
Factory->>List : "handle(payload)"
List->>DB : "save({senderId?, recipientId, type, title, description})"
end
Factory-->>Worker : "Promise.allSettled results"
Worker-->>Queue : "mark completed/failed"
```

**Diagram sources**

- [notification.producer.ts:17-20](../../../src/queues/notification/notification.producer.ts#L17-L20)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [notification.consumer.ts:31-37](../../../src/queues/notification/notification.consumer.ts#L31-L37)
- [factory.ts:24-45](../../../src/queues/notification/factory.ts#L24-L45)
- [notification.handlers.ts:12-35](../../../src/queues/notification/notification.handlers.ts#L12-L35)
- [notification.handlers.ts:38-50](../../../src/queues/notification/notification.handlers.ts#L38-L50)
- [firebase.config.ts:1-8](../../../src/config/firebase.config.ts#L1-L8)
- [service.ts:110-134](../../../src/modules/notification/service.ts#L110-L134)

## Detailed Component Analysis

### Notification Payload and Routing

- NotificationType enumerates supported notification categories.
- NotificationChannel supports push-only, list-only, or both.
- Routing is implicit via the channel field in the payload. The factory resolves which handlers to execute.

**Section sources**

- [constants.ts:18-26](../../../src/constants.ts#L18-L26)

### Producer Implementation

- NotificationProducer produces jobs with a fixed name and validated payload.
- Enqueueing occurs asynchronously; the producer does not block on delivery.

```mermaid
flowchart TD
Start(["produce(payload)"]) --> Validate["Validate payload fields"]
Validate --> Enqueue["Add job to 'notifications' queue"]
Enqueue --> Log["Log queued event"]
Log --> End(["Done"])
```

**Diagram sources**

- [notification.producer.ts:16-21](../../../src/queues/notification/notification.producer.ts#L16-L21)

**Section sources**

- [notification.producer.ts:16-21](../../../src/queues/notification/notification.producer.ts#L16-L21)

### Queue Configuration and Retries

- Default job options define:
  - Delay before processing.
  - Attempts and exponential backoff.
  - Retention policies for completed and failed jobs.
- These settings balance reliability and storage overhead.

**Section sources**

- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)

### Consumer and Worker Lifecycle

- NotificationConsumer creates a BullMQ Worker bound to the queue.
- Concurrency and lock settings control throughput and job isolation.
- Events are registered for completed, failed, and ready states.

```mermaid
sequenceDiagram
participant App as "App Startup"
participant Consumer as "NotificationConsumer"
participant Redis as "Redis/BullMQ"
App->>Consumer : "consume()"
Consumer->>Redis : "create Worker('notifications', options)"
Consumer->>Consumer : "registerConsumerEvents()"
Consumer-->>App : "ready event logged"
App->>Consumer : "stop()"
Consumer->>Redis : "worker.close()"
```

**Diagram sources**

- [notification.consumer.ts:9-29](../../../src/queues/notification/notification.consumer.ts#L9-L29)
- [notification.consumer.ts:39-56](../../../src/queues/notification/notification.consumer.ts#L39-L56)
- [redis.config.ts:4-11](../../../src/config/redis.config.ts#L4-L11)

**Section sources**

- [notification.consumer.ts:6-57](../../../src/queues/notification/notification.consumer.ts#L6-L57)
- [redis.config.ts:4-11](../../../src/config/redis.config.ts#L4-L11)

### Handler Factory Pattern and Selection

- NotificationHandlerFactory resolves handlers based on channel:
  - 'push': PushNotificationHandler
  - 'list': ListNotificationHandler
  - 'both': Both handlers
- Execution uses Promise.allSettled to run handlers concurrently and collect results.
- Failure policy: if all handlers fail, rethrow; otherwise treat as partial success.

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
NotificationHandlerFactory --> INotificationHandler : "returns"
INotificationHandler <|.. PushNotificationHandler
INotificationHandler <|.. ListNotificationHandler
```

**Diagram sources**

- [factory.ts:9-46](../../../src/queues/notification/factory.ts#L9-L46)
- [notification.handlers.ts:7-9](../../../src/queues/notification/notification.handlers.ts#L7-L9)
- [notification.handlers.ts:11-35](../../../src/queues/notification/notification.handlers.ts#L11-L35)
- [notification.handlers.ts:37-51](../../../src/queues/notification/notification.handlers.ts#L37-L51)

**Section sources**

- [factory.ts:9-46](../../../src/queues/notification/factory.ts#L9-L46)

### Channel-Specific Processing Workflows

#### Push Notifications (FCM)

- Retrieves device tokens for the recipient.
- Sends multicast push notifications via Firebase Admin Messaging.
- Logs outcomes and handles missing tokens gracefully.

```mermaid
sequenceDiagram
participant Factory as "NotificationHandlerFactory"
participant Push as "PushNotificationHandler"
participant Tokens as "notificationTokenService"
participant Firebase as "Firebase Admin"
Factory->>Push : "handle(payload)"
Push->>Tokens : "findTokensByUserId(recipientId)"
Tokens-->>Push : "tokens[]"
alt tokens found
Push->>Firebase : "sendEachForMulticast(tokens, notification, data)"
Firebase-->>Push : "sent"
else no tokens
Push-->>Factory : "skip"
end
```

**Diagram sources**

- [notification.handlers.ts:12-35](../../../src/queues/notification/notification.handlers.ts#L12-L35)
- [service.ts:8-10](../../../src/modules/user/notification-tokens/service.ts#L8-L10)
- [firebase.config.ts:1-8](../../../src/config/firebase.config.ts#L1-L8)

**Section sources**

- [notification.handlers.ts:11-35](../../../src/queues/notification/notification.handlers.ts#L11-L35)
- [service.ts:3-15](../../../src/modules/user/notification-tokens/service.ts#L3-L15)
- [firebase.config.ts:1-8](../../../src/config/firebase.config.ts#L1-L8)

#### In-App List Notifications

- Persists notifications to the database using the notification service.
- Supports deduplication for specific types within time windows.

```mermaid
sequenceDiagram
participant Factory as "NotificationHandlerFactory"
participant List as "ListNotificationHandler"
participant DB as "notificationService"
Factory->>List : "handle(payload)"
List->>DB : "save({senderId?, recipientId, type, title, description})"
DB-->>List : "saved"
```

**Diagram sources**

- [notification.handlers.ts:38-50](../../../src/queues/notification/notification.handlers.ts#L38-L50)
- [service.ts:110-134](../../../src/modules/notification/service.ts#L110-L134)

**Section sources**

- [notification.handlers.ts:37-51](../../../src/queues/notification/notification.handlers.ts#L37-L51)
- [service.ts:110-134](../../../src/modules/notification/service.ts#L110-L134)

### Delivery Status Tracking and Confirmation

- Completed and failed events are emitted by the worker and logged.
- For announcements, the first queued job updates status to delivered upon successful send.
- The factory aggregates handler outcomes and logs failures per handler.

**Section sources**

- [notification.consumer.ts:44-56](../../../src/queues/notification/notification.consumer.ts#L44-L56)
- [announcement.consumer.ts:90-106](../../../src/queues/announcement/announcement.consumer.ts#L90-L106)
- [factory.ts:28-45](../../../src/queues/notification/factory.ts#L28-L45)

### Error Handling and Retry Mechanisms

- Queue default options configure attempts and exponential backoff.
- Consumer catches errors during job processing and surfaces them to BullMQ.
- Factory logs rejected handler results and throws only if all handlers fail.

**Section sources**

- [notification.queue.ts:6-12](../../../src/queues/notification/notification.queue.ts#L6-L12)
- [notification.consumer.ts:31-37](../../../src/queues/notification/notification.consumer.ts#L31-L37)
- [factory.ts:32-45](../../../src/queues/notification/factory.ts#L32-L45)

### Practical Examples

#### Example: Creating and Queuing a Notification

- Build a payload with senderId (optional), recipientId, type, channel, and data.
- Call the producer to enqueue the job.

References:

- [notification.producer.ts:16-21](../../../src/queues/notification/notification.producer.ts#L16-L21)
- [constants.ts:18-26](../../../src/constants.ts#L18-L26)

#### Example: Registering Handlers and Starting the Consumer

- Import and initialize the consumer to start processing jobs.
- The factory resolves handlers automatically based on channel.

References:

- [notification.consumer.ts:9-29](../../../src/queues/notification/notification.consumer.ts#L9-L29)
- [factory.ts:13-22](../../../src/queues/notification/factory.ts#L13-L22)

#### Example: Delivery Workflow

- Producer enqueues a job.
- Worker picks the job and delegates to the factory.
- Factory executes selected handlers and logs outcomes.

References:

- [notification.producer.ts:17-20](../../../src/queues/notification/notification.producer.ts#L17-L20)
- [notification.consumer.ts:31-37](../../../src/queues/notification/notification.consumer.ts#L31-L37)
- [factory.ts:24-45](../../../src/queues/notification/factory.ts#L24-L45)

## Dependency Analysis

The system exhibits low coupling and clear separation of concerns:

- Producer depends on the queue abstraction.
- Consumer depends on the queue and factory.
- Factory depends on handler interfaces and concrete handlers.
- Handlers depend on integrations (Firebase) and internal services (tokens, persistence).
- Redis connection is centralized.

```mermaid
graph LR
Producer["NotificationProducer"] --> Queue["notificationQueue"]
Consumer["NotificationConsumer"] --> Queue
Consumer --> Factory["NotificationHandlerFactory"]
Factory --> Push["PushNotificationHandler"]
Factory --> List["ListNotificationHandler"]
Push --> Firebase["Firebase Admin"]
Push --> Tokens["notificationTokenService"]
List --> DB["notificationService"]
Queue --> Redis["createBullMQConnection()"]
```

**Diagram sources**

- [notification.producer.ts:16-21](../../../src/queues/notification/notification.producer.ts#L16-L21)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [notification.consumer.ts:6-29](../../../src/queues/notification/notification.consumer.ts#L6-L29)
- [factory.ts:9-46](../../../src/queues/notification/factory.ts#L9-L46)
- [notification.handlers.ts:11-51](../../../src/queues/notification/notification.handlers.ts#L11-L51)
- [firebase.config.ts:1-8](../../../src/config/firebase.config.ts#L1-L8)
- [redis.config.ts:4-11](../../../src/config/redis.config.ts#L4-L11)

**Section sources**

- [notification.producer.ts:16-21](../../../src/queues/notification/notification.producer.ts#L16-L21)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [notification.consumer.ts:6-29](../../../src/queues/notification/notification.consumer.ts#L6-L29)
- [factory.ts:9-46](../../../src/queues/notification/factory.ts#L9-L46)
- [notification.handlers.ts:11-51](../../../src/queues/notification/notification.handlers.ts#L11-L51)
- [firebase.config.ts:1-8](../../../src/config/firebase.config.ts#L1-L8)
- [redis.config.ts:4-11](../../../src/config/redis.config.ts#L4-L11)

## Performance Considerations

- Concurrency: The worker is configured with a fixed concurrency level to balance throughput and resource usage.
- Locking: Lock duration and renewal prevent long-running jobs from being processed twice.
- Batch-like behavior: While the notification queue itself is per-job, handlers can implement batching internally if needed.
- Retries: Exponential backoff reduces load spikes during transient failures.
- Storage retention: Completed and failed jobs are pruned after a threshold to control queue size.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Worker not starting: Verify Redis connectivity and queue initialization.
- No jobs processed: Confirm the queue name matches and jobs are enqueued with the expected name.
- Handler failures: Inspect logs for rejected handler results and review external service credentials.
- Missing push tokens: Ensure tokens are registered for the recipient before sending.
- Duplicate in-app notifications: Deduplication logic may update timestamps instead of inserting duplicates.

**Section sources**

- [redis.config.ts:4-11](../../../src/config/redis.config.ts#L4-L11)
- [notification.consumer.ts:44-56](../../../src/queues/notification/notification.consumer.ts#L44-L56)
- [factory.ts:32-45](../../../src/queues/notification/factory.ts#L32-L45)
- [service.ts:8-10](../../../src/modules/user/notification-tokens/service.ts#L8-L10)
- [service.ts:110-125](../../../src/modules/notification/service.ts#L110-L125)

## Conclusion

The notification queue system cleanly separates concerns between producers, consumers, and channel-specific handlers. It leverages BullMQ for reliable job processing, Redis for persistence, and Firebase for push delivery. The factory pattern enables flexible routing and concurrent execution across channels, while built-in retry and retention policies improve resilience and manageability.

## Appendices

### API and Integration Notes

- Routes: The application mounts notification-related routes, enabling token management and notification retrieval endpoints.
- Firebase Admin: Initialized with service account credentials for messaging.

**Section sources**

- [app.ts:65-70](../../../src/app.ts#L65-L70)
- [firebase.config.ts:1-8](../../../src/config/firebase.config.ts#L1-L8)
