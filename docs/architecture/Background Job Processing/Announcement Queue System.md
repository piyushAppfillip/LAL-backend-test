# Announcement Queue System

<cite>
**Referenced Files in This Document**
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts)
- [model.ts](file://src/modules/annoucement/model.ts)
- [service.ts](file://src/modules/annoucement/service.ts)
- [repo.ts](file://src/modules/annoucement/repo.ts)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts)
- [factory.ts](file://src/queues/notification/factory.ts)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts)
- [model.ts](file://src/modules/notification/model.ts)
- [service.ts](file://src/modules/notification/service.ts)
- [constants.ts](file://src/constants.ts)
- [server.ts](file://src/server.ts)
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
This document describes the announcement queue system, focusing on how announcements are created, queued, distributed to users, and monitored. It explains the queue configuration, job processing patterns, consumer behavior, timing controls, batch processing, prioritization, and failure handling. It also clarifies the relationship between the announcement system and the notification system, including how announcement delivery integrates with push notifications.

## Project Structure
The announcement queue system resides under the queues module and interacts with the notification infrastructure. Key elements:
- Announcement queue definition and producer/consumer lifecycle
- Announcement persistence via TypeORM entities and repositories
- Notification queue and handlers for push/list channels
- Application bootstrap initializes queues and routes

```mermaid
graph TB
subgraph "Queues"
AQ["Announcement Queue<br/>src/queues/announcement/announcement.queue.ts"]
NQ["Notification Queue<br/>src/queues/notification/notification.queue.ts"]
end
subgraph "Consumers"
AC["Announcement Consumer<br/>src/queues/announcement/announcement.consumer.ts"]
NC["Notification Consumer<br/>src/queues/notification/notification.consumer.ts"]
end
subgraph "Modules"
AM["Announcement Model/Repo/Service<br/>src/modules/annoucement/*"]
NM["Notification Model/Service<br/>src/modules/notification/*"]
end
subgraph "App"
APP["Express App<br/>src/app.ts"]
SRV["Server Bootstrap<br/>src/server.ts"]
end
AC --> AQ
NC --> NQ
AC --> AM
NC --> NM
SRV --> AC
SRV --> NC
APP --> NC
```

**Diagram sources**
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L121)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L13)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [model.ts](file://src/modules/annoucement/model.ts#L1-L17)
- [service.ts](file://src/modules/annoucement/service.ts#L1-L29)
- [repo.ts](file://src/modules/annoucement/repo.ts#L1-L32)
- [model.ts](file://src/modules/notification/model.ts#L1-L46)
- [service.ts](file://src/modules/notification/service.ts#L1-L151)
- [app.ts](file://src/app.ts#L1-L68)
- [server.ts](file://src/server.ts#L1-L37)

**Section sources**
- [server.ts](file://src/server.ts#L14-L34)
- [app.ts](file://src/app.ts#L46-L62)

## Core Components
- Announcement Queue: Defines BullMQ queue with retry/backoff, completion/failure retention, and Redis connection.
- Announcement Consumer: Processes two job types:
  - announcement: Scans users and enqueues send-announcement jobs in batches.
  - send-announcement: Sends push notifications to individual users.
- Announcement Persistence: Announcement entity, repository, and service for CRUD operations.
- Notification Infrastructure: Queue, producer, consumer, factory, and handlers for push/list channels.
- Constants: Notification types and channels used by producers and consumers.

**Section sources**
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L9-L121)
- [model.ts](file://src/modules/annoucement/model.ts#L1-L17)
- [service.ts](file://src/modules/annoucement/service.ts#L1-L29)
- [repo.ts](file://src/modules/annoucement/repo.ts#L1-L32)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L13)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L20)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L29)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L47)
- [constants.ts](file://src/constants.ts#L16-L24)

## Architecture Overview
The system orchestrates announcements through a two-stage queue:
1. Announcement job enqueuer: Creates a single announcement job that fans out into many send-announcement jobs.
2. Send job dispatcher: Distributes individual push notifications to users with rate limiting and retries.

```mermaid
sequenceDiagram
participant Creator as "Announcement Creator"
participant AnnQueue as "Announcement Queue"
participant AnnWorker as "Announcement Consumer"
participant DB as "Database"
participant SendQueue as "Announcement Queue (bulk)"
participant PushWorker as "Push Workers"
Creator->>AnnQueue : "add('announcement', {title, body, data})"
AnnWorker->>DB : "SELECT users with FCM tokens"
DB-->>AnnWorker : "Batch of users"
AnnWorker->>SendQueue : "addBulk('send-announcement', payloads)"
PushWorker->>PushWorker : "Rate-limited processing"
PushWorker->>PushWorker : "Exponential backoff on failures"
PushWorker-->>Creator : "Completion logs"
```

**Diagram sources**
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L34-L88)
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L4-L12)

## Detailed Component Analysis

### Announcement Queue Configuration
- Queue name: announcements
- Connection: Redis via shared connection
- Default job options:
  - Attempts: 3
  - Backoff: exponential with 1-second initial delay
  - Remove on complete: last 1000 jobs
  - Remove on fail: last 5000 jobs

These defaults apply to both announcement and send-announcement jobs, ensuring resilience and bounded storage.

**Section sources**
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L4-L12)

### Announcement Consumer
- Worker configuration:
  - Rate limiter: 100 jobs per 10 seconds for send-announcement batches
  - Lock duration and renewal for concurrency control
- Job processing:
  - announcement: scans users with valid FCM tokens and enqueues send-announcement jobs in batches of 100
  - send-announcement: placeholder for push delivery logic
- Event hooks:
  - completed: logs broadcast and per-user send events
  - failed: logs errors with job ID and name
  - ready: indicates worker availability

```mermaid
flowchart TD
Start(["Job Received"]) --> CheckName{"Job Name?"}
CheckName --> |announcement| ScanUsers["Scan Users with FCM Tokens"]
ScanUsers --> BatchLoop["Loop with Batch Size 100"]
BatchLoop --> EnqueueBulk["Enqueue Bulk send-announcement Jobs"]
EnqueueBulk --> LogQueued["Log Batch Queued"]
LogQueued --> MoreBatches{"More Users?"}
MoreBatches --> |Yes| BatchLoop
MoreBatches --> |No| LogComplete["Log Dispatch Complete"]
CheckName --> |send-announcement| DeliverPush["Deliver Push (placeholder)"]
DeliverPush --> LogSent["Log Sent"]
LogComplete --> End(["Exit"])
LogSent --> End
```

**Diagram sources**
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L34-L88)

**Section sources**
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L9-L121)

### Announcement Creation Workflow
- Announcement persistence:
  - Entity defines id, name, description, and timestamps
  - Repository handles create and paginated retrieval
  - Service exposes save and paginated list with pagination metadata
- Scheduling:
  - To schedule an announcement, enqueue a job named announcement with payload containing title, body, and optional data
  - The consumer will fan out to send-announcement jobs for eligible users

```mermaid
sequenceDiagram
participant API as "Admin API"
participant AnnSvc as "Announcement Service"
participant Repo as "Announcement Repository"
participant AnnQueue as "Announcement Queue"
API->>AnnSvc : "save({name, description})"
AnnSvc->>Repo : "create/save"
Repo-->>AnnSvc : "Announcement persisted"
API->>AnnQueue : "add('announcement', {title, body, data})"
AnnQueue-->>API : "Queued"
```

**Diagram sources**
- [service.ts](file://src/modules/annoucement/service.ts#L4-L29)
- [repo.ts](file://src/modules/annoucement/repo.ts#L12-L28)
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L4-L12)

**Section sources**
- [model.ts](file://src/modules/annoucement/model.ts#L1-L17)
- [service.ts](file://src/modules/annoucement/service.ts#L1-L29)
- [repo.ts](file://src/modules/annoucement/repo.ts#L1-L32)

### Delivery Confirmation Mechanisms
- Completed event logging:
  - announcement: logs broadcast completion
  - send-announcement: logs per-user delivery
- Failure handling:
  - failed event logs job ID, name, and error
  - exponential backoff ensures retries with increasing delays
- Retention:
  - Completed and failed jobs are retained per configured counts for observability and debugging

**Section sources**
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L102-L119)
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L6-L11)

### Relationship Between Announcements and Notifications
- Announcement delivery reuses the notification infrastructure:
  - send-announcement jobs carry the same payload shape as notification payloads
  - Notification handlers support push and list channels
- Integration points:
  - Announcement consumer enqueues send-announcement jobs
  - Notification consumer executes handlers based on channel selection
  - Push handler sends Firebase Cloud Messaging notifications
  - List handler persists notifications to the database

```mermaid
classDiagram
class AnnouncementConsumer {
+consume()
+processJob(job)
+handleAnnouncement(job)
+handleSendAnnouncement(job)
+stop()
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
AnnouncementConsumer --> NotificationHandlerFactory : "uses for push/list"
NotificationHandlerFactory --> PushNotificationHandler : "push channel"
NotificationHandlerFactory --> ListNotificationHandler : "list channel"
```

**Diagram sources**
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L9-L121)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L6-L52)
- [factory.ts](file://src/queues/notification/factory.ts#L9-L28)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L46)

**Section sources**
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L29)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L47)

### Timing Controls and Batch Processing
- Batch size: 100 users per iteration
- Fan-out: Each batch triggers addBulk to enqueue send-announcement jobs
- Rate limiting: 100 send-announcement jobs per 10 seconds
- Concurrency: Worker lock duration and renewal prevent overlapping executions

**Section sources**
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L6-L29)

### Queue Prioritization
- The announcement queue does not define explicit priorities for jobs.
- The consumer applies a rate limiter to balance throughput and downstream capacity.
- Notification queue similarly lacks explicit priorities; handlers are selected by channel.

**Section sources**
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L4-L12)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L12)

### Monitoring Queue Throughput
- Worker event hooks provide logs for:
  - completed: broadcast and per-job completion
  - failed: job failures with error details
  - ready: worker availability
- These logs serve as the primary observability surface for throughput and health.

**Section sources**
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L102-L119)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L38-L50)

### Handling Announcement Delivery Failures
- Retry policy: up to 3 attempts with exponential backoff
- Retention: recent completed and failed jobs kept for inspection
- Error logging: failures emit structured logs with job identifiers and messages

**Section sources**
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L7-L11)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L112-L114)

## Dependency Analysis
- Announcement consumer depends on:
  - BullMQ worker and queue
  - TypeORM data source for user queries
  - Redis connection for queue persistence
- Notification consumer depends on:
  - BullMQ worker and queue
  - Handler factory and handlers
  - Firebase admin SDK for push delivery
  - Notification service for list persistence
- Server initialization wires consumers and queues at startup.

```mermaid
graph LR
AC["Announcement Consumer"] --> AQ["Announcement Queue"]
AC --> DS["Data Source"]
AC --> RC["Redis Connection"]
NC["Notification Consumer"] --> NQ["Notification Queue"]
NC --> FH["Factory Handlers"]
FH --> PNH["Push Handler"]
FH --> LNH["List Handler"]
PNH --> FA["Firebase Admin"]
LNH --> NS["Notification Service"]
```

**Diagram sources**
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L121)
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L13)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L29)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L47)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L13)

