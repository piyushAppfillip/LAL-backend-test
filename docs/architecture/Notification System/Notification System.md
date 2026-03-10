# Notification System

<cite>
**Referenced Files in This Document**
- [controller.ts](file://src/modules/notification/controller.ts)
- [service.ts](file://src/modules/notification/service.ts)
- [repo.ts](file://src/modules/notification/repo.ts)
- [model.ts](file://src/modules/notification/model.ts)
- [route.ts](file://src/modules/notification/route.ts)
- [message.ts](file://src/modules/notification/message.ts)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts)
- [factory.ts](file://src/queues/notification/factory.ts)
- [firebase.config.ts](file://src/config/firebase.config.ts)
- [constants.ts](file://src/constants.ts)
</cite>

## Update Summary
**Changes Made**
- Updated worker concurrency configuration from 10 to 30 concurrent workers
- Enhanced error handling with improved handler failure detection and logging
- Strengthened connection management with dedicated BullMQ connection creation
- Improved lock duration and renewal settings for better reliability
- Added comprehensive event monitoring for worker lifecycle and job completion
- Enhanced queue management with optimized retention policies

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Enhanced Worker Infrastructure](#enhanced-worker-infrastructure)
7. [Dependency Analysis](#dependency-analysis)
8. [Performance Considerations](#performance-considerations)
9. [Troubleshooting Guide](#troubleshooting-guide)
10. [Conclusion](#conclusion)

## Introduction
This document describes the notification system for the Look-A-Like Match platform. It covers the notification service implementation, queue-based background processing, and real-time notification delivery. The system has been enhanced with improved queue management, worker processes supporting up to 30 concurrent workers, better error handling, connection management, and concurrency controls. It also documents notification types, channels, BullMQ integration, Firebase Admin integration for push notifications, repository patterns, database integration, and notification history tracking. Examples of workflows, error handling strategies, and performance optimization techniques are included to help developers implement and maintain the system effectively.

## Project Structure
The notification system spans two primary areas:
- Domain module: notification controller, service, repository, model, routes, and messages
- Background processing: BullMQ queue, producer, consumer, handler factory, and handlers

```mermaid
graph TB
subgraph "Domain Module"
C["controller.ts"]
S["service.ts"]
R["repo.ts"]
M["model.ts"]
RT["route.ts"]
MSG["message.ts"]
end
subgraph "Background Processing"
Q["notification.queue.ts"]
P["notification.producer.ts"]
CON["notification.consumer.ts"]
F["factory.ts"]
H["notification.handlers.ts"]
end
subgraph "Integration"
FC["firebase.config.ts"]
CT["constants.ts"]
end
C --> S
S --> R
R --> M
C --> RT
S --> CT
P --> Q
CON --> F
F --> H
H --> FC
```

**Diagram sources**
- [controller.ts](file://src/modules/notification/controller.ts#L1-L33)
- [service.ts](file://src/modules/notification/service.ts#L1-L151)
- [repo.ts](file://src/modules/notification/repo.ts#L1-L106)
- [model.ts](file://src/modules/notification/model.ts#L1-L46)
- [route.ts](file://src/modules/notification/route.ts#L1-L9)
- [message.ts](file://src/modules/notification/message.ts#L1-L9)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L14)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L21)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L48)
- [firebase.config.ts](file://src/config/firebase.config.ts#L1-L9)
- [constants.ts](file://src/constants.ts#L16-L24)

**Section sources**
- [controller.ts](file://src/modules/notification/controller.ts#L1-L33)
- [service.ts](file://src/modules/notification/service.ts#L1-L151)
- [repo.ts](file://src/modules/notification/repo.ts#L1-L106)
- [model.ts](file://src/modules/notification/model.ts#L1-L46)
- [route.ts](file://src/modules/notification/route.ts#L1-L9)
- [message.ts](file://src/modules/notification/message.ts#L1-L9)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L14)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L21)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L48)
- [firebase.config.ts](file://src/config/firebase.config.ts#L1-L9)
- [constants.ts](file://src/constants.ts#L16-L24)

## Core Components
- Notification domain module
  - Controller: handles HTTP requests for fetching notifications
  - Service: orchestrates retrieval, grouping, and deduplication logic
  - Repository: encapsulates database queries and persistence
  - Model: TypeORM entity representing notifications
  - Routes: exposes endpoint for retrieving notifications
  - Messages: localized success messages
- Background processing module
  - Queue: BullMQ queue configured with retries and cleanup policies
  - Producer: enqueues notification jobs with payload and channel
  - Consumer: processes jobs via a worker with enhanced concurrency (up to 30 workers) and event hooks
  - Factory: resolves appropriate handlers per channel with improved error handling
  - Handlers: push notifications via Firebase Admin and list persistence via repository

Key responsibilities:
- Real-time in-app notifications: persisted to the database and grouped by date for display
- Background push notifications: delivered via Firebase Cloud Messaging using queued jobs
- Channel flexibility: push-only, list-only, or both
- Enhanced reliability: improved worker concurrency, connection management, and error handling

**Section sources**
- [controller.ts](file://src/modules/notification/controller.ts#L6-L30)
- [service.ts](file://src/modules/notification/service.ts#L17-L108)
- [repo.ts](file://src/modules/notification/repo.ts#L7-L103)
- [model.ts](file://src/modules/notification/model.ts#L12-L45)
- [route.ts](file://src/modules/notification/route.ts#L4-L8)
- [message.ts](file://src/modules/notification/message.ts#L1-L9)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L13)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L14-L19)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L36)
- [factory.ts](file://src/queues/notification/factory.ts#L9-L28)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L47)

## Architecture Overview
The notification system integrates synchronous in-app retrieval with asynchronous push delivery through an enhanced worker infrastructure:

```mermaid
sequenceDiagram
participant Client as "Client App"
participant Ctrl as "NotificationController"
participant Svc as "NotificationService"
participant Repo as "NotificationRepository"
participant DB as "PostgreSQL"
participant Queue as "BullMQ Queue"
participant Worker as "Enhanced NotificationConsumer"
participant Factory as "NotificationHandlerFactory"
participant Push as "PushNotificationHandler"
participant FCM as "Firebase Admin"
Client->>Ctrl : GET /notifications/all?page=N
Ctrl->>Svc : getNotifications(userId, lang, filters)
Svc->>Repo : findNotificationsByUserId(userId, filters)
Repo->>DB : SELECT ... notifications
DB-->>Repo : rows + totalCount
Repo-->>Svc : notifications, total
Svc->>Svc : group by Today/Yesterday/Date
Svc-->>Ctrl : paginated grouped notifications
Ctrl-->>Client : 200 OK + localized message
Note over Client,FCM : Enhanced background push delivery with 30x concurrency
Client->>Queue : enqueue send-notification
Worker->>Factory : execute(payload) with 30 concurrent workers
Factory->>Push : handle(payload)
Push->>FCM : send(token, notification)
FCM-->>Push : ack
Push-->>Factory : done
```

**Diagram sources**
- [controller.ts](file://src/modules/notification/controller.ts#L7-L29)
- [service.ts](file://src/modules/notification/service.ts#L18-L108)
- [repo.ts](file://src/modules/notification/repo.ts#L20-L68)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L13)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [factory.ts](file://src/queues/notification/factory.ts#L24-L27)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L31)
- [firebase.config.ts](file://src/config/firebase.config.ts#L4-L6)

## Detailed Component Analysis

### Notification Domain Module
- Controller
  - Extracts user ID and language from request headers
  - Delegates to service for fetching notifications with pagination
  - Returns localized success message
- Service
  - Validates user has a verified picture before proceeding
  - Computes similarity scores for match scoring in grouped notifications
  - Groups notifications by date (Today, Yesterday, or formatted date)
  - Flattens grouped results with separator entries
  - Pagination metadata includes current page, size, total, total pages, and navigation flags
  - Deduplicates profile view notifications within a 24-hour window by updating timestamps
- Repository
  - Uses a raw SQL query to fetch notifications with recipient/sender joins, primary photo URLs, and match scores
  - Marks all unread notifications as read asynchronously upon first fetch
  - Provides a typed finder and timestamp updater for deduplication
- Model
  - Defines notification entity with recipient and optional sender relationships, title, description, type, read flags, and timestamps
- Routes
  - Exposes GET endpoint for retrieving notifications
- Messages
  - Localized success message for successful fetch

```mermaid
classDiagram
class NotificationController {
+getNotifications(req, res) Promise~void~
}
class NotificationService {
+getNotifications(userId, languageCode, filters) Promise~Result~
+save(data) Promise~void~
-validateUserHasVerifiedPicture(user, languageCode) void
}
class NotificationRepository {
+save(data) Promise~Notification~
+findNotificationsByUserId(userId, filters) Promise~Paginated~
+markAllAsRead(userId) Promise~void~
+findBy(options) Promise~Notification|null~
+updateCreatedAt(id) Promise~void~
}
class Notification {
+string id
+User recipient
+User sender
+string title
+string description
+NotificationType type
+boolean isRead
+Date createdAt
+Date readAt
}
NotificationController --> NotificationService : "calls"
NotificationService --> NotificationRepository : "uses"
NotificationRepository --> Notification : "persists"
```

**Diagram sources**
- [controller.ts](file://src/modules/notification/controller.ts#L6-L30)
- [service.ts](file://src/modules/notification/service.ts#L17-L148)
- [repo.ts](file://src/modules/notification/repo.ts#L7-L103)
- [model.ts](file://src/modules/notification/model.ts#L12-L45)

**Section sources**
- [controller.ts](file://src/modules/notification/controller.ts#L6-L30)
- [service.ts](file://src/modules/notification/service.ts#L17-L148)
- [repo.ts](file://src/modules/notification/repo.ts#L7-L103)
- [model.ts](file://src/modules/notification/model.ts#L12-L45)
- [route.ts](file://src/modules/notification/route.ts#L4-L8)
- [message.ts](file://src/modules/notification/message.ts#L1-L9)

### Enhanced Background Processing and Delivery
- Queue
  - Named "notifications"
  - Default job options: up to 3 attempts with exponential backoff, retention of completed and failed jobs
  - Optimized retention policies: 1000 for completed, 5000 for failed jobs
- Producer
  - Payload includes recipient ID, notification type, channel, and title/body
  - Enqueues a job named "send-notification"
- Enhanced Consumer
  - Worker processes jobs with increased concurrency (30 workers) for improved throughput
  - Advanced lock management: 15-second lock duration with 7.5-second renewal for reliability
  - Comprehensive event monitoring: ready, completed, failed, and error events
  - Dedicated connection management through centralized BullMQ connection creation
- Handler Factory
  - Resolves handlers based on channel: push-only, list-only, or both
  - Enhanced error handling: tracks individual handler failures while allowing partial success
  - Aggregates and logs all handler outcomes for observability
- Handlers
  - PushNotificationHandler
    - Retrieves recipient FCM token via user service
    - Sends notification via Firebase Admin messaging
    - Logs outcomes with detailed user information
  - ListNotificationHandler
    - Persists notification to the database via service
    - Logs outcomes with user context

```mermaid
flowchart TD
Start(["Job Received"]) --> Resolve["Resolve Handlers by Channel"]
Resolve --> Push{"Channel includes 'push'?"}
Resolve --> List{"Channel includes 'list'?"}
Push --> |Yes| SendPush["Send FCM Notification (Max 30 concurrent)"]
Push --> |No| SkipPush["Skip Push"]
List --> |Yes| SaveList["Persist Notification to DB"]
List --> |No| SkipList["Skip List"]
SendPush --> CheckFailures{"Check Handler Failures"}
SaveList --> CheckFailures
CheckFailures --> |All Failed| ThrowError["Throw Error"]
CheckFailures --> |Partial Success| Continue["Continue Processing"]
CheckFailures --> |All Success| Continue
ThrowError --> Done(["Processing Complete"])
Continue --> Done
SkipPush --> Done
SkipList --> Done
```

**Diagram sources**
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [factory.ts](file://src/queues/notification/factory.ts#L13-L27)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L47)
- [firebase.config.ts](file://src/config/firebase.config.ts#L4-L6)

**Section sources**
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L13)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L14-L19)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L58)
- [factory.ts](file://src/queues/notification/factory.ts#L9-L46)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L10-L47)
- [firebase.config.ts](file://src/config/firebase.config.ts#L1-L9)

### Notification Types and Channels
- Notification types
  - Profile view
  - Like
  - Match
  - Message
  - Subscription
- Channels
  - push: deliver via Firebase Cloud Messaging
  - list: persist in-app list
  - both: deliver via push and persist in list

These are defined centrally to ensure consistency across producers, consumers, and handlers.

**Section sources**
- [constants.ts](file://src/constants.ts#L16-L24)

## Enhanced Worker Infrastructure
The notification system now features significantly improved worker infrastructure designed for high-throughput processing:

### Worker Configuration
- **Concurrency**: Upgraded from 10 to 30 concurrent workers for improved processing capacity
- **Lock Management**: Enhanced with 15-second lock duration and 7.5-second renewal to prevent duplicate processing
- **Connection Management**: Dedicated BullMQ connection creation for better resource management
- **Event Monitoring**: Comprehensive event handling for worker lifecycle and job completion tracking

### Error Handling Improvements
- **Partial Success Support**: System now allows jobs to succeed even if some handlers fail
- **Enhanced Logging**: Detailed error tracking with handler-specific failure reporting
- **Graceful Degradation**: Individual handler failures don't block overall job processing

### Queue Management Enhancements
- **Optimized Retention**: Configured to retain 1000 completed jobs and 5000 failed jobs for debugging
- **Exponential Backoff**: 3 attempts with 1-second initial delay and exponential backoff
- **Processing Delays**: 2-second delay between job processing for rate limiting

**Section sources**
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L15-L25)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L6-L12)
- [factory.ts](file://src/queues/notification/factory.ts#L24-L45)

## Dependency Analysis
The system exhibits clear separation of concerns with enhanced infrastructure:
- Domain module depends on the database and user service for context
- Background processing depends on Redis via BullMQ and Firebase Admin
- Handlers depend on the user service for tokens and on Firebase Admin for push delivery
- Repository encapsulates SQL and TypeORM operations
- Enhanced worker infrastructure provides reliable job processing

```mermaid
graph LR
Ctrl["NotificationController"] --> Svc["NotificationService"]
Svc --> Repo["NotificationRepository"]
Repo --> Model["Notification (Entity)"]
Svc --> Const["NotificationType (constants)"]
Prod["NotificationProducer"] --> Q["Enhanced BullMQ Queue"]
Q --> Cons["Enhanced NotificationConsumer<br/>(30x concurrency)"]
Cons --> Conn["BullMQ Connection Manager"]
Cons --> Fact["NotificationHandlerFactory<br/>(Improved error handling)"]
Fact --> Push["PushNotificationHandler"]
Fact --> List["ListNotificationHandler"]
Push --> FCM["Firebase Admin"]
List --> Svc
```

**Diagram sources**
- [controller.ts](file://src/modules/notification/controller.ts#L1-L33)
- [service.ts](file://src/modules/notification/service.ts#L1-L151)
- [repo.ts](file://src/modules/notification/repo.ts#L1-L106)
- [model.ts](file://src/modules/notification/model.ts#L1-L46)
- [constants.ts](file://src/constants.ts#L16-L24)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L21)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L48)
- [firebase.config.ts](file://src/config/firebase.config.ts#L1-L9)

**Section sources**
- [constants.ts](file://src/constants.ts#L16-L24)
- [repo.ts](file://src/modules/notification/repo.ts#L1-L106)
- [service.ts](file://src/modules/notification/service.ts#L1-L151)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts](file://src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L1-L48)

## Performance Considerations
- In-app retrieval
  - Paginates results with a fixed page size
  - Groups notifications by date to reduce UI complexity
  - Asynchronously marks unread notifications as read to avoid blocking the response
- Enhanced background processing
  - **Increased Concurrency**: Worker processes up to 30 jobs simultaneously for improved throughput
  - **Advanced Lock Management**: 15-second lock duration with 7.5-second renewal ensures reliable job processing
  - **Optimized Retention**: Configured to retain 1000 completed and 5000 failed jobs for observability
  - **Exponential Backoff**: 3 attempts with 1-second initial delay reduces load during failures
  - **Connection Management**: Centralized connection creation improves resource utilization
  - **Event Monitoring**: Comprehensive logging for worker lifecycle and job completion tracking
- Deduplication
  - Profile view notifications are deduplicated within a 24-hour window by updating timestamps instead of creating duplicates
- Database efficiency
  - Single optimized query with window function for total count
  - Joins fetch related data in one go, including primary photo URLs and match scores

## Troubleshooting Guide
Common issues and strategies:
- Missing FCM token
  - Symptom: Push delivery skipped with a warning
  - Action: Ensure user has registered an FCM token and the token exists in the user record
- Enhanced error handling
  - Symptom: Worker emits failed event with detailed error information
  - Action: Check handler-specific failures; system now supports partial success scenarios
- Stale or missing notifications
  - Symptom: In-app list does not reflect recent activity
  - Action: Verify repository queries and pagination; confirm that unread notifications are marked as read upon first fetch
- Duplicate profile view notifications
  - Symptom: Multiple profile view entries in a short timeframe
  - Action: Confirm deduplication logic is triggered and timestamps are updated
- Worker concurrency issues
  - Symptom: Processing delays or worker overload
  - Action: Monitor worker logs for "Notification consumer ready" status; verify lock duration and renewal settings
- Connection problems
  - Symptom: Worker fails to start or jobs not processed
  - Action: Check BullMQ connection creation and Redis connectivity

**Section sources**
- [notification.handlers.ts](file://src/queues/notification/notification.handlers.ts#L16-L19)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L44-L56)
- [repo.ts](file://src/modules/notification/repo.ts#L60-L63)
- [service.ts](file://src/modules/notification/service.ts#L111-L125)

## Conclusion
The Look-A-Like Match notification system combines a robust domain module for in-app notifications with a significantly enhanced background processing pipeline for push delivery. The upgraded infrastructure now supports up to 30 concurrent workers, improved error handling, advanced connection management, and comprehensive event monitoring. BullMQ provides resilient job processing with enhanced concurrency controls, while Firebase Admin enables reliable push notifications. The repository pattern ensures clean database integration, and the improved handler factory supports flexible channel combinations with better observability. Together, these enhancements deliver a more maintainable, observable, and efficient notification infrastructure capable of handling higher throughput workloads while maintaining reliability and performance.