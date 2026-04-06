# Job Scheduling System

<cite>
**Referenced Files in This Document**
- [subscription.scheduler.ts](../../../src/schedulers/subscription.scheduler.ts)
- [server.ts](../../../src/server.ts)
- [build/server.js](../../../build/server.js)
- [ecosystem.config.json](../../../ecosystem.config.json)
- [package.json](../../../package.json)
- [notification.producer.ts](../../../src/queues/notification/notification.producer.ts)
- [notification.consumer.ts](../../../src/queues/notification/notification.consumer.ts)
- [service.ts](../../../src/modules/subscription/service.ts)
- [google-webhook.ts](../../../src/modules/subscription/webhooks/google-webhook.ts)
- [Subscription Management.md](../../../docs/architecture/Subscription Management.md)
- [Production Deployment.md](../../../docs/architecture/Configuration & Deployment/Production Deployment.md)
- [Configuration & Deployment.md](../../../docs/architecture/Configuration & Deployment/Configuration & Deployment.md)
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

This document describes the job scheduling system that powers automated recurring tasks in the LAL platform, with a focus on subscription lifecycle management. It explains the cron-based scheduler, its execution model, integration with the PM2 ecosystem, and how it coordinates with background queues for notifications. It also covers administrative task scheduling, error handling, scheduling precision, timezone handling, and performance considerations for long-running scheduled tasks.

## Project Structure

The scheduling system centers around a single subscription scheduler that runs daily at midnight UTC. It integrates with the application bootstrapping process and uses a background notification queue to send proactive upgrade reminders. PM2 manages the Node.js process lifecycle and clustering.

```mermaid
graph TB
subgraph "Runtime"
PM2["PM2 Process Manager"]
Node["Node.js Process<br/>build/server.js"]
end
subgraph "Application"
Boot["Bootstrap<br/>server.ts/build/server.js"]
Cron["node-cron Scheduler<br/>subscription.scheduler.ts"]
NotifProd["Notification Producer<br/>notification.producer.ts"]
NotifCons["Notification Consumer<br/>notification.consumer.ts"]
DB["PostgreSQL via TypeORM"]
end
PM2 --> Node
Node --> Boot
Boot --> Cron
Boot --> NotifCons
Cron --> DB
Cron --> NotifProd
NotifProd --> NotifCons
```

**Diagram sources**