**Section sources**
- [server.ts](file://src/server.ts#L14-L34)

## Performance Considerations
- Batch fan-out reduces the number of top-level jobs and improves throughput.
- Rate limiting prevents downstream overload and aligns with provider quotas.
- Exponential backoff mitigates transient failures and reduces load during retries.
- Completion and failure retention supports post-mortem analysis without impacting runtime performance.

## Troubleshooting Guide
- Worker not starting:
  - Verify Redis connectivity and queue initialization at server boot.
- No jobs processed:
  - Confirm jobs are enqueued and workers are consuming.
- High failure rates:
  - Inspect failed event logs and retry counts; investigate external dependencies (FCM).
- Slow throughput:
  - Adjust rate limiter and batch size based on downstream capacity.

**Section sources**
- [server.ts](file://src/server.ts#L24-L34)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L112-L119)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L43-L45)

## Conclusion
The announcement queue system provides a robust, rate-limited mechanism to distribute announcements to users. By batching and fan-out, it efficiently scales to large user bases while maintaining reliability through retries and retention. Its integration with the notification infrastructure enables flexible delivery channels and consistent observability.

## Appendices

### Example: Scheduling an Announcement
- Enqueue a job named announcement with payload containing title, body, and optional data.
- The consumer will scan users with valid FCM tokens and enqueue send-announcement jobs in batches of 100.
- Monitor completion and failure logs for progress and diagnostics.

**Section sources**
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L4-L12)
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L34-L88)

### Example: Monitoring Throughput
- Observe worker logs for completed and failed events.
- Track batch queuing logs to estimate dispatch progress.

**Section sources**
- [announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L102-L119)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L38-L50)