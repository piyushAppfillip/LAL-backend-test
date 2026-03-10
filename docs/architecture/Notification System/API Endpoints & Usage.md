# API Endpoints & Usage

<cite>
**Referenced Files in This Document**
- [route.ts](file://src/modules/notification/route.ts)
- [controller.ts](file://src/modules/notification/controller.ts)
- [service.ts](file://src/modules/notification/service.ts)
- [repo.ts](file://src/modules/notification/repo.ts)
- [model.ts](file://src/modules/notification/model.ts)
- [constants.ts](file://src/constants.ts)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts)
- [header.util.ts](file://src/utils/header.util.ts)
- [message.util.ts](file://src/utils/message.util.ts)
- [app.ts](file://src/app.ts)
- [server.ts](file://src/server.ts)
- [openapi.yaml](file://openapi.yaml)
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
This document describes the Notification API endpoints and usage patterns. It covers the REST endpoint for retrieving notifications, pagination parameters, query filters, controller methods, request/response schemas, authentication requirements, error handling, internationalization support, and integration examples for client applications.

## Project Structure
The Notification module is organized into route, controller, service, repository, and model layers. It integrates with the global authentication middleware and is mounted under the /notification base path.

```mermaid
graph TB
subgraph "Server"
S["Express App<br/>src/app.ts"]
H["Auth Middleware<br/>src/middlewares/auth.middleware.ts"]
R["Notification Route<br/>src/modules/notification/route.ts"]
end
subgraph "Notification Module"
C["Controller<br/>src/modules/notification/controller.ts"]
SV["Service<br/>src/modules/notification/service.ts"]
REPO["Repository<br/>src/modules/notification/repo.ts"]
M["Model<br/>src/modules/notification/model.ts"]
CT["Constants<br/>src/constants.ts"]
end
S --> H
S --> R
R --> C
C --> SV
SV --> REPO
SV --> CT
REPO --> M
```

**Diagram sources**
- [app.ts](file://src/app.ts#L46-L62)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)
- [route.ts](file://src/modules/notification/route.ts#L1-L9)
- [controller.ts](file://src/modules/notification/controller.ts#L1-L33)
- [service.ts](file://src/modules/notification/service.ts#L1-L151)
- [repo.ts](file://src/modules/notification/repo.ts#L1-L106)
- [model.ts](file://src/modules/notification/model.ts#L1-L46)
- [constants.ts](file://src/constants.ts#L16-L22)

**Section sources**
- [app.ts](file://src/app.ts#L46-L62)
- [route.ts](file://src/modules/notification/route.ts#L1-L9)

## Core Components
- Endpoint: GET /notification/all
- Purpose: Retrieve paginated notifications for the authenticated user, grouped by date, with automatic marking of unread notifications as read.
- Pagination: Page number via query parameter page (default 1).
- Filters: Currently supports page; no additional filters are applied in the controller or service.
- Authentication: Requires a valid Bearer JWT token; enforced by global auth middleware.
- Internationalization: Response messages are localized based on Accept-Language header.

Response format summary:
- message: Localized success message
- result.data: Array containing date-separator items and notification items
- result.pagination: Page metadata (page, pageSize, total, totalPages, hasNextPage, hasPrevPage)

**Section sources**
- [route.ts](file://src/modules/notification/route.ts#L6-L6)
- [controller.ts](file://src/modules/notification/controller.ts#L7-L29)
- [service.ts](file://src/modules/notification/service.ts#L18-L108)
- [repo.ts](file://src/modules/notification/repo.ts#L20-L68)
- [constants.ts](file://src/constants.ts#L16-L22)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)
- [header.util.ts](file://src/utils/header.util.ts#L4-L6)
- [message.util.ts](file://src/utils/message.util.ts#L2-L7)

## Architecture Overview
The Notification API follows a layered architecture:
- Route: Defines the GET /notification/all endpoint.
- Controller: Extracts user identity and language, builds filters, delegates to service, and returns a localized response.
- Service: Validates prerequisites, computes match scores, queries notifications, groups by date, and constructs the response payload.
- Repository: Executes database queries with pagination, joins, and optional read marking.
- Model: TypeORM entity representing notifications.
- Constants: Enumerates notification types used by the system.

```mermaid
sequenceDiagram
participant Client as "Client"
participant App as "Express App<br/>src/app.ts"
participant MW as "Auth Middleware<br/>src/middlewares/auth.middleware.ts"
participant Router as "Notification Route<br/>src/modules/notification/route.ts"
participant Ctrl as "Controller<br/>src/modules/notification/controller.ts"
participant Svc as "Service<br/>src/modules/notification/service.ts"
participant Repo as "Repository<br/>src/modules/notification/repo.ts"
Client->>App : "GET /notification/all<br/>Authorization : Bearer <token>"
App->>MW : "Authenticate and authorize"
MW-->>App : "Attach user info"
App->>Router : "Dispatch to getNotifications"
Router->>Ctrl : "Call getNotifications(req,res)"
Ctrl->>Svc : "getNotifications(userId, languageCode, filters)"
Svc->>Repo : "findNotificationsByUserId(userId, filters)"
Repo-->>Svc : "{notifications, total}"
Svc-->>Ctrl : "Grouped notifications + pagination"
Ctrl-->>Client : "{message, result}"
```

**Diagram sources**
- [app.ts](file://src/app.ts#L42-L44)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)
- [route.ts](file://src/modules/notification/route.ts#L6-L6)
- [controller.ts](file://src/modules/notification/controller.ts#L7-L29)
- [service.ts](file://src/modules/notification/service.ts#L18-L108)
- [repo.ts](file://src/modules/notification/repo.ts#L20-L68)

## Detailed Component Analysis

### Endpoint Definition
- Path: /notification/all
- Method: GET
- Authentication: Required (Bearer JWT)
- Authorization: User role required
- Query Parameters:
  - page: integer, default 1

Response shape:
- message: string (localized)
- result:
  - data: array
    - separator item: { id, title, kind: "separator" }
    - notification item: { id, type, title, description, isRead, createdAt, recipient{id, fullName}, sender{id, fullName, photoUrl, matchScore} }
  - pagination: { page, pageSize, total, totalPages, hasNextPage, hasPrevPage }

Notes:
- The endpoint currently does not expose additional filters (e.g., type, read status) in the request; any filtering would require extending the controller and service.

**Section sources**
- [route.ts](file://src/modules/notification/route.ts#L6-L6)
- [controller.ts](file://src/modules/notification/controller.ts#L12-L17)
- [service.ts](file://src/modules/notification/service.ts#L97-L107)
- [constants.ts](file://src/constants.ts#L16-L22)

### Controller Behavior
Responsibilities:
- Extract userId from authenticated request context.
- Determine language code from Accept-Language header.
- Parse page query parameter (default 1).
- Call service to fetch and transform notifications.
- Return a JSON response with a localized success message and the transformed result.

Error handling:
- Exceptions thrown by the service propagate to the global error handler.

**Section sources**
- [controller.ts](file://src/modules/notification/controller.ts#L7-L29)
- [header.util.ts](file://src/utils/header.util.ts#L4-L6)
- [message.util.ts](file://src/utils/message.util.ts#L2-L7)

### Service Logic
Key steps:
- Validate that the user has a verified picture; otherwise, throws a bad request error.
- Compute similarity map for potential matches using face recognition.
- Fetch paginated notifications for the user with joins to recipient, sender, primary photo, and match score.
- Group notifications by date into Today, Yesterday, or formatted date keys.
- Prepend a separator item per group.
- Build pagination metadata with fixed page size of 10.
- Automatically mark any unread notifications as read (asynchronously).

Match score:
- Sender items include a matchScore field derived from either a precomputed value or the similarity map.

**Section sources**
- [service.ts](file://src/modules/notification/service.ts#L18-L108)
- [repo.ts](file://src/modules/notification/repo.ts#L20-L68)
- [constants.ts](file://src/constants.ts#L16-L22)

### Repository Implementation
- Uses a raw SQL query to fetch notifications with:
  - Window function to compute totalCount.
  - Joins for recipient, sender, primary photo, and match score.
  - Limit/offset for pagination.
- Marks all unread notifications as read if any unread exists (asynchronous).
- Provides auxiliary methods for finding and updating notifications.

**Section sources**
- [repo.ts](file://src/modules/notification/repo.ts#L20-L81)

### Data Model
- Entity: notifications
- Columns include identifiers, foreign keys to users, title, description, type (enum), read flags, timestamps.
- Relationships: ManyToOne to User for recipient and optional sender.

**Section sources**
- [model.ts](file://src/modules/notification/model.ts#L12-L45)

### Authentication and Authorization
- Global middleware enforces Bearer token presence and validates JWT signature.
- Authorizer ensures the user has the appropriate role for protected routes.
- Errors are localized using the Accept-Language header.

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L132-L172)
- [header.util.ts](file://src/utils/header.util.ts#L4-L6)

### Internationalization Support
- Language detection: Accept-Language header defaults to "en".
- Message localization: Centralized util selects message by language code.
- Supported languages in success messages: English, French, Spanish, Arabic.

**Section sources**
- [header.util.ts](file://src/utils/header.util.ts#L4-L6)
- [message.util.ts](file://src/utils/message.util.ts#L2-L7)
- [message.ts](file://src/modules/notification/message.ts#L1-L9)

### Request and Response Schemas
- Request
  - Headers: Authorization: Bearer <token>, Accept-Language (optional)
  - Query: page (integer, default 1)
- Response
  - message: string
  - result.data: array of mixed items (separators and notifications)
  - result.pagination: pagination metadata

Note: The OpenAPI specification does not define a dedicated path for /notification/all. Clients should align with the documented endpoint and response shape.

**Section sources**
- [controller.ts](file://src/modules/notification/controller.ts#L9-L25)
- [service.ts](file://src/modules/notification/service.ts#L97-L107)
- [openapi.yaml](file://openapi.yaml#L1-L12)

## Dependency Analysis
```mermaid
graph LR
RT["route.ts"] --> CTRL["controller.ts"]
CTRL --> SVC["service.ts"]
SVC --> REPO["repo.ts"]
SVC --> CT["constants.ts"]
REPO --> MDL["model.ts"]
CTRL --> HDR["header.util.ts"]
CTRL --> MSG["message.util.ts"]
APP["app.ts"] --> RT
APP --> AUTH["auth.middleware.ts"]
```

**Diagram sources**
- [route.ts](file://src/modules/notification/route.ts#L1-L9)
- [controller.ts](file://src/modules/notification/controller.ts#L1-L33)
- [service.ts](file://src/modules/notification/service.ts#L1-L151)
- [repo.ts](file://src/modules/notification/repo.ts#L1-L106)
- [model.ts](file://src/modules/notification/model.ts#L1-L46)
- [constants.ts](file://src/constants.ts#L16-L22)
- [header.util.ts](file://src/utils/header.util.ts#L1-L8)
- [message.util.ts](file://src/utils/message.util.ts#L1-L9)
- [app.ts](file://src/app.ts#L46-L62)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)

**Section sources**
- [app.ts](file://src/app.ts#L46-L62)
- [route.ts](file://src/modules/notification/route.ts#L1-L9)
- [controller.ts](file://src/modules/notification/controller.ts#L1-L33)
- [service.ts](file://src/modules/notification/service.ts#L1-L151)
- [repo.ts](file://src/modules/notification/repo.ts#L1-L106)
- [model.ts](file://src/modules/notification/model.ts#L1-L46)
- [constants.ts](file://src/constants.ts#L16-L22)
- [header.util.ts](file://src/utils/header.util.ts#L1-L8)
- [message.util.ts](file://src/utils/message.util.ts#L1-L9)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)

## Performance Considerations
- Fixed page size of 10 items reduces payload size and simplifies pagination.
- Automatic read marking occurs asynchronously when unread notifications are detected, minimizing latency for the initial response.
- SQL query uses window function for totalCount and joins; ensure proper indexing on recipient_id, created_at, and related foreign keys.
- Match score computation relies on external face recognition; consider caching similarity results to reduce repeated computations.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Unauthorized
  - Cause: Missing or invalid Bearer token.
  - Resolution: Ensure Authorization header is present and contains a valid JWT; verify server-side JWT secret configuration.
- Invalid or expired token
  - Cause: Token verification fails.
  - Resolution: Re-authenticate the user to obtain a new token.
- User not found or unverified picture
  - Cause: Validation requires a verified picture.
  - Resolution: Ensure the user has a verified picture before requesting notifications.
- Unexpected empty result
  - Cause: No notifications for the user or pagination beyond available data.
  - Resolution: Adjust page parameter or verify notification records exist.
- Language mismatch
  - Cause: Accept-Language header not set or unsupported.
  - Resolution: Set Accept-Language to one of the supported codes (e.g., en, fr, es, ar).

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)
- [service.ts](file://src/modules/notification/service.ts#L141-L147)
- [header.util.ts](file://src/utils/header.util.ts#L4-L6)

## Conclusion
The Notification API provides a straightforward, paginated endpoint for retrieving user notifications with automatic read marking and date-based grouping. It leverages global authentication and internationalization utilities to deliver a secure and localized experience. Clients should include a valid Bearer token and optionally specify Accept-Language for localized messages.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Usage Examples
- Retrieve notifications (first page):
  - curl -H "Authorization: Bearer <token>" -H "Accept-Language: en" https://host/api/notification/all?page=1
- Retrieve notifications (second page):
  - curl -H "Authorization: Bearer <token>" -H "Accept-Language: fr" https://host/api/notification/all?page=2

Response highlights:
- message: Localized success message
- result.data: Items alternating between separators and notifications
- result.pagination: Includes hasNextPage/hasPrevPage booleans for client-side pagination controls

**Section sources**
- [controller.ts](file://src/modules/notification/controller.ts#L19-L25)
- [service.ts](file://src/modules/notification/service.ts#L97-L107)

### Integration Patterns
- Client-side pagination:
  - Use result.pagination.hasNextPage and result.pagination.hasPrevPage to enable/disable navigation.
  - Increment/decrement page and refetch when navigating.
- Read state:
  - Treat items with isRead true as already viewed; rely on backend marking behavior.
- Match score:
  - Use sender.matchScore for relevance hints; display fallback value when unavailable.

**Section sources**
- [service.ts](file://src/modules/notification/service.ts#L80-L87)
- [repo.ts](file://src/modules/notification/repo.ts#L60-L63)