# Notification Service

<cite>
**Referenced Files in This Document**
- [service.js](file://build/modules/notification/service.js)
- [repo.js](file://build/modules/notification/repo.js)
- [model.js](file://build/modules/notification/model.js)
- [constants.js](file://build/constants.js)
- [message.js](file://build/modules/notification/message.js)
- [controller.js](file://build/modules/notification/controller.js)
- [route.js](file://build/modules/notification/route.js)
- [notification.consumer.js](file://build/queues/notification/notification.consumer.js)
- [notification.handlers.js](file://build/queues/notification/notification.handlers.js)
- [factory.js](file://build/queues/notification/factory.js)
- [message.util.js](file://build/utils/message.util.js)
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
This document describes the notification service implementation, focusing on the service class methods, business logic for notification creation, retrieval, and management. It documents the repository pattern, database model, notification types, enums, success messages, and service-layer patterns. It also covers integration with the controller and service layer, including CRUD operations, filtering, pagination, and language-specific message localization. Finally, it explains the asynchronous notification pipeline via queues and workers.

## Project Structure
The notification domain is organized into:
- Model: TypeORM entity representing the notifications table
- Repository: Data access layer implementing queries and updates
- Service: Business logic orchestrating retrieval, grouping, pagination, and validations
- Controller: HTTP endpoint exposing notification retrieval
- Routes: Express routes wiring endpoints to controllers
- Queue: Asynchronous processing for push and list notifications
- Messages and Localization: Success messages and language-aware response formatting

```mermaid
graph TB
subgraph "HTTP Layer"
Route["Route: GET /all"]
Controller["NotificationController"]
end
subgraph "Service Layer"
Service["NotificationService"]
Repo["NotificationRepository"]
end
subgraph "Persistence"
Model["Notification Entity"]
DB["Database"]
end
subgraph "Queue & Handlers"
Consumer["NotificationConsumer"]
Factory["NotificationHandlerFactory"]
Push["PushNotificationHandler"]
List["ListNotificationHandler"]
end
Route --> Controller
Controller --> Service
Service --> Repo
Repo --> Model
Model --> DB
Consumer --> Factory
Factory --> Push
Factory --> List
```

**Diagram sources**
- [route.js](file://build/modules/notification/route.js#L1-L8)
- [controller.js](file://build/modules/notification/controller.js#L1-L28)
- [service.js](file://build/modules/notification/service.js#L1-L115)
- [repo.js](file://build/modules/notification/repo.js#L1-L84)
- [model.js](file://build/modules/notification/model.js#L1-L63)
- [notification.consumer.js](file://build/queues/notification/notification.consumer.js#L1-L42)
- [factory.js](file://build/queues/notification/factory.js#L1-L24)
- [notification.handlers.js](file://build/queues/notification/notification.handlers.js#L1-L42)

**Section sources**
- [route.js](file://build/modules/notification/route.js#L1-L8)
- [controller.js](file://build/modules/notification/controller.js#L1-L28)
- [service.js](file://build/modules/notification/service.js#L1-L115)
- [repo.js](file://build/modules/notification/repo.js#L1-L84)
- [model.js](file://build/modules/notification/model.js#L1-L63)
- [notification.consumer.js](file://build/queues/notification/notification.consumer.js#L1-L42)
- [factory.js](file://build/queues/notification/factory.js#L1-L24)
- [notification.handlers.js](file://build/queues/notification/notification.handlers.js#L1-L42)

## Core Components
- NotificationService: Orchestrates fetching notifications, grouping by date, pagination, and deduplication for profile views. It validates user picture verification and enriches sender match scores.
- NotificationRepository: Provides save, find with pagination, mark-as-read, and deduplication helpers.
- Notification Entity: TypeORM model with sender/recipient relations, enum type, read flags, timestamps, and computed match score in queries.
- Notification Types: Enumerated via constants for profile view, like, match, message, and subscription.
- Controller and Routes: Expose GET /all for paginated notifications with language-aware messages.
- Queue and Handlers: Asynchronous processing for push notifications and list persistence.

**Section sources**
- [service.js](file://build/modules/notification/service.js#L11-L115)
- [repo.js](file://build/modules/notification/repo.js#L7-L84)
- [model.js](file://build/modules/notification/model.js#L16-L62)
- [constants.js](file://build/constants.js#L20-L27)
- [controller.js](file://build/modules/notification/controller.js#L7-L27)
- [route.js](file://build/modules/notification/route.js#L5-L7)
- [notification.consumer.js](file://build/queues/notification/notification.consumer.js#L7-L42)
- [notification.handlers.js](file://build/queues/notification/notification.handlers.js#L10-L41)

## Architecture Overview
The notification service follows a layered architecture:
- HTTP layer: Route registers GET /all mapped to NotificationController.getNotifications
- Service layer: NotificationService performs validations, similarity scoring, grouping, and pagination
- Persistence layer: NotificationRepository uses TypeORM and raw SQL for efficient joins and counts
- Queue layer: NotificationConsumer processes jobs via NotificationHandlerFactory, delegating to PushNotificationHandler and ListNotificationHandler

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route"
participant Controller as "NotificationController"
participant Service as "NotificationService"
participant Repo as "NotificationRepository"
participant DB as "Database"
Client->>Route : "GET /all?page=N"
Route->>Controller : "getNotifications()"
Controller->>Service : "getNotifications(userId, lang, filters)"
Service->>Repo : "findNotificationsByUserId(userId, filters)"
Repo->>DB : "SELECT ... JOIN users, user_photos, reactions<br/>LIMIT/OFFSET, COUNT(*) OVER()"
DB-->>Repo : "notifications + totalCount"
Repo-->>Service : "{ notifications, total }"
Service->>Service : "Group by Today/Yesterday/Date<br/>Compute matchScore"
Service-->>Controller : "Grouped notifications + pagination"
Controller-->>Client : "200 OK + localized message"
```

**Diagram sources**
- [route.js](file://build/modules/notification/route.js#L6-L6)
- [controller.js](file://build/modules/notification/controller.js#L8-L20)
- [service.js](file://build/modules/notification/service.js#L12-L81)
- [repo.js](file://build/modules/notification/repo.js#L15-L54)

## Detailed Component Analysis

### NotificationService
Responsibilities:
- Validates that the user has a verified picture before retrieving notifications
- Computes similarity scores for potential matches to enrich sender data
- Retrieves paginated notifications with total count and groups them by date
- Returns a flat structure with date separators and pagination metadata

Key methods:
- getNotifications(userId, languageCode, filters): orchestrates retrieval, grouping, pagination, and match score enrichment
- save(data): persists notifications with deduplication for profile view events
- Private validation method: ensures user has verified picture

Processing logic highlights:
- Uses AWS Rekognition similarity scores to augment matchScore for sender
- Groups notifications by Today, Yesterday, or formatted date
- Flattens grouped results with separator entries
- Pagination uses fixed page size and computes total pages

**Section sources**
- [service.js](file://build/modules/notification/service.js#L11-L115)

#### Class Diagram
```mermaid
classDiagram
class NotificationService {
+getNotifications(userId, languageCode, filters) Promise
+save(data) Promise
-validateUserHasVerifiedPicture(user, languageCode) void
}
class NotificationRepository {
+save(data) Promise
+findNotificationsByUserId(userId, filters) Promise
+markAllAsRead(userId) Promise
+findBy(options) Promise
+updateCreatedAt(id) Promise
}
NotificationService --> NotificationRepository : "uses"
```

**Diagram sources**
- [service.js](file://build/modules/notification/service.js#L11-L115)
- [repo.js](file://build/modules/notification/repo.js#L7-L84)

### NotificationRepository
Responsibilities:
- Persists new notifications
- Executes a single optimized query joining users, photos, and reactions
- Marks all notifications as read upon first fetch if any unread exists
- Deduplicates profile view events within a 24-hour window

Key methods:
- save(data): creates and persists a notification
- findNotificationsByUserId(userId, filters): paginated retrieval with total count
- markAllAsRead(userId): bulk update to mark unread as read
- findBy(options): finds existing notifications for deduplication
- updateCreatedAt(id): refreshes createdAt for deduplicated records

SQL query highlights:
- Uses COUNT(*) OVER() for efficient total count without second query
- Joins user_photos to get primary photo URL
- Joins reactions to compute matchScore for the current user
- Applies LIMIT and OFFSET for pagination

**Section sources**
- [repo.js](file://build/modules/notification/repo.js#L7-L84)

#### Sequence Diagram: Notification Retrieval
```mermaid
sequenceDiagram
participant Svc as "NotificationService"
participant Repo as "NotificationRepository"
participant DS as "AppDataSource"
participant DB as "Database"
Svc->>Repo : "findNotificationsByUserId(userId, filters)"
Repo->>DS : "query(SQL with joins, LIMIT, OFFSET)"
DS->>DB : "Execute"
DB-->>DS : "rows + totalCount"
DS-->>Repo : "notifications + total"
Repo->>Repo : "markAllAsRead(userId) if any unread"
Repo-->>Svc : "{ notifications, total }"
```

**Diagram sources**
- [repo.js](file://build/modules/notification/repo.js#L15-L66)

### Notification Entity (Model)
Attributes and relationships:
- id: UUID primary key
- recipient: Many-to-one relation to User (onDelete CASCADE)
- sender: Many-to-one relation to User (nullable for system notifications)
- title: varchar(32)
- description: text
- type: enum using NotificationType
- isRead: boolean flag
- createdAt: create timestamp
- readAt: optional timestamp when marked as read

Constraints and indices:
- Enforced by TypeORM decorators and underlying schema
- Join columns recipient_id and sender_id

**Section sources**
- [model.js](file://build/modules/notification/model.js#L16-L62)

#### Entity Relationship Diagram
```mermaid
erDiagram
NOTIFICATIONS {
uuid id PK
uuid recipient_id FK
uuid sender_id FK
varchar title
text description
enum type
boolean is_read
timestamp created_at
timestamp read_at
}
USERS {
uuid id PK
string full_name
}
NOTIFICATIONS }o--|| USERS : "recipient"
NOTIFICATIONS }o--|| USERS : "sender"
```

**Diagram sources**
- [model.js](file://build/modules/notification/model.js#L24-L31)
- [repo.js](file://build/modules/notification/repo.js#L37-L46)

### Notification Types and Constants
NotificationType enum values:
- profile_view
- like
- match
- message
- subscription

These are used in both the model and service logic to categorize notifications.

**Section sources**
- [constants.js](file://build/constants.js#L20-L27)
- [model.js](file://build/modules/notification/model.js#L42-L46)

### Success Messages and Localization
Success message for fetching notifications supports multiple languages:
- English, French, Spanish, Arabic

Localization is performed using MessageUtil.getLocalizedMessage with the current language code extracted from request headers.

**Section sources**
- [message.js](file://build/modules/notification/message.js#L4-L11)
- [message.util.js](file://build/utils/message.util.js#L4-L7)
- [controller.js](file://build/modules/notification/controller.js#L17-L20)

### Controller and Routing
- Route: GET /all mapped to notificationController.getNotifications
- Controller: extracts userId from request context, language code from headers, page from query, delegates to service, and responds with localized success message

Pagination:
- Page defaults to 1
- Fixed page size of 10
- Total pages computed from total count

**Section sources**
- [route.js](file://build/modules/notification/route.js#L6-L6)
- [controller.js](file://build/modules/notification/controller.js#L8-L25)

### Queue and Handler Pipeline
- Consumer: Worker listens to "notifications" queue with concurrency limits and periodic lock renewal
- Factory: Resolves handler(s) based on channel ("push", "list", or "both")
- Handlers:
  - PushNotificationHandler: Sends Firebase Cloud Messaging to recipient if token exists
  - ListNotificationHandler: Saves notification to database via NotificationService.save

```mermaid
sequenceDiagram
participant Producer as "Producer"
participant Queue as "Redis Queue"
participant Consumer as "NotificationConsumer"
participant Factory as "NotificationHandlerFactory"
participant Push as "PushNotificationHandler"
participant List as "ListNotificationHandler"
Producer->>Queue : "Enqueue job {channel, recipientId, type, data}"
Consumer->>Factory : "resolve(channel)"
Factory-->>Consumer : "[handler(s)]"
Consumer->>Factory : "execute(payload)"
Factory->>Push : "handle(payload)" (if channel in ["push","both"])
Factory->>List : "handle(payload)" (if channel in ["list","both"])
Push-->>Factory : "done"
List-->>Factory : "done"
```

**Diagram sources**
- [notification.consumer.js](file://build/queues/notification/notification.consumer.js#L8-L24)
- [factory.js](file://build/queues/notification/factory.js#L6-L18)
- [notification.handlers.js](file://build/queues/notification/notification.handlers.js#L10-L39)

## Dependency Analysis
- NotificationService depends on:
  - NotificationRepository for persistence
  - User service for verifying picture and retrieving FCM tokens
  - Rekognition utility for face similarity
  - Message utility for localization
  - Constants for NotificationType
- NotificationRepository depends on:
  - TypeORM DataSource for queries
  - Environment configuration for asset URLs
- Controller depends on:
  - Header utility for language extraction
  - Message utility for localization
- Queue components depend on:
  - BullMQ worker and Redis configuration
  - Firebase Cloud Messaging for push notifications

```mermaid
graph LR
Controller["NotificationController"] --> Service["NotificationService"]
Service --> Repo["NotificationRepository"]
Service --> Utils["MessageUtil / RekognitionUtil"]
Service --> Consts["NotificationType"]
Repo --> Model["Notification Entity"]
Consumer["NotificationConsumer"] --> Factory["NotificationHandlerFactory"]
Factory --> Push["PushNotificationHandler"]
Factory --> List["ListNotificationHandler"]
Push --> Firebase["Firebase Cloud Messaging"]
```

**Diagram sources**
- [controller.js](file://build/modules/notification/controller.js#L4-L6)
- [service.js](file://build/modules/notification/service.js#L4-L10)
- [repo.js](file://build/modules/notification/repo.js#L4-L6)
- [notification.consumer.js](file://build/queues/notification/notification.consumer.js#L4-L6)
- [factory.js](file://build/queues/notification/factory.js#L4-L5)
- [notification.handlers.js](file://build/queues/notification/notification.handlers.js#L7-L8)

**Section sources**
- [controller.js](file://build/modules/notification/controller.js#L4-L6)
- [service.js](file://build/modules/notification/service.js#L4-L10)
- [repo.js](file://build/modules/notification/repo.js#L4-L6)
- [notification.consumer.js](file://build/queues/notification/notification.consumer.js#L4-L6)
- [factory.js](file://build/queues/notification/factory.js#L4-L5)
- [notification.handlers.js](file://build/queues/notification/notification.handlers.js#L7-L8)

## Performance Considerations
- Efficient pagination: COUNT(*) OVER() avoids a second count query while maintaining accurate totals
- Single optimized SQL: Joins reduce round trips and fetches related data in one go
- Asynchronous marking: Unread notifications are marked read asynchronously after initial fetch
- Concurrency control: Queue worker limits concurrent jobs and renew locks periodically
- Deduplication: Profile view notifications are deduplicated within 24 hours to avoid spam

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing verified picture: Validation throws a bad request error if user lacks a verified picture; ensure user profile verification is complete
- No FCM token: Push handler skips sending if recipient has no token; ensure device registration is valid
- Empty results: Confirm filters and page number; remember fixed page size of 10
- Queue failures: Inspect consumer logs for failed job details and retry policies

**Section sources**
- [service.js](file://build/modules/notification/service.js#L108-L112)
- [notification.handlers.js](file://build/queues/notification/notification.handlers.js#L13-L16)
- [notification.consumer.js](file://build/queues/notification/notification.consumer.js#L33-L35)

## Conclusion
The notification service implements a robust, layered architecture with strong separation of concerns. It efficiently retrieves and groups notifications, supports pagination, and enriches sender data with similarity scores. The repository encapsulates complex queries and deduplication logic. The controller and routes provide a clean HTTP interface with localization. The queue pipeline handles asynchronous push and list notifications reliably. Together, these components deliver a scalable and maintainable notification system.