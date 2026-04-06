# Notification System

<cite>
**Referenced Files in This Document**
- [controller.ts](../../../src/modules/notification/controller.ts)
- [service.ts](../../../src/modules/notification/service.ts)
- [repo.ts](../../../src/modules/notification/repo.ts)
- [model.ts](../../../src/modules/notification/model.ts)
- [route.ts](../../../src/modules/notification/route.ts)
- [message.ts](../../../src/modules/notification/message.ts)
- [notification.queue.ts](../../../src/queues/notification/notification.queue.ts)
- [notification.producer.ts](../../../src/queues/notification/notification.producer.ts)
- [notification.consumer.ts](../../../src/queues/notification/notification.consumer.ts)
- [notification.handlers.ts](../../../src/queues/notification/notification.handlers.ts)
- [factory.ts](../../../src/queues/notification/factory.ts)
- [firebase.config.ts](../../../src/config/firebase.config.ts)
- [constants.ts](../../../src/constants.ts)
- [service.ts](../../../src/modules/user/notification-tokens/service.ts)
- [email.util.ts](../../../src/utils/email.util.ts)
- [email-template.util.ts](../../../src/utils/email-template.util.ts)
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

This document describes the notification system for the Look-A-Like Match platform. It covers the notification service implementation, queue-based background processing, and real-time notification delivery. The system combines synchronous in-app retrieval with asynchronous push delivery through an enhanced worker infrastructure. It documents notification types, channels, BullMQ integration, Firebase Admin integration for push notifications, repository patterns, database integration, and notification history tracking. Examples of workflows, error handling strategies, and performance optimization techniques are included to help developers implement and maintain the system effectively.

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
subgraph "Integrations"
FC["firebase.config.ts"]
CT["constants.ts"]
NT["notification-tokens service.ts"]
EU["email.util.ts"]
ET["email-template.util.ts"]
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
H --> NT
```

**Diagram sources**

- [controller.ts:1-33](../../../src/modules/notification/controller.ts#L1-L33)
- [service.ts:1-151](../../../src/modules/notification/service.ts#L1-L151)
- [repo.ts:1-106](../../../src/modules/notification/repo.ts#L1-L106)
- [model.ts:1-46](../../../src/modules/notification/model.ts#L1-L46)
- [route.ts:1-9](../../../src/modules/notification/route.ts#L1-L9)
- [message.ts:1-9](../../../src/modules/notification/message.ts#L1-L9)
- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)
- [firebase.config.ts:1-9](../../../src/config/firebase.config.ts#L1-L9)
- [constants.ts:16-24](../../../src/constants.ts#L16-L24)
- [service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)
- [email.util.ts:31-68](../../../src/utils/email.util.ts#L31-L68)
- [email-template.util.ts:1-69](../../../src/utils/email-template.util.ts#L1-L69)

**Section sources**

- [controller.ts:1-33](../../../src/modules/notification/controller.ts#L1-L33)
- [service.ts:1-151](../../../src/modules/notification/service.ts#L1-L151)
- [repo.ts:1-106](../../../src/modules/notification/repo.ts#L1-L106)
- [model.ts:1-46](../../../src/modules/notification/model.ts#L1-L46)
- [route.ts:1-9](../../../src/modules/notification/route.ts#L1-L9)
- [message.ts:1-9](../../../src/modules/notification/message.ts#L1-L9)
- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)
- [firebase.config.ts:1-9](../../../src/config/firebase.config.ts#L1-L9)
- [constants.ts:16-24](../../../src/constants.ts#L16-L24)
- [service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)
- [email.util.ts:31-68](../../../src/utils/email.util.ts#L31-L68)
- [email-template.util.ts:1-69](../../../src/utils/email-template.util.ts#L1-L69)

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

- [controller.ts:6-30](../../../src/modules/notification/controller.ts#L6-L30)
- [service.ts:17-108](../../../src/modules/notification/service.ts#L17-L108)
- [repo.ts:7-103](../../../src/modules/notification/repo.ts#L7-L103)
- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)
- [route.ts:4-8](../../../src/modules/notification/route.ts#L4-L8)
- [message.ts:1-9](../../../src/modules/notification/message.ts#L1-L9)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [notification.producer.ts:14-19](../../../src/queues/notification/notification.producer.ts#L14-L19)
- [notification.consumer.ts:9-36](../../../src/queues/notification/notification.consumer.ts#L9-L36)
- [factory.ts:9-28](../../../src/queues/notification/factory.ts#L9-L28)
- [notification.handlers.ts:10-47](../../../src/queues/notification/notification.handlers.ts#L10-L47)

## Architecture Overview

The notification system integrates synchronous in-app retrieval with asynchronous push delivery through an enhanced worker infrastructure.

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

- [controller.ts:7-29](../../../src/modules/notification/controller.ts#L7-L29)
- [service.ts:18-108](../../../src/modules/notification/service.ts#L18-L108)
- [repo.ts:20-68](../../../src/modules/notification/repo.ts#L20-L68)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [notification.consumer.ts:9-31](../../../src/queues/notification/notification.consumer.ts#L9-L31)
- [factory.ts:24-27](../../../src/queues/notification/factory.ts#L24-L27)
- [notification.handlers.ts:10-31](../../../src/queues/notification/notification.handlers.ts#L10-L31)
- [firebase.config.ts:4-6](../../../src/config/firebase.config.ts#L4-L6)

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

- [controller.ts:6-30](../../../src/modules/notification/controller.ts#L6-L30)
- [service.ts:17-148](../../../src/modules/notification/service.ts#L17-L148)
- [repo.ts:7-103](../../../src/modules/notification/repo.ts#L7-L103)
- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)

**Section sources**

- [controller.ts:6-30](../../../src/modules/notification/controller.ts#L6-L30)
- [service.ts:17-148](../../../src/modules/notification/service.ts#L17-L148)
- [repo.ts:7-103](../../../src/modules/notification/repo.ts#L7-L103)
- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)
- [route.ts:4-8](../../../src/modules/notification/route.ts#L4-L8)
- [message.ts:1-9](../../../src/modules/notification/message.ts#L1-L9)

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

- [notification.consumer.ts:9-31](../../../src/queues/notification/notification.consumer.ts#L9-L31)
- [factory.ts:13-27](../../../src/queues/notification/factory.ts#L13-L27)
- [notification.handlers.ts:10-47](../../../src/queues/notification/notification.handlers.ts#L10-L47)
- [firebase.config.ts:4-6](../../../src/config/firebase.config.ts#L4-L6)

**Section sources**

- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [notification.producer.ts:14-19](../../../src/queues/notification/notification.producer.ts#L14-L19)
- [notification.consumer.ts:9-58](../../../src/queues/notification/notification.consumer.ts#L9-L58)
- [factory.ts:9-46](../../../src/queues/notification/factory.ts#L9-L46)
- [notification.handlers.ts:10-47](../../../src/queues/notification/notification.handlers.ts#L10-L47)
- [firebase.config.ts:1-9](../../../src/config/firebase.config.ts#L1-L9)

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

- [constants.ts:16-24](../../../src/constants.ts#L16-L24)

### Template-Based Message Generation and User Preference Filtering

- Template-based message generation
  - Email templates are generated using HTML builders for OTP and customer support notifications
  - Templates include branding, structured content, and expiration notices
- User preference filtering
  - Notification preferences are managed at the user level and integrated with token management
  - Tokens are stored and retrieved to target specific devices for push delivery

**Section sources**

- [email-template.util.ts:1-69](../../../src/utils/email-template.util.ts#L1-L69)
- [email.util.ts:31-68](../../../src/utils/email.util.ts#L31-L68)
- [service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)

### Notification Scheduling

- Background scheduling
  - Notifications are scheduled via BullMQ queue with configurable attempts and exponential backoff
  - Delay between job processing can be adjusted for rate limiting
- In-app scheduling
  - Pagination and grouping logic ensures timely display of notifications without blocking requests

**Section sources**

- [notification.queue.ts:6-12](../../../src/queues/notification/notification.queue.ts#L6-L12)
- [service.ts:17-108](../../../src/modules/notification/service.ts#L17-L108)

### Integration with Firebase Admin for Push Notifications

- Firebase Admin initialization
  - Firebase Admin SDK is initialized with service account credentials
  - Messaging API is used to send push notifications to device tokens
- Token management
  - Device tokens are stored and retrieved per user for targeted push delivery

**Section sources**

- [firebase.config.ts:1-9](../../../src/config/firebase.config.ts#L1-L9)
- [notification.handlers.ts:11-35](../../../src/queues/notification/notification.handlers.ts#L11-L35)
- [service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)

### Integration with AWS SES for Email Delivery

- Email delivery
  - Email utility leverages AWS SES v2 client for sending templated emails
  - OTP and customer support emails are generated using HTML templates
- Template system
  - Base wrapper and specialized templates for OTP and customer support
  - Structured HTML with branding and expiration notices

**Section sources**

- [email.util.ts:31-68](../../../src/utils/email.util.ts#L31-L68)
- [email-template.util.ts:1-69](../../../src/utils/email-template.util.ts#L1-L69)

### Internal Message Queuing

- BullMQ queue configuration
  - Centralized Redis connection management
  - Configurable job options including attempts, backoff, and retention policies
- Producer-consumer pattern
  - Producer enqueues jobs with standardized payload structure
  - Consumer processes jobs with enhanced concurrency and error handling

**Section sources**

- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)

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

- [controller.ts:1-33](../../../src/modules/notification/controller.ts#L1-L33)
- [service.ts:1-151](../../../src/modules/notification/service.ts#L1-L151)
- [repo.ts:1-106](../../../src/modules/notification/repo.ts#L1-L106)
- [model.ts:1-46](../../../src/modules/notification/model.ts#L1-L46)
- [constants.ts:16-24](../../../src/constants.ts#L16-L24)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)
- [firebase.config.ts:1-9](../../../src/config/firebase.config.ts#L1-L9)

**Section sources**

- [constants.ts:16-24](../../../src/constants.ts#L16-L24)
- [repo.ts:1-106](../../../src/modules/notification/repo.ts#L1-L106)
- [service.ts:1-151](../../../src/modules/notification/service.ts#L1-L151)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)

## Performance Considerations

- In-app retrieval
  - Paginates results with a fixed page size
  - Groups notifications by date to reduce UI complexity
  - Asynchronously marks unread notifications as read to avoid blocking the response
- Enhanced background processing
  - Increased Concurrency: Worker processes up to 30 jobs simultaneously for improved throughput
  - Advanced Lock Management: 15-second lock duration with 7.5-second renewal ensures reliable job processing
  - Optimized Retention: Configured to retain 1000 completed and 5000 failed jobs for observability
  - Exponential Backoff: 3 attempts with 1-second initial delay reduces load during failures
  - Connection Management: Centralized connection creation improves resource utilization
  - Event Monitoring: Comprehensive logging for worker lifecycle and job completion tracking
- Deduplication
  - Profile view notifications are deduplicated within a 24-hour window by updating timestamps instead of creating duplicates
- Database efficiency
  - Single optimized query with window function for total count
  - Joins fetch related data in one go, including primary photo URLs and match scores

**Section sources**

- [service.ts:17-108](../../../src/modules/notification/service.ts#L17-L108)
- [notification.consumer.ts:15-25](../../../src/queues/notification/notification.consumer.ts#L15-L25)
- [notification.queue.ts:6-12](../../../src/queues/notification/notification.queue.ts#L6-L12)
- [factory.ts:24-45](../../../src/queues/notification/factory.ts#L24-L45)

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

- [notification.handlers.ts:16-19](../../../src/queues/notification/notification.handlers.ts#L16-L19)
- [notification.consumer.ts:44-56](../../../src/queues/notification/notification.consumer.ts#L44-L56)
- [repo.ts:60-63](../../../src/modules/notification/repo.ts#L60-L63)
- [service.ts:111-125](../../../src/modules/notification/service.ts#L111-L125)

## Conclusion

The Look-A-Like Match notification system combines a robust domain module for in-app notifications with a significantly enhanced background processing pipeline for push delivery. The upgraded infrastructure now supports up to 30 concurrent workers, improved error handling, advanced connection management, and comprehensive event monitoring. BullMQ provides resilient job processing with enhanced concurrency controls, while Firebase Admin enables reliable push notifications. The repository pattern ensures clean database integration, and the improved handler factory supports flexible channel combinations with better observability. Together, these enhancements deliver a more maintainable, observable, and efficient notification infrastructure capable of handling higher throughput workloads while maintaining reliability and performance.

## Appendices

### Practical Examples

#### Notification Trigger Example

- Scenario: User receives a like notification
- Steps:
  1. Business logic detects like action
  2. Producer creates payload with type "like", channel "both"
  3. Job enqueued to "notifications" queue
  4. Consumer resolves handlers (push + list)
  5. Push handler sends FCM notification
  6. List handler persists notification to database

#### Handler Implementation Example

- PushNotificationHandler:
  - Retrieves tokens via notificationTokenService
  - Sends multicast notification via Firebase Admin
  - Logs delivery outcome
- ListNotificationHandler:
  - Calls notificationService.save() with notification data
  - Persists to database
  - Logs persistence outcome

#### Delivery Workflow Example

- Channel: "push"
- Workflow:
  1. Factory resolves PushNotificationHandler
  2. Handler retrieves tokens for recipient
  3. Sends notification via Firebase Admin
  4. Logs success message
  5. Returns without throwing error

### Notification Reliability and Retry Mechanisms

- BullMQ configuration provides:
  - Up to 3 attempts with exponential backoff (1s initial delay)
  - Job retention policies (1000 completed, 5000 failed)
  - 500ms processing delay for rate limiting
- Handler factory supports:
  - Partial success scenarios (not all handlers need succeed)
  - Detailed error logging per handler
  - Graceful degradation when individual handlers fail

### Notification Analytics and Engagement Tracking

- Current capabilities:
  - Notification counts and grouping by date
  - Deduplication logic for profile views
  - Timestamp tracking for read/unread status
- Enhancement opportunities:
  - Add analytics counters for delivery success/failure rates
  - Track user engagement metrics (open rates, click-through rates)
  - Implement retention policies for historical analytics data
