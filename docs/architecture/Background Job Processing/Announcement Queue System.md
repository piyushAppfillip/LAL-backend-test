# Announcement Queue System

<cite>
**Referenced Files in This Document**
- [announcement.consumer.ts](../../../src/queues/announcement/announcement.consumer.ts)
- [announcement.queue.ts](../../../src/queues/announcement/announcement.queue.ts)
- [service.ts](../../../src/modules/annoucement/service.ts)
- [model.ts](../../../src/modules/annoucement/model.ts)
- [enums.ts](../../../src/modules/annoucement/enums.ts)
- [repo.ts](../../../src/modules/annoucement/repo.ts)
- [types.ts](../../../src/modules/annoucement/types.ts)
- [service.ts](../../../src/modules/user/service.ts)
- [repo.ts](../../../src/modules/user/repo.ts)
- [service.ts](../../../src/modules/user/notification-tokens/service.ts)
- [model.ts](../../../src/modules/user/notification-tokens/model.ts)
- [repo.ts](../../../src/modules/user/notification-tokens/repo.ts)
- [firebase.config.ts](../../../src/config/firebase.config.ts)
- [redis.config.ts](../../../src/config/redis.config.ts)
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

## Introduction

This document describes the announcement queue system responsible for distributing platform announcements and notifications. It covers the queue architecture, job processing patterns, and the end-to-end delivery workflow. The system uses BullMQ with Redis for queuing, Firebase Cloud Messaging (FCM) for push notifications, and TypeORM for persistence. It supports scheduled announcements, bulk dispatching to users with FCM tokens, exponential backoff retry, and delivery confirmation via status updates.

## Project Structure

The announcement queue system spans three primary areas:

- Announcement domain: models, repository, service, and filters
- Queue infrastructure: producer queue and consumer worker
- User and token management: retrieving users with tokens and storing FCM tokens

```mermaid
graph TB
subgraph "Announcement Domain"
ANN_MODEL["Announcement Model"]
ANN_REPO["Announcement Repository"]
ANN_SERVICE["Announcement Service"]
ANN_ENUMS["Announcement Status Enum"]
ANN_FILTERS["Announcement Filters"]
end
subgraph "Queue Infrastructure"
ANN_QUEUE["Announcement Queue (BullMQ)"]
ANN_CONSUMER["Announcement Consumer (Worker)"]
end
subgraph "User & Tokens"
USER_SERVICE["User Service"]
USER_REPO["User Repository"]
TOKEN_SERVICE["Notification Token Service"]
TOKEN_MODEL["Notification Token Model"]
TOKEN_REPO["Notification Token Repository"]
end
subgraph "External Services"
FIREBASE["Firebase Admin SDK"]
REDIS["Redis"]
end
ANN_SERVICE --> ANN_REPO
ANN_SERVICE --> ANN_MODEL
ANN_SERVICE --> ANN_ENUMS
ANN_SERVICE --> ANN_FILTERS
ANN_CONSUMER --> ANN_QUEUE
ANN_CONSUMER --> USER_SERVICE
ANN_CONSUMER --> FIREBASE
ANN_CONSUMER --> REDIS
USER_SERVICE --> USER_REPO
TOKEN_SERVICE --> TOKEN_MODEL
TOKEN_SERVICE --> TOKEN_REPO
TOKEN_SERVICE --> TOKEN_REPO
ANN_CONSUMER --> TOKEN_SERVICE
```

**Diagram sources**

