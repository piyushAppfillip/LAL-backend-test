# API Endpoints & Usage

<cite>
**Referenced Files in This Document**
- [controller.ts](../../../src/modules/notification/controller.ts)
- [route.ts](../../../src/modules/notification/route.ts)
- [service.ts](../../../src/modules/notification/service.ts)
- [repo.ts](../../../src/modules/notification/repo.ts)
- [model.ts](../../../src/modules/notification/model.ts)
- [constants.ts](../../../src/constants.ts)
- [auth.middleware.ts](../../../src/middlewares/auth.middleware.ts)
- [header.util.ts](../../../src/utils/header.util.ts)
- [message.util.ts](../../../src/utils/message.util.ts)
- [app.ts](../../../src/app.ts)
- [openapi.yaml](../../../openapi.yaml)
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

This document provides comprehensive API documentation for the notification retrieval endpoint in the LAL platform. It covers the RESTful endpoint, request parameters, response schema, authentication requirements, and the underlying service and repository patterns. It also explains the notification retrieval logic, pagination, grouping by date, and how the system integrates controllers, services, and repositories. Practical examples, error handling, rate limiting, caching strategies, and performance optimization are included to help developers integrate and operate the notification retrieval feature effectively.

## Project Structure

The notification retrieval feature is implemented as a dedicated module with a controller, service, repository, and persistence model. The Express router exposes the endpoint under the notification namespace. Authentication middleware ensures requests are authorized before reaching the controller.

```mermaid
graph TB
Client["Client"] --> Router["Express Router<br/>GET /notification/all"]
Router --> Controller["NotificationController<br/>getNotifications()"]
Controller --> Service["NotificationService<br/>getNotifications()"]
Service --> Repo["NotificationRepository<br/>findNotificationsByUserId()"]
Repo --> Model["Notification Entity"]
Controller --> Utils["MessageUtil<br/>HeaderUtil"]
Service --> Constants["NotificationType"]
Controller --> Middleware["Auth Middleware"]
```

**Diagram sources**

