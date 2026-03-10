# User Management

<cite>
**Referenced Files in This Document**
- [admin/route.ts](file://src/modules/admin/route.ts)
- [admin/controller.ts](file://src/modules/admin/controller.ts)
- [admin/service.ts](file://src/modules/admin/service.ts)
- [admin/dto.ts](file://src/modules/admin/dto.ts)
- [user/service.ts](file://src/modules/user/service.ts)
- [user/repo.ts](file://src/modules/user/repo.ts)
- [user/model.ts](file://src/modules/user/model.ts)
- [user/controller.ts](file://src/modules/user/controller.ts)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts)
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
This document provides comprehensive user management documentation for administrative operations. It covers the user listing system with pagination, verification and suspension status filtering, admin service methods for retrieving user data, query parameter handling, and result formatting. It also documents user search functionality, administrative actions, API specifications for user management endpoints, access control requirements, and administrative audit trails. The goal is to enable administrators to efficiently manage users, verify identities, and maintain platform integrity.

## Project Structure
The user management functionality spans the Admin module (routes, controller, service) and the User module (service, repository, model, controller). Access control is enforced via middleware that validates JWT tokens and role-based permissions.

```mermaid
graph TB
subgraph "Admin Module"
AR["admin/route.ts"]
AC["admin/controller.ts"]
AS["admin/service.ts"]
AD["admin/dto.ts"]
end
subgraph "User Module"
UC["user/controller.ts"]
US["user/service.ts"]
UR["user/repo.ts"]
UM["user/model.ts"]
end
AMW["auth.middleware.ts"]
AR --> AC
AC --> AS
AS --> US
US --> UR
UR --> UM
AC -. "JWT + Role Validation" .-> AMW
UC -. "JWT + Role Validation" .-> AMW
```

**Diagram sources**
- [admin/route.ts](file://src/modules/admin/route.ts#L1-L23)
- [admin/controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [admin/service.ts](file://src/modules/admin/service.ts#L1-L53)
- [user/controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [user/service.ts](file://src/modules/user/service.ts#L1-L561)
- [user/repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [user/model.ts](file://src/modules/user/model.ts#L1-L86)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)

**Section sources**
- [admin/route.ts](file://src/modules/admin/route.ts#L1-L23)
- [admin/controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [admin/service.ts](file://src/modules/admin/service.ts#L1-L53)
- [user/controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [user/service.ts](file://src/modules/user/service.ts#L1-L561)
- [user/repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [user/model.ts](file://src/modules/user/model.ts#L1-L86)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)

## Core Components
- Admin routes expose endpoints for dashboard statistics, user listing, announcements, and prompts.
- Admin controller handles request parsing, parameter coercion, and response formatting.
- Admin service orchestrates cross-module operations (e.g., delegating user listing to the User service).
- User service encapsulates business logic for user queries, verification, and data formatting.
- User repository executes SQL queries against the database with pagination and filtering.
- Authentication middleware enforces JWT validation and role-based access control.

Key responsibilities:
- Admin routes: Define endpoint contracts and bind handlers.
- Admin controller: Parse query parameters, coerce types, and return standardized JSON responses.
- Admin service: Compose domain operations and coordinate with other services.
- User service: Implement user listing, verification, and formatting logic.
- User repository: Implement paginated queries with optional filters.
- Auth middleware: Enforce admin-only access for admin routes.

**Section sources**
- [admin/route.ts](file://src/modules/admin/route.ts#L1-L23)
- [admin/controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [admin/service.ts](file://src/modules/admin/service.ts#L1-L53)
- [user/service.ts](file://src/modules/user/service.ts#L40-L75)
- [user/repo.ts](file://src/modules/user/repo.ts#L14-L47)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L172)

## Architecture Overview
The Admin module delegates user listing to the User service, which queries the User repository. Responses are formatted with pagination metadata. Access control ensures only admins can access admin endpoints.

```mermaid
sequenceDiagram
participant Client as "Admin Client"
participant Route as "admin/route.ts"
participant Ctrl as "admin/controller.ts"
participant Svc as "admin/service.ts"
participant USvc as "user/service.ts"
participant Repo as "user/repo.ts"
Client->>Route : GET /admin/user/all?page&isVerified&isSuspended
Route->>Ctrl : getUsers()
Ctrl->>Ctrl : parse and coerce query params
Ctrl->>Svc : getUsers(filters)
Svc->>USvc : getUsers(filters)
USvc->>Repo : findUsers(filters)
Repo-->>USvc : paginated rows + total_count
USvc->>USvc : compute pagination metadata
USvc-->>Svc : {data, pagination}
Svc-->>Ctrl : result
Ctrl-->>Client : 200 JSON with message and result
```

**Diagram sources**
- [admin/route.ts](file://src/modules/admin/route.ts#L11-L12)
- [admin/controller.ts](file://src/modules/admin/controller.ts#L21-L40)
- [admin/service.ts](file://src/modules/admin/service.ts#L12-L14)
- [user/service.ts](file://src/modules/user/service.ts#L45-L71)
- [user/repo.ts](file://src/modules/user/repo.ts#L14-L47)

**Section sources**
- [admin/route.ts](file://src/modules/admin/route.ts#L1-L23)
- [admin/controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [admin/service.ts](file://src/modules/admin/service.ts#L1-L53)
- [user/service.ts](file://src/modules/user/service.ts#L1-L561)
- [user/repo.ts](file://src/modules/user/repo.ts#L1-L866)

## Detailed Component Analysis

### Admin Routes
- GET /admin/dashboard/stats: Retrieves dashboard statistics by month or year.
- GET /admin/user/all: Lists users with pagination and optional verification/suspension filters.
- POST /admin/announcement: Creates a new announcement (validated by DTO).
- GET /admin/announcement/all: Lists announcements by page.
- GET /admin/prompt/all: Lists prompts by language and page with optional search.
- POST /admin/prompt: Creates a new prompt (validated by DTO).

Access control:
- Admin routes are protected by middleware that checks JWT and role.

**Section sources**
- [admin/route.ts](file://src/modules/admin/route.ts#L8-L21)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L172)

### Admin Controller
- getUsers:
  - Parses query parameters page, isVerified, isSuspended.
  - Coerces page to number and booleans from string "true".
  - Calls admin service and returns standardized JSON response.

- getPrompts:
  - Reads language code from headers.
  - Parses page and optional search query.
  - Delegates to admin service.

- savePrompt and addAnnouncement:
  - Validate DTOs and delegate to admin service.

- getDashboardStats and getAnnouncements:
  - Parse filter/page and delegate to admin service.

**Section sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L21-L103)
- [admin/dto.ts](file://src/modules/admin/dto.ts#L1-L24)

### Admin Service
- getUsers:
  - Delegates to user service with provided filters.

- getPrompts:
  - Delegates to prompt service with language code and filters.

- savePrompt:
  - Normalizes prompt question across languages and saves via prompt service.

- addAnnouncement:
  - Queues announcement job and persists announcement record.

- getDashboardStats:
  - Delegates to user service.

**Section sources**
- [admin/service.ts](file://src/modules/admin/service.ts#L7-L50)

### User Service (User Listing)
- getUsers:
  - Calls repository with filters: page, isVerified, isSuspended.
  - Computes total pages from total_count and builds pagination metadata.
  - Formats data to include userId, email, gender, occupation, age.

- getDashboardStats:
  - Returns aggregated statistics for dashboard.

- Verification and identity operations:
  - verifyUser: Validates uploaded image, compares faces, marks user as verified and onboarded, invalidates caches.

- Data formatting helpers:
  - formatUserWithPicture, formatProfileResponse, formatSimilarUsersResponse, formatUserHistoryResponse.

**Section sources**
- [user/service.ts](file://src/modules/user/service.ts#L45-L71)
- [user/service.ts](file://src/modules/user/service.ts#L210-L256)
- [user/service.ts](file://src/modules/user/service.ts#L373-L489)

### User Repository (SQL Implementation)
- findUsers:
  - Paginates with fixed page size of 10.
  - Filters by role (non-admin), isVerified, isSuspended.
  - Uses window function COUNT(*) OVER() to compute total records.

- findDashboardStats:
  - Aggregates statistics by country, occupation, age/gender groups.

- Other user queries:
  - findActiveUserById, findUserAndProfilePictureById, findUserAndVerifiedPictureById, findActiveUsersById, findUserHistory, update operations.

**Section sources**
- [user/repo.ts](file://src/modules/user/repo.ts#L14-L47)
- [user/repo.ts](file://src/modules/user/repo.ts#L49-L195)
- [user/repo.ts](file://src/modules/user/repo.ts#L197-L324)
- [user/repo.ts](file://src/modules/user/repo.ts#L326-L339)
- [user/repo.ts](file://src/modules/user/repo.ts#L511-L524)
- [user/repo.ts](file://src/modules/user/repo.ts#L644-L810)
- [user/repo.ts](file://src/modules/user/repo.ts#L850-L858)

### User Model
- Defines user entity columns including identifiers, authentication, profile flags (onboarded, verified, suspended), and timestamps.
- Joined to Role and many-to-many relations for Interests and Languages.

**Section sources**
- [user/model.ts](file://src/modules/user/model.ts#L19-L86)

### API Specifications

#### Authentication and Authorization
- Security scheme: bearerAuth (JWT).
- Admin routes require role=admin; user routes require role=user.
- Middleware validates token presence, expiry, and role.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L493-L497)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L172)

#### Admin Endpoints

- GET /admin/dashboard/stats
  - Query parameters: filter (monthly | annually)
  - Response: message, result (stats object)
  - Access: admin-only

- GET /admin/user/all
  - Query parameters: page (number, default 1), isVerified (boolean string), isSuspended (boolean string)
  - Response: message, result (data[], pagination)
  - Access: admin-only

- POST /admin/announcement
  - Request body: AnnouncementDto (title, description)
  - Response: message, result (announcement)
  - Access: admin-only

- GET /admin/announcement/all
  - Query parameters: page (number, default 1)
  - Response: message, result (list)
  - Access: admin-only

- GET /admin/prompt/all
  - Query parameters: page (number, default 1), search (optional)
  - Response: message, result (list)
  - Access: admin-only

- POST /admin/prompt
  - Request body: PromptDto (question)
  - Response: message, result (prompt)
  - Access: admin-only

Notes:
- The OpenAPI spec currently documents /admin/prompt POST with PromptDto; the controller expects a question field. Ensure payload alignment.

**Section sources**
- [admin/route.ts](file://src/modules/admin/route.ts#L8-L21)
- [admin/controller.ts](file://src/modules/admin/controller.ts#L6-L103)
- [admin/dto.ts](file://src/modules/admin/dto.ts#L11-L23)
- [openapi.yaml](file://openapi.yaml#L473-L491)

#### User Endpoints (Relevant to Admin Workflows)
- GET /user/details/{id}
  - Path parameter: id (string)
  - Response: message, result (user details)
  - Access: user-only

- POST /user/verify
  - Request: multipart/form-data with file
  - Response: message, result (similarity score)
  - Access: user-only

- GET /user/history
  - Query parameters: page, name, category
  - Response: message, result (history + counts + pagination)
  - Access: user-only

**Section sources**
- [user/controller.ts](file://src/modules/user/controller.ts#L28-L50)
- [user/controller.ts](file://src/modules/user/controller.ts#L151-L176)
- [user/controller.ts](file://src/modules/user/controller.ts#L84-L105)

### Query Parameter Handling and Result Formatting
- Admin controller coerces:
  - page: string to number
  - isVerified, isSuspended: "true" to boolean
- User service computes:
  - total pages from total_count
  - pagination metadata: page, pageSize=10, total, totalPages, hasNextPage, hasPrevPage
- Data shaping:
  - User listing returns minimal fields (userId, email, gender, occupation, age)
  - History listing returns counts and paginated data

**Section sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L21-L40)
- [user/service.ts](file://src/modules/user/service.ts#L45-L71)
- [user/service.ts](file://src/modules/user/service.ts#L440-L489)

### User Search Functionality
- The user history endpoint supports:
  - name: partial match filter
  - category: all | matches | liked | like_me
  - Pagination: page, pageSize=10
- The admin prompt listing supports:
  - search: free-text filter
  - Pagination: page, pageSize=10

**Section sources**
- [user/controller.ts](file://src/modules/user/controller.ts#L84-L105)
- [admin/controller.ts](file://src/modules/admin/controller.ts#L83-L103)
- [user/repo.ts](file://src/modules/user/repo.ts#L644-L810)

### Administrative Actions
- User verification:
  - Uploads verification image, detects face, compares with profile, updates verification flags, invalidates caches.
- Announcement creation:
  - Queues announcement job and persists announcement.
- Prompt management:
  - Saves prompts with localized questions.

Bulk operations:
- No explicit bulk user operations are exposed in the current routes. Administrators can list users and apply filters to narrow down target sets.

**Section sources**
- [user/service.ts](file://src/modules/user/service.ts#L210-L256)
- [admin/service.ts](file://src/modules/admin/service.ts#L35-L49)
- [admin/service.ts](file://src/modules/admin/service.ts#L16-L23)

### Administrative Audit Trails
- The repository includes a logs directory with audit logs. While not directly tied to user management code, administrators can review logs for audit trails.
- Recommendation: Integrate structured audit events for sensitive admin actions (e.g., verification approvals, suspensions).

[No sources needed since this section provides general guidance]

## Dependency Analysis
The Admin module depends on the User module for listing users. The User module depends on the repository for SQL queries and the model for entity definitions. Authentication middleware enforces access control across both modules.

```mermaid
graph LR
AR["admin/route.ts"] --> AC["admin/controller.ts"]
AC --> AS["admin/service.ts"]
AS --> US["user/service.ts"]
US --> UR["user/repo.ts"]
UR --> UM["user/model.ts"]
AC -. "auth.middleware.ts" .- AMW["auth.middleware.ts"]
UC["user/controller.ts"] -. "auth.middleware.ts" .- AMW
```

**Diagram sources**
- [admin/route.ts](file://src/modules/admin/route.ts#L1-L23)
- [admin/controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [admin/service.ts](file://src/modules/admin/service.ts#L1-L53)
- [user/service.ts](file://src/modules/user/service.ts#L1-L561)
- [user/repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [user/model.ts](file://src/modules/user/model.ts#L1-L86)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)

**Section sources**
- [admin/route.ts](file://src/modules/admin/route.ts#L1-L23)
- [admin/controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [admin/service.ts](file://src/modules/admin/service.ts#L1-L53)
- [user/service.ts](file://src/modules/user/service.ts#L1-L561)
- [user/repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [user/model.ts](file://src/modules/user/model.ts#L1-L86)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)

## Performance Considerations
- Fixed page size of 10 reduces payload size and simplifies pagination.
- COUNT(*) OVER() in repository queries avoids second count query, improving performance.
- Face comparison and image detection are offloaded to external services; ensure timeouts and retries are configured appropriately.
- Consider adding database indexes on frequently filtered columns (e.g., role_id, is_verified, is_suspended) to optimize user listing queries.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Unauthorized access to admin endpoints:
  - Ensure a valid JWT with role=admin is included in the Authorization header.
- Invalid or expired token:
  - Regenerate token or refresh as appropriate.
- Missing or malformed parameters:
  - Verify page is numeric and isVerified/isSuspended are boolean strings ("true"/"false").
- Verification failures:
  - Confirm uploaded image contains a detectable face and matches the profile image.
- DTO validation errors:
  - Ensure AnnouncementDto and PromptDto fields meet length and type requirements.

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L172)
- [admin/controller.ts](file://src/modules/admin/controller.ts#L21-L40)
- [admin/dto.ts](file://src/modules/admin/dto.ts#L1-L24)
- [user/service.ts](file://src/modules/user/service.ts#L312-L366)

## Conclusion
The Admin module provides a focused set of user management capabilities, centered around listing users with verification and suspension filters, along with administrative actions for prompts and announcements. The User module implements robust pagination, filtering, and verification workflows. Authentication middleware ensures strict access control. Administrators can leverage these endpoints to monitor and manage user accounts effectively while maintaining platform integrity.

## Appendices

### API Definitions

- GET /admin/dashboard/stats
  - Query: filter (monthly | annually)
  - Response: { message, result }

- GET /admin/user/all
  - Query: page (number), isVerified (boolean string), isSuspended (boolean string)
  - Response: { message, result: { data[], pagination } }

- POST /admin/announcement
  - Body: AnnouncementDto
  - Response: { message, result }

- GET /admin/announcement/all
  - Query: page (number)
  - Response: { message, result }

- GET /admin/prompt/all
  - Query: page (number), search (string)
  - Response: { message, result }

- POST /admin/prompt
  - Body: PromptDto
  - Response: { message, result }

- GET /user/details/{id}
  - Path: id (string)
  - Response: { message, result }

- POST /user/verify
  - Form-Data: file
  - Response: { message, result }

- GET /user/history
  - Query: page (number), name (string), category (all | matches | liked | like_me)
  - Response: { message, result }

**Section sources**
- [admin/route.ts](file://src/modules/admin/route.ts#L8-L21)
- [admin/controller.ts](file://src/modules/admin/controller.ts#L6-L103)
- [user/controller.ts](file://src/modules/user/controller.ts#L10-L176)
- [openapi.yaml](file://openapi.yaml#L473-L491)