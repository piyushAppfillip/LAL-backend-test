# Queue Processing & Background Jobs

<cite>
**Referenced Files in This Document**
- [notification.producer.ts](../../../src/queues/notification/notification.producer.ts)
- [notification.consumer.ts](../../../src/queues/notification/notification.consumer.ts)
- [factory.ts](../../../src/queues/notification/factory.ts)
- [notification.handlers.ts](../../../src/queues/notification/notification.handlers.ts)
- [notification.queue.ts](../../../src/queues/notification/notification.queue.ts)
- [constants.ts](../../../src/constants.ts)
- [redis.config.ts](../../../src/config/redis.config.ts)
- [firebase.config.ts](../../../src/config/firebase.config.ts)
- [service.ts](../../../src/modules/notification/service.ts)
- [service.ts](../../../src/modules/user/notification-tokens/service.ts)
- [server.ts](../../../src/server.ts)
- [app.ts](../../../src/app.ts)
- [route.ts](../../../src/modules/notification/route.ts)
- [controller.ts](../../../src/modules/notification/controller.ts)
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

This document explains the notification queue processing system built with BullMQ. It covers the producer-consumer architecture for asynchronous notification delivery, including job creation, queue management, worker processes, and the notification factory pattern. It documents queue configuration, retry/backoff behavior, and error handling strategies. It also clarifies how notification triggers relate to queue processing, and outlines monitoring, performance tuning, and scaling considerations.

## Project Structure

The notification queue system resides under src/queues/notification and integrates with the application’s server bootstrap and Redis configuration. The system is composed of:

- Producer: enqueues jobs into the BullMQ queue
- Queue: BullMQ queue with default job options
- Consumer: BullMQ worker that processes jobs
- Factory: resolves and executes notification handlers
- Handlers: push notifications (FCM) and list (in-app) persistence
- Supporting services: notification storage and device token management
- Configuration: Redis connection and Firebase Admin initialization

```mermaid
graph TB
subgraph "Application"
APP["Express App<br/>routes"]
CTRL["Notification Controller"]
SRV["Notification Service"]
end
subgraph "Queues"
PRODUCER["NotificationProducer"]
QUEUE["BullMQ Queue 'notifications'"]
WORKER["Worker 'notifications'"]
FACTORY["NotificationHandlerFactory"]
HANDLER_PUSH["PushNotificationHandler"]
HANDLER_LIST["ListNotificationHandler"]
end
subgraph "External Services"
REDIS["Redis"]
FIREBASE["Firebase Admin"]
DB[("Database")]
end
APP --> CTRL --> PRODUCER
PRODUCER --> QUEUE
QUEUE --> WORKER
WORKER --> FACTORY
FACTORY --> HANDLER_PUSH
FACTORY --> HANDLER_LIST
HANDLER_PUSH --> FIREBASE
HANDLER_LIST --> DB
QUEUE --- REDIS
```

**Diagram sources**