- [route.ts:1-9](../../../src/modules/notification/route.ts#L1-L9)
- [controller.ts:1-33](../../../src/modules/notification/controller.ts#L1-L33)
- [service.ts:1-151](../../../src/modules/notification/service.ts#L1-L151)
- [repo.ts:1-106](../../../src/modules/notification/repo.ts#L1-L106)
- [model.ts:1-46](../../../src/modules/notification/model.ts#L1-L46)
- [constants.ts:18-24](../../../src/constants.ts#L18-L24)
- [auth.middleware.ts:112-183](../../../src/middlewares/auth.middleware.ts#L112-L183)
- [header.util.ts:1-8](../../../src/utils/header.util.ts#L1-L8)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)

**Section sources**

- [route.ts:1-9](../../../src/modules/notification/route.ts#L1-L9)
- [controller.ts:1-33](../../../src/modules/notification/controller.ts#L1-L33)
- [service.ts:1-151](../../../src/modules/notification/service.ts#L1-L151)
- [repo.ts:1-106](../../../src/modules/notification/repo.ts#L1-L106)
- [model.ts:1-46](../../../src/modules/notification/model.ts#L1-L46)
- [constants.ts:18-24](../../../src/constants.ts#L18-L24)
- [auth.middleware.ts:112-183](../../../src/middlewares/auth.middleware.ts#L112-L183)
- [header.util.ts:1-8](../../../src/utils/header.util.ts#L1-L8)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)
- [app.ts:46-70](../../../src/app.ts#L46-L70)

## Core Components

- Endpoint: GET /notification/all
- Purpose: Retrieve paginated notifications for the authenticated user, grouped by date, with match scores and sender photo URLs.
- Authentication: Required (Bearer JWT).
- Localization: Response message is localized based on Accept-Language header.
- Pagination: Fixed page size of 10 notifications per page.
- Filtering: Currently supports page query parameter; no additional filter parameters are parsed by the controller.

Response envelope:

- message: Localized success message.
- result: Object containing:
  - data: Array of items including date separators and notification entries.
  - pagination: Object with page, pageSize, total, totalPages, hasNextPage, hasPrevPage.

**Section sources**

- [route.ts:6](../../../src/modules/notification/route.ts#L6)
- [controller.ts:7-29](../../../src/modules/notification/controller.ts#L7-L29)
- [service.ts:18-108](../../../src/modules/notification/service.ts#L18-L108)
- [repo.ts:20-68](../../../src/modules/notification/repo.ts#L20-L68)

## Architecture Overview

The notification retrieval flow integrates the controller, service, repository, and persistence layer. The service orchestrates user verification, similarity scoring, and notification fetching. The repository executes a SQL query with window functions to compute totals and applies pagination. The controller formats the response and handles errors.

```mermaid
sequenceDiagram
participant C as "Client"
participant R as "Router"
participant Ctrl as "NotificationController"
participant Svc as "NotificationService"
participant Repo as "NotificationRepository"
participant DB as "Database"
C->>R : "GET /notification/all?page=1"
R->>Ctrl : "getNotifications()"
Ctrl->>Svc : "getNotifications(userId, lang, filters)"
Svc->>Repo : "findNotificationsByUserId(userId, filters)"
Repo->>DB : "SQL query with LIMIT/OFFSET and window function"
DB-->>Repo : "notifications + totalCount"
Repo-->>Svc : "{ notifications, total }"
Svc-->>Ctrl : "grouped notifications + pagination"
Ctrl-->>C : "{ message, result }"
```

**Diagram sources**

- [route.ts:6](../../../src/modules/notification/route.ts#L6)
- [controller.ts:7-29](../../../src/modules/notification/controller.ts#L7-L29)
- [service.ts:18-108](../../../src/modules/notification/service.ts#L18-L108)
- [repo.ts:20-68](../../../src/modules/notification/repo.ts#L20-L68)

## Detailed Component Analysis

### Endpoint Definition

- Method: GET
- Path: /notification/all
- Authentication: Required (Bearer JWT)
- Query Parameters:
  - page: integer, default 1
- Response:
  - message: string (localized)
  - result.data: array of items
  - result.pagination: object with page, pageSize, total, totalPages, hasNextPage, hasPrevPage

Practical example:

- Request: GET /notification/all?page=2
- Headers: Authorization: Bearer <JWT>, Accept-Language: en
- Response: JSON envelope with localized message and paginated notifications grouped by date.

**Section sources**

- [route.ts:6](../../../src/modules/notification/route.ts#L6)
- [controller.ts:12-25](../../../src/modules/notification/controller.ts#L12-L25)
- [service.ts:37-107](../../../src/modules/notification/service.ts#L37-L107)
- [repo.ts:20-68](../../../src/modules/notification/repo.ts#L20-L68)

### Controller Responsibilities

- Extracts userId from authenticated request and language code from Accept-Language header.
- Parses page query parameter.
- Calls service to fetch notifications.
- Returns a standardized response envelope with a localized success message.

**Section sources**

- [controller.ts:7-29](../../../src/modules/notification/controller.ts#L7-L29)
- [header.util.ts:4-6](../../../src/utils/header.util.ts#L4-L6)
- [message.util.ts:2-7](../../../src/utils/message.util.ts#L2-L7)

### Service Layer Logic

- Validates that the user has a verified picture; otherwise throws a bad request error.
- Computes similarity scores for potential matches using AWS Rekognition.
- Fetches paginated notifications via repository.
- Groups notifications by date (Today, Yesterday, or formatted date).
- Injects match score and sender photo URL into each notification.
- Builds a flat array with date separator items.
- Calculates pagination metadata (page, pageSize, total, totalPages, hasNextPage, hasPrevPage).

```mermaid
flowchart TD
Start(["getNotifications(userId, lang, filters)"]) --> LoadUser["Load user and verified picture"]
LoadUser --> VerifyPic{"Has verified picture?"}
VerifyPic --> |No| ThrowErr["Throw Bad Request"]
VerifyPic --> |Yes| Similarity["Compute similarity map"]
Similarity --> Fetch["Fetch notifications via repository"]
Fetch --> Group["Group by date (Today/Yesterday/formatted)"]
Group --> Inject["Inject match score and sender photo URL"]
Inject --> Flatten["Flatten with date separators"]
Flatten --> Paginate["Compute pagination metadata"]
Paginate --> Return(["Return result"])
ThrowErr --> End(["End"])
Return --> End
```

**Diagram sources**

- [service.ts:18-108](../../../src/modules/notification/service.ts#L18-L108)

**Section sources**

- [service.ts:18-108](../../../src/modules/notification/service.ts#L18-L108)

### Repository Pattern and Data Access

- Uses TypeORM DataSource to execute a raw SQL query that:
  - Joins notifications with users (sender and recipient).
  - Left joins to fetch primary sender photo and match score.
  - Orders by creation time descending.
  - Applies LIMIT and OFFSET for pagination.
  - Uses a window function to compute total count.
- Marks all unread notifications as read asynchronously upon detection.
- Provides auxiliary methods for saving notifications and updating timestamps.

```mermaid
classDiagram
class NotificationRepository {
-repository
+save(data)
+findNotificationsByUserId(userId, filters)
+markAllAsRead(userId)
+findBy(options)
+updateCreatedAt(id)
}
class Notification {
+id
+recipient
+sender
+title
+description
+type
+isRead
+createdAt
+readAt
}
NotificationRepository --> Notification : "persists"
```

**Diagram sources**

- [repo.ts:7-106](../../../src/modules/notification/repo.ts#L7-L106)
- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)

**Section sources**

- [repo.ts:20-81](../../../src/modules/notification/repo.ts#L20-L81)
- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)

### Data Model

- Entity: notifications
- Columns: id, recipient_id (FK), sender_id (FK), title, description, type (enum), is_read, created_at, read_at.
- Relationships: Many-to-one to User for recipient and optional sender.

**Section sources**

- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)

### Notification Types

- Enum values include: profile_view, like, match, message, subscription.

**Section sources**

- [constants.ts:18-24](../../../src/constants.ts#L18-L24)

### Authentication and Authorization

- Authentication middleware verifies Bearer JWT and attaches user info to the request.
- Authorization middleware ensures the user role is permitted for protected routes.
- The notification endpoint is mounted under /notification and inherits global auth middleware.

**Section sources**

- [auth.middleware.ts:112-183](../../../src/middlewares/auth.middleware.ts#L112-L183)
- [app.ts:46-70](../../../src/app.ts#L46-L70)

### Pagination and Filtering

- Pagination:
  - Page size is fixed at 10.
  - Offset computed as (page - 1) \* pageSize.
  - Total count derived from window function in SQL.
- Filtering:
  - Currently only page query parameter is supported by the controller.
  - No additional filters (e.g., read/unread, type) are parsed by the controller.

**Section sources**

- [service.ts:37-39](../../../src/modules/notification/service.ts#L37-L39)
- [repo.ts:20-23](../../../src/modules/notification/repo.ts#L20-L23)
- [controller.ts:12-16](../../../src/modules/notification/controller.ts#L12-L16)

### Response Schema Details

- Top-level keys:
  - message: string (localized)
  - result:
    - data: array of items
      - Each item is either:
        - A separator item with id, title, kind: "separator"
        - A notification item with:
          - id, type, title, description, isRead, createdAt
          - recipient: { id, fullName }
          - sender: { id, fullName, photoUrl, matchScore }
    - pagination: { page, pageSize, total, totalPages, hasNextPage, hasPrevPage }

**Section sources**

- [service.ts:70-107](../../../src/modules/notification/service.ts#L70-L107)

### Practical Examples

- Retrieve first page of notifications:
  - Request: GET /notification/all?page=1
  - Headers: Authorization: Bearer <JWT>, Accept-Language: en
  - Response: { message, result: { data [...], pagination } }

- Retrieve second page:
  - Request: GET /notification/all?page=2
  - Response: Same envelope with adjusted pagination and data.

- Error response (invalid/expired token):
  - Status: 401
  - Body: { message: localized error }

- Error response (missing token):
  - Status: 401
  - Body: { message: localized error }

**Section sources**

- [auth.middleware.ts:120-182](../../../src/middlewares/auth.middleware.ts#L120-L182)
- [controller.ts:26-28](../../../src/modules/notification/controller.ts#L26-L28)

### Error Handling

- Authentication failures return 401 with a localized message.
- Account suspension or invalid roles return 403 with a localized message.
- Validation failures (e.g., missing verified picture) return 400 with a localized message.
- Global error handler is registered at the application level.

**Section sources**

- [auth.middleware.ts:120-182](../../../src/middlewares/auth.middleware.ts#L120-L182)
- [service.ts:141-147](../../../src/modules/notification/service.ts#L141-L147)
- [app.ts:72-73](../../../src/app.ts#L72-L73)

## Dependency Analysis

The notification module follows a layered architecture:

- Controller depends on service.
- Service depends on repository and constants.
- Repository depends on TypeORM DataSource and environment configuration.
- Controller and service depend on utility helpers for localization and headers.
- Authentication middleware is applied globally before the notification routes.

```mermaid
graph LR
Controller["NotificationController"] --> Service["NotificationService"]
Service --> Repo["NotificationRepository"]
Service --> Constants["NotificationType"]
Controller --> Utils["HeaderUtil / MessageUtil"]
Repo --> Model["Notification Entity"]
Controller --> Middleware["Auth Middleware"]
```

**Diagram sources**

- [controller.ts:1-33](../../../src/modules/notification/controller.ts#L1-L33)
- [service.ts:1-151](../../../src/modules/notification/service.ts#L1-L151)
- [repo.ts:1-106](../../../src/modules/notification/repo.ts#L1-L106)
- [model.ts:1-46](../../../src/modules/notification/model.ts#L1-L46)
- [constants.ts:18-24](../../../src/constants.ts#L18-L24)
- [auth.middleware.ts:112-183](../../../src/middlewares/auth.middleware.ts#L112-L183)
- [header.util.ts:1-8](../../../src/utils/header.util.ts#L1-L8)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)

**Section sources**

- [controller.ts:1-33](../../../src/modules/notification/controller.ts#L1-L33)
- [service.ts:1-151](../../../src/modules/notification/service.ts#L1-L151)
- [repo.ts:1-106](../../../src/modules/notification/repo.ts#L1-L106)
- [model.ts:1-46](../../../src/modules/notification/model.ts#L1-L46)
- [constants.ts:18-24](../../../src/constants.ts#L18-L24)
- [auth.middleware.ts:112-183](../../../src/middlewares/auth.middleware.ts#L112-L183)
- [header.util.ts:1-8](../../../src/utils/header.util.ts#L1-L8)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)

## Performance Considerations

- Pagination: Fixed page size of 10 reduces payload size and database load.
- Asynchronous read marking: Unread notifications are marked read after initial fetch to avoid blocking the response.
- SQL window function: Efficiently computes total count alongside paginated results.
- Sender photo URL construction: Uses CloudFront base URL from environment configuration.
- Match score injection: Leverages precomputed similarity map to avoid repeated external calls.

Recommendations:

- Add database indexes on notifications(recipient_id, created_at) and reactions(reaction_giver_id, reaction_receiver_id) to optimize joins and lookups.
- Consider caching frequently accessed user photos and match scores at the application layer to reduce downstream queries.
- Monitor slow queries and consider query plan analysis for large datasets.

**Section sources**

- [service.ts:37-39](../../../src/modules/notification/service.ts#L37-L39)
- [repo.ts:57-63](../../../src/modules/notification/repo.ts#L57-L63)
- [repo.ts:40-43](../../../src/modules/notification/repo.ts#L40-L43)

## Troubleshooting Guide

Common issues and resolutions:

- 401 Unauthorized:
  - Cause: Missing or invalid Bearer token.
  - Resolution: Ensure Authorization header is present and contains a valid JWT.
- 403 Forbidden:
  - Cause: Account suspended or insufficient permissions.
  - Resolution: Verify account status and role.
- 400 Bad Request:
  - Cause: User lacks verified picture.
  - Resolution: Require users to upload and verify a picture before retrieving notifications.
- Empty result set:
  - Cause: No notifications for the user or pagination beyond total pages.
  - Resolution: Adjust page parameter or verify notification generation pipeline.

**Section sources**

- [auth.middleware.ts:120-182](../../../src/middlewares/auth.middleware.ts#L120-L182)
- [service.ts:141-147](../../../src/modules/notification/service.ts#L141-L147)
- [repo.ts:57-63](../../../src/modules/notification/repo.ts#L57-L63)

## Conclusion

The notification retrieval endpoint provides a robust, paginated, and localized API for fetching user notifications. It integrates authentication, service orchestration, and efficient repository queries with SQL window functions. The current implementation focuses on simplicity and performance with a fixed page size and straightforward grouping by date. Extending filtering capabilities and adding caching layers can further improve scalability and user experience.

## Appendices

### API Definition

- Method: GET
- Path: /notification/all
- Query Parameters:
  - page: integer, default 1
- Response Envelope:
  - message: string (localized)
  - result:
    - data: array of items (date separators and notifications)
    - pagination: { page, pageSize, total, totalPages, hasNextPage, hasPrevPage }

**Section sources**

- [route.ts:6](../../../src/modules/notification/route.ts#L6)
- [controller.ts:12-25](../../../src/modules/notification/controller.ts#L12-L25)
- [service.ts:70-107](../../../src/modules/notification/service.ts#L70-L107)

### OpenAPI Coverage

- The current OpenAPI specification does not include the notification endpoint. To document it, add a path entry for GET /notification/all with appropriate parameters and response schema.

**Section sources**

- [openapi.yaml:1-747](../../../openapi.yaml#L1-L747)