- [announcement.consumer.ts:12-28](../../../src/queues/announcement/announcement.consumer.ts#L12-L28)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [service.ts:1-47](../../../src/modules/annoucement/service.ts#L1-L47)
- [model.ts:1-28](../../../src/modules/annoucement/model.ts#L1-L28)
- [enums.ts:1-5](../../../src/modules/annoucement/enums.ts#L1-L5)
- [types.ts:1-5](../../../src/modules/annoucement/types.ts#L1-L5)
- [service.ts:427-429](../../../src/modules/user/service.ts#L427-L429)
- [service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)
- [model.ts:1-16](../../../src/modules/user/notification-tokens/model.ts#L1-L16)
- [repo.ts:1-38](../../../src/modules/user/notification-tokens/repo.ts#L1-L38)
- [firebase.config.ts:1-9](../../../src/config/firebase.config.ts#L1-L9)
- [redis.config.ts](../../../src/config/redis.config.ts)

**Section sources**

- [announcement.consumer.ts:1-132](../../../src/queues/announcement/announcement.consumer.ts#L1-L132)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [service.ts:1-47](../../../src/modules/annoucement/service.ts#L1-L47)
- [model.ts:1-28](../../../src/modules/annoucement/model.ts#L1-L28)
- [enums.ts:1-5](../../../src/modules/annoucement/enums.ts#L1-L5)
- [types.ts:1-5](../../../src/modules/annoucement/types.ts#L1-L5)
- [service.ts:427-429](../../../src/modules/user/service.ts#L427-L429)
- [service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)
- [model.ts:1-16](../../../src/modules/user/notification-tokens/model.ts#L1-L16)
- [repo.ts:1-38](../../../src/modules/user/notification-tokens/repo.ts#L1-L38)
- [firebase.config.ts:1-9](../../../src/config/firebase.config.ts#L1-L9)

## Core Components

- Announcement queue: a BullMQ queue configured with retry/backoff, completion/failure retention policies, and Redis connection.
- Announcement consumer: a worker that processes two job types:
  - announcement: prepares bulk dispatch by paginating users with tokens and enqueuing send-announcement jobs with optional delay.
  - send-announcement: sends FCM notifications and updates delivery status for the first job.
- Announcement domain: manages announcement lifecycle (save, list, update status, delete) with pagination and status tracking.
- User and token management: retrieves users with FCM tokens and persists token records.

**Section sources**

- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts:12-132](../../../src/queues/announcement/announcement.consumer.ts#L12-L132)
- [service.ts:1-47](../../../src/modules/annoucement/service.ts#L1-L47)
- [model.ts:1-28](../../../src/modules/annoucement/model.ts#L1-L28)
- [service.ts:427-429](../../../src/modules/user/service.ts#L427-L429)
- [service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)

## Architecture Overview

The system follows a producer-consumer pattern:

- Producer creates an announcement job with scheduling metadata.
- Consumer batches users with tokens, enqueues individual send jobs with delays and retries.
- Each send job delivers to FCM and marks the announcement as delivered on first successful delivery.

```mermaid
sequenceDiagram
participant Admin as "Admin"
participant AnnSvc as "AnnouncementService"
participant AnnQueue as "AnnouncementQueue"
participant AnnWorker as "AnnouncementConsumer"
participant UserSvc as "UserService"
participant TokenSvc as "NotificationTokenService"
participant Firebase as "Firebase Admin"
Admin->>AnnSvc : "Create announcement (title, body, scheduledTime)"
AnnSvc-->>AnnQueue : "Enqueue 'announcement' job"
AnnWorker->>AnnQueue : "Consume 'announcement' job"
AnnWorker->>UserSvc : "Get users with tokens (batch)"
UserSvc-->>AnnWorker : "Batch of {userId, fcmTokens}"
loop For each user and token
AnnWorker->>AnnQueue : "Enqueue 'send-announcement' with delay"
end
AnnWorker->>AnnQueue : "Track total queued"
AnnWorker->>AnnSvc : "Update status to DELIVERED (first job only)"
AnnWorker->>Firebase : "Send notification to token"
Firebase-->>AnnWorker : "Delivery result"
```

**Diagram sources**

- [service.ts:7-14](../../../src/modules/annoucement/service.ts#L7-L14)
- [announcement.queue.ts:4-12](../../../src/queues/announcement/announcement.queue.ts#L4-L12)
- [announcement.consumer.ts:15-88](../../../src/queues/announcement/announcement.consumer.ts#L15-L88)
- [service.ts:427-429](../../../src/modules/user/service.ts#L427-L429)
- [service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)
- [firebase.config.ts:1-9](../../../src/config/firebase.config.ts#L1-L9)

## Detailed Component Analysis

### Announcement Queue Configuration

- Queue name: announcements
- Default job options:
  - attempts: 3
  - backoff: exponential with base delay
  - removeOnComplete: keep last 1000 completed
  - removeOnFail: keep last 5000 failed
- Connection: shared Redis connection via configuration utility

Operational implications:

- Retries reduce immediate failure impact; exponential backoff prevents thundering herd.
- Completion/failure retention enables post-mortem analysis and replay.

**Section sources**

- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)

### Announcement Consumer Implementation

Responsibilities:

- Initialize a BullMQ Worker bound to the announcements queue.
- Process jobs by type:
  - announcement: paginate users with tokens, compute delay from scheduledTime, enqueue send-announcement jobs with per-token granularity.
  - send-announcement: deliver to FCM; update status to DELIVERED only for the first job.

Key behaviors:

- Batch size: 100 users per page to balance memory and throughput.
- Delay: derived from scheduledTime; ensures future delivery.
- Retry: per-token send jobs use exponential backoff.
- Status update: idempotent first-delivery update to avoid redundant writes.

```mermaid
flowchart TD
Start(["Job Received"]) --> CheckType{"Job Type?"}
CheckType --> |announcement| FetchUsers["Fetch users with tokens (batch)"]
CheckType --> |send-announcement| SendFCM["Send FCM notification"]
FetchUsers --> HasMore{"More users?"}
HasMore --> |Yes| EnqueueBatch["Enqueue send-announcement jobs<br/>with delay and backoff"]
EnqueueBatch --> NextBatch["Offset += batchSize"]
NextBatch --> FetchUsers
HasMore --> |No| CompleteDispatch["Log dispatch complete"]
SendFCM --> FirstJob{"isFirst?"}
FirstJob --> |Yes| UpdateStatus["Update announcement status to DELIVERED"]
FirstJob --> |No| SkipStatus["Skip status update"]
UpdateStatus --> Confirm["Confirm delivery"]
SkipStatus --> Confirm
Confirm --> End(["Done"])
```

**Diagram sources**

- [announcement.consumer.ts:30-106](../../../src/queues/announcement/announcement.consumer.ts#L30-L106)

**Section sources**

- [announcement.consumer.ts:12-132](../../../src/queues/announcement/announcement.consumer.ts#L12-L132)

### Job Data Structures and Processing Logic

- Job types:
  - announcement: carries announcementId, title, body, scheduledTime.
  - send-announcement: carries fcmToken, title, body, announcementId, isFirst flag.
- Processing logic:
  - announcement job computes delay from scheduledTime and enqueues per-token send jobs with attempts and exponential backoff.
  - send-announcement job updates status only on the first delivery and sends the FCM notification.

```mermaid
classDiagram
class AnnouncementJob {
+string announcementId
+string title
+string body
+Date scheduledTime
}
class SendAnnouncementJob {
+string fcmToken
+string title
+string body
+string announcementId
+boolean isFirst
}
class AnnouncementConsumer {
+consume()
+processJob(job)
+handleAnnouncement(job)
+handleSendAnnouncement(job)
+stop()
}
AnnouncementConsumer --> AnnouncementJob : "processes"
AnnouncementConsumer --> SendAnnouncementJob : "enqueues and processes"
```

**Diagram sources**

- [announcement.consumer.ts:40-106](../../../src/queues/announcement/announcement.consumer.ts#L40-L106)

**Section sources**

- [announcement.consumer.ts:40-106](../../../src/queues/announcement/announcement.consumer.ts#L40-L106)

### Announcement Domain: Models, Repository, Service

- Model: Announcement entity with UUID primary key, name, description, status (PENDING, DELIVERED), scheduledTime, and timestamps.
- Repository: CRUD operations, pagination-aware listing with search, status update, and deletion.
- Service: orchestration of save, list with pagination, status update, and delete.

```mermaid
classDiagram
class Announcement {
+string id
+string name
+string description
+AnnouncementStatus status
+Date scheduledTime
+Date createdAt
}
class AnnouncementRepository {
+save(data)
+findAll(filters)
+updateStatus(id, status)
+deleteById(id)
}
class AnnouncementService {
+save(data)
+getAll(filters)
+updateStatus(id, status)
+deleteAnnouncement(id)
}
AnnouncementService --> AnnouncementRepository : "uses"
AnnouncementRepository --> Announcement : "persists"
```

**Diagram sources**

- [model.ts:4-27](../../../src/modules/annoucement/model.ts#L4-L27)
- [repo.ts:7-47](../../../src/modules/annoucement/repo.ts#L7-L47)
- [service.ts:6-43](../../../src/modules/annoucement/service.ts#L6-L43)
- [enums.ts:1-5](../../../src/modules/annoucement/enums.ts#L1-L5)
- [types.ts:1-5](../../../src/modules/annoucement/types.ts#L1-L5)

**Section sources**

- [model.ts:1-28](../../../src/modules/annoucement/model.ts#L1-L28)
- [repo.ts:1-50](../../../src/modules/annoucement/repo.ts#L1-L50)
- [service.ts:1-47](../../../src/modules/annoucement/service.ts#L1-L47)
- [enums.ts:1-5](../../../src/modules/annoucement/enums.ts#L1-L5)
- [types.ts:1-5](../../../src/modules/annoucement/types.ts#L1-L5)

### User and Token Management

- User retrieval: UserService provides getUsersWithTokens(batchSize, offset) to fetch users with associated FCM tokens.
- Token persistence: NotificationTokenService upserts tokens per user and exposes lookup/delete helpers.
- Token model: NotificationToken entity stores unique tokens linked to users.

```mermaid
classDiagram
class NotificationToken {
+string id
+string token
+User user
}
class NotificationTokenRepository {
+upsert(userId, token)
+findTokensByUserId(userId)
+findByUserId(userId)
+deleteByTokenAndUserId(userId, token)
+deleteByUserId(userId)
}
class NotificationTokenService {
+updateToken(userId, token)
+findTokensByUserId(userId)
+deleteByTokenAndUserId(userId, token)
}
class UserService {
+getUsersWithTokens(batchSize, offset)
}
NotificationTokenService --> NotificationTokenRepository : "uses"
NotificationTokenRepository --> NotificationToken : "persists"
UserService --> NotificationTokenRepository : "indirectly via token service"
```

**Diagram sources**

- [model.ts:4-15](../../../src/modules/user/notification-tokens/model.ts#L4-L15)
- [repo.ts:5-35](../../../src/modules/user/notification-tokens/repo.ts#L5-L35)
- [service.ts:3-15](../../../src/modules/user/notification-tokens/service.ts#L3-L15)
- [service.ts:427-429](../../../src/modules/user/service.ts#L427-L429)

**Section sources**

- [service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)
- [model.ts:1-16](../../../src/modules/user/notification-tokens/model.ts#L1-L16)
- [repo.ts:1-38](../../../src/modules/user/notification-tokens/repo.ts#L1-L38)
- [service.ts:427-429](../../../src/modules/user/service.ts#L427-L429)

### Delivery Channel: Firebase Cloud Messaging

- Firebase Admin SDK is initialized with service account credentials.
- Consumer sends FCM notifications per token using the messaging client.
- Delivery confirmation occurs implicitly upon successful send; status update is applied on the first job to mark delivery.

**Section sources**

- [firebase.config.ts:1-9](../../../src/config/firebase.config.ts#L1-L9)
- [announcement.consumer.ts:99-105](../../../src/queues/announcement/announcement.consumer.ts#L99-L105)
- [announcement.consumer.ts:94-96](../../../src/queues/announcement/announcement.consumer.ts#L94-L96)

## Dependency Analysis

- Internal dependencies:
  - Announcement consumer depends on:
    - Announcement queue (BullMQ)
    - Redis connection
    - Firebase Admin SDK
    - Announcement service (status updates)
    - User service (token retrieval)
- External dependencies:
  - BullMQ for queueing and worker management
  - Redis for queue persistence and coordination
  - Firebase Admin for push notification delivery

```mermaid
graph LR
AnnConsumer["AnnouncementConsumer"] --> AnnQueue["AnnouncementQueue"]
AnnConsumer --> Redis["Redis"]
AnnConsumer --> Firebase["Firebase Admin"]
AnnConsumer --> AnnService["AnnouncementService"]
AnnConsumer --> UserService["UserService"]
AnnService --> AnnRepo["AnnouncementRepository"]
UserService --> UserRepo["UserRepository"]
TokenService["NotificationTokenService"] --> TokenRepo["NotificationTokenRepository"]
```

**Diagram sources**

- [announcement.consumer.ts:1-8](../../../src/queues/announcement/announcement.consumer.ts#L1-L8)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [firebase.config.ts:1-9](../../../src/config/firebase.config.ts#L1-L9)
- [service.ts:1-4](../../../src/modules/annoucement/service.ts#L1-L4)
- [service.ts:1-14](../../../src/modules/user/service.ts#L1-L14)
- [service.ts:1-2](../../../src/modules/user/notification-tokens/service.ts#L1-L2)

**Section sources**

- [announcement.consumer.ts:1-8](../../../src/queues/announcement/announcement.consumer.ts#L1-L8)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [firebase.config.ts:1-9](../../../src/config/firebase.config.ts#L1-L9)
- [service.ts:1-4](../../../src/modules/annoucement/service.ts#L1-L4)
- [service.ts:1-14](../../../src/modules/user/service.ts#L1-L14)
- [service.ts:1-2](../../../src/modules/user/notification-tokens/service.ts#L1-L2)

## Performance Considerations

- Batch sizing: 100 users per batch balances throughput and memory footprint; adjust based on payload size and Redis capacity.
- Delay scheduling: scheduledTime-derived delay ensures future delivery without immediate load spikes.
- Retry strategy: exponential backoff reduces contention and allows transient failures to self-heal.
- Completion/failure retention: limits on retained jobs prevent unbounded growth; tune counts based on operational needs.
- Token granularity: per-token enqueue ensures targeted delivery and independent retry behavior per device.
- Worker concurrency: configure worker concurrency according to CPU and network capacity; monitor queue backlog and delivery latency.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and remedies:

- Jobs stuck in progress:
  - Verify lock duration and worker readiness logs; ensure Redis connectivity.
  - Check exponential backoff progression and inspect failed job details.
- Delivery failures:
  - Review Firebase Admin SDK errors; ensure service account credentials are valid.
  - Confirm token validity and existence in NotificationToken storage.
- Status not updating:
  - Ensure isFirst flag is set correctly for the first send job; verify status update logic.
- Queue backlog:
  - Scale workers horizontally; review batch size and delay configuration.
  - Monitor Redis memory and connection pool saturation.

**Section sources**

- [announcement.consumer.ts:113-130](../../../src/queues/announcement/announcement.consumer.ts#L113-L130)
- [announcement.queue.ts:6-12](../../../src/queues/announcement/announcement.queue.ts#L6-L12)
- [firebase.config.ts:1-9](../../../src/config/firebase.config.ts#L1-L9)
- [service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)

## Conclusion

The announcement queue system provides a robust, scalable mechanism for distributing platform announcements. By leveraging BullMQ with Redis, Firebase Cloud Messaging, and TypeORM, it achieves reliable delivery with retry/backoff, scheduled dispatch, and delivery confirmation. Proper tuning of batch sizes, delays, and retention policies ensures efficient operation under varying loads.