- [app.ts:65](../../../src/app.ts#L65)
- [controller.ts:7-29](../../../src/modules/notification/controller.ts#L7-L29)
- [notification.producer.ts:16-21](../../../src/queues/notification/notification.producer.ts#L16-L21)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [notification.consumer.ts:9-29](../../../src/queues/notification/notification.consumer.ts#L9-L29)
- [factory.ts:9-46](../../../src/queues/notification/factory.ts#L9-L46)
- [notification.handlers.ts:11-51](../../../src/queues/notification/notification.handlers.ts#L11-L51)
- [firebase.config.ts:4-6](../../../src/config/firebase.config.ts#L4-L6)
- [service.ts:110-134](../../../src/modules/notification/service.ts#L110-L134)
- [redis.config.ts:4-11](../../../src/config/redis.config.ts#L4-L11)

**Section sources**

- [app.ts:65](../../../src/app.ts#L65)
- [server.ts:33-36](../../../src/server.ts#L33-L36)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)

## Core Components

- NotificationProducer: creates and enqueues jobs with a standardized payload shape.
- NotificationPayload: defines the structure for notification jobs, including sender, recipient, type, channel, and data.
- NotificationQueue: BullMQ queue configured with default job options (delay, attempts, backoff, retention).
- NotificationConsumer: BullMQ worker that processes jobs with concurrency and lock settings.
- NotificationHandlerFactory: resolves appropriate handlers based on channel and executes them concurrently.
- PushNotificationHandler: sends push notifications via Firebase Admin Messaging using stored device tokens.
- ListNotificationHandler: persists notifications to the database for in-app listing.
- Supporting services: notification storage and device token management.

**Section sources**

- [notification.producer.ts:4-21](../../../src/queues/notification/notification.producer.ts#L4-L21)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [notification.consumer.ts:6-57](../../../src/queues/notification/notification.consumer.ts#L6-L57)
- [factory.ts:9-46](../../../src/queues/notification/factory.ts#L9-L46)
- [notification.handlers.ts:11-51](../../../src/queues/notification/notification.handlers.ts#L11-L51)
- [service.ts:110-134](../../../src/modules/notification/service.ts#L110-L134)
- [service.ts:8-17](../../../src/modules/user/notification-tokens/service.ts#L8-L17)

## Architecture Overview

The system follows a classic producer-consumer model:

- Producers enqueue jobs into the BullMQ queue.
- Workers consume jobs from the queue and delegate to the factory.
- The factory selects one or more handlers depending on the channel.
- Handlers perform the actual work: push delivery or persistence.
- Redis stores queue state and job metadata.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Controller as "NotificationController"
participant Producer as "NotificationProducer"
participant Queue as "BullMQ Queue"
participant Worker as "NotificationConsumer"
participant Factory as "NotificationHandlerFactory"
participant Push as "PushNotificationHandler"
participant List as "ListNotificationHandler"
participant Firebase as "Firebase Admin"
participant DB as "Database"
Client->>Controller : "Trigger notification"
Controller->>Producer : "produce(payload)"
Producer->>Queue : "add('send-notification', payload)"
Note over Queue : "Stored with defaults (delay/attempts/backoff)"
Worker->>Queue : "pop job"
Worker->>Factory : "execute(payload)"
alt channel = 'push' or 'both'
Factory->>Push : "handle(payload)"
Push->>Firebase : "sendEachForMulticast(tokens, notification, data)"
Firebase-->>Push : "delivery result"
end
alt channel = 'list' or 'both'
Factory->>List : "handle(payload)"
List->>DB : "save(notification)"
DB-->>List : "ack"
end
Worker-->>Queue : "mark completed"
```

**Diagram sources**

- [notification.producer.ts:16-21](../../../src/queues/notification/notification.producer.ts#L16-L21)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [notification.consumer.ts:31-37](../../../src/queues/notification/notification.consumer.ts#L31-L37)
- [factory.ts:24-45](../../../src/queues/notification/factory.ts#L24-L45)
- [notification.handlers.ts:11-51](../../../src/queues/notification/notification.handlers.ts#L11-L51)
- [firebase.config.ts:4-6](../../../src/config/firebase.config.ts#L4-L6)
- [service.ts:110-134](../../../src/modules/notification/service.ts#L110-L134)

## Detailed Component Analysis

### Producer: NotificationProducer

- Purpose: Enqueue notification jobs with a standardized payload.
- Payload fields: senderId (optional), recipientId, type, channel, data (title, body, optional extras).
- Behavior: Adds a job named “send-notification” to the queue and logs the action.

**Section sources**

- [notification.producer.ts:4-21](../../../src/queues/notification/notification.producer.ts#L4-L21)

### Queue: NotificationQueue

- Name: “notifications”
- Defaults:
  - delay: short initial delay
  - attempts: number of retry attempts
  - backoff: exponential backoff strategy
  - removeOnComplete: retain recent successful jobs
  - removeOnFail: retain recent failed jobs
- Redis connection: created via shared Redis client.

**Section sources**

- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [redis.config.ts:4-11](../../../src/config/redis.config.ts#L4-L11)

### Consumer: NotificationConsumer

- Worker name: “notifications”
- Concurrency: fixed level for throughput control
- Locking: duration and renewal configured to prevent overlapping executions
- Events:
  - completed: logs successful job completion
  - failed: logs failure with error
  - ready: logs worker readiness

**Section sources**

- [notification.consumer.ts:6-57](../../../src/queues/notification/notification.consumer.ts#L6-L57)

### Factory: NotificationHandlerFactory

- Resolution logic:
  - push: returns push handler
  - list: returns list handler
  - both: returns both handlers
- Execution:
  - Executes handlers concurrently using Promise.allSettled
  - Logs individual handler failures
  - Throws only if all handlers fail

```mermaid
flowchart TD
Start(["Resolve handlers by channel"]) --> Channel{"Channel"}
Channel --> |push| PushOnly["Return [Push]"]
Channel --> |list| ListOnly["Return [List]"]
Channel --> |both| Both["Return [Push, List]"]
PushOnly --> Exec["Promise.allSettled(handle(payload))"]
ListOnly --> Exec
Both --> Exec
Exec --> Failures{"Any failures?"}
Failures --> |Yes| Log["Log handler failures"]
Failures --> |No| Done["Success"]
Log --> AllFailed{"All handlers failed?"}
AllFailed --> |Yes| Throw["Throw error"]
AllFailed --> |No| Done
```

**Diagram sources**

- [factory.ts:13-45](../../../src/queues/notification/factory.ts#L13-L45)

**Section sources**

- [factory.ts:9-46](../../../src/queues/notification/factory.ts#L9-L46)

### Handlers

#### PushNotificationHandler

- Responsibilities:
  - Retrieve device tokens for the recipient
  - Send multicast push notifications via Firebase Admin
  - Log outcomes and skip if no tokens are found
- Data mapping:
  - Uses payload title/body for notification
  - Passes optional conversationId in data payload

**Section sources**

- [notification.handlers.ts:11-35](../../../src/queues/notification/notification.handlers.ts#L11-L35)
- [firebase.config.ts:4-6](../../../src/config/firebase.config.ts#L4-L6)
- [service.ts:8-17](../../../src/modules/user/notification-tokens/service.ts#L8-L17)

#### ListNotificationHandler

- Responsibilities:
  - Persist notification to the database for in-app listing
- Data mapping:
  - Saves senderId, recipientId, title, description, type

**Section sources**

- [notification.handlers.ts:37-51](../../../src/queues/notification/notification.handlers.ts#L37-L51)
- [service.ts:110-134](../../../src/modules/notification/service.ts#L110-L134)

### Triggering Notifications

- Current endpoint: retrieval of notifications (GET /notification/all) handled by the NotificationController.
- Triggering mechanism: NotificationProducer is used to enqueue jobs; the actual trigger points in the codebase are not shown here but would call NotificationProducer.produce with a populated payload.

**Section sources**

- [route.ts:6](../../../src/modules/notification/route.ts#L6)
- [controller.ts:7-29](../../../src/modules/notification/controller.ts#L7-L29)
- [notification.producer.ts:16-21](../../../src/queues/notification/notification.producer.ts#L16-L21)

## Dependency Analysis

- Redis: shared connection used by BullMQ queue and workers.
- Firebase Admin: initialized once and used by push handler.
- Notification service: persists list-type notifications.
- Notification token service: retrieves tokens for push delivery.

```mermaid
graph LR
Producer["NotificationProducer"] --> Queue["notificationQueue"]
Consumer["NotificationConsumer"] --> Queue
Consumer --> Factory["NotificationHandlerFactory"]
Factory --> Push["PushNotificationHandler"]
Factory --> List["ListNotificationHandler"]
Push --> Firebase["Firebase Admin"]
List --> DB["Notification Service"]
Queue --> Redis["Redis"]
```

**Diagram sources**

- [notification.producer.ts:1](../../../src/queues/notification/notification.producer.ts#L1)
- [notification.queue.ts:1](../../../src/queues/notification/notification.queue.ts#L1)
- [notification.consumer.ts:1](../../../src/queues/notification/notification.consumer.ts#L1)
- [factory.ts:1](../../../src/queues/notification/factory.ts#L1)
- [notification.handlers.ts:1](../../../src/queues/notification/notification.handlers.ts#L1)
- [firebase.config.ts:1](../../../src/config/firebase.config.ts#L1)
- [service.ts:1](../../../src/modules/notification/service.ts#L1)
- [redis.config.ts:4](../../../src/config/redis.config.ts#L4)

**Section sources**

- [redis.config.ts:4-11](../../../src/config/redis.config.ts#L4-L11)
- [firebase.config.ts:4-6](../../../src/config/firebase.config.ts#L4-L6)
- [service.ts:110-134](../../../src/modules/notification/service.ts#L110-L134)
- [service.ts:8-17](../../../src/modules/user/notification-tokens/service.ts#L8-L17)

## Performance Considerations

- Concurrency: worker concurrency is set to balance throughput and resource usage. Adjust based on CPU and network capacity.
- Locking: lock duration and renewal reduce duplicate processing risk; tune to match average job processing time.
- Retries and backoff: exponential backoff with a small number of attempts prevents thundering herds while allowing transient failures to recover.
- Delay: minimal initial delay reduces immediate contention on startup.
- Scaling:
  - Horizontal scaling: run multiple worker processes behind the same Redis instance.
  - Vertical scaling: increase concurrency per worker or split queues by priority/type.
- Monitoring: rely on worker events for completed/failed logs; integrate external metrics for queue length and processing latency.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Worker not running:
  - Ensure server initializes workers during bootstrap.
  - Verify Redis connectivity and that the worker registers as ready.
- Jobs stuck or failing:
  - Inspect worker “failed” event logs for error details.
  - Confirm queue defaults (attempts/backoff) align with expected failure rates.
- Push notifications not delivered:
  - Verify device tokens exist for the recipient.
  - Check Firebase Admin initialization and credentials.
- In-app notifications missing:
  - Confirm List handler executed and database writes succeed.

**Section sources**

- [server.ts:33-36](../../../src/server.ts#L33-L36)
- [notification.consumer.ts:44-56](../../../src/queues/notification/notification.consumer.ts#L44-L56)
- [notification.queue.ts:6-12](../../../src/queues/notification/notification.queue.ts#L6-L12)
- [notification.handlers.ts:17-20](../../../src/queues/notification/notification.handlers.ts#L17-L20)
- [firebase.config.ts:4-6](../../../src/config/firebase.config.ts#L4-L6)

## Conclusion

The notification queue system leverages BullMQ to provide reliable, asynchronous delivery of notifications across push and in-app channels. The factory pattern enables flexible handler composition, while queue defaults and worker settings balance reliability and performance. With Redis-backed queues and modular handlers, the system supports straightforward scaling and monitoring.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Notification Types and Channels

- NotificationType: profile_view, like, match, message, subscription
- NotificationChannel: push, list, both

**Section sources**

- [constants.ts:18-26](../../../src/constants.ts#L18-L26)

### Example Notification Payload

- Fields: senderId (optional), recipientId, type, channel, data { title, body, [extras] }
- Typical extras: conversationId for message-related notifications

**Section sources**

- [notification.producer.ts:4-14](../../../src/queues/notification/notification.producer.ts#L4-L14)

### Queue Configuration Highlights

- Default job options:
  - delay: short initial delay
  - attempts: limited retries
  - backoff: exponential
  - removeOnComplete/removeOnFail: bounded retention counts

**Section sources**

- [notification.queue.ts:6-12](../../../src/queues/notification/notification.queue.ts#L6-L12)

### Worker Settings

- concurrency: controlled level for throughput
- lockDuration and lockRenewTime: manage job isolation and renewal

**Section sources**

- [notification.consumer.ts:20-25](../../../src/queues/notification/notification.consumer.ts#L20-L25)

### Bootstrapping and Initialization

- Server initializes database, Redis, sockets, and starts workers for messages, notifications, and announcements.

**Section sources**

- [server.ts:25-36](../../../src/server.ts#L25-L36)
