# Message Queue System

<cite>
**Referenced Files in This Document**
- [redis.config.ts](file://src/config/redis.config.ts)
- [message.queue.ts](file://src/queues/message/message.queue.ts)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts)
- [message.producer.ts](file://src/queues/message/message.producer.ts)
- [message.service.ts](file://src/modules/chat/message/service.ts)
- [message.event.ts](file://src/modules/chat/events/message.event.ts)
- [socket.ts](file://src/modules/chat/socket.ts)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts)
- [factory.ts](file://src/queues/notification/factory.ts)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts)
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts)
- [constants.ts](file://src/constants.ts)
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
This document describes the message queue system built with BullMQ. It covers queue configuration with Redis connectivity, job attempts and exponential backoff, cleanup policies, consumer implementation for processing queued messages, producer batching patterns, and how the queue integrates with real-time chat. It also documents monitoring and debugging approaches for failed jobs, and provides examples of enqueueing different message types.

## Project Structure
The queue system is organized by domain:
- Chat message queue: producer, consumer, and queue definition
- Notification queue: producer, consumer, factory, and handlers
- Announcement queue: consumer with bulk dispatch and rate limiting

```mermaid
graph TB
subgraph "Chat"
ME["Message Event Handler<br/>(message.event.ts)"]
MP["Message Producer<br/>(message.producer.ts)"]
MQ["Message Queue<br/>(message.queue.ts)"]
MC["Message Consumer<br/>(message.consumer.ts)"]
MS["Message Service<br/>(message.service.ts)"]
end
subgraph "Notifications"
NP["Notification Producer<br/>(notification.producer.ts)"]
NQ["Notification Queue<br/>(notification.queue.ts)"]
NC["Notification Consumer<br/>(notification.consumer.ts)"]
NF["Factory<br/>(factory.ts)"]
NH["Handlers<br/>(notification.handlers.ts)"]
end
subgraph "Announcements"
ANQ["Announcement Queue<br/>(announcement.queue.ts)"]
ANC["Announcement Consumer<br/>(announcement.consumer.ts)"]
end
RC["Redis Config<br/>(redis.config.ts)"]
ME --> MP --> MQ --> MC --> MS
NP --> NQ --> NC --> NF --> NH
ANC --> ANQ
MQ -.-> RC
NQ -.-> RC
ANQ -.-> RC
```

**Diagram sources**
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L44-L116)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L10-L37)
- [message.queue.ts](file://src/queues/message/message.queue.ts#L4-L12)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L9-L23)
- [message.service.ts](file://src/modules/chat/message/service.ts#L106-L119)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L15-L18)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L12)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L10-L24)
- [factory.ts](file://src/queues/notification/factory.ts#L9-L27)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L46)
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L4-L12)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L13-L29)
- [redis.config.ts](file://src/config/redis.config.ts#L4-L7)

**Section sources**
- [redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [message.queue.ts](file://src/queues/message/message.queue.ts#L1-L13)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [message.service.ts](file://src/modules/chat/message/service.ts#L1-L139)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L1-L211)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L13)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L20)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L29)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L47)
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L121)

## Core Components
- Redis connection configuration defines host/port and client retry strategy.
- Message queue: default job options include attempts, exponential backoff, and cleanup policies.
- Message producer: buffers messages and flushes batches after a delay or threshold.
- Message consumer: processes batches via a worker with concurrency and locking.
- Notification producer/consumer: enqueues structured payloads and executes handlers via a factory.
- Announcement consumer: bulk-dispatches announcements with rate limiting and per-job backoff.

**Section sources**
- [redis.config.ts](file://src/config/redis.config.ts#L4-L22)
- [message.queue.ts](file://src/queues/message/message.queue.ts#L4-L12)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L3-L37)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L9-L23)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L15-L18)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L10-L24)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L13-L29)

## Architecture Overview
The system separates concerns across producers, queues, and consumers. Real-time chat triggers message production, which is persisted asynchronously. Notifications are produced separately and handled by dedicated workers. Announcements are batched and rate-limited.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Chat as "Message Event Handler"
participant Producer as "Message Producer"
participant Queue as "BullMQ Queue"
participant Worker as "Message Consumer"
participant Service as "Message Service"
Client->>Chat : "Send message"
Chat->>Chat : "Build message data"
Chat->>Producer : "produce(messageData)"
Producer->>Queue : "add('messages', { messages : batch })"
Worker->>Queue : "pop job"
Worker->>Service : "saveManyMessages(batch)"
Service-->>Worker : "persisted"
Worker-->>Queue : "ack"
```

**Diagram sources**
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L108-L115)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L10-L37)
- [message.queue.ts](file://src/queues/message/message.queue.ts#L4-L12)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L25-L28)
- [message.service.ts](file://src/modules/chat/message/service.ts#L106-L119)

## Detailed Component Analysis

### Message Queue Configuration
- Queue name: messages
- Redis connection: host/port from environment
- Default job options:
  - attempts: 3
  - backoff: exponential with 1000 ms delay
  - removeOnComplete: keep last 1000 completed jobs
  - removeOnFail: keep last 5000 failed jobs

These defaults ensure resilience against transient failures and bounded storage growth.

**Section sources**
- [message.queue.ts](file://src/queues/message/message.queue.ts#L4-L12)
- [redis.config.ts](file://src/config/redis.config.ts#L4-L7)

### Message Producer Pattern
- Buffers incoming message payloads
- Flushes when buffer reaches 20 items or after 500 ms of inactivity
- Emits batched payloads to the queue under job name "messages"

```mermaid
flowchart TD
Start(["produce(messageData)"]) --> Push["buffer.push(messageData)"]
Push --> CheckSize{"buffer >= 20?"}
CheckSize --> |Yes| Flush["flush()"]
CheckSize --> |No| Schedule["scheduleFlush()"]
Schedule --> Timer["setTimeout(BATCH_DELAY_MS)"]
Timer --> Flush
Flush --> Clear["clearTimer()"]
Clear --> Empty{"buffer empty?"}
Empty --> |Yes| End(["return"])
Empty --> |No| Splice["batch = buffer.splice(0, n)"]
Splice --> Enqueue["messageQueue.add('messages', { messages: batch })"]
Enqueue --> Log["console log batch size"]
Log --> End
```

**Diagram sources**
- [message.producer.ts](file://src/queues/message/message.producer.ts#L10-L37)

**Section sources**
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)

### Message Consumer Implementation
- Worker listens to queue "messages"
- Processes jobs by calling message service to persist batches
- Events:
  - completed: logs successful batch persistence
  - failed: logs errors for diagnosis
  - ready: indicates worker availability

```mermaid
sequenceDiagram
participant Worker as "Worker"
participant Queue as "Queue"
participant Service as "Message Service"
Worker->>Queue : "get job"
Worker->>Worker : "processJob(job)"
Worker->>Service : "saveManyMessages(job.data.messages)"
Service-->>Worker : "ok"
Worker-->>Queue : "ack"
Worker->>Worker : "completed event"
```

**Diagram sources**
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L25-L28)
- [message.service.ts](file://src/modules/chat/message/service.ts#L106-L119)

**Section sources**
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [message.service.ts](file://src/modules/chat/message/service.ts#L106-L119)

### Notification Queue and Handlers
- Notification producer accepts a typed payload with recipient, type, channel, and data.
- Notification consumer runs with a limiter to cap throughput (e.g., 10 jobs per 2 seconds).
- Factory resolves handlers based on channel ("push", "list", or "both") and executes them concurrently.

```mermaid
classDiagram
class NotificationProducer {
+produce(payload)
}
class NotificationConsumer {
+consume()
+processJob(job)
+stop()
}
class NotificationHandlerFactory {
+resolve(channel)
+execute(payload)
}
class PushNotificationHandler {
+handle(payload)
}
class ListNotificationHandler {
+handle(payload)
}
NotificationProducer --> NotificationConsumer : "enqueue"
NotificationConsumer --> NotificationHandlerFactory : "dispatch"
NotificationHandlerFactory --> PushNotificationHandler : "resolve"
NotificationHandlerFactory --> ListNotificationHandler : "resolve"
```

**Diagram sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L15-L18)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L10-L24)
- [factory.ts](file://src/queues/notification/factory.ts#L9-L27)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L46)

**Section sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L20)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L29)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L47)
- [constants.ts](file://src/constants.ts#L16-L24)

### Announcement Queue and Bulk Dispatcher
- Announcement consumer handles two job names:
  - "announcement": queries users and adds bulk jobs to "send-announcement"
  - "send-announcement": sends push notifications (placeholder)
- Uses a limiter to control dispatch rate (e.g., 100 jobs per 10 seconds)
- Per-batch jobs configured with attempts, exponential backoff, and timeout

```mermaid
flowchart TD
A["Receive 'announcement' job"] --> Q["Query users in batches of 100"]
Q --> HasMore{"Users found?"}
HasMore --> |Yes| AddBulk["AddBulk 'send-announcement' jobs"]
AddBulk --> Inc["Increment counters"]
Inc --> Q
HasMore --> |No| Done["Log total queued"]
```

**Diagram sources**
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L44-L88)

**Section sources**
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L121)

### Real-Time Chat Integration
- On send, the message event handler builds message data and immediately acknowledges the client
- It then enqueues the message via the producer for asynchronous persistence
- Delivery to the receiver is handled by Socket.IO; if offline, push notifications may be triggered elsewhere in the system

```mermaid
sequenceDiagram
participant Client as "Client"
participant Event as "Message Event"
participant Producer as "Message Producer"
participant Queue as "Queue"
participant Worker as "Message Consumer"
participant Service as "Message Service"
Client->>Event : "sendMessage(...)"
Event->>Event : "ack immediately"
Event->>Producer : "produce(messageData)"
Producer->>Queue : "add('messages', batch)"
Worker->>Service : "saveManyMessages(batch)"
Service-->>Worker : "ok"
```

**Diagram sources**
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L44-L116)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L10-L37)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L25-L28)
- [message.service.ts](file://src/modules/chat/message/service.ts#L106-L119)

**Section sources**
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L44-L116)
- [socket.ts](file://src/modules/chat/socket.ts#L26-L74)

## Dependency Analysis
- All queues depend on a shared Redis connection configuration.
- Consumers depend on domain services for persistence and business logic.
- Notification consumer depends on a factory and handler implementations.
- Producers depend on queue instances and are decoupled from consumers.

```mermaid
graph LR
RC["Redis Config"] --> MQ["Message Queue"]
RC --> NQ["Notification Queue"]
RC --> ANQ["Announcement Queue"]
MP["Message Producer"] --> MQ
NP["Notification Producer"] --> NQ
MC["Message Consumer"] --> MS["Message Service"]
NC["Notification Consumer"] --> NF["Factory"]
NF --> NH["Handlers"]
ANC["Announcement Consumer"] --> ANQ
```

**Diagram sources**
- [redis.config.ts](file://src/config/redis.config.ts#L4-L7)
- [message.queue.ts](file://src/queues/message/message.queue.ts#L4-L12)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L12)
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L4-L12)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L2)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L1)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L3)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L3)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L7)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L4)

**Section sources**
- [redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [message.queue.ts](file://src/queues/message/message.queue.ts#L1-L13)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L13)
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L13)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L20)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L29)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L121)

## Performance Considerations
- Batching: The message producer batches up to 20 items with a 500 ms flush delay to reduce queue overhead and improve throughput.
- Concurrency: The message consumer sets a fixed concurrency level to balance CPU and database load.
- Locking: Workers acquire locks with renewal timing to prevent duplicate processing during long-running tasks.
- Cleanup: Completed and failed jobs are retained in bounded counts to control Redis memory usage.
- Rate limiting: Notification and announcement consumers use limiter configurations to avoid bursts and downstream throttling.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Monitoring:
  - Subscribe to worker events for completed and failed jobs to track progress and detect issues.
  - Inspect Redis keyspace and queue length to identify backlogs.
- Debugging failed jobs:
  - Review failed event logs for job ID and error details.
  - Reproduce locally by re-enqueueing the payload with the same structure.
  - Verify database constraints and external service availability (e.g., push tokens).
- Retries and backoff:
  - Jobs automatically retry with exponential backoff; inspect retry counts and delays.
  - Confirm cleanup policies are not prematurely removing failed records.

**Section sources**
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L35-L47)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L38-L50)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L102-L119)

## Conclusion
The BullMQ-based queue system provides resilient, scalable processing for chat messages, notifications, and announcements. It leverages batching, concurrency, locking, and exponential backoff to ensure reliability. The separation of producers, queues, and consumers enables maintainable and observable operations, while integration with real-time chat ensures immediate acknowledgment followed by durable persistence.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Examples: Enqueueing Different Message Types
- Chat messages:
  - Triggered from the message event handler; producer batches and enqueues payloads for persistence.
  - See [message.event.ts](file://src/modules/chat/events/message.event.ts#L108-L115) and [message.producer.ts](file://src/queues/message/message.producer.ts#L10-L37).
- Notifications:
  - Enqueue a notification payload with recipient, type, channel, and data.
  - See [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L15-L18).
- Announcements:
  - Dispatch bulk jobs with rate limiting; per-job backoff and timeout configured.
  - See [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L68-L87).

### Monitoring Queue Performance
- Worker events:
  - completed: indicates successful processing
  - failed: signals errors for investigation
  - ready: confirms worker availability
- Redis metrics:
  - Track queue length, processed jobs, and retention counts.

**Section sources**
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L35-L47)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L38-L50)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L102-L119)