- [server.ts:1-39](../../../src/server.ts#L1-L39)
- [build/server.js:1-34](../../../build/server.js#L1-L34)
- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)

**Section sources**

- [server.ts:1-39](../../../src/server.ts#L1-L39)
- [build/server.js:1-34](../../../build/server.js#L1-L34)
- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)

## Core Components

- SubscriptionScheduler: A cron-based scheduler that runs daily at midnight UTC to expire subscriptions and send upgrade notifications.
- NotificationProducer/NotificationConsumer: A BullMQ-based notification pipeline that delivers user-facing notifications asynchronously.
- PM2 Ecosystem: Manages process lifecycle, clustering, and logging for production deployments.

Key responsibilities:

- Daily subscription expiration checks across trials, active, and cancelled statuses.
- Proactive upgrade notifications for subscriptions expiring within 10 days.
- Asynchronous notification delivery via Redis-backed queues.
- Process lifecycle management and restart strategies via PM2.

**Section sources**

- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)

## Architecture Overview

The scheduler is initialized during application bootstrap and runs independently of the HTTP server. It performs database updates and enqueues notifications, which are processed by a dedicated worker.

```mermaid
sequenceDiagram
participant Boot as "Bootstrap<br/>server.ts/build/server.js"
participant Cron as "SubscriptionScheduler<br/>subscription.scheduler.ts"
participant DB as "PostgreSQL"
participant NP as "NotificationProducer"
participant NC as "NotificationConsumer"
Boot->>Cron : start()
Cron->>DB : checkExpiredSubscriptions()
DB-->>Cron : expiration results
Cron->>NP : enqueue upgrade notifications
NP-->>NC : queue job
NC-->>NP : job completed
Cron-->>Boot : logging and completion
```

**Diagram sources**

- [server.ts:1-39](../../../src/server.ts#L1-L39)
- [build/server.js:1-34](../../../build/server.js#L1-L34)
- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)

## Detailed Component Analysis

### SubscriptionScheduler

The scheduler defines a single cron task that executes daily at midnight UTC. It performs three concurrent expiration checks and then sends upgrade notifications for subscriptions expiring within 10 days.

```mermaid
classDiagram
class SubscriptionScheduler {
-task : ScheduledTask
+start() void
+stop() void
-checkExpiredSubscriptions() Promise<void>
-expireTrials(repo, now) Promise<void>
-expireActiveSubscriptions(repo, now) Promise<void>
-expireCancelledSubscriptions(repo, now) Promise<void>
-notifyUpgradeToPremium() Promise<void>
}
class Cron {
+schedule(expression, callback) ScheduledTask
}
SubscriptionScheduler --> Cron : "uses"
```

**Diagram sources**

- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)

Processing logic highlights:

- Concurrent expiration updates using Promise.all for trials, active, and cancelled subscriptions.
- UTC-based date calculations for determining expiring subscriptions and setting notification windows.
- Robust error handling with per-operation try/catch blocks and console logging.

```mermaid
flowchart TD
Start(["Scheduler Tick"]) --> CheckExpired["checkExpiredSubscriptions()"]
CheckExpired --> Parallel["Promise.all:<br/>expireTrials()<br/>expireActiveSubscriptions()<br/>expireCancelledSubscriptions()"]
Parallel --> Expired["Updated subscriptions"]
Expired --> Notify["notifyUpgradeToPremium()"]
Notify --> FindExpiring["Find subscriptions expiring in 10 days"]
FindExpiring --> Enqueue["Enqueue notifications via NotificationProducer"]
Enqueue --> Done(["Completed"])
```

**Diagram sources**

- [subscription.scheduler.ts:11-160](../../../src/schedulers/subscription.scheduler.ts#L11-L160)

**Section sources**

- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)
- [Subscription Management.md:714-759](../../../docs/architecture/Subscription Management.md#L714-L759)

### Notification Pipeline

Notifications are produced synchronously within the scheduler and consumed asynchronously by a BullMQ worker.

```mermaid
sequenceDiagram
participant SCH as "SubscriptionScheduler"
participant NP as "NotificationProducer"
participant Q as "Redis Queue"
participant NC as "NotificationConsumer"
SCH->>NP : produce(payload)
NP->>Q : add job "send-notification"
NC->>Q : pop job
NC->>NC : processJob()
NC-->>Q : completed
```

**Diagram sources**

- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)

Implementation notes:

- Producer adds jobs to a named queue with a standard payload shape.
- Consumer runs with concurrency and lock settings to ensure reliable processing.
- Events are logged for completed, failed, and ready states.

**Section sources**

- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)

### Administrative Task Scheduling

Administrative tasks such as announcements can be modeled similarly to the subscription scheduler. The announcement module includes a scheduled time field and CRUD operations suitable for future scheduler integration.

```mermaid
erDiagram
ANNOUNCEMENT {
uuid id PK
varchar name
text description
enum status
timestamptz scheduled_time
timestamptz created_at
}
```

**Diagram sources**

