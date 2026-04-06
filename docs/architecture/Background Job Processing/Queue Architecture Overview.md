# Queue Architecture Overview

<cite>
**Referenced Files in This Document**
- [redis.config.ts](../../../src/config/redis.config.ts)
- [message.queue.ts](../../../src/queues/message/message.queue.ts)
- [message.producer.ts](../../../src/queues/message/message.producer.ts)
- [message.consumer.ts](../../../src/queues/message/message.consumer.ts)
- [notification.queue.ts](../../../src/queues/notification/notification.queue.ts)
- [notification.producer.ts](../../../src/queues/notification/notification.producer.ts)
- [notification.consumer.ts](../../../src/queues/notification/notification.consumer.ts)
- [factory.ts](../../../src/queues/notification/factory.ts)
- [notification.handlers.ts](../../../src/queues/notification/notification.handlers.ts)
- [announcement.queue.ts](../../../src/queues/announcement/announcement.queue.ts)
- [announcement.consumer.ts](../../../src/queues/announcement/announcement.consumer.ts)
- [Background Job Processing.md](../../../docs/architecture/Background%20Job%20Processing/Background%20Job%20Processing.md)
- [Queue Management & Monitoring.md](../../../docs/architecture/Background%20Job%20Processing/Queue%20Management%20&%20Monitoring.md)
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

This document describes the LAL platform’s BullMQ-based background job system. It explains the queue design principles, worker configuration patterns, and Redis connection management strategies. It documents the producer-consumer architecture, job lifecycle management, queue prioritization, Redis connection pooling, worker concurrency settings, and lock management mechanisms. It also provides practical examples of queue setup, worker initialization, and event handling, along with scaling strategies, performance tuning, and monitoring approaches. Finally, it details the relationships among different queue types and their coordination patterns.

## Project Structure

The background job system is organized around three primary queues:

- Message queue: batches and persists chat messages asynchronously.
- Notification queue: dispatches push notifications and persists list notifications.
- Announcement queue: orchestrates broadcasts to users with controlled throughput and bulk dispatch.

All queues share a centralized Redis connection and default job options for reliability and observability.

```mermaid
graph TB
subgraph "Config"
RC["Redis Config<br/>redis.config.ts"]
end
subgraph "Message Queue"
MQDEF["message.queue.ts"]
MP["message.producer.ts"]
MC["message.consumer.ts"]
end
subgraph "Notification Queue"
NQDEF["notification.queue.ts"]
NP["notification.producer.ts"]
NC["notification.consumer.ts"]
NHF["factory.ts"]
NHS["notification.handlers.ts"]
end
subgraph "Announcement Queue"
AQDEF["announcement.queue.ts"]
AC["announcement.consumer.ts"]
end
RC --> MQDEF
RC --> NQDEF
RC --> AQDEF
MP --> MQDEF
MC --> MQDEF
NP --> NQDEF
NC --> NQDEF
NC --> NHF
NHF --> NHS
AC --> AQDEF
```

**Diagram sources**

