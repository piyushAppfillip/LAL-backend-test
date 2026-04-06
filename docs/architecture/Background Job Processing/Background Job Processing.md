# Background Job Processing

<cite>
**Referenced Files in This Document**
- [message.queue.ts](../../../src/queues/message/message.queue.ts)
- [message.consumer.ts](../../../src/queues/message/message.consumer.ts)
- [message.producer.ts](../../../src/queues/message/message.producer.ts)
- [announcement.queue.ts](../../../src/queues/announcement/announcement.queue.ts)
- [announcement.consumer.ts](../../../src/queues/announcement/announcement.consumer.ts)
- [notification.queue.ts](../../../src/queues/notification/notification.queue.ts)
- [notification.consumer.ts](../../../src/queues/notification/notification.consumer.ts)
- [notification.producer.ts](../../../src/queues/notification/notification.producer.ts)
- [factory.ts](../../../src/queues/notification/factory.ts)
- [notification.handlers.ts](../../../src/queues/notification/notification.handlers.ts)
- [subscription.scheduler.ts](../../../src/schedulers/subscription.scheduler.ts)
- [redis.config.ts](../../../src/config/redis.config.ts)
- [firebase.config.ts](../../../src/config/firebase.config.ts)
- [data-source.ts](../../../src/config/data-source.ts)
- [enums.ts](../../../src/modules/annoucement/enums.ts)
- [service.ts](../../../src/modules/subscription/service.ts)
- [model.ts](../../../src/modules/subscription/model.ts)
- [enums.ts](../../../src/modules/subscription/enums.ts)
- [types.ts](../../../src/modules/user/notification-tokens/types.ts)
- [service.ts](../../../src/modules/user/notification-tokens/service.ts)
- [service.ts](../../../src/modules/user/service.ts)
- [service.ts](../../../src/modules/notification/service.ts)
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

This document explains the background job processing architecture of the LAL platform, built on BullMQ and Redis. It covers the producer-consumer pattern, queue management, job scheduling, and operational practices for three primary queue types:

- Message queue: batching and persisting chat messages asynchronously.
- Announcement queue: broadcasting announcements to users via Firebase Cloud Messaging (FCM) with scheduling support.
- Notification queue: delivering notifications through pluggable handlers (push and list) with robust error handling.

It also documents the subscription scheduler responsible for automated billing and renewal checks, including pre-expiry notifications.

## Project Structure

The background job system is organized by domain queues under src/queues with shared infrastructure in src/config and domain services in src/modules.

```mermaid
graph TB
subgraph "Config"
RC["Redis Config<br/>redis.config.ts"]
FC["Firebase Config<br/>firebase.config.ts"]
DS["Data Source<br/>data-source.ts"]
end
subgraph "Message Queue"
MQ["Queue<br/>message.queue.ts"]
MP["Producer<br/>message.producer.ts"]
MC["Worker<br/>message.consumer.ts"]
end
subgraph "Announcement Queue"
AQ["Queue<br/>announcement.queue.ts"]
AC["Worker<br/>announcement.consumer.ts"]
end
subgraph "Notification Queue"
NQ["Queue<br/>notification.queue.ts"]
NP["Producer<br/>notification.producer.ts"]
NC["Worker<br/>notification.consumer.ts"]
NF["Factory<br/>factory.ts"]
NH["Handlers<br/>notification.handlers.ts"]
end
subgraph "Scheduler"
SS["Subscription Scheduler<br/>subscription.scheduler.ts"]
end
RC --> MQ
RC --> AQ
RC --> NQ
MP --> MQ
MQ --> MC
AC --> AQ
AQ --> AC
NP --> NQ
NQ --> NC
NC --> NF
NF --> NH
SS --> DS
SS --> NP
SS --> AC
```

**Diagram sources**

