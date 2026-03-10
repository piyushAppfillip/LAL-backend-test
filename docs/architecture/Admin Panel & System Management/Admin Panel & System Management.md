# Admin Panel & System Management

<cite>
**Referenced Files in This Document**
- [controller.ts](file://src/modules/admin/controller.ts)
- [service.ts](file://src/modules/admin/service.ts)
- [route.ts](file://src/modules/admin/route.ts)
- [dto.ts](file://src/modules/admin/dto.ts)
- [controller.ts](file://src/modules/blocked-user/controller.ts)
- [service.ts](file://src/modules/blocked-user/service.ts)
- [repo.ts](file://src/modules/blocked-user/repo.ts)
- [model.ts](file://src/modules/blocked-user/model.ts)
- [controller.ts](file://src/modules/removed-user/controller.ts)
- [service.ts](file://src/modules/removed-user/service.ts)
- [repo.ts](file://src/modules/removed-user/repo.ts)
- [model.ts](file://src/modules/removed-user/model.ts)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts)
- [service.ts](file://src/modules/user/service.ts)
- [repo.ts](file://src/modules/user/repo.ts)
- [block.cache.ts](file://src/cache/block.cache.ts)
- [remove.cache.ts](file://src/cache/remove.cache.ts)
- [cache.util.ts](file://src/utils/cache.util.ts)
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
This document describes the administrative interface and system management capabilities of the Look-A-Like Match platform. It focuses on:
- Admin dashboard statistics and user listing
- Content moderation tools and reporting systems
- System monitoring and analytics
- User blocking and account removal workflows
- Access control, validation, and audit/logging mechanisms
- Blocked user management and removed user tracking
- Examples of common administrative tasks, bulk operations, and maintenance procedures

## Project Structure
The admin-related functionality is organized under dedicated modules:
- Admin module: dashboard stats, user listing, announcements, and prompts
- Moderation modules: blocked-user and removed-user
- Shared infrastructure: authentication middleware, DTO validation, caching, and user services

```mermaid
graph TB
subgraph "Admin Module"
A_C["Admin Controller"]
A_S["Admin Service"]
A_R["Admin Routes"]
A_D["Admin DTOs"]
end
subgraph "Moderation Modules"
B_C["BlockUserController"]
B_S["BlockUserService"]
B_R["BlockedUserRepository"]
B_M["BlockedUser Model"]
R_C["RemoveUserController"]
R_S["RemoveUserService"]
R_R["RemovedUserRepository"]
R_M["RemovedUser Model"]
end
subgraph "Shared"
U_S["UserService"]
U_R["UserRepository"]
AUTH["Auth Middleware"]
VALID["Global Validation"]
BC["Block Cache"]
RC["Removed Cache"]
CU["Cache Utility"]
end
A_C --> A_S
A_S --> U_S
A_R --> A_C
A_D --> VALID
B_C --> B_S
B_S --> B_R
B_S --> BC
B_R --> B_M
R_C --> R_S
R_S --> R_R
R_S --> U_S
R_S --> RC
R_R --> R_M
A_C --> AUTH
B_C --> AUTH
R_C --> AUTH
B_S --> CU
R_S --> CU
U_S --> CU
```

**Diagram sources**
- [controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [service.ts](file://src/modules/admin/service.ts#L1-L53)
- [route.ts](file://src/modules/admin/route.ts#L1-L23)
- [dto.ts](file://src/modules/admin/dto.ts#L1-L24)
- [controller.ts](file://src/modules/blocked-user/controller.ts#L1-L33)
- [service.ts](file://src/modules/blocked-user/service.ts#L1-L103)
- [repo.ts](file://src/modules/blocked-user/repo.ts#L1-L81)
- [model.ts](file://src/modules/blocked-user/model.ts#L1-L39)
- [controller.ts](file://src/modules/removed-user/controller.ts#L1-L21)
- [service.ts](file://src/modules/removed-user/service.ts#L1-L75)
- [repo.ts](file://src/modules/removed-user/repo.ts#L1-L83)
- [model.ts](file://src/modules/removed-user/model.ts#L1-L30)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L1-L58)
- [service.ts](file://src/modules/user/service.ts#L1-L561)
- [repo.ts](file://src/modules/user/repo.ts#L1-L800)
- [block.cache.ts](file://src/cache/block.cache.ts#L1-L153)
- [remove.cache.ts](file://src/cache/remove.cache.ts#L1-L153)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)

**Section sources**
- [controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [service.ts](file://src/modules/admin/service.ts#L1-L53)
- [route.ts](file://src/modules/admin/route.ts#L1-L23)
- [dto.ts](file://src/modules/admin/dto.ts#L1-L24)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L1-L58)

## Core Components
- Admin Controller: Exposes endpoints for dashboard stats, user listing, announcements, and prompts.
- Admin Service: Orchestrates calls to user, prompt, and announcement services; coordinates queue-based announcements.
- Authentication Middleware: Enforces bearer token validation and role-based access (admin vs user).
- DTO Validation: Validates request bodies using class-validator and class-transformer.
- Moderation Services: Provide blocking and removal workflows with cache-backed checks and database persistence.
- Caching Layer: Uses Redis sets to track blocked/removal relationships and supports cache invalidation.

**Section sources**
- [controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [service.ts](file://src/modules/admin/service.ts#L1-L53)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L1-L58)
- [service.ts](file://src/modules/user/service.ts#L1-L561)

## Architecture Overview
The admin module delegates to shared services and repositories. Moderation actions are coordinated via caches for fast checks and persisted in relational tables. Authentication ensures only admins can access admin routes.

```mermaid
sequenceDiagram
participant Admin as "Admin Client"
participant Router as "Admin Routes"
participant Ctrl as "Admin Controller"
participant Svc as "Admin Service"
participant USvc as "UserService"
participant Repo as "UserRepository"
Admin->>Router : GET /admin/dashboard/stats
Router->>Ctrl : getDashboardStats(filter)
Ctrl->>Svc : getDashboardStats(filter)
Svc->>USvc : getDashboardStats(filter)
USvc->>Repo : findDashboardStats(filter)
Repo-->>USvc : stats
USvc-->>Svc : stats
Svc-->>Ctrl : stats
Ctrl-->>Admin : 200 JSON(stats)
Admin->>Router : GET /admin/user/all?page=1&isVerified=true&isSuspended=false
Router->>Ctrl : getUsers(filters)
Ctrl->>Svc : getUsers(filters)
Svc->>USvc : getUsers(filters)
USvc->>Repo : findUsers(filters)
Repo-->>USvc : paginated users
USvc-->>Svc : users
Svc-->>Ctrl : users
Ctrl-->>Admin : 200 JSON(users)
```

**Diagram sources**
- [route.ts](file://src/modules/admin/route.ts#L1-L23)
- [controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [service.ts](file://src/modules/admin/service.ts#L1-L53)
- [service.ts](file://src/modules/user/service.ts#L1-L561)
- [repo.ts](file://src/modules/user/repo.ts#L1-L800)

## Detailed Component Analysis

### Admin Module: Dashboard, Users, Announcements, Prompts
- Endpoints:
  - GET /admin/dashboard/stats
  - GET /admin/user/all
  - POST /admin/announcement
  - GET /admin/announcement/all
  - POST /admin/prompt
  - GET /admin/prompt/all
- Responsibilities:
  - Retrieve dashboard statistics via user service.
  - List users with filtering and pagination.
  - Save and list announcements; enqueues asynchronous processing.
  - Save and list prompts per language.

```mermaid
sequenceDiagram
participant Admin as "Admin Client"
participant Router as "Admin Routes"
participant Ctrl as "Admin Controller"
participant Svc as "Admin Service"
participant USvc as "UserService"
participant PSvc as "PromptService"
participant AQ as "Announcement Queue"
participant ASvc as "AnnouncementService"
Admin->>Router : POST /admin/prompt
Router->>Ctrl : savePrompt(dto)
Ctrl->>Svc : savePrompt(dto)
Svc->>PSvc : save({questionEn/Fr/Es/Ar})
PSvc-->>Svc : saved
Svc-->>Ctrl : saved
Ctrl-->>Admin : 200 JSON(saved)
Admin->>Router : POST /admin/announcement
Router->>Ctrl : addAnnouncement(dto)
Ctrl->>Svc : addAnnouncement(dto)
Svc->>AQ : add("announcement",{title,body})
Svc->>ASvc : save({name,description})
ASvc-->>Svc : saved
Svc-->>Ctrl : saved
Ctrl-->>Admin : 200 JSON(saved)
```

**Diagram sources**
- [route.ts](file://src/modules/admin/route.ts#L1-L23)
- [controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [service.ts](file://src/modules/admin/service.ts#L1-L53)

**Section sources**
- [controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [service.ts](file://src/modules/admin/service.ts#L1-L53)
- [route.ts](file://src/modules/admin/route.ts#L1-L23)
- [dto.ts](file://src/modules/admin/dto.ts#L1-L24)

### Access Control and Validation
- Authentication:
  - Validates Authorization: Bearer token presence and signature.
  - Populates req.user with decoded claims including role.
- Authorization:
  - Admin routes require role=admin.
  - Non-public routes enforce role=user for non-admin paths.
- DTO Validation:
  - validateDTO wraps class-validator to enforce DTO constraints and return structured errors.

```mermaid
flowchart TD
Start(["Incoming Request"]) --> CheckPublic["Is Public Route?"]
CheckPublic --> |Yes| Next1["Proceed"]
CheckPublic --> |No| GetAuth["Extract Authorization Header"]
GetAuth --> HasBearer{"Has 'Bearer '?"}
HasBearer --> |No| Err401a["401 Token Missing"]
HasBearer --> |Yes| Verify["Verify JWT with SECRET"]
Verify --> Valid{"Valid & Not Expired?"}
Valid --> |No| Err401b["401 Invalid/Expired Token"]
Valid --> |Yes| SetUser["Attach req.user"]
SetUser --> AdminRoute{"Is Admin Route?"}
AdminRoute --> |Yes & role!=admin| Err403a["403 Admin Required"]
AdminRoute --> |Yes & role==admin| Next2["Proceed"]
AdminRoute --> |No & role!=user| Err403b["403 User Required"]
AdminRoute --> |No & role==user| Next3["Proceed"]
Next1 --> End(["Handled"])
Next2 --> End
Next3 --> End
Err401a --> End
Err401b --> End
Err403a --> End
Err403b --> End
```

**Diagram sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L1-L58)

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L1-L58)

### Blocked User Management
- Purpose: Prevent users from seeing or interacting with blocked profiles.
- Workflow:
  - Block: Validate self-block prevention, uniqueness via cache, persist to DB, update reverse cache.
  - Unblock: Validate self-unblock prevention, existence, update DB, remove from caches.
  - Queries: Find blocker IDs by blocked ID, check active status, and manage lists.

```mermaid
sequenceDiagram
participant Admin as "Admin Client"
participant Router as "Blocked Routes"
participant Ctrl as "BlockUserController"
participant Svc as "BlockUserService"
participant Repo as "BlockedUserRepository"
participant Cache as "BlockCache"
Admin->>Router : POST /blocked-user
Router->>Ctrl : block(userId, {blockedId})
Ctrl->>Svc : block(userId, {blockedId}, lang)
Svc->>Cache : addBlock(userId, blockedId)
Svc->>Repo : save(userId, blockedId)
Repo-->>Svc : persisted
Svc-->>Ctrl : result
Ctrl-->>Admin : 201 JSON(blocked)
Admin->>Router : DELETE /blocked-user
Router->>Ctrl : unblock(userId, {blockedId})
Ctrl->>Svc : unblock(userId, {blockedId}, lang)
Svc->>Cache : removeBlock(userId, blockedId)
Svc->>Repo : updateBlockStatus(userId, blockedId)
Repo-->>Svc : updated
Svc-->>Ctrl : ok
Ctrl-->>Admin : 200 JSON(unblocked)
```

**Diagram sources**
- [controller.ts](file://src/modules/blocked-user/controller.ts#L1-L33)
- [service.ts](file://src/modules/blocked-user/service.ts#L1-L103)
- [repo.ts](file://src/modules/blocked-user/repo.ts#L1-L81)
- [block.cache.ts](file://src/cache/block.cache.ts#L1-L153)

**Section sources**
- [controller.ts](file://src/modules/blocked-user/controller.ts#L1-L33)
- [service.ts](file://src/modules/blocked-user/service.ts#L1-L103)
- [repo.ts](file://src/modules/blocked-user/repo.ts#L1-L81)
- [model.ts](file://src/modules/blocked-user/model.ts#L1-L39)
- [block.cache.ts](file://src/cache/block.cache.ts#L1-L153)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)

### Removed User Tracking and Account Removal
- Purpose: Allow users to remove others from consideration; supports match cleanup and visibility.
- Workflow:
  - Remove: Validate not already removed via cache, delete mutual matches via transaction, persist removal, update reverse cache.
  - Queries: Find remover IDs by removed ID, check removal status bidirectionally.
  - Unremove: Not implemented in code; removals are tracked via persisted records.

```mermaid
sequenceDiagram
participant Admin as "Admin Client"
participant Router as "Removed Routes"
participant Ctrl as "RemoveUserController"
participant Svc as "RemoveUserService"
participant Repo as "RemovedUserRepository"
participant MSvc as "MatchService"
participant Cache as "RemovedCache"
Admin->>Router : POST /removed-user
Router->>Ctrl : remove(userId, {removedId})
Ctrl->>Svc : remove(userId, {removedId}, lang)
Svc->>MSvc : deleteMatch(userId, removedId, tx)
Svc->>Cache : addRemoved(userId, removedId)
Svc->>Repo : save(userId, removedId)
Repo-->>Svc : persisted
Svc-->>Ctrl : result
Ctrl-->>Admin : 201 JSON(removed)
```

**Diagram sources**
- [controller.ts](file://src/modules/removed-user/controller.ts#L1-L21)
- [service.ts](file://src/modules/removed-user/service.ts#L1-L75)
- [repo.ts](file://src/modules/removed-user/repo.ts#L1-L83)
- [remove.cache.ts](file://src/cache/remove.cache.ts#L1-L153)

**Section sources**
- [controller.ts](file://src/modules/removed-user/controller.ts#L1-L21)
- [service.ts](file://src/modules/removed-user/service.ts#L1-L75)
- [repo.ts](file://src/modules/removed-user/repo.ts#L1-L83)
- [model.ts](file://src/modules/removed-user/model.ts#L1-L30)
- [remove.cache.ts](file://src/cache/remove.cache.ts#L1-L153)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)

### Moderation Tools and Reporting Systems
- Blocked Users:
  - Retrieve blocker IDs for a given user to support moderation actions (e.g., bulk unblock).
  - Check active block status for UI indicators.
- Removed Users:
  - Determine if a pair mutually removed each other for reporting and compliance.
  - Enumerate removed IDs per user for administrative oversight.
- Announcements:
  - Admin endpoints enable posting and listing announcements; backend queues process delivery asynchronously.

**Section sources**
- [service.ts](file://src/modules/blocked-user/service.ts#L1-L103)
- [repo.ts](file://src/modules/blocked-user/repo.ts#L1-L81)
- [service.ts](file://src/modules/removed-user/service.ts#L1-L75)
- [repo.ts](file://src/modules/removed-user/repo.ts#L1-L83)
- [service.ts](file://src/modules/admin/service.ts#L1-L53)

### Content Management Capabilities
- Prompts:
  - Admin can save prompts; the system stores localized variants.
  - Listing supports pagination and search filters.
- Announcements:
  - Admin can post announcements; the system persists and enqueues processing.

**Section sources**
- [dto.ts](file://src/modules/admin/dto.ts#L1-L24)
- [service.ts](file://src/modules/admin/service.ts#L1-L53)
- [controller.ts](file://src/modules/admin/controller.ts#L1-L107)

### API Specifications for Admin Endpoints
- Authentication
  - Header: Authorization: Bearer <token>
  - Role: admin required for admin routes
- Endpoints
  - GET /admin/dashboard/stats
    - Query: filter (monthly | annually)
    - Response: stats object
  - GET /admin/user/all
    - Query: page (default 1), isVerified (boolean), isSuspended (boolean)
    - Response: paginated users with metadata
  - POST /admin/announcement
    - Body: title, description (validated)
    - Response: saved announcement
  - GET /admin/announcement/all
    - Query: page (default 1)
    - Response: paginated announcements
  - POST /admin/prompt
    - Body: question (validated)
    - Response: saved prompt
  - GET /admin/prompt/all
    - Query: page (default 1), search (optional)
    - Response: paginated prompts

**Section sources**
- [route.ts](file://src/modules/admin/route.ts#L1-L23)
- [controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [dto.ts](file://src/modules/admin/dto.ts#L1-L24)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)

### Audit Logging and Error Handling
- Global error handler:
  - Captures exceptions, logs to Sentry, returns standardized error response.
- Validation errors:
  - Structured array of field and message pairs for DTO violations.
- Middleware messages:
  - Localized error messages for token and authorization failures.

**Section sources**
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L1-L58)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)

## Dependency Analysis
- Admin Controller depends on Admin Service.
- Admin Service depends on UserService, Announcement Queue, and Announcement Service.
- Moderation services depend on repositories and caches; repositories depend on TypeORM DataSource.
- Authentication middleware depends on environment-configured JWT secret and decodes tokens into req.user.
- Validation middleware depends on class-validator and class-transformer.

```mermaid
graph LR
AC["Admin Controller"] --> AS["Admin Service"]
AS --> US["UserService"]
AS --> AQ["Announcement Queue"]
AS --> ANS["Announcement Service"]
BC["BlockUserController"] --> BS["BlockUserService"]
BS --> BR["BlockedUserRepository"]
BS --> BCache["BlockCache"]
BR --> BM["BlockedUser Model"]
RC["RemoveUserController"] --> RS["RemoveUserService"]
RS --> RR["RemovedUserRepository"]
RS --> RCache["RemovedCache"]
RS --> US
RR --> RM["RemovedUser Model"]
AC --> AUTH["Auth Middleware"]
BC --> AUTH
RC --> AUTH
```

**Diagram sources**
- [controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [service.ts](file://src/modules/admin/service.ts#L1-L53)
- [service.ts](file://src/modules/user/service.ts#L1-L561)
- [controller.ts](file://src/modules/blocked-user/controller.ts#L1-L33)
- [service.ts](file://src/modules/blocked-user/service.ts#L1-L103)
- [repo.ts](file://src/modules/blocked-user/repo.ts#L1-L81)
- [model.ts](file://src/modules/blocked-user/model.ts#L1-L39)
- [controller.ts](file://src/modules/removed-user/controller.ts#L1-L21)
- [service.ts](file://src/modules/removed-user/service.ts#L1-L75)
- [repo.ts](file://src/modules/removed-user/repo.ts#L1-L83)
- [model.ts](file://src/modules/removed-user/model.ts#L1-L30)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)

**Section sources**
- [controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [service.ts](file://src/modules/admin/service.ts#L1-L53)
- [service.ts](file://src/modules/user/service.ts#L1-L561)
- [controller.ts](file://src/modules/blocked-user/controller.ts#L1-L33)
- [service.ts](file://src/modules/blocked-user/service.ts#L1-L103)
- [repo.ts](file://src/modules/blocked-user/repo.ts#L1-L81)
- [model.ts](file://src/modules/blocked-user/model.ts#L1-L39)
- [controller.ts](file://src/modules/removed-user/controller.ts#L1-L21)
- [service.ts](file://src/modules/removed-user/service.ts#L1-L75)
- [repo.ts](file://src/modules/removed-user/repo.ts#L1-L83)
- [model.ts](file://src/modules/removed-user/model.ts#L1-L30)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)

## Performance Considerations
- Caching:
  - Redis sets store blocked and removed relationships for O(1) membership checks.
  - CacheUtil supports TTL, batch operations, and pattern-based invalidation.
- Pagination:
  - User listing and history queries use LIMIT/OFFSET with totalCount for efficient pagination.
- Transactions:
  - Moderation removals wrap match deletion and persistence in a transaction to maintain consistency.
- Database indexing:
  - BlockedUser and RemovedUser models define unique and indexed constraints to optimize lookups.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Authentication failures:
  - Missing or malformed Authorization header yields 401.
  - Invalid/expired token yields 401.
  - Admin-only routes return 403 if role is not admin.
- DTO validation failures:
  - Requests violating DTO constraints return 400 with field-specific messages.
- Moderation errors:
  - Attempting to block/unblock self or performing duplicate operations yields 400 with localized messages.
  - Cache inconsistencies can be resolved by clearing relevant sets via CacheUtil.

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L1-L58)
- [service.ts](file://src/modules/blocked-user/service.ts#L1-L103)
- [service.ts](file://src/modules/removed-user/service.ts#L1-L75)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)

## Conclusion
The admin panel integrates dashboard analytics, user management, announcements, and prompts with robust moderation workflows for blocking and removal. Strong access control, validation, and caching ensure secure and performant operations. The modular design enables straightforward extension for additional administrative capabilities.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Common Administrative Tasks
- View dashboard statistics for monthly or annual periods.
- Browse users with filters for verification and suspension status.
- Post announcements and review paginated announcement listings.
- Manage prompts by saving localized questions and listing with search.

**Section sources**
- [controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [service.ts](file://src/modules/admin/service.ts#L1-L53)
- [route.ts](file://src/modules/admin/route.ts#L1-L23)

### Bulk Operations and Maintenance
- Bulk unblock:
  - Use BlockedUserRepository to fetch blocker IDs for a user and iterate unblock operations.
- Bulk remove:
  - Iterate removal operations while ensuring cache and DB consistency; rely on transactional removal service.
- Cache maintenance:
  - Use CacheUtil to clear specific keys, invalidate patterns, or flush entire DB when necessary.

**Section sources**
- [repo.ts](file://src/modules/blocked-user/repo.ts#L1-L81)
- [service.ts](file://src/modules/removed-user/service.ts#L1-L75)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)