- [redis.config.ts:4-11](../../../src/config/redis.config.ts#L4-L11)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts:1-132](../../../src/queues/announcement/announcement.consumer.ts#L1-L132)

**Section sources**

- [redis.config.ts:4-11](../../../src/config/redis.config.ts#L4-L11)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)

## Core Components

- Redis connection configuration: centralized host/port or URL with retry strategy and lifecycle hooks.
- Queue definitions: BullMQ queues per domain with default job options (attempts, backoff, retention).
- Producers: batch-aware producers for message ingestion; notification producer emits typed payloads.
- Consumers: workers per queue with concurrency, locking, and optional rate limiting; event handlers for lifecycle and errors.
- Handlers and factory: notification channel resolution and execution pipeline.
- Logging and error reporting: request/response logging, Winston file rotation, and Sentry capture.

**Section sources**

- [redis.config.ts:4-11](../../../src/config/redis.config.ts#L4-L11)
- [message.queue.ts:4-12](../../../src/queues/message/message.queue.ts#L4-L12)
- [notification.queue.ts:4-12](../../../src/queues/notification/notification.queue.ts#L4-L12)
- [announcement.queue.ts:4-12](../../../src/queues/announcement/announcement.queue.ts#L4-L12)
- [message.producer.ts:10-38](../../../src/queues/message/message.producer.ts#L10-L38)
- [notification.producer.ts:14-18](../../../src/queues/notification/notification.producer.ts#L14-L18)
- [message.consumer.ts:8-23](../../../src/queues/message/message.consumer.ts#L8-L23)
- [notification.consumer.ts:9-27](../../../src/queues/notification/notification.consumer.ts#L9-L27)
- [announcement.consumer.ts:12-29](../../../src/queues/announcement/announcement.consumer.ts#L12-L29)
- [factory.ts:9-28](../../../src/queues/notification/factory.ts#L9-L28)
- [notification.handlers.ts:10-46](../../../src/queues/notification/notification.handlers.ts#L10-L46)

## Architecture Overview

The system uses BullMQ queues backed by Redis. Producers enqueue jobs; Workers consume jobs and execute handlers. The notification pipeline uses a factory to select and run multiple handlers concurrently. The announcement pipeline batches user queries and enqueues individual send jobs with controlled throughput. All components feature comprehensive logging for operational monitoring and debugging.

```mermaid
sequenceDiagram
participant Producer as "Producer"
participant Queue as "BullMQ Queue"
participant Worker as "Worker"
participant Handler as "Handler/Service"
Producer->>Queue : "add(name, data)"
Note over Queue : "Default job options : <br/>attempts=3,<br/>backoff=exponential(1s),<br/>removeOnComplete/removeOnFail limits"
Worker->>Queue : "pop job"
Worker->>Handler : "execute(job.data)"
Handler-->>Worker : "result"
Worker->>Queue : "acknowledge/completion"
Note over Worker,Queue : "Locking and renew timers prevent duplicate processing"
Note over Worker : "Enhanced logging for job completion/failure tracking"
```

**Diagram sources**

- [message.queue.ts:4-12](../../../src/queues/message/message.queue.ts#L4-L12)
- [notification.queue.ts:4-12](../../../src/queues/notification/notification.queue.ts#L4-L12)
- [announcement.queue.ts:4-12](../../../src/queues/announcement/announcement.queue.ts#L4-L12)
- [message.consumer.ts:25-28](../../../src/queues/message/message.consumer.ts#L25-L28)
- [notification.consumer.ts:29-31](../../../src/queues/notification/notification.consumer.ts#L29-L31)
- [announcement.consumer.ts:30-38](../../../src/queues/announcement/announcement.consumer.ts#L30-L38)

## Detailed Component Analysis

### Message Processing Queue

- Producer: buffers message payloads until a batch threshold or flush delay is reached; flushes a batch to the message queue with a single job containing an array of messages.
- Consumer: runs a Worker with concurrency and lock settings; processes jobs by delegating to a service method to persist messages; emits lifecycle events for readiness, completion, and failure with detailed logging.
- Queue: configured with retry attempts and exponential backoff; automatic pruning of completed and failed jobs beyond configured counts.

```mermaid
sequenceDiagram
participant API as "HTTP API"
participant MP as "MessageProducer"
participant MQ as "messageQueue"
participant MC as "MessageConsumer"
participant MS as "MessageService"
API->>MP : "produce(messageData)"
MP->>MP : "buffer.append(messageData)"
alt "Batch threshold reached"
MP->>MQ : "add('messages', {messages : batch})"
else "Flush timer triggers"
MP->>MQ : "add('messages', {messages : batch})"
end
MC->>MQ : "pop job"
MC->>MS : "saveManyMessages(messages)"
MS-->>MC : "ack"
MC-->>MQ : "completed"
Note over MC : "Logs : ✅ Consumed batch from job ${job.id} — ${job.data.messages.length} messages"
```

**Diagram sources**

- [message.producer.ts:10-38](../../../src/queues/message/message.producer.ts#L10-L38)
- [message.queue.ts:4-12](../../../src/queues/message/message.queue.ts#L4-L12)
- [message.consumer.ts:25-28](../../../src/queues/message/message.consumer.ts#L25-L28)

**Section sources**

- [message.producer.ts:10-38](../../../src/queues/message/message.producer.ts#L10-L38)
- [message.consumer.ts:8-23](../../../src/queues/message/message.consumer.ts#L8-L23)
- [message.queue.ts:4-12](../../../src/queues/message/message.queue.ts#L4-L12)

### Notification Factory Pattern

- Producer: enqueues a notification job with a typed payload including recipient, type, channel, and data.
- Consumer: runs a Worker with a throughput limiter to cap job processing rate; delegates to a factory that resolves one or more handlers based on channel selection.
- Factory: supports channels: push, list, both; executes handlers concurrently and aggregates outcomes with partial success support.
- Handlers: push handler retrieves FCM tokens and sends push notification via Firebase; list handler saves notification to the database.
- Enhanced Error Handling: factory supports partial success scenarios where some handlers may fail while others succeed; comprehensive logging for individual handler failures and overall job status.

```mermaid
classDiagram
class NotificationProducer {
+produce(payload)
}
class NotificationConsumer {
+consume()
+stop()
-processJob(job)
}
class NotificationHandlerFactory {
+resolve(channel)
+execute(payload)
}
class INotificationHandler {
<<interface>>
+handle(payload)
}
class PushNotificationHandler {
+handle(payload)
}
class ListNotificationHandler {
+handle(payload)
}
NotificationProducer --> notificationQueue : "enqueue"
NotificationConsumer --> NotificationHandlerFactory : "delegate"
NotificationHandlerFactory --> INotificationHandler : "resolves"
INotificationHandler <|.. PushNotificationHandler
INotificationHandler <|.. ListNotificationHandler
Note over NotificationHandlerFactory : "Enhanced : Partial success support<br/>and comprehensive logging"
```

**Diagram sources**

- [notification.producer.ts:14-18](../../../src/queues/notification/notification.producer.ts#L14-L18)
- [notification.consumer.ts:9-27](../../../src/queues/notification/notification.consumer.ts#L9-L27)
- [factory.ts:9-28](../../../src/queues/notification/factory.ts#L9-L28)
- [notification.handlers.ts:10-46](../../../src/queues/notification/notification.handlers.ts#L10-L46)

**Section sources**

- [notification.producer.ts:14-18](../../../src/queues/notification/notification.producer.ts#L14-L18)
- [notification.consumer.ts:9-27](../../../src/queues/notification/notification.consumer.ts#L9-L27)
- [factory.ts:9-28](../../../src/queues/notification/factory.ts#L9-L28)
- [notification.handlers.ts:10-46](../../../src/queues/notification/notification.handlers.ts#L10-L46)

### Announcement Processing System

- Consumer: two job types—prepare broadcast and send individual announcement. Broadcast preparation queries users in batches with a fixed limit and enqueues individual send jobs with per-job options (attempts, backoff, timeout). Send job sends push notifications via Firebase Cloud Messaging. Throughput control is applied via a limiter.
- Queue: default job options mirror retry/backoff and pruning policies.
- Enhanced Logging: detailed logging for batch queuing progress and completion status; individual user notification delivery tracking.

```mermaid
flowchart TD
Start(["Receive 'announcement' job"]) --> Init["Initialize offset and counters"]
Init --> Loop{"Has more users?"}
Loop --> |Yes| Query["Query users with pagination"]
Query --> EnqueueBulk["Enqueue bulk 'send-announcement' jobs<br/>with attempts/backoff/timeout"]
EnqueueBulk --> Update["Update totals and offset"]
Update --> Log["Log: 📦 Queued batch — offset: ${offset}, total queued: ${totalQueued}"]
Log --> Loop
Loop --> |No| Complete["Log: ✅ Dispatch complete — ${totalQueued} notifications queued"]
Complete --> End(["Exit"])
```

**Diagram sources**

- [announcement.consumer.ts:30-88](../../../src/queues/announcement/announcement.consumer.ts#L30-L88)
- [announcement.queue.ts:4-12](../../../src/queues/announcement/announcement.queue.ts#L4-L12)

**Section sources**

- [announcement.consumer.ts:30-88](../../../src/queues/announcement/announcement.consumer.ts#L30-L88)
- [announcement.queue.ts:4-12](../../../src/queues/announcement/announcement.queue.ts#L4-L12)

### Worker Coordination and Lifecycle

- Workers are initialized during server startup after database and Redis connectivity checks.
- Each worker registers event listeners for readiness, completion, and failure with comprehensive logging.
- Workers can be gracefully shut down via close.
- Enhanced event handling provides operational visibility into worker status and job processing.

```mermaid
sequenceDiagram
participant Boot as "Server Startup"
participant Redis as "Redis"
participant MQ as "MessageConsumer"
participant NQ as "NotificationConsumer"
participant AQ as "AnnouncementConsumer"
Boot->>Redis : "connectRedis()"
Redis-->>Boot : "connected"
Boot->>MQ : "consume()"
Note over MQ : "Logs : 🚀 Message consumer ready"
Boot->>NQ : "consume()"
Note over NQ : "Logs : 🚀 Notification consumer ready"
Boot->>AQ : "consume()"
Note over AQ : "Logs : 🚀 Announcement consumer ready"
Note over MQ,NQ,AQ : "Workers listen for jobs and emit events"
```

**Diagram sources**

- [message.consumer.ts:8-23](../../../src/queues/message/message.consumer.ts#L8-L23)
- [notification.consumer.ts:9-27](../../../src/queues/notification/notification.consumer.ts#L9-L27)
- [announcement.consumer.ts:15-28](../../../src/queues/announcement/announcement.consumer.ts#L15-L28)

**Section sources**

- [message.consumer.ts:8-23](../../../src/queues/message/message.consumer.ts#L8-L23)
- [notification.consumer.ts:9-27](../../../src/queues/notification/notification.consumer.ts#L9-L27)
- [announcement.consumer.ts:15-28](../../../src/queues/announcement/announcement.consumer.ts#L15-L28)

## Dependency Analysis

Key dependencies and coupling:

- All queues depend on shared Redis configuration.
- Consumers depend on domain services and handlers.
- Producers depend on queue definitions.
- Logging and error reporting are orthogonal concerns integrated at middleware and error capture layers.

```mermaid
graph LR
RC["Redis Config<br/>redis.config.ts"] --> MQ["Message Queue<br/>message.queue.ts"]
RC --> NQ["Notification Queue<br/>notification.queue.ts"]
RC --> AQ["Announcement Queue<br/>announcement.queue.ts"]
MQ --> MC["Message Consumer<br/>message.consumer.ts"]
NQ --> NC["Notification Consumer<br/>notification.consumer.ts"]
AQ --> AC["Announcement Consumer<br/>announcement.consumer.ts"]
MC --> MS["Message Service"]
NC --> FH["Factory + Handlers<br/>factory.ts + notification.handlers.ts"]
FH --> LOG["Enhanced Logging<br/>comprehensive job tracking"]
```

**Diagram sources**

- [redis.config.ts:4-11](../../../src/config/redis.config.ts#L4-L11)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [announcement.consumer.ts:1-132](../../../src/queues/announcement/announcement.consumer.ts#L1-L132)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)

**Section sources**

- [redis.config.ts:4-11](../../../src/config/redis.config.ts#L4-L11)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [announcement.consumer.ts:1-132](../../../src/queues/announcement/announcement.consumer.ts#L1-L132)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)

## Performance Considerations

- Concurrency and Locking:
  - Message consumer uses a fixed concurrency level and lock duration/renew settings to avoid duplicate processing and manage resource contention.
  - Notification consumer uses higher concurrency (30) to handle increased throughput requirements.
- Rate Limiting:
  - Notification consumer applies a limiter to cap throughput (e.g., a fixed number of jobs per time window).
  - Announcement consumer uses a limiter to control the rate of individual send jobs.
- Batching:
  - Message producer batches small payloads to reduce queue overhead and improve throughput.
  - Announcement consumer uses a batch size of 100 for efficient user querying.
- Retry and Backoff:
  - Default job options configure attempts and exponential backoff to handle transient failures.
  - Enhanced logging helps identify retry patterns and failure causes.
- Pruning:
  - Completed and failed jobs are pruned after configurable counts to keep queue sizes manageable.
- Monitoring:
  - Workers emit ready/completed/failed events with detailed logging for operational visibility.
  - Enhanced logging infrastructure supports real-time monitoring and debugging.

**Section sources**

- [message.consumer.ts:8-23](../../../src/queues/message/message.consumer.ts#L8-L23)
- [notification.consumer.ts:9-27](../../../src/queues/notification/notification.consumer.ts#L9-L27)
- [message.producer.ts:10-38](../../../src/queues/message/message.producer.ts#L10-L38)
- [announcement.consumer.ts:30-88](../../../src/queues/announcement/announcement.consumer.ts#L30-L88)
- [message.queue.ts:4-12](../../../src/queues/message/message.queue.ts#L4-L12)
- [notification.queue.ts:4-12](../../../src/queues/notification/notification.queue.ts#L4-L12)
- [announcement.queue.ts:4-12](../../../src/queues/announcement/announcement.queue.ts#L4-L12)

## Troubleshooting Guide

- Worker not starting:
  - Verify Redis connectivity before workers are initialized.
  - Check for errors emitted by Redis client and ensure connection parameters are correct.
  - Monitor worker readiness logs: “🚀 Consumer ready” for successful initialization.
- Jobs stuck or failing repeatedly:
  - Inspect job options (attempts, backoff) and review handler logic for exceptions.
  - Monitor worker events for failure details with enhanced logging.
  - Check notification factory partial success scenarios where some handlers may fail.
- Excessive load or throttling:
  - Adjust concurrency for message consumer and limiter settings for notification and announcement consumers.
  - Monitor enhanced logging for job processing patterns and bottlenecks.
- Memory pressure:
  - Tune batch sizes and flush delays for the message producer.
  - Review announcement batch sizes and processing patterns.
- Notification delivery issues:
  - Confirm FCM tokens exist for recipients and that the push handler is invoked for the selected channel.
  - Check notification factory logging for handler-specific failures.
  - Monitor individual handler success/failure tracking.
- Announcement dispatch gaps:
  - Review pagination and batch sizes; ensure the broadcast job completes and subsequent send jobs are enqueued.
  - Check announcement logging for batch queuing progress and completion status.
- Enhanced Debugging:
  - Utilize comprehensive logging for all job processing stages.
  - Monitor worker lifecycle events and job completion/failure patterns.
  - Track partial success scenarios in notification factory operations.

**Section sources**

- [redis.config.ts:17-18](../../../src/config/redis.config.ts#L17-L18)
- [redis.config.ts:20-22](../../../src/config/redis.config.ts#L20-L22)
- [message.consumer.ts:35-47](../../../src/queues/message/message.consumer.ts#L35-L47)
- [notification.consumer.ts:38-50](../../../src/queues/notification/notification.consumer.ts#L38-L50)
- [announcement.consumer.ts:92-109](../../../src/queues/announcement/announcement.consumer.ts#L92-L109)
- [factory.ts:28-44](../../../src/queues/notification/factory.ts#L28-L44)

## Conclusion

The platform’s background job system leverages BullMQ with Redis for reliable asynchronous processing. It has been significantly enhanced with comprehensive logging, improved error handling, and better integration with the notification infrastructure. The system separates concerns across producers, queues, and workers, with specialized consumers for messages, notifications, and announcements. Enhanced logging provides operational visibility into job processing, while improved error handling supports partial success scenarios. Retry/backoff, rate limiting, and batching are configured to balance throughput and reliability. The notification factory enables flexible handler execution with comprehensive error tracking, while the announcement pipeline supports scalable broadcast scenarios with detailed progress monitoring. Proper monitoring and tuning of concurrency, batching, and limits ensure robust operation under varying loads.

## Appendices

### Implementing a Custom Background Job

- Define a producer that enqueues jobs to a dedicated queue.
- Create a consumer worker that handles the job and delegates to appropriate services.
- Configure queue defaults (attempts, backoff, pruning) and worker options (concurrency, limiter).
- Add event listeners for readiness, completion, and failure with comprehensive logging.
- Integrate the worker into the server bootstrap.
- Follow the enhanced logging patterns demonstrated in existing consumers.

**Section sources**

- [message.producer.ts:10-38](../../../src/queues/message/message.producer.ts#L10-L38)
- [message.consumer.ts:8-23](../../../src/queues/message/message.consumer.ts#L8-L23)
- [message.queue.ts:4-12](../../../src/queues/message/message.queue.ts#L4-L12)

### Monitoring Queue Health

- Observe worker lifecycle events (ready, completed, failed) with enhanced logging.
- Track job counts and prune thresholds via queue configuration.
- Use Redis CLI or monitoring tools to inspect queue length and stalled jobs.
- Monitor comprehensive logging for job processing patterns and failure rates.
- Analyze notification factory partial success scenarios and handler performance.

**Section sources**

- [message.consumer.ts:35-47](../../../src/queues/message/message.consumer.ts#L35-L47)
- [notification.consumer.ts:44-56](../../../src/queues/notification/notification.consumer.ts#L44-L56)
- [announcement.consumer.ts:92-109](../../../src/queues/announcement/announcement.consumer.ts#L92-L109)
- [factory.ts:28-44](../../../src/queues/notification/factory.ts#L28-L44)

### Data Serialization and Inter-Service Communication

- Payloads are passed as structured objects; ensure minimal serialization overhead.
- Use constants for notification types and channels to maintain consistency across producers and consumers.
- For database-dependent jobs, ensure the data source is initialized before workers start.
- Leverage enhanced logging for debugging inter-service communication issues.
- Monitor notification factory handler execution and error propagation.

**Section sources**

- [notification.producer.ts:14-18](../../../src/queues/notification/notification.producer.ts#L14-L18)
- [notification.consumer.ts:29-31](../../../src/queues/notification/notification.consumer.ts#L29-L31)
- [factory.ts:24-27](../../../src/queues/notification/factory.ts#L24-L27)
- [notification.handlers.ts:10-46](../../../src/queues/notification/notification.handlers.ts#L10-L46)
