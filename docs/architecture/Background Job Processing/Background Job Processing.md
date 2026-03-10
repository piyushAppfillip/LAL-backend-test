# Background Job Processing

<cite>
**Referenced Files in This Document**
- [src/server.ts](file://src/server.ts)
- [src/app.ts](file://src/app.ts)
- [src/config/redis.config.ts](file://src/config/redis.config.ts)
- [src/queues/message/index.ts](file://src/queues/message/index.ts)
- [src/queues/message/message.producer.ts](file://src/queues/message/message.producer.ts)
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts)
- [src/queues/message/message.queue.ts](file://src/queues/message/message.queue.ts)
- [src/queues/notification/factory.ts](file://src/queues/notification/factory.ts)
- [src/queues/notification/notification.producer.ts](file://src/queues/notification/notification.producer.ts)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts)
- [src/queues/notification/notification.handlers.ts](file://src/queues/notification/notification.handlers.ts)
- [src/queues/notification/notification.queue.ts](file://src/queues/notification/notification.queue.ts)
- [src/queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts)
- [src/queues/announcement/announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts)
- [src/constants.ts](file://src/constants.ts)
</cite>

## Update Summary
**Changes Made**
- Enhanced logging capabilities with comprehensive job completion and failure tracking
- Improved error handling in notification factory with partial success support
- Added structured event handling for worker lifecycle management
- Strengthened integration with notification infrastructure
- Enhanced queue processing with better job options and retry mechanisms

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Enhanced Logging and Monitoring](#enhanced-logging-and-monitoring)
7. [Dependency Analysis](#dependency-analysis)
8. [Performance Considerations](#performance-considerations)
9. [Troubleshooting Guide](#troubleshooting-guide)
10. [Conclusion](#conclusion)
11. [Appendices](#appendices)

## Introduction
This document explains the background job processing system for the Look-A-Like Match platform. It focuses on the BullMQ-based implementation for asynchronous task processing, queue management, and worker coordination. The system has been enhanced with comprehensive logging, improved error handling, and better integration with the notification infrastructure. It documents the message processing queue, the announcement processing system, and the notification factory pattern. It also covers job scheduling, retry mechanisms, error handling, queue configuration, worker pool management, performance monitoring, producer-consumer patterns, data serialization, and inter-service communication. Practical examples and troubleshooting guidance are included for implementing custom background jobs, monitoring queue health, and resolving processing failures.

## Project Structure
The background job system is organized under the queues directory with three primary subsystems:
- Message queue: batching and persistence of chat messages
- Notification queue: dispatching push notifications and saving list notifications
- Announcement queue: broadcasting announcements to users with rate limiting and bulk dispatch

Key runtime initialization starts in the server bootstrap, where workers are started after database and Redis connections are established. All workers now feature comprehensive logging for operational visibility and monitoring.

```mermaid
graph TB
subgraph "Application Bootstrap"
S["Server Startup<br/>src/server.ts"]
APP["Express App<br/>src/app.ts"]
end
subgraph "Queues"
MQ["Message Queue<br/>src/queues/message"]
NQ["Notification Queue<br/>src/queues/notification"]
AQ["Announcement Queue<br/>src/queues/announcement"]
end
subgraph "Infrastructure"
R["Redis<br/>src/config/redis.config.ts"]
DB["PostgreSQL via DataSource<br/>src/config/data-source.ts"]
end
S --> APP
S --> MQ
S --> NQ
S --> AQ
MQ --> R
NQ --> R
AQ --> R
AQ --> DB
```

**Diagram sources**
- [src/server.ts](file://src/server.ts#L1-L37)
- [src/app.ts](file://src/app.ts#L1-L68)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L58)
- [src/queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L111)

**Section sources**
- [src/server.ts](file://src/server.ts#L1-L37)
- [src/app.ts](file://src/app.ts#L1-L68)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)

## Core Components
- Message Producer: Buffers incoming message payloads and flushes batches to the message queue with a bounded batch size and flush delay.
- Message Consumer: Runs a BullMQ Worker against the message queue with concurrency and locking parameters; persists message batches to storage. Now includes comprehensive logging for job completion and failure tracking.
- Notification Producer: Enqueues notification jobs with typed payloads and channels.
- Notification Consumer: Runs a BullMQ Worker against the notification queue with a throughput limiter; delegates to a factory that resolves and executes handlers concurrently. Enhanced with structured event handling and improved error reporting.
- Notification Handlers: Implement push notifications via Firebase and list notifications via the notification service.
- Notification Factory: Resolves appropriate handlers based on channel selection and executes them in parallel. Now supports partial success scenarios where some handlers may fail while others succeed.
- Announcement Consumer: Processes two job types: preparing a broadcast by querying users in batches and enqueuing individual send jobs; sending individual announcements with exponential backoff and timeouts. Enhanced with detailed logging for broadcast completion and individual send tracking.
- Announcement Queue: Supports bulk job insertion with per-job options.
- Redis Configuration: Centralized connection and client configuration with retry strategy and event hooks.

**Section sources**
- [src/queues/message/message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [src/queues/message/message.queue.ts](file://src/queues/message/message.queue.ts#L1-L13)
- [src/queues/notification/notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L21)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L58)
- [src/queues/notification/notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L48)
- [src/queues/notification/factory.ts](file://src/queues/notification/factory.ts#L1-L47)
- [src/queues/notification/notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L14)
- [src/queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L111)
- [src/queues/announcement/announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L14)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)

## Architecture Overview
The system uses BullMQ queues backed by Redis. Producers enqueue jobs; Workers consume jobs and execute handlers. The notification pipeline uses a factory to select and run multiple handlers concurrently. The announcement pipeline batches user queries and enqueues individual send jobs with controlled throughput. All components now feature comprehensive logging for operational monitoring and debugging.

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
- [src/queues/message/message.queue.ts](file://src/queues/message/message.queue.ts#L1-L13)
- [src/queues/notification/notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L14)
- [src/queues/announcement/announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L14)
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L58)
- [src/queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L111)

## Detailed Component Analysis

### Message Processing Queue
- Producer:
  - Buffers message payloads until a batch threshold or flush delay is reached.
  - Flushes a batch to the message queue with a single job containing an array of messages.
- Consumer:
  - Runs a Worker with concurrency and lock settings.
  - Processes jobs by delegating to a service method to persist messages.
  - Emits lifecycle events for readiness, completion, and failure with detailed logging.
- Queue:
  - Configured with retry attempts and exponential backoff.
  - Automatic pruning of completed and failed jobs beyond configured counts.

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
- [src/queues/message/message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [src/queues/message/message.queue.ts](file://src/queues/message/message.queue.ts#L1-L13)
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)

**Section sources**
- [src/queues/message/message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [src/queues/message/message.queue.ts](file://src/queues/message/message.queue.ts#L1-L13)

### Notification Factory Pattern
- Producer:
  - Enqueues a notification job with a typed payload including recipient, type, channel, and data.
- Consumer:
  - Runs a Worker with a throughput limiter to cap job processing rate.
  - Delegates to a factory that resolves one or more handlers based on channel selection.
- Factory:
  - Supports channels: push, list, both.
  - Executes handlers concurrently and aggregates outcomes with partial success support.
- Handlers:
  - Push handler: retrieves FCM token and sends push notification via Firebase.
  - List handler: saves notification to the database.
- Enhanced Error Handling:
  - Factory now supports partial success scenarios where some handlers may fail while others succeed.
  - Comprehensive logging for individual handler failures and overall job status.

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
- [src/queues/notification/notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L21)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L58)
- [src/queues/notification/factory.ts](file://src/queues/notification/factory.ts#L1-L47)
- [src/queues/notification/notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L48)

**Section sources**
- [src/queues/notification/notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L21)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L58)
- [src/queues/notification/factory.ts](file://src/queues/notification/factory.ts#L1-L47)
- [src/queues/notification/notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L48)
- [src/constants.ts](file://src/constants.ts#L16-L24)

### Announcement Processing System
- Consumer:
  - Two job types: prepare broadcast and send individual announcement.
  - Broadcast preparation:
    - Queries users in batches with a fixed limit.
    - Enqueues individual send jobs with per-job options (attempts, backoff, timeout).
  - Send job:
    - Sends push notifications via Firebase Cloud Messaging.
  - Throughput control:
    - Limiter restricts the number of send jobs per time window.
- Queue:
  - Default job options mirror retry/backoff and pruning policies.
- Enhanced Logging:
  - Detailed logging for batch queuing progress and completion status.
  - Individual user notification delivery tracking.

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
- [src/queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L111)
- [src/queues/announcement/announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L14)

**Section sources**
- [src/queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L111)
- [src/queues/announcement/announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L14)

### Worker Coordination and Lifecycle
- Workers are initialized during server startup after database and Redis connectivity checks.
- Each worker registers event listeners for readiness, completion, and failure with comprehensive logging.
- Workers can be gracefully shut down via close.
- Enhanced event handling provides operational visibility into worker status and job processing.

```mermaid
sequenceDiagram
participant Boot as "Server Startup"
participant DB as "DataSource"
participant Redis as "Redis"
participant MQ as "MessageConsumer"
participant NQ as "NotificationConsumer"
participant AQ as "AnnouncementConsumer"
Boot->>DB : "initialize()"
DB-->>Boot : "connected"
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
- [src/server.ts](file://src/server.ts#L1-L37)
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L58)
- [src/queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L111)

**Section sources**
- [src/server.ts](file://src/server.ts#L1-L37)
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L58)
- [src/queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L111)

## Enhanced Logging and Monitoring
The background job processing system now features comprehensive logging for operational monitoring and debugging:

### Message Queue Logging
- Batch consumption logging: `✅ Consumed batch from job ${job.id} — ${job.data.messages.length} messages`
- Worker readiness logging: `🚀 Message consumer ready`
- Failure logging: `❌ Consumer job ${job?.id} failed:` with error details

### Notification Queue Logging
- Notification delivery logging: `✅ Notification sent — job ${job.id} (type: ${job.data.type})`
- Handler-specific logging: `📲 Push sent to user ${recipientId}` and `🗂️ Notification saved to DB for user ${recipientId}`
- Worker readiness logging: `🚀 Notification consumer ready`
- Failure logging: `❌ Notification job ${job?.id} failed:` with error details

### Announcement Queue Logging
- Broadcast progress logging: `📦 Queued batch — offset: ${offset}, total queued: ${totalQueued}`
- Broadcast completion logging: `✅ Dispatch complete — ${totalQueued} notifications queued`
- Individual send logging: `🔔 Announcement sent to user ${job.data.userId}`
- Worker readiness logging: `🚀 Announcement consumer ready`
- Failure logging: `❌ Announcement job ${job?.id} (${job?.name}) failed:` with error details

### Factory Pattern Logging
- Handler failure tracking: `❌ Handler [${handler}] failed for job (type: ${payload.type}, recipient: ${payload.recipientId}):` with specific error details
- Partial success scenarios: Factory now supports partial success where some handlers may fail while others succeed

**Section sources**
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L35-L47)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L44-L56)
- [src/queues/notification/factory.ts](file://src/queues/notification/factory.ts#L28-L44)
- [src/queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L92-L109)

## Dependency Analysis
- Redis connection is shared across queues and workers.
- Consumers depend on services for business logic (message persistence, notification delivery, user lookup).
- The announcement consumer depends on the data source for user queries.
- Constants define notification types and channels used by producers and consumers.
- Enhanced logging infrastructure supports comprehensive monitoring and debugging.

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
AC --> DS["DataSource<br/>data-source.ts"]
FH --> LOG["Enhanced Logging<br/>comprehensive job tracking"]
```

**Diagram sources**
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/queues/message/message.queue.ts](file://src/queues/message/message.queue.ts#L1-L13)
- [src/queues/notification/notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L14)
- [src/queues/announcement/announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L14)
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L58)
- [src/queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L111)

**Section sources**
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/queues/message/message.queue.ts](file://src/queues/message/message.queue.ts#L1-L13)
- [src/queues/notification/notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L14)
- [src/queues/announcement/announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L14)
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L58)
- [src/queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L111)

## Performance Considerations
- Concurrency and Locking:
  - Message consumer uses a fixed concurrency level and lock duration/renew settings to avoid duplicate processing and manage resource contention.
  - Notification consumer uses higher concurrency (30) to handle increased throughput requirements.
- Rate Limiting:
  - Notification consumer applies a limiter to cap throughput (e.g., a fixed number of jobs per time window).
  - Announcement consumer uses a limiter to control the rate of individual send jobs.
- Batching:
  - Message producer batches small payloads to reduce queue overhead and improve throughput.
  - Announcement consumer uses batch size of 100 for efficient user querying.
- Retry and Backoff:
  - Default job options configure attempts and exponential backoff to handle transient failures.
  - Enhanced logging helps identify retry patterns and failure causes.
- Pruning:
  - Completed and failed jobs are pruned after configurable counts to keep queue sizes manageable.
- Monitoring:
  - Workers emit ready/completed/failed events with detailed logging for operational visibility.
  - Enhanced logging infrastructure supports real-time monitoring and debugging.

## Troubleshooting Guide
- Worker not starting:
  - Verify database and Redis connectivity before workers are initialized.
  - Check for errors emitted by Redis client and ensure connection parameters are correct.
  - Monitor worker readiness logs: `🚀 Consumer ready` for successful initialization.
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
- [src/server.ts](file://src/server.ts#L1-L37)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L58)
- [src/queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L111)

## Conclusion
The platform's background job system leverages BullMQ with Redis for reliable asynchronous processing. It has been significantly enhanced with comprehensive logging, improved error handling, and better integration with the notification infrastructure. The system separates concerns across producers, queues, and workers, with specialized consumers for messages, notifications, and announcements. Enhanced logging provides operational visibility into job processing, while improved error handling supports partial success scenarios. Retry/backoff, rate limiting, and batching are configured to balance throughput and reliability. The notification factory enables flexible handler execution with comprehensive error tracking, while the announcement pipeline supports scalable broadcast scenarios with detailed progress monitoring. Proper monitoring and tuning of concurrency, batching, and limits ensure robust operation under varying loads.

## Appendices

### Implementing a Custom Background Job
- Define a producer that enqueues jobs to a dedicated queue.
- Create a consumer worker that handles the job and delegates to appropriate services.
- Configure queue defaults (attempts, backoff, pruning) and worker options (concurrency, limiter).
- Add event listeners for readiness, completion, and failure with comprehensive logging.
- Integrate the worker into the server bootstrap.
- Follow the enhanced logging patterns demonstrated in existing consumers.

**Section sources**
- [src/queues/message/message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [src/queues/message/message.queue.ts](file://src/queues/message/message.queue.ts#L1-L13)
- [src/server.ts](file://src/server.ts#L1-L37)

### Monitoring Queue Health
- Observe worker lifecycle events (ready, completed, failed) with enhanced logging.
- Track job counts and prune thresholds via queue configuration.
- Use Redis CLI or monitoring tools to inspect queue length and stalled jobs.
- Monitor comprehensive logging for job processing patterns and failure rates.
- Analyze notification factory partial success scenarios and handler performance.

**Section sources**
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L35-L47)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L44-L56)
- [src/queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L92-L109)

### Data Serialization and Inter-Service Communication
- Payloads are passed as structured objects; ensure minimal serialization overhead.
- Use constants for notification types and channels to maintain consistency across producers and consumers.
- For database-dependent jobs, ensure the data source is initialized before workers start.
- Leverage enhanced logging for debugging inter-service communication issues.
- Monitor notification factory handler execution and error propagation.

**Section sources**
- [src/queues/notification/notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L21)
- [src/constants.ts](file://src/constants.ts#L16-L24)
- [src/server.ts](file://src/server.ts#L1-L37)