- [redis.config.ts:1-200](../../../src/config/redis.config.ts#L1-L200)
- [firebase.config.ts:1-200](../../../src/config/firebase.config.ts#L1-L200)
- [data-source.ts:1-200](../../../src/config/data-source.ts#L1-L200)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts:1-132](../../../src/queues/announcement/announcement.consumer.ts#L1-L132)
- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)
- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)

**Section sources**

- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [redis.config.ts:1-200](../../../src/config/redis.config.ts#L1-L200)

## Core Components

- Redis-backed queues configured centrally and reused across workers.
- Producer classes encapsulate batching and enqueueing logic.
- Worker classes define concurrency, locking, and event handling.
- Notification delivery uses a factory and handler chain for push/list channels.
- Subscription scheduler performs periodic checks and sends pre-expiry notifications.

Key responsibilities:

- Message queue: batch incoming messages and persist them efficiently.
- Announcement queue: distribute announcements to all user devices with optional delays and status updates.
- Notification queue: deliver push notifications and/or save notifications to the database depending on channel selection.
- Subscription scheduler: daily maintenance of subscription statuses and targeted notifications.

**Section sources**

- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [announcement.consumer.ts:1-132](../../../src/queues/announcement/announcement.consumer.ts#L1-L132)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)

## Architecture Overview

The system follows a classic producer-consumer model with BullMQ workers and Redis as the broker. Producers enqueue jobs with structured payloads; workers process jobs concurrently with automatic retries and backoff. Handlers encapsulate delivery logic for notifications.

```mermaid
sequenceDiagram
participant Producer as "Producer"
participant Queue as "BullMQ Queue"
participant Worker as "Worker"
participant Handler as "Handler(s)"
participant FCM as "Firebase Cloud Messaging"
Producer->>Queue : "add(jobName, payload)"
Queue-->>Worker : "job ready"
Worker->>Handler : "execute(payload)"
alt Channel "push"
Handler->>FCM : "sendEachForMulticast(tokens, notification)"
FCM-->>Handler : "results"
else Channel "list"
Handler->>Handler : "save notification record"
end
Handler-->>Worker : "success"
Worker-->>Queue : "acknowledge"
```

**Diagram sources**

- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)
- [firebase.config.ts:1-200](../../../src/config/firebase.config.ts#L1-L200)

## Detailed Component Analysis

### Message Queue System

- Queue configuration sets retry attempts, exponential backoff, and retention policies for completed/failed jobs.
- Producer batches messages and flushes after reaching a threshold or timeout.
- Consumer worker processes jobs concurrently with a lock duration and renewal mechanism.

```mermaid
flowchart TD
Start(["MessageProducer.produce"]) --> Buffer["Append to buffer"]
Buffer --> CheckSize{"Buffer >= batchSize?"}
CheckSize --> |Yes| Flush["flush()"]
CheckSize --> |No| Schedule["scheduleFlush()"]
Flush --> ClearTimer["clearTimer()"]
ClearTimer --> Splice["splice buffer into batch"]
Splice --> Enqueue["messageQueue.add('messages', {messages: batch})"]
Enqueue --> LogBatch["Log queued batch size"]
subgraph "Worker"
Ready["Worker ready"] --> Lock["Acquire lock"]
Lock --> Process["processJob(job)"]
Process --> Persist["messageService.saveManyMessages"]
Persist --> Complete["completed event"]
end
```

**Diagram sources**

- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)

**Section sources**

- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)

### Announcement Queue System

- Queue configuration mirrors message queue with retries and retention.
- Consumer supports two job types:
  - announcement: scans users with tokens in batches, enqueues send-announcement jobs with optional delay derived from scheduledTime.
  - send-announcement: sends FCM notifications and updates status on the first job.
- Uses Firebase Admin SDK for push delivery.

```mermaid
sequenceDiagram
participant Producer as "Announcement Producer"
participant AnnQueue as "Announcement Queue"
participant AnnWorker as "Announcement Worker"
participant UserService as "User Service"
participant FCM as "Firebase Admin SDK"
Producer->>AnnQueue : "add('announcement', {announcementId,title,body,scheduledTime})"
AnnWorker->>AnnQueue : "job 'announcement'"
AnnWorker->>UserService : "getUsersWithTokens(BATCH_SIZE, offset)"
UserService-->>AnnWorker : "users with tokens"
AnnWorker->>AnnQueue : "addBulk(send-announcement jobs with delay)"
loop For each token
AnnWorker->>AnnQueue : "job 'send-announcement' (delayed)"
AnnWorker->>FCM : "send(notification)"
FCM-->>AnnWorker : "result"
end
AnnWorker->>AnnQueue : "completed 'announcement'"
```

**Diagram sources**

- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts:1-132](../../../src/queues/announcement/announcement.consumer.ts#L1-L132)
- [firebase.config.ts:1-200](../../../src/config/firebase.config.ts#L1-L200)

**Section sources**

- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts:1-132](../../../src/queues/announcement/announcement.consumer.ts#L1-L132)

### Notification Queue System

- Queue configuration includes a small initial delay, retries, and retention.
- Producer defines a typed payload with senderId, recipientId, type, channel, and data.
- Consumer delegates to a factory that resolves one or more handlers based on channel:
  - push: sends multicast push notifications via Firebase.
  - list: saves notification records to the database.
  - both: executes both handlers concurrently.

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
NotificationProducer --> NotificationConsumer : "enqueues jobs"
NotificationConsumer --> NotificationHandlerFactory : "executes"
NotificationHandlerFactory --> INotificationHandler : "resolves"
INotificationHandler <|-- PushNotificationHandler
INotificationHandler <|-- ListNotificationHandler
```

**Diagram sources**

- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)

**Section sources**

- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)

### Subscription Scheduler

- Runs daily at midnight UTC using node-cron.
- Performs three concurrent expiration checks:
  - Expire trials past trial_ends_at.
  - Expire active subscriptions past current_period_end where auto_renew_status is false.
  - Expire cancelled subscriptions past current_period_end.
- Sends pre-expiry notifications (10 days out) via the notification queue.

```mermaid
flowchart TD
Start(["Scheduler.start"]) --> Midnight["Cron midnight UTC"]
Midnight --> Check["checkExpiredSubscriptions()"]
Check --> Trials["expireTrials()"]
Check --> Active["expireActiveSubscriptions()"]
Check --> Cancelled["expireCancelledSubscriptions()"]
Midnight --> Notify["notifyUpgradeToPremium()"]
Notify --> BuildRange["Compute 10-day window"]
BuildRange --> Query["Find expiring subscriptions"]
Query --> Enqueue["NotificationProducer.produce(list)"]
Enqueue --> Done(["Completed"])
```

**Diagram sources**

- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)

**Section sources**

- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)

## Dependency Analysis

- All queues depend on a shared Redis connection created in redis.config.ts.
- Announcement consumer depends on Firebase Admin SDK for push notifications and user services for token retrieval.
- Notification consumer depends on a factory and handlers; handlers depend on user notification token services and the notification persistence service.
- Subscription scheduler depends on the data source and uses the notification producer and announcement consumer indirectly through notification production.

```mermaid
graph LR
RC["redis.config.ts"] --> MQ["message.queue.ts"]
RC --> AQ["announcement.queue.ts"]
RC --> NQ["notification.queue.ts"]
FC["firebase.config.ts"] --> AC["announcement.consumer.ts"]
FC --> NH["notification.handlers.ts"]
DS["data-source.ts"] --> SS["subscription.scheduler.ts"]
NP["notification.producer.ts"] --> NQ
AC --> AQ
MP["message.producer.ts"] --> MQ
```

**Diagram sources**

- [redis.config.ts:1-200](../../../src/config/redis.config.ts#L1-L200)
- [firebase.config.ts:1-200](../../../src/config/firebase.config.ts#L1-L200)
- [data-source.ts:1-200](../../../src/config/data-source.ts#L1-L200)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [announcement.consumer.ts:1-132](../../../src/queues/announcement/announcement.consumer.ts#L1-L132)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)

**Section sources**

- [redis.config.ts:1-200](../../../src/config/redis.config.ts#L1-L200)
- [firebase.config.ts:1-200](../../../src/config/firebase.config.ts#L1-L200)
- [data-source.ts:1-200](../../../src/config/data-source.ts#L1-L200)

## Performance Considerations

- Concurrency tuning:
  - Message worker: moderate concurrency suitable for I/O-bound persistence.
  - Notification worker: higher concurrency to handle bursty push notifications.
- Locking and renewal:
  - Workers set lock durations and renewal intervals to prevent duplicate processing and ensure job completion visibility.
- Batching:
  - Message producer batches to reduce Redis overhead and improve throughput.
- Retries and backoff:
  - Exponential backoff reduces load during transient failures; capped attempts prevent indefinite retries.
- Retention:
  - Completed and failed job retention limits control Redis memory growth.
- Scheduling:
  - Subscription scheduler runs at off-peak times to minimize contention.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and remedies:

- Jobs stuck in progress:
  - Verify lock duration and renewal settings; ensure workers are healthy and not overloaded.
- Duplicate deliveries:
  - Confirm idempotency in handlers; avoid side effects on repeated execution.
- High Redis memory usage:
  - Review retention counts and prune old data; consider scaling Redis or sharding queues.
- Notification delivery failures:
  - Inspect handler logs; ensure FCM tokens are valid and up-to-date; monitor push handler errors.
- Announcement delays:
  - Check scheduledTime calculation and ensure timezone handling is consistent.
- Subscription notifications not sent:
  - Validate cron schedule and scheduler logs; confirm user tokens exist for recipients.

**Section sources**

- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)

## Conclusion

The LAL platform’s background job system leverages BullMQ and Redis to provide reliable asynchronous processing across messaging, announcements, and notifications. The producer-consumer model, combined with configurable retries, batching, and handler-based delivery, ensures scalability and resilience. The subscription scheduler automates billing and renewal workflows, enhancing operational efficiency.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Queue Types and Responsibilities

- Message queue
  - Purpose: Batch and persist chat messages.
  - Key options: attempts, backoff, retention.
  - Producer: buffers and flushes; enqueues batches.
  - Consumer: processes batches concurrently with locking.
- Announcement queue
  - Purpose: Broadcast announcements to users with optional delays.
  - Key options: attempts, backoff, retention.
  - Consumer: handles two job types; enqueues per-token jobs; updates status on first delivery.
- Notification queue
  - Purpose: Deliver notifications via push/list channels.
  - Key options: small initial delay, attempts, backoff, retention.
  - Producer: typed payload with channel selection.
  - Consumer: factory resolves handlers; executes concurrently; logs outcomes.

**Section sources**

- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts:1-132](../../../src/queues/announcement/announcement.consumer.ts#L1-L132)
- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)

### Job Serialization and Payloads

- Message batch payload: array of message objects.
- Announcement payload: announcement metadata and optional scheduledTime.
- Notification payload: senderId, recipientId, type, channel, and data (title/body plus optional fields).

**Section sources**

- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [announcement.consumer.ts:1-132](../../../src/queues/announcement/announcement.consumer.ts#L1-L132)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)

### Error Handling and Retry Mechanisms

- Automatic retries with exponential backoff.
- Completed and failed job retention controlled via default job options.
- Worker event handlers log successes and failures for observability.
- Notification handlers use a factory with Promise.allSettled to tolerate partial failures; only a total failure rethrows.

**Section sources**

- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)

### Dead Letter Queue Management

- Completed and failed jobs are retained according to removeOnComplete/removeOnFail counts.
- No explicit separate dead-letter queue is configured; failed jobs rely on attempts/backoff for recovery.

**Section sources**

- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)

### Practical Examples

- Creating a message batch job
  - Buffer messages using the producer; on threshold or timer, flush and enqueue a batch.
  - Reference: [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)

- Processing a message batch
  - Worker receives job and persists messages via the message service.
  - Reference: [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)

- Broadcasting an announcement
  - Enqueue an announcement job; worker scans users, enqueues per-token send jobs with delay; first job updates status.
  - References: [announcement.consumer.ts:1-132](../../../src/queues/announcement/announcement.consumer.ts#L1-L132)

- Sending a notification
  - Produce a notification job; worker resolves handlers (push/list); push handler sends FCM; list handler saves DB record.
  - References: [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22), [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58), [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47), [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)

- Subscription renewal and expiry checks
  - Scheduler runs daily; updates statuses and sends pre-expiry notifications.
  - Reference: [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)

### Queue Monitoring and Metrics

- Worker events:
  - completed: track successful job throughput.
  - failed: capture errors and investigate causes.
  - ready: confirm worker availability.
- Logs:
  - Message producer/consumer logs batch sizes and outcomes.
  - Announcement consumer logs dispatch progress and per-token sends.
  - Notification consumer logs per-type deliveries and handler results.
- Redis metrics:
  - Monitor queue length, processed/failed counters, and memory usage via Redis client tools.

**Section sources**

- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [announcement.consumer.ts:1-132](../../../src/queues/announcement/announcement.consumer.ts#L1-L132)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)

### Operational Best Practices

- Tune concurrency per queue based on workload characteristics.
- Use exponential backoff and bounded attempts to avoid thundering herds.
- Implement idempotent handlers to safely retry jobs.
- Keep retention counts aligned with SLAs and storage budgets.
- Monitor worker health and Redis performance; scale horizontally as needed.
- Validate FCM tokens periodically and handle invalid tokens gracefully.

[No sources needed since this section provides general guidance]
