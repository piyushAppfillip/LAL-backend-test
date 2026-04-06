# Blocking & Removal System

<cite>
**Referenced Files in This Document**
- [Blocking & Removal System.md](../../../docs/architecture/Admin Panel & System Management/Blocking & Removal System.md)
- [controller.ts](../../../src/modules/blocked-user/controller.ts)
- [service.ts](../../../src/modules/blocked-user/service.ts)
- [model.ts](../../../src/modules/blocked-user/model.ts)
- [repo.ts](../../../src/modules/blocked-user/repo.ts)
- [dto.ts](../../../src/modules/blocked-user/dto.ts)
- [route.ts](../../../src/modules/blocked-user/route.ts)
- [controller.ts](../../../src/modules/removed-user/controller.ts)
- [service.ts](../../../src/modules/removed-user/service.ts)
- [model.ts](../../../src/modules/removed-user/model.ts)
- [repo.ts](../../../src/modules/removed-user/repo.ts)
- [dto.ts](../../../src/modules/removed-user/dto.ts)
- [route.ts](../../../src/modules/removed-user/route.ts)
- [block.cache.ts](../../../src/cache/block.cache.ts)
- [remove.cache.ts](../../../src/cache/remove.cache.ts)
- [message.util.ts](../../../src/utils/message.util.ts)
- [service.ts](../../../src/modules/match/service.ts)
- [admin.controller.ts](../../../src/modules/admin/controller.ts)
- [admin.service.ts](../../../src/modules/admin/service.ts)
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

This document describes the administrative user control system for blocking and removal operations. It covers:

- Blocked user management: blocking mechanisms, validation rules, and unblocking workflows
- Removed user tracking: removal workflows, match cleanup, and state queries
- Controller implementations for blocking/removal operations, including validation and response handling
- API specifications for blocking/unblocking and removal endpoints
- Integration with caching and transactional persistence
- Real-time communication and notification considerations for immediate effect and user awareness

## Project Structure

The blocking and removal system is implemented as two cohesive modules under the modules directory, each with dedicated controller, service, DTO, repository, model, and route files. Caching utilities provide fast checks and lists for blocked and removed relationships. Administrative capabilities are exposed via the admin module.

```mermaid
graph TB
subgraph "Blocked User Module"
BU_Controller["blocked-user/controller.ts"]
BU_Service["blocked-user/service.ts"]
BU_Repo["blocked-user/repo.ts"]
BU_Model["blocked-user/model.ts"]
BU_Route["blocked-user/route.ts"]
BU_DTO["blocked-user/dto.ts"]
BU_Cache["cache/block.cache.ts"]
end
subgraph "Removed User Module"
RU_Controller["removed-user/controller.ts"]
RU_Service["removed-user/service.ts"]
RU_Repo["removed-user/repo.ts"]
RU_Model["removed-user/model.ts"]
RU_Route["removed-user/route.ts"]
RU_DTO["removed-user/dto.ts"]
RU_Cache["cache/remove.cache.ts"]
MatchSvc["match/service.ts"]
end
subgraph "Admin Module"
Admin_Controller["admin/controller.ts"]
Admin_Service["admin/service.ts"]
end
subgraph "Utilities"
MsgUtil["utils/message.util.ts"]
end
BU_Route --> BU_Controller --> BU_Service --> BU_Repo
BU_Repo --> BU_Model
BU_Service --> BU_Cache
BU_Service --> MsgUtil
RU_Route --> RU_Controller --> RU_Service --> RU_Repo
RU_Repo --> RU_Model
RU_Service --> RU_Cache
RU_Service --> MatchSvc
RU_Service --> MsgUtil
Admin_Controller --> Admin_Service
```

**Diagram sources**

- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [dto.ts:1-14](../../../src/modules/blocked-user/dto.ts#L1-L14)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)
- [controller.ts:1-21](../../../src/modules/removed-user/controller.ts#L1-L21)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [repo.ts:1-83](../../../src/modules/removed-user/repo.ts#L1-L83)
- [model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)
- [route.ts:1-11](../../../src/modules/removed-user/route.ts#L1-L11)
- [dto.ts:1-8](../../../src/modules/removed-user/dto.ts#L1-L8)
- [remove.cache.ts:1-153](../../../src/cache/remove.cache.ts#L1-L153)
- [service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)
- [admin.controller.ts:1-107](../../../src/modules/admin/controller.ts#L1-L107)
- [admin.service.ts:1-53](../../../src/modules/admin/service.ts#L1-L53)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)

**Section sources**

- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [dto.ts:1-14](../../../src/modules/blocked-user/dto.ts#L1-L14)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)
- [controller.ts:1-21](../../../src/modules/removed-user/controller.ts#L1-L21)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [repo.ts:1-83](../../../src/modules/removed-user/repo.ts#L1-L83)
- [model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)
- [route.ts:1-11](../../../src/modules/removed-user/route.ts#L1-L11)
- [dto.ts:1-8](../../../src/modules/removed-user/dto.ts#L1-L8)
- [remove.cache.ts:1-153](../../../src/cache/remove.cache.ts#L1-L153)
- [service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)
- [admin.controller.ts:1-107](../../../src/modules/admin/controller.ts#L1-L107)
- [admin.service.ts:1-53](../../../src/modules/admin/service.ts#L1-L53)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)

## Core Components

- Blocked User Module
  - Controller handles blocking and unblocking requests, delegates to service, and returns localized success messages.
  - Service enforces validation rules, updates cache and persistence, and exposes lookup helpers.
  - Repository persists blocked relationships and supports queries for blockers and blocked lists.
  - Model defines the blocked_users entity with active flag and timestamps.
  - DTOs define validated input shapes for blocking/unblocking.
  - Route wires endpoints to controller actions with DTO validation.

- Removed User Module
  - Controller handles removal requests and returns localized success messages.
  - Service executes removal in a transaction, cleans up matches, updates cache and persistence.
  - Repository persists removed relationships and supports bidirectional queries.
  - Model defines the removed_users entity with unique constraint and check.
  - DTO defines validated input shape for removal.
  - Route wires endpoint to controller action with DTO validation.

- Caching Layer
  - BlockCache maintains per-user sets of blocked and blocked-by users for O(1) membership checks and fast retrieval.
  - RemovedCache mirrors the same pattern for removal relationships.

- Utilities
  - MessageUtil resolves localized messages for responses.

**Section sources**

- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [dto.ts:1-14](../../../src/modules/blocked-user/dto.ts#L1-L14)
- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [controller.ts:1-21](../../../src/modules/removed-user/controller.ts#L1-L21)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [repo.ts:1-83](../../../src/modules/removed-user/repo.ts#L1-L83)
- [model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)
- [dto.ts:1-8](../../../src/modules/removed-user/dto.ts#L1-L8)
- [route.ts:1-11](../../../src/modules/removed-user/route.ts#L1-L11)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)
- [remove.cache.ts:1-153](../../../src/cache/remove.cache.ts#L1-L153)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)

## Architecture Overview

The system follows a layered architecture:

- Controllers accept requests, extract user identity, and delegate to services.
- Services encapsulate business logic, enforce validation, manage transactions, and coordinate persistence and cache updates.
- Repositories handle persistence using TypeORM entities.
- Caches provide fast reads for blocked/removed membership and lists.
- Utilities support localization of success messages.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route"
participant Ctrl as "Controller"
participant Svc as "Service"
participant Cache as "Cache"
participant Repo as "Repository"
participant DB as "Database"
Client->>Route : "POST /block"
Route->>Ctrl : "block(userId, payload)"
Ctrl->>Svc : "block(userId, dto, lang)"
Svc->>Svc : "validateNotSelfBlock()"
Svc->>Cache : "hasBlocked(userId, blockedId)?"
Cache-->>Svc : "false"
Svc->>Cache : "addBlock(userId, blockedId)"
Svc->>Repo : "save(blockerId, blockedId)"
Repo->>DB : "INSERT blocked_users"
DB-->>Repo : "OK"
Repo-->>Svc : "BlockedUser"
Svc-->>Ctrl : "BlockedUser"
Ctrl-->>Client : "201 Created + localized message"
```

**Diagram sources**

- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)

## Detailed Component Analysis

### Blocked User Management

- Blocking Mechanism
  - Validates that the actor does not block themselves.
  - Checks cache for existing active block relationship.
  - Writes to cache and persists the blocked user record.
- Unblocking Mechanism
  - Validates that the actor does not unblock themselves.
  - Ensures the target is currently blocked (active).
  - Updates cache and marks the relationship inactive in persistence.
- Validation Rules
  - DTO requires a valid UUID for the blocked user identifier.
  - Self-block and self-unblock are rejected with explicit errors.
  - Duplicate block attempts are prevented via cache membership checks.
- Persistence
  - Entity stores blocker, blocked, timestamps, and active flag.
  - Unique partial index ensures a single active block per pair.
- Queries
  - Retrieve blocker IDs for a given blocked user.
  - Retrieve blocked IDs for a given blocker.

```mermaid
classDiagram
class BlockUserController {
+block(req,res) Promise~void~
+unblock(req,res) Promise~void~
+getBlockersList(req,res) Promise~void~
}
class BlockUserService {
+block(userId,data,lang) Promise~BlockedUser~
+unblock(userId,data,lang) Promise~void~
+isUserBlocked(userId,blockedId) Promise~boolean~
+getBlockerIdsByBlockedId(blockedId) Promise~string[]~
+getBlockersList(userId, filters) Promise~any~
-validateNotSelfBlock(userId,blockedId,lang) void
-validateNotAlreadyBlocked(userId,blockedId,lang) Promise~void~
-validateNotSelfUnblock(userId,blockedId,lang) void
-validateNotAlreadyUnblocked(userId,blockedId,lang) Promise~void~
}
class BlockedUserRepository {
+save(blockerId,blockedId) Promise~BlockedUser~
+findBlockedUserByUserId(blockerId,blockedId) Promise~BlockedUser|null~
+findBlockerIdsByBlockedId(blockedId) Promise~string[]~
+findBlockedIdsByBlockerId(blockerId) Promise~string[]~
+updateBlockStatus(blockerId,blockedId) Promise~void~
+isBlocked(blockerId,blockedId) Promise~boolean~
+findBlockedUsersWithDetails(blockerId, filters) Promise~any~
}
class BlockedUser {
+id : string
+blockerId : User
+blockedId : User
+blockedAt : Date
+unblockedAt : Date?
+isActive : boolean
}
BlockUserController --> BlockUserService : "calls"
BlockUserService --> BlockedUserRepository : "persists"
BlockedUserRepository --> BlockedUser : "maps to"
```

**Diagram sources**

- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)

**Section sources**

- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [dto.ts:1-14](../../../src/modules/blocked-user/dto.ts#L1-L14)
- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)

### Removed User Tracking

- Removal Workflow
  - Validates that the actor has not already removed the target.
  - Deletes any matching relationship between the two users (match cleanup).
  - Writes to cache and persists the removed user record.
- Persistence
  - Entity stores remover, removed, and timestamp.
  - Unique constraint and check ensure safe ordering and uniqueness.
- Queries
  - Retrieve remover IDs for a given removed user.
  - Retrieve removed IDs for a given remover.
  - Check bidirectional removal status between two users.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route"
participant Ctrl as "Controller"
participant Svc as "Service"
participant Tx as "Transaction"
participant MatchSvc as "MatchService"
participant Cache as "RemovedCache"
participant Repo as "Repository"
participant DB as "Database"
Client->>Route : "POST /remove"
Route->>Ctrl : "remove(userId, payload)"
Ctrl->>Svc : "remove(userId, dto, lang)"
Svc->>Tx : "begin"
Svc->>MatchSvc : "deleteMatch(userId, removedId, manager)"
MatchSvc-->>Svc : "ok"
Svc->>Cache : "addRemoved(userId, removedId)"
Svc->>Repo : "save(removerId, removedId)"
Repo->>DB : "INSERT removed_users"
DB-->>Repo : "ok"
Svc->>Tx : "commit"
Svc-->>Ctrl : "RemovedUser"
Ctrl-->>Client : "201 Created + localized message"
```

**Diagram sources**

- [route.ts:1-11](../../../src/modules/removed-user/route.ts#L1-L11)
- [controller.ts:1-21](../../../src/modules/removed-user/controller.ts#L1-L21)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [remove.cache.ts:1-153](../../../src/cache/remove.cache.ts#L1-L153)
- [repo.ts:1-83](../../../src/modules/removed-user/repo.ts#L1-L83)
- [model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)
- [service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)

**Section sources**

- [controller.ts:1-21](../../../src/modules/removed-user/controller.ts#L1-L21)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [repo.ts:1-83](../../../src/modules/removed-user/repo.ts#L1-L83)
- [model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)
- [dto.ts:1-8](../../../src/modules/removed-user/dto.ts#L1-L8)
- [route.ts:1-11](../../../src/modules/removed-user/route.ts#L1-L11)
- [remove.cache.ts:1-153](../../../src/cache/remove.cache.ts#L1-L153)
- [service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)

### API Specifications

- Blocking Endpoints
  - POST /
    - Description: Block a user.
    - Authentication: Required.
    - Request Body: BlockUserDto
      - blockedId: string (UUID v4, required)
    - Responses:
      - 201 Created: Returns localized success message and persisted blocked user record.
      - 400 Bad Request: Validation errors or attempting to block self or an already blocked user.
  - PATCH /unblock
    - Description: Unblock a previously blocked user.
    - Authentication: Required.
    - Request Body: UnblockUserDto
      - blockedId: string (UUID v4, required)
    - Responses:
      - 200 OK: Returns localized success message.
      - 400 Bad Request: Validation errors or attempting to unblock self or an already unblocked user.

- Removal Endpoint
  - POST /
    - Description: Remove a user (bidirectional removal).
    - Authentication: Required.
    - Request Body: RemoveUserDto
      - removedId: string (UUID v4, required)
    - Responses:
      - 201 Created: Returns localized success message and persisted removed user record.
      - 400 Bad Request: Validation errors or attempting to remove an already removed user.

Notes:

- Localization is handled via the request's language code and success messages are resolved accordingly.
- DTO validation is enforced by the route wiring.

**Section sources**

- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [dto.ts:1-14](../../../src/modules/blocked-user/dto.ts#L1-L14)
- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [route.ts:1-11](../../../src/modules/removed-user/route.ts#L1-L11)
- [dto.ts:1-8](../../../src/modules/removed-user/dto.ts#L1-L8)
- [controller.ts:1-21](../../../src/modules/removed-user/controller.ts#L1-L21)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)

### Appeal Processes and Administrative Controls

- Administrative Dashboard
  - The admin module provides endpoints to retrieve dashboard statistics, manage announcements, and manage prompts. While not directly performing blocking/removal, it offers administrative controls that complement user management.
- Appeals
  - There is no dedicated appeal module in the current codebase. Administrators can leverage the dashboard and user listings to review and act upon user-related concerns.

**Section sources**

- [admin.controller.ts:1-107](../../../src/modules/admin/controller.ts#L1-L107)
- [admin.service.ts:1-53](../../../src/modules/admin/service.ts#L1-L53)

### Real-Time Communication and Notifications

- Immediate Effect
  - Blocking/Unblocking and Removal are persisted immediately. Caching ensures subsequent reads reflect the latest state.
- Notification Systems
  - There is no dedicated notification module wired to blocking/removal actions in the current codebase. No real-time event emissions are present for these operations.

**Section sources**

- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)
- [remove.cache.ts:1-153](../../../src/cache/remove.cache.ts#L1-L153)

## Dependency Analysis

- Cohesion and Coupling
  - Each module (blocked-user, removed-user) is cohesive around a single responsibility and depends on shared utilities (DTOs, repositories, caches).
  - Services depend on repositories and caches, minimizing controller logic.
- External Dependencies
  - TypeORM for persistence and SQL-level constraints.
  - Redis-backed cache utilities via CacheUtil (abstracted in cache classes).
- Potential Circular Dependencies
  - None observed among the modules under analysis.

```mermaid
graph LR
RouteBU["blocked-user/route.ts"] --> CtrlBU["blocked-user/controller.ts"]
CtrlBU --> SvcBU["blocked-user/service.ts"]
SvcBU --> RepoBU["blocked-user/repo.ts"]
SvcBU --> CacheBU["cache/block.cache.ts"]
RouteRU["removed-user/route.ts"] --> CtrlRU["removed-user/controller.ts"]
CtrlRU --> SvcRU["removed-user/service.ts"]
SvcRU --> RepoRU["removed-user/repo.ts"]
SvcRU --> CacheRU["cache/remove.cache.ts"]
SvcRU --> MatchSvc["match/service.ts"]
SvcBU --> MsgUtil["utils/message.util.ts"]
SvcRU --> MsgUtil
```

**Diagram sources**

- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)
- [route.ts:1-11](../../../src/modules/removed-user/route.ts#L1-L11)
- [controller.ts:1-21](../../../src/modules/removed-user/controller.ts#L1-L21)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [repo.ts:1-83](../../../src/modules/removed-user/repo.ts#L1-L83)
- [remove.cache.ts:1-153](../../../src/cache/remove.cache.ts#L1-L153)
- [service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)

**Section sources**

- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)
- [route.ts:1-11](../../../src/modules/removed-user/route.ts#L1-L11)
- [controller.ts:1-21](../../../src/modules/removed-user/controller.ts#L1-L21)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [repo.ts:1-83](../../../src/modules/removed-user/repo.ts#L1-L83)
- [remove.cache.ts:1-153](../../../src/cache/remove.cache.ts#L1-L153)
- [service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)

## Performance Considerations

- Caching Strategy
  - Uses set-based caches for O(1) membership checks and fast retrieval of blocked/removed lists.
  - Batch loading utilities enable efficient initialization of caches from database results.
- Persistence Design
  - Unique partial index on blocked_users ensures only one active block per pair.
  - Unique constraint on removed_users prevents duplicates.
- Transactions
  - Removal operations wrap match deletion and persistence in a transaction to maintain consistency.
- Recommendations
  - Monitor cache hit rates and TTL policies.
  - Consider background jobs to periodically sync caches from database for consistency.
  - Add pagination and filtering for endpoints that expose lists of blockers/removers.

## Troubleshooting Guide

- Common Validation Errors
  - Attempting to block or unblock oneself.
  - Attempting to block an already blocked user or unblock an already unblocked user.
- Error Handling Patterns
  - Validation failures raise Bad Request exceptions with localized messages.
  - Transaction failures during removal roll back changes and propagate errors.
- Audit Logging
  - Console logs indicate successful cache updates for blocking/removal operations. For production, integrate structured audit logs capturing administrative actions and user state changes.

**Section sources**

- [service.ts:48-103](../../../src/modules/blocked-user/service.ts#L48-L103)
- [service.ts:42-71](../../../src/modules/removed-user/service.ts#L42-L71)
- [block.cache.ts:22-51](../../../src/cache/block.cache.ts#L22-L51)
- [remove.cache.ts:22-51](../../../src/cache/remove.cache.ts#L22-L51)

## Conclusion

The blocking and removal system provides robust, transactional, and cache-backed operations for administrative user control. It enforces strong validation rules, maintains clear persistence models, and integrates with caching for performance. While immediate operational effects are guaranteed, no built-in notification or real-time event system is present for user awareness. Administrative dashboards offer complementary oversight capabilities.

## Appendices

### Data Models Overview

```mermaid
erDiagram
BLOCKED_USERS {
uuid id PK
uuid blocker_id FK
uuid blocked_id FK
timestamptz blocked_at
timestamptz unblocked_at
boolean is_active
}
REMOVED_USERS {
uuid id PK
uuid remover_id FK
uuid removed_id FK
timestamptz removed_at
}
USERS ||--o{ BLOCKED_USERS : "blocker"
USERS ||--o{ BLOCKED_USERS : "blocked"
USERS ||--o{ REMOVED_USERS : "remover"
USERS ||--o{ REMOVED_USERS : "removed"
```

**Diagram sources**

- [model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)