- [model.ts:1-27](../../../src/modules/annoucement/model.ts#L1-L27)

Operational guidance:

- Use a similar cron pattern or a queue-based scheduler for announcements.
- Ensure proper indexing on scheduled_time for efficient querying.
- Consider batching and rate limiting for mass notifications.

**Section sources**

- [service.ts:1-47](../../../src/modules/annoucement/service.ts#L1-L47)

### Payment Processing Automation

Payment lifecycle events are handled via webhooks and service logic, complementing the scheduler’s expiration checks.

```mermaid
sequenceDiagram
participant Provider as "Payment Provider"
participant WH as "Google Webhook Handler"
participant SVC as "SubscriptionService"
participant DB as "PostgreSQL"
participant NP as "NotificationProducer"
Provider->>WH : webhook event
WH->>SVC : handle(data)
SVC->>DB : update subscription state
SVC->>NP : enqueue subscription notifications
NP-->>SVC : queued
```

**Diagram sources**

- [google-webhook.ts:62-129](../../../src/modules/subscription/webhooks/google-webhook.ts#L62-L129)
- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)

**Section sources**

- [google-webhook.ts:62-129](../../../src/modules/subscription/webhooks/google-webhook.ts#L62-L129)
- [service.ts:1-211](../../../src/modules/subscription/service.ts#L1-L211)

## Dependency Analysis

The scheduler depends on:

- node-cron for scheduling.
- TypeORM for database operations.
- BullMQ/Redis for notification queuing.
- PM2 for process management.

```mermaid
graph LR
Cron["node-cron"] --> Sched["SubscriptionScheduler"]
TypeORM["TypeORM DataSource"] --> Sched
Redis["Redis"] --> BullMQ["BullMQ"]
BullMQ --> Prod["NotificationProducer"]
BullMQ --> Cons["NotificationConsumer"]
PM2["PM2"] --> Node["Node Process"]
Node --> Boot["Bootstrap"]
Boot --> Sched
Boot --> Cons
```

**Diagram sources**

- [subscription.scheduler.ts:1-162](../../../src/schedulers/subscription.scheduler.ts#L1-L162)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)

**Section sources**

- [package.json:29-62](../../../package.json#L29-L62)
- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)

## Performance Considerations

- Concurrency: The scheduler uses Promise.all to parallelize expiration updates, reducing total execution time.
- Query efficiency: TypeORM QueryBuilder with targeted WHERE clauses minimizes unnecessary updates.
- Queue throughput: Notification consumer uses concurrency and lock settings to process jobs efficiently.
- Process scaling: PM2 cluster mode utilizes multiple CPU cores; tune instances based on workload.
- Disk and network: Ensure Redis and PostgreSQL are provisioned appropriately for queue and database throughput.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Scheduler not running:
  - Verify application logs for scheduler initialization messages.
  - Confirm the scheduler is started during bootstrap.
- No expiration updates:
  - Check cron schedule execution and database connectivity.
  - Review individual category logs to identify failures.
- Partial expiration:
  - Inspect logs for each category (trials, active no-renew, cancelled).
- Notification failures:
  - Check Redis connectivity and queue backlog.
  - Review consumer logs for failed jobs.
- PM2 restarts or crashes:
  - Review PM2 logs and error files.
  - Adjust restart policies and log rotation.

**Section sources**

- [Subscription Management.md:920-948](../../../docs/architecture/Subscription Management.md#L920-L948)
- [Configuration & Deployment.md:163-172](../../../docs/architecture/Configuration & Deployment/Configuration & Deployment.md#L163-L172)
- [Production Deployment.md:273-289](../../../docs/architecture/Configuration & Deployment/Production Deployment.md#L273-L289)

## Conclusion

The LAL job scheduling system leverages a simple, robust cron-based scheduler to manage subscription lifecycles and proactively notify users of upcoming expirations. It integrates seamlessly with the application’s bootstrapping process and the PM2 ecosystem for production deployments. The notification pipeline ensures reliable, asynchronous delivery of user communications. Together, these components provide a scalable foundation for automated billing processes and administrative task scheduling.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Practical Examples

- Scheduler setup
  - Ensure the scheduler is started during application bootstrap.
  - Example path: [server.ts](../../../src/server.ts#L36) and [build/server.js](../../../build/server.js#L31)

- Task definition
  - Define cron expressions and execution logic in the scheduler class.
  - Example path: [subscription.scheduler.ts:11-20](../../../src/schedulers/subscription.scheduler.ts#L11-L20)

- Monitoring approaches
  - Observe console logs for scheduler ticks and results.
  - Monitor BullMQ job completion and failure events.
  - Example paths: [notification.consumer.ts:44-56](../../../src/queues/notification/notification.consumer.ts#L44-L56)

- Scheduling precision and timezone handling
  - The scheduler runs at midnight UTC; all date comparisons use UTC.
  - Example path: [subscription.scheduler.ts:112-122](../../../src/schedulers/subscription.scheduler.ts#L112-L122)

- Long-running task considerations
  - Use Promise.all for concurrent operations.
  - Keep database transactions minimal and indexed.
  - Example path: [subscription.scheduler.ts:34-38](../../../src/schedulers/subscription.scheduler.ts#L34-L38)

- Administrative task scheduling (conceptual)
  - Model scheduled tasks with a datetime field and queue-based processing.
  - Example path: [model.ts:22-23](../../../src/modules/annoucement/model.ts#L22-L23)

**Section sources**

- [server.ts](../../../src/server.ts#L36)
- [build/server.js](../../../build/server.js#L31)
- [subscription.scheduler.ts:11-20](../../../src/schedulers/subscription.scheduler.ts#L11-L20)
- [notification.consumer.ts:44-56](../../../src/queues/notification/notification.consumer.ts#L44-L56)
- [model.ts:22-23](../../../src/modules/annoucement/model.ts#L22-L23)
