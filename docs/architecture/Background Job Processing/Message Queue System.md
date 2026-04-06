# Message Queue System

<cite>
**Referenced Files in This Document**
- [message.consumer.ts](../../../src/queues/message/message.consumer.ts)
- [message.producer.ts](../../../src/queues/message/message.producer.ts)
- [message.queue.ts](../../../src/queues/message/message.queue.ts)
- [index.ts](../../../src/queues/message/index.ts)
- [redis.config.ts](../../../src/config/redis.config.ts)
- [service.ts](../../../src/modules/chat/message/service.ts)
- [repo.ts](../../../src/modules/chat/message/repo.ts)
- [model.ts](../../../src/modules/chat/message/model.ts)
- [announcement.consumer.ts](../../../src/queues/announcement/announcement.consumer.ts)
- [announcement.queue.ts](../../../src/queues/announcement/announcement.queue.ts)
- [notification.consumer.ts](../../../src/queues/notification/notification.consumer.ts)
- [notification.queue.ts](../../../src/queues/notification/notification.queue.ts)
- [factory.ts](../../../src/queues/notification/factory.ts)
- [notification.handlers.ts](../../../src/queues/notification/notification.handlers.ts)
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

This document describes the message queue system responsible for bulk message processing in the LAL platform. It focuses on the MessageConsumer implementation, job processing workflows, and batch message handling patterns. It also explains the producer-consumer relationship, job data serialization, error handling mechanisms, worker configuration (including concurrency and lock duration), and automatic job completion via queue defaults. Practical usage examples, performance optimization strategies, monitoring tips, and integration with the chat message service and persistence patterns are included.

## Project Structure

The message queue system is organized under the queues module with three primary parts:

- Producer: accumulates incoming messages into batches and enqueues them
- Queue: defines the BullMQ queue with default job options
- Consumer: processes jobs by saving messages to the database via the chat message service

```mermaid
graph TB
subgraph "Producer"
MP["MessageProducer<br/>buffer + flush timer"]
end
subgraph "Queue"
MQ["messageQueue<br/>defaultJobOptions"]
end
subgraph "Consumer"
MC["MessageConsumer<br/>Worker + processJob"]
end
subgraph "Chat Message Service"
MS["MessageService.saveManyMessages"]
end
subgraph "Persistence"
MR["MessageRepository.saveMany"]
MM["Message Model"]
end
MP --> MQ
MQ --> MC
MC --> MS
MS --> MR
MR --> MM
```

**Diagram sources**

- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [service.ts:109-123](../../../src/modules/chat/message/service.ts#L109-L123)
- [repo.ts:19-21](../../../src/modules/chat/message/repo.ts#L19-L21)
- [model.ts:1-45](../../../src/modules/chat/message/model.ts#L1-L45)

**Section sources**

- [index.ts:1-3](../../../src/queues/message/index.ts#L1-L3)
- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)

## Core Components

- MessageProducer: maintains an in-memory buffer, applies a flush timer, and emits batches to the queue when either the batch threshold is reached or the timer fires. Batch size and delay are configurable.
- messageQueue: defines the BullMQ queue with default job options including attempts, exponential backoff, and retention policies for completed and failed jobs.
- MessageConsumer: runs a BullMQ Worker bound to the queue, processes jobs by invoking the chat message service to persist messages, and logs lifecycle events (ready, completed, failed).
- MessageService and MessageRepository: encapsulate persistence logic for messages, including bulk insert operations.

Key configuration highlights:

- Worker concurrency: 10
- Lock duration: 15000 ms
- Lock renew time: 7500 ms
- Queue default attempts: 3
- Queue default backoff: exponential with 1000 ms base delay
- Automatic cleanup: removeOnComplete and removeOnFail counts configured

**Section sources**

- [message.producer.ts:3-4](../../../src/queues/message/message.producer.ts#L3-L4)
- [message.producer.ts:21-27](../../../src/queues/message/message.producer.ts#L21-L27)
- [message.queue.ts:6-12](../../../src/queues/message/message.queue.ts#L6-L12)
- [message.consumer.ts:14-20](../../../src/queues/message/message.consumer.ts#L14-L20)
- [service.ts:109-123](../../../src/modules/chat/message/service.ts#L109-L123)
- [repo.ts:19-21](../../../src/modules/chat/message/repo.ts#L19-L21)

## Architecture Overview

The system follows a classic producer-consumer pattern:

- Producers collect message payloads and enqueue them as a single job containing a batch array.
- The consumer receives jobs, extracts the batch, and persists them in bulk to the database.
- Redis serves as the backend for BullMQ.

```mermaid
sequenceDiagram
participant Producer as "MessageProducer"
participant Queue as "messageQueue"
participant Worker as "MessageConsumer.Worker"
participant Service as "MessageService"
participant Repo as "MessageRepository"
Producer->>Queue : add("messages", { messages : batch })
Note right of Queue : Default job options applied
Queue-->>Worker : Dequeue job
Worker->>Service : saveManyMessages(batch)
Service->>Repo : saveMany(mappedBatch)
Repo-->>Service : persisted
Service-->>Worker : completed
Worker-->>Queue : job completed (auto-remove based on defaults)
```

**Diagram sources**

- [message.producer.ts:34-37](../../../src/queues/message/message.producer.ts#L34-L37)
- [message.queue.ts:4-12](../../../src/queues/message/message.queue.ts#L4-L12)
- [message.consumer.ts:25-28](../../../src/queues/message/message.consumer.ts#L25-L28)
- [service.ts:109-123](../../../src/modules/chat/message/service.ts#L109-L123)
- [repo.ts:19-21](../../../src/modules/chat/message/repo.ts#L19-L21)

## Detailed Component Analysis

### MessageProducer

Responsibilities:

- Accumulate message payloads in memory
- Flush when batch size threshold is met or after a fixed delay
- Enqueue a single job carrying a batch array

Behavioral details:

- Buffer growth until threshold or timer triggers
- Splice and flush the buffer atomically
- Emit batch size logs for observability

```mermaid
flowchart TD
Start(["produce(messageData)"]) --> Append["Append to buffer"]
Append --> CheckSize{"buffer.length >= BATCH_SIZE?"}
CheckSize --> |Yes| FlushNow["flush()"]
CheckSize --> |No| Schedule["scheduleFlush() if none"]
Schedule --> Wait["setTimeout(BATCH_DELAY_MS)"]
Wait --> TimerFires["flush()"]
FlushNow --> Prepare["clearTimer() + splice buffer"]
TimerFires --> Prepare
Prepare --> Enqueue["messageQueue.add('messages', { messages: batch })"]
Enqueue --> Log["console log batch size"]
Log --> End(["return"])
```

**Diagram sources**

- [message.producer.ts:10-38](../../../src/queues/message/message.producer.ts#L10-L38)

**Section sources**

- [message.producer.ts:3-4](../../../src/queues/message/message.producer.ts#L3-L4)
- [message.producer.ts:21-27](../../../src/queues/message/message.producer.ts#L21-L27)
- [message.producer.ts:29-38](../../../src/queues/message/message.producer.ts#L29-L38)

### messageQueue

Responsibilities:

- Define the BullMQ queue for messages
- Configure default job options for reliability and retention

Defaults:

- attempts: 3
- backoff: exponential, delay 1000 ms
- removeOnComplete: keep last 1000 completed
- removeOnFail: keep last 5000 failed

**Section sources**

- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)

### MessageConsumer

Responsibilities:

- Initialize a Worker bound to the "messages" queue
- Process jobs by delegating to MessageService.saveManyMessages
- Register event handlers for lifecycle logging

Worker configuration:

- concurrency: 10
- lockDuration: 15000 ms
- lockRenewTime: 7500 ms

Lifecycle events:

- ready: logs consumer availability
- completed: logs successful batch consumption
- failed: logs errors with job id and error

Automatic job completion:

- Completed jobs are automatically cleaned up according to queue defaults

**Section sources**

- [message.consumer.ts:8-23](../../../src/queues/message/message.consumer.ts#L8-L23)
- [message.consumer.ts:14-20](../../../src/queues/message/message.consumer.ts#L14-L20)
- [message.consumer.ts:35-47](../../../src/queues/message/message.consumer.ts#L35-L47)
- [message.consumer.ts:25-28](../../../src/queues/message/message.consumer.ts#L25-L28)

### Chat Message Service and Persistence

MessageService:

- Provides saveManyMessages to persist a batch of message payloads
- Maps input fields to entity shape for insertion

MessageRepository:

- Performs bulk insert via repository.insert
- Supports other operations like updates and queries

Message model:

- Defines the database schema for messages, including foreign keys and enums

```mermaid
classDiagram
class MessageService {
+saveManyMessages(data[]) Promise~void~
}
class MessageRepository {
+saveMany(data[]) Promise~void~
}
class Message {
+id : string
+conversationId : string
+senderId : string
+receiverId : string
+message : string
+type : enum
+status : enum
+createdAt : timestamptz
}
MessageService --> MessageRepository : "persists"
MessageRepository --> Message : "inserts"
```

**Diagram sources**

- [service.ts:109-123](../../../src/modules/chat/message/service.ts#L109-L123)
- [repo.ts:19-21](../../../src/modules/chat/message/repo.ts#L19-L21)
- [model.ts:1-45](../../../src/modules/chat/message/model.ts#L1-L45)

**Section sources**

- [service.ts:109-123](../../../src/modules/chat/message/service.ts#L109-L123)
- [repo.ts:19-21](../../../src/modules/chat/message/repo.ts#L19-L21)
- [model.ts:1-45](../../../src/modules/chat/message/model.ts#L1-L45)

### Related Systems for Context

While focused on the message queue, the system integrates with broader queue subsystems:

- Announcement queue: demonstrates batched fan-out and delayed dispatch patterns
- Notification queue: showcases handler factory and channel-based delivery

These systems share common patterns (BullMQ Worker, default job options, event logging) and can inform tuning and monitoring approaches.

**Section sources**

- [announcement.consumer.ts:15-28](../../../src/queues/announcement/announcement.consumer.ts#L15-L28)
- [announcement.queue.ts:4-12](../../../src/queues/announcement/announcement.queue.ts#L4-L12)
- [notification.consumer.ts:9-29](../../../src/queues/notification/notification.consumer.ts#L9-L29)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [factory.ts:24-45](../../../src/queues/notification/factory.ts#L24-L45)
- [notification.handlers.ts:11-51](../../../src/queues/notification/notification.handlers.ts#L11-L51)

## Dependency Analysis

High-level dependencies:

- Producer depends on messageQueue
- Consumer depends on messageQueue and MessageService
- MessageService depends on MessageRepository
- MessageRepository depends on TypeORM and the Message entity
- All queues depend on Redis via shared connection factory

```mermaid
graph LR
MP["MessageProducer"] --> MQ["messageQueue"]
MC["MessageConsumer"] --> MQ
MC --> MS["MessageService"]
MS --> MR["MessageRepository"]
MR --> MM["Message Model"]
MQ --> RC["createBullMQConnection"]
RC --> R["Redis"]
```

**Diagram sources**

- [message.producer.ts:1](../../../src/queues/message/message.producer.ts#L1)
- [message.queue.ts:1-2](../../../src/queues/message/message.queue.ts#L1-L2)
- [message.consumer.ts:2-3](../../../src/queues/message/message.consumer.ts#L2-L3)
- [service.ts:2](../../../src/modules/chat/message/service.ts#L2)
- [repo.ts:1-2](../../../src/modules/chat/message/repo.ts#L1-L2)
- [redis.config.ts:4-11](../../../src/config/redis.config.ts#L4-L11)

**Section sources**

- [redis.config.ts:4-11](../../../src/config/redis.config.ts#L4-L11)

## Performance Considerations

- Batch sizing: Tune BATCH_SIZE and BATCH_DELAY_MS to balance throughput and latency. Larger batches reduce queue overhead but increase per-job latency.
- Concurrency: Adjust worker concurrency to match CPU and database capacity. Monitor queue length and consumer lag.
- Lock duration: Ensure lockDuration exceeds the worst-case processing time to prevent duplicate processing. Consider lockRenewTime to avoid premature lock expiration during long-running tasks.
- Backoff strategy: Exponential backoff with queue defaults helps recover from transient failures.
- Bulk inserts: Using repository.saveMany reduces round-trips compared to individual writes.
- Redis tuning: Keep maxRetriesPerRequest disabled for queue operations and ensure stable connectivity.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and remedies:

- Jobs stuck in progress: verify lockDuration and lockRenewTime; confirm processing time does not exceed lockDuration.
- Duplicate processing: ensure lockDuration is sufficient; avoid long synchronous operations without yielding.
- Queue backlog: inspect producer flush timing and consumer concurrency; consider scaling workers or increasing batch sizes.
- Persistence failures: review MessageRepository.saveMany and database connection health; check for constraint violations.
- Event logs: rely on ready/completed/failed logs emitted by consumers for quick diagnostics.

Monitoring tips:

- Track queue length and job processing rate
- Observe consumer lifecycle logs for readiness and failures
- Monitor Redis connectivity and latency

**Section sources**

- [message.consumer.ts:35-47](../../../src/queues/message/message.consumer.ts#L35-L47)
- [message.queue.ts:6-12](../../../src/queues/message/message.queue.ts#L6-L12)
- [redis.config.ts:21-22](../../../src/config/redis.config.ts#L21-L22)

## Conclusion

The message queue system implements a robust, scalable mechanism for bulk message ingestion. It leverages batching at the producer, reliable job processing via BullMQ, and efficient bulk persistence to PostgreSQL. With tunable concurrency, lock durations, and queue defaults, it supports high-volume scenarios while maintaining operational visibility through event logging.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Practical Usage Examples

- Producer usage: call the producer’s produce method for each incoming message; the producer will accumulate and flush batches automatically.
- Consumer startup: initialize the consumer once at application boot to continuously process jobs.
- Queue configuration: adjust batch size and delay to optimize throughput for your workload.

**Section sources**

- [message.producer.ts:10-19](../../../src/queues/message/message.producer.ts#L10-L19)
- [message.consumer.ts:8-23](../../../src/queues/message/message.consumer.ts#L8-L23)
- [message.queue.ts:4-12](../../../src/queues/message/message.queue.ts#L4-L12)

### Worker Configuration Reference

- Concurrency: 10
- Lock duration: 15000 ms
- Lock renew time: 7500 ms
- Attempts: 3
- Backoff: exponential, 1000 ms delay
- Auto cleanup: removeOnComplete count 1000, removeOnFail count 5000

**Section sources**

- [message.consumer.ts:14-20](../../../src/queues/message/message.consumer.ts#L14-L20)
- [message.queue.ts:6-12](../../../src/queues/message/message.queue.ts#L6-L12)
