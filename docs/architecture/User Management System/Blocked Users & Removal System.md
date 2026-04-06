# Blocked Users & Removal System

<cite>
**Referenced Files in This Document**
- [controller.ts](../../../src/modules/blocked-user/controller.ts)
- [service.ts](../../../src/modules/blocked-user/service.ts)
- [model.ts](../../../src/modules/blocked-user/model.ts)
- [repo.ts](../../../src/modules/blocked-user/repo.ts)
- [dto.ts](../../../src/modules/blocked-user/dto.ts)
- [route.ts](../../../src/modules/blocked-user/route.ts)
- [message.ts](../../../src/modules/blocked-user/message.ts)
- [controller.ts](../../../src/modules/removed-user/controller.ts)
- [service.ts](../../../src/modules/removed-user/service.ts)
- [model.ts](../../../src/modules/removed-user/model.ts)
- [repo.ts](../../../src/modules/removed-user/repo.ts)
- [dto.ts](../../../src/modules/removed-user/dto.ts)
- [route.ts](../../../src/modules/removed-user/route.ts)
- [message.ts](../../../src/modules/removed-user/message.ts)
- [block.cache.ts](../../../src/cache/block.cache.ts)
- [remove.cache.ts](../../../src/cache/remove.cache.ts)
- [global.middleware.ts](../../../src/middlewares/global.middleware.ts)
- [service.ts](../../../src/modules/match/service.ts)
- [index.ts](../../../src/utils/index.ts)
</cite>

## Table of Contents

1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Privacy, Compliance, and Legal Considerations](#privacy-compliance-and-legal-considerations)
9. [Practical Workflows and Examples](#practical-workflows-and-examples)
10. [Troubleshooting Guide](#troubleshooting-guide)
11. [Conclusion](#conclusion)

## Introduction

This document explains the Blocked Users and Removal System, covering user blocking/unblocking, blocked user management, and the removal workflow for permanent account-related actions. It documents the controller and service implementations, blocking logic, unblocking procedures, and the relationship tracking between users. It also details the Removed User model, removal caching, transactional integrity, and compliance considerations. Practical examples illustrate blocking/unblocking and removal workflows, along with privacy and performance implications.

## Project Structure

The Blocked Users and Removal System is implemented as two cohesive modules under the modules directory, each with dedicated controller, service, repository, DTO, route, and message files. Both systems leverage Redis-backed caches for fast existence checks and maintain relational integrity via TypeORM entities and repositories.

```mermaid
graph TB
subgraph "Blocked User Module"
BU_Controller["BlockedUser Controller"]
BU_Service["BlockedUser Service"]
BU_Repo["BlockedUser Repository"]
BU_Model["BlockedUser Model"]
BU_Cache["Block Cache"]
BU_Route["BlockedUser Routes"]
BU_DTO["BlockUserDto / UnblockUserDto"]
BU_Messages["BlockedUser Messages"]
end
subgraph "Removed User Module"
RU_Controller["RemovedUser Controller"]
RU_Service["RemovedUser Service"]
RU_Repo["RemovedUser Repository"]
RU_Model["RemovedUser Model"]
RU_Cache["Removed Cache"]
RU_Route["RemovedUser Routes"]
RU_DTO["RemoveUserDto"]
RU_Messages["RemovedUser Messages"]
end
subgraph "Shared"
GlobalMW["Global Middleware"]
MatchSvc["Match Service"]
Utils["Utils (MessageUtil, HeaderUtil)"]
end
BU_Route --> BU_Controller
BU_Controller --> BU_Service
BU_Service --> BU_Repo
BU_Service --> BU_Cache
BU_Repo --> BU_Model
BU_Controller --> Utils
BU_Route --> GlobalMW
RU_Route --> RU_Controller
RU_Controller --> RU_Service
RU_Service --> RU_Repo
RU_Service --> RU_Cache
RU_Service --> MatchSvc
RU_Repo --> RU_Model
RU_Controller --> Utils
RU_Route --> GlobalMW
```

**Diagram sources**

- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)
- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [dto.ts:1-14](../../../src/modules/blocked-user/dto.ts#L1-L14)
- [message.ts:1-54](../../../src/modules/blocked-user/message.ts#L1-L54)
- [controller.ts:1-28](../../../src/modules/removed-user/controller.ts#L1-L28)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [repo.ts:1-83](../../../src/modules/removed-user/repo.ts#L1-L83)
- [model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)
- [remove.cache.ts:1-153](../../../src/cache/remove.cache.ts#L1-L153)
- [route.ts:1-11](../../../src/modules/removed-user/route.ts#L1-L11)
- [dto.ts:1-8](../../../src/modules/removed-user/dto.ts#L1-L8)
- [message.ts:1-18](../../../src/modules/removed-user/message.ts#L1-L18)
- [global.middleware.ts:1-58](../../../src/middlewares/global.middleware.ts#L1-L58)
- [service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)
- [index.ts:1-12](../../../src/utils/index.ts#L1-L12)

**Section sources**

- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)
- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [dto.ts:1-14](../../../src/modules/blocked-user/dto.ts#L1-L14)
- [message.ts:1-54](../../../src/modules/blocked-user/message.ts#L1-L54)
- [controller.ts:1-28](../../../src/modules/removed-user/controller.ts#L1-L28)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [repo.ts:1-83](../../../src/modules/removed-user/repo.ts#L1-L83)
- [model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)
- [remove.cache.ts:1-153](../../../src/cache/remove.cache.ts#L1-L153)
- [route.ts:1-11](../../../src/modules/removed-user/route.ts#L1-L11)
- [dto.ts:1-8](../../../src/modules/removed-user/dto.ts#L1-L8)
- [message.ts:1-18](../../../src/modules/removed-user/message.ts#L1-L18)
- [global.middleware.ts:1-58](../../../src/middlewares/global.middleware.ts#L1-L58)
- [service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)
- [index.ts:1-12](../../../src/utils/index.ts#L1-L12)

## Core Components

- Blocked User Module
  - Controller: Handles blocking, unblocking, and fetching blockers list.
  - Service: Implements validation, cache updates, and persistence.
  - Repository: Manages persisted blocked relationships and queries.
  - Model: Defines the blocked user entity with active status and timestamps.
  - Cache: Provides fast membership checks and lists for blocked/unblocked sets.
  - DTOs: Validate input for blocking/unblocking.
  - Messages: Localized success/error messages.
  - Routes: Exposes endpoints with DTO validation.

- Removed User Module
  - Controller: Initiates removal process.
  - Service: Validates, deletes related matches within a transaction, updates caches, persists removal.
  - Repository: Manages persisted removal records and status queries.
  - Model: Defines the removed user entity with creation timestamp.
  - Cache: Provides fast membership checks and lists for removal/removers.
  - DTOs: Validates removal input.
  - Messages: Localized success/error messages.
  - Routes: Exposes endpoint with DTO validation.

**Section sources**

- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)
- [dto.ts:1-14](../../../src/modules/blocked-user/dto.ts#L1-L14)
- [message.ts:1-54](../../../src/modules/blocked-user/message.ts#L1-L54)
- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [controller.ts:1-28](../../../src/modules/removed-user/controller.ts#L1-L28)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [repo.ts:1-83](../../../src/modules/removed-user/repo.ts#L1-L83)
- [model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)
- [remove.cache.ts:1-153](../../../src/cache/remove.cache.ts#L1-L153)
- [dto.ts:1-8](../../../src/modules/removed-user/dto.ts#L1-L8)
- [message.ts:1-18](../../../src/modules/removed-user/message.ts#L1-L18)
- [route.ts:1-11](../../../src/modules/removed-user/route.ts#L1-L11)

## Architecture Overview

The system follows a layered architecture:

- Controllers handle HTTP requests and responses, delegate to services, and use localization utilities.
- Services encapsulate business logic, enforce validations, coordinate caches, and orchestrate repositories.
- Repositories manage persistence via TypeORM with explicit queries for performance-sensitive operations.
- Caches (Redis-backed) accelerate existence checks and reduce database load for frequent operations.
- Shared middleware validates DTOs and centralizes error handling/logging.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "BlockedUser Routes"
participant Ctrl as "BlockedUser Controller"
participant Svc as "BlockedUser Service"
participant Cache as "Block Cache"
participant Repo as "BlockedUser Repository"
participant Model as "BlockedUser Model"
Client->>Route : POST /block
Route->>Ctrl : block(userId, body)
Ctrl->>Svc : block(userId, dto, lang)
Svc->>Cache : addBlock(userId, blockedId)
Svc->>Repo : save(blockerId, blockedId)
Repo->>Model : persist record
Model-->>Repo : saved entity
Repo-->>Svc : entity
Svc-->>Ctrl : result
Ctrl-->>Client : 201 JSON with localized message
```

**Diagram sources**

- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)

**Section sources**

- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)

## Detailed Component Analysis

### Blocked User Module

#### Class Diagram

```mermaid
classDiagram
class BlockUserController {
+block(req, res) Promise<void>
+unblock(req, res) Promise<void>
+getBlockersList(req, res) Promise<void>
}
class BlockUserService {
+block(userId, dto, lang) Promise<any>
+unblock(userId, dto, lang) Promise<void>
+getBlockersList(userId, filters) Promise<any>
+isUserBlocked(blockerId, blockedId) Promise<boolean>
-validateNotSelfBlock(userId, blockedId, lang) void
-validateNotAlreadyBlocked(userId, blockedId, lang) Promise<void>
-validateNotSelfUnblock(userId, blockedId, lang) void
-validateNotAlreadyUnblocked(userId, blockedId, lang) Promise<void>
}
class BlockedUserRepository {
+save(blockerId, blockedId) Promise<BlockedUser>
+findBlockedUserByUserId(blockerId, blockedId) Promise<BlockedUser|null>
+findBlockerIdsByBlockedId(blockedId) Promise<string[]>
+findBlockedIdsByBlockerId(blockerId) Promise<string[]>
+updateBlockStatus(blockerId, blockedId) Promise<void>
+isBlocked(blockerId, blockedId) Promise<boolean>
+findBlockedUsersWithDetails(blockerId, filters) Promise<any>
}
class BlockedUser {
+id : string
+blockerId : User
+blockedId : User
+blockedAt : Date
+unblockedAt : Date?
+isActive : boolean
}
class BlockCache {
+addBlock(blockerId, blockedId) Promise<void>
+removeBlock(blockerId, blockedId) Promise<void>
+hasBlocked(blockerId, blockedId) Promise<boolean|null>
+getBlockedUsers(blockerId) Promise<string[]>
+loadUserBlocks(blockerId, ids) Promise<void>
+clearUserBlocks(blockerId) Promise<void>
+isBlockedBy(userId, blockerId) Promise<boolean|null>
+getBlockedByUsers(userId) Promise<string[]>
+loadBlockedBy(userId, ids) Promise<void>
+clearBlockedBy(userId) Promise<void>
+getBlockedByCount(userId) Promise<number>
}
BlockUserController --> BlockUserService : "calls"
BlockUserService --> BlockedUserRepository : "persists"
BlockUserService --> BlockCache : "updates"
BlockedUserRepository --> BlockedUser : "manages"
```

**Diagram sources**

- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)

#### Blocking Logic Flow

```mermaid
flowchart TD
Start(["Start block(userId, dto)"]) --> ValidateSelf["Validate not self-block"]
ValidateSelf --> SelfOk{"Self-block?"}
SelfOk --> |Yes| ThrowSelf["Throw error: cannot block yourself"]
SelfOk --> |No| ValidateExists["Check cache for existing block"]
ValidateExists --> Exists{"Already blocked?"}
Exists --> |Yes| ThrowExists["Throw error: already blocked"]
Exists --> |No| UpdateCache["Add to BlockCache"]
UpdateCache --> Persist["Persist to BlockedUserRepository"]
Persist --> Done(["Done"])
ThrowSelf --> Done
ThrowExists --> Done
```

**Diagram sources**

- [service.ts:8-20](../../../src/modules/blocked-user/service.ts#L8-L20)
- [block.cache.ts:22-31](../../../src/cache/block.cache.ts#L22-L31)
- [repo.ts:13-19](../../../src/modules/blocked-user/repo.ts#L13-L19)

#### Unblocking Logic Flow

```mermaid
flowchart TD
StartU(["Start unblock(userId, dto)"]) --> ValidateSelfU["Validate not self-unblock"]
ValidateSelfU --> SelfOkU{"Self-unblock?"}
SelfOkU --> |Yes| ThrowSelfU["Throw error: cannot unblock yourself"]
SelfOkU --> |No| ValidateActive["Find existing active block"]
ValidateActive --> Active{"Exists and active?"}
Active --> |No| ThrowActive["Throw error: not blocked"]
Active --> |Yes| UpdateCacheU["Remove from BlockCache"]
UpdateCacheU --> Deactivate["Update block status (set inactive)"]
Deactivate --> DoneU(["Done"])
ThrowSelfU --> DoneU
ThrowActive --> DoneU
```

**Diagram sources**

- [service.ts:26-37](../../../src/modules/blocked-user/service.ts#L26-L37)
- [block.cache.ts:38-51](../../../src/cache/block.cache.ts#L38-L51)
- [repo.ts:51-67](../../../src/modules/blocked-user/repo.ts#L51-L67)

#### Blocked Users List Query

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "BlockedUser Routes"
participant Ctrl as "BlockedUser Controller"
participant Svc as "BlockedUser Service"
participant Repo as "BlockedUser Repository"
Client->>Route : GET /block/list?page=1
Route->>Ctrl : getBlockersList(userId, {page})
Ctrl->>Svc : getBlockersList(userId, filters)
Svc->>Repo : findBlockedUsersWithDetails(userId, filters)
Repo-->>Svc : paginated results with counts
Svc-->>Ctrl : result
Ctrl-->>Client : 200 JSON with localized message and data
```

**Diagram sources**

- [route.ts:8-8](../../../src/modules/blocked-user/route.ts#L8-L8)
- [controller.ts:42-65](../../../src/modules/blocked-user/controller.ts#L42-L65)
- [service.ts:39-41](../../../src/modules/blocked-user/service.ts#L39-L41)
- [repo.ts:80-107](../../../src/modules/blocked-user/repo.ts#L80-L107)

**Section sources**

- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)
- [dto.ts:1-14](../../../src/modules/blocked-user/dto.ts#L1-L14)
- [message.ts:1-54](../../../src/modules/blocked-user/message.ts#L1-L54)
- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)

### Removed User Module

#### Class Diagram

```mermaid
classDiagram
class RemoveUserController {
+remove(req, res) Promise<void>
}
class RemoveUserService {
+remove(userId, dto, lang) Promise<any>
+getRemoverIdsByRemovedId(removedId) Promise<string[]>
+getRemovedIdsByRemoverId(removerId) Promise<string[]>
+isUserRemoved(userId, targetUserId) Promise<boolean>
-validateIsAlreadyRemoved(removerId, removedId, lang) void
-executeInTransaction(cb) Promise<T>
}
class RemovedUserRepository {
+save(removerId, removedId) Promise<RemovedUser>
+findByRemoverIdAndRemovedId(removerId, removedId) Promise<RemovedUser|null>
+findRemovedIdsByRemoverId(removerId) Promise<string[]>
+findRemoverIdsByRemovedId(removedId) Promise<string[]>
+checkRemovalStatus(userId, targetUserId) Promise<{isRemovedByMe, isRemovedByUser}>
}
class RemovedUser {
+id : string
+removerId : User
+removedId : User
+removedAt : Date
}
class RemovedCache {
+addRemoved(removerId, removedId) Promise<void>
+removeRemoved(removerId, removedId) Promise<void>
+hasRemoved(removerId, removedId) Promise<boolean|null>
+getRemovedUsers(removerId) Promise<string[]>
+loadUserRemovals(removerId, ids) Promise<void>
+clearUserRemovals(removerId) Promise<void>
+isRemovedBy(userId, removerId) Promise<boolean|null>
+getRemovedByUsers(userId) Promise<string[]>
+loadRemovedBy(userId, ids) Promise<void>
+clearRemovedBy(userId) Promise<void>
+getRemovedByCount(userId) Promise<number>
}
class MatchService {
+deleteMatch(user1Id, user2Id, manager) Promise<void>
}
RemoveUserController --> RemoveUserService : "calls"
RemoveUserService --> RemovedUserRepository : "persists"
RemoveUserService --> RemovedCache : "updates"
RemoveUserService --> MatchService : "deletes match"
RemovedUserRepository --> RemovedUser : "manages"
```

**Diagram sources**

- [controller.ts:1-28](../../../src/modules/removed-user/controller.ts#L1-L28)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [repo.ts:1-83](../../../src/modules/removed-user/repo.ts#L1-L83)
- [model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)
- [remove.cache.ts:1-153](../../../src/cache/remove.cache.ts#L1-L153)
- [service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)

#### Removal Workflow Sequence

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "RemovedUser Routes"
participant Ctrl as "RemovedUser Controller"
participant Svc as "RemovedUser Service"
participant Match as "Match Service"
participant Cache as "Removed Cache"
participant Repo as "RemovedUser Repository"
participant Model as "RemovedUser Model"
Client->>Route : POST /remove
Route->>Ctrl : remove(userId, body)
Ctrl->>Svc : remove(userId, dto, lang)
Svc->>Svc : validateIsAlreadyRemoved()
Svc->>Match : deleteMatch(userId, removedId, manager)
Svc->>Cache : addRemoved(userId, removedId)
Svc->>Repo : save(removerId, removedId)
Repo->>Model : persist record
Model-->>Repo : saved entity
Repo-->>Svc : entity
Svc-->>Ctrl : result
Ctrl-->>Client : 201 JSON with localized message
```

**Diagram sources**

- [route.ts:8-8](../../../src/modules/removed-user/route.ts#L8-L8)
- [controller.ts:7-24](../../../src/modules/removed-user/controller.ts#L7-L24)
- [service.ts:10-23](../../../src/modules/removed-user/service.ts#L10-L23)
- [service.ts:15-23](../../../src/modules/match/service.ts#L15-L23)
- [remove.cache.ts:22-31](../../../src/cache/remove.cache.ts#L22-L31)
- [repo.ts:12-19](../../../src/modules/removed-user/repo.ts#L12-L19)
- [model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)

**Section sources**

- [controller.ts:1-28](../../../src/modules/removed-user/controller.ts#L1-L28)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [repo.ts:1-83](../../../src/modules/removed-user/repo.ts#L1-L83)
- [model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)
- [remove.cache.ts:1-153](../../../src/cache/remove.cache.ts#L1-L153)
- [dto.ts:1-8](../../../src/modules/removed-user/dto.ts#L1-L8)
- [message.ts:1-18](../../../src/modules/removed-user/message.ts#L1-L18)
- [route.ts:1-11](../../../src/modules/removed-user/route.ts#L1-L11)
- [service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)

## Dependency Analysis

- Controllers depend on services and localization utilities.
- Services depend on repositories, caches, and shared utilities.
- Repositories depend on TypeORM DataSource and entities.
- Caches depend on shared CacheUtil abstraction.
- RemovedUser service depends on MatchService for referential cleanup.

```mermaid
graph LR
CtrlBU["BlockedUser Controller"] --> SvcBU["BlockedUser Service"]
CtrlRU["RemovedUser Controller"] --> SvcRU["RemovedUser Service"]
SvcBU --> RepoBU["BlockedUser Repository"]
SvcRU --> RepoRU["RemovedUser Repository"]
SvcBU --> CacheBU["Block Cache"]
SvcRU --> CacheRU["Removed Cache"]
SvcRU --> MatchSvc["Match Service"]
RepoBU --> ModelBU["BlockedUser Model"]
RepoRU --> ModelRU["RemovedUser Model"]
CtrlBU --> Utils["MessageUtil / HeaderUtil"]
CtrlRU --> Utils
Routes["Routes"] --> CtrlBU
Routes --> CtrlRU
Routes --> MW["Global Middleware"]
```

**Diagram sources**

- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)
- [controller.ts:1-28](../../../src/modules/removed-user/controller.ts#L1-L28)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [repo.ts:1-83](../../../src/modules/removed-user/repo.ts#L1-L83)
- [model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)
- [remove.cache.ts:1-153](../../../src/cache/remove.cache.ts#L1-L153)
- [service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)
- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [route.ts:1-11](../../../src/modules/removed-user/route.ts#L1-L11)
- [global.middleware.ts:1-58](../../../src/middlewares/global.middleware.ts#L1-L58)
- [index.ts:1-12](../../../src/utils/index.ts#L1-L12)

**Section sources**

- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [repo.ts:1-111](../../../src/modules/blocked-user/repo.ts#L1-L111)
- [model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)
- [controller.ts:1-28](../../../src/modules/removed-user/controller.ts#L1-L28)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [repo.ts:1-83](../../../src/modules/removed-user/repo.ts#L1-L83)
- [model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)
- [remove.cache.ts:1-153](../../../src/cache/remove.cache.ts#L1-L153)
- [service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)
- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [route.ts:1-11](../../../src/modules/removed-user/route.ts#L1-L11)
- [global.middleware.ts:1-58](../../../src/middlewares/global.middleware.ts#L1-L58)
- [index.ts:1-12](../../../src/utils/index.ts#L1-L12)

## Performance Considerations

- Caching Strategy
  - Block Cache and Removed Cache use Redis sets to store blocked/removal relationships, enabling O(1) membership checks and fast enumeration of blockers/removers.
  - Cache keys are partitioned into “I blocked” and “blocked by me” sets to support efficient reverse lookups.
- Database Indexing and Queries
  - BlockedUser entity defines a unique partial index on blockerId and blockedId where is_active is true, preventing duplicate active blocks and supporting fast lookups.
  - BlockedUser repository uses raw SQL for updating block status to minimize ORM overhead.
  - RemovedUser entity has a unique constraint and a check constraint ensuring logical ordering of IDs.
- Pagination and Selectivity
  - Blocked users list query uses window functions and pagination to avoid heavy scans.
- Transactions
  - RemovedUser removal executes within a transaction to ensure atomicity of match deletion and removal record creation.

[No sources needed since this section provides general guidance]

## Privacy, Compliance, and Legal Considerations

- Data Retention
  - BlockedUser maintains timestamps for blocking and unblocking, allowing audit trails of user interactions.
  - RemovedUser maintains a creation timestamp for removal events.
- Auditability
  - Both modules expose methods to fetch related lists (e.g., blockers, removers) and status checks, supporting internal audits.
- Localization
  - Success and error messages are localized, aiding user communication across supported languages.
- Integrity and Idempotency
  - Cache-based existence checks prevent duplicate operations and redundant writes.
  - Unique constraints and partial indexes enforce data integrity.

[No sources needed since this section provides general guidance]

## Practical Workflows and Examples

### Blocking a User

- Endpoint: POST /
- Steps:
  - Validate DTO (blockedId is a UUID and present).
  - Ensure requester is not blocking themselves.
  - Check cache for existing block; if exists, reject.
  - Add to BlockCache and persist to BlockedUserRepository.
  - Respond with localized success message.

**Section sources**

- [route.ts:9-9](../../../src/modules/blocked-user/route.ts#L9-L9)
- [service.ts:8-20](../../../src/modules/blocked-user/service.ts#L8-L20)
- [block.cache.ts:22-31](../../../src/cache/block.cache.ts#L22-L31)
- [repo.ts:13-19](../../../src/modules/blocked-user/repo.ts#L13-L19)
- [message.ts:1-20](../../../src/modules/blocked-user/message.ts#L1-L20)

### Unblocking a User

- Endpoint: PATCH /unblock
- Steps:
  - Validate DTO (blockedId is a UUID and present).
  - Ensure requester is not unblocking themselves.
  - Verify an active block exists; if not, reject.
  - Remove from BlockCache and update block status to inactive.
  - Respond with localized success message.

**Section sources**

- [route.ts:10-10](../../../src/modules/blocked-user/route.ts#L10-L10)
- [service.ts:26-37](../../../src/modules/blocked-user/service.ts#L26-L37)
- [block.cache.ts:38-51](../../../src/cache/block.cache.ts#L38-L51)
- [repo.ts:51-67](../../../src/modules/blocked-user/repo.ts#L51-L67)
- [message.ts:8-13](../../../src/modules/blocked-user/message.ts#L8-L13)

### Fetching Blocked Users List

- Endpoint: GET /list?page={number}
- Steps:
  - Paginate results with a fixed limit.
  - Join with users and optional primary photo to enrich profile data.
  - Return total pages and current page metadata.

**Section sources**

- [route.ts:8-8](../../../src/modules/blocked-user/route.ts#L8-L8)
- [controller.ts:42-65](../../../src/modules/blocked-user/controller.ts#L42-L65)
- [service.ts:39-41](../../../src/modules/blocked-user/service.ts#L39-L41)
- [repo.ts:80-107](../../../src/modules/blocked-user/repo.ts#L80-L107)

### Removing a User (Permanent Action)

- Endpoint: POST /
- Steps:
  - Validate DTO (removedId is a UUID and present).
  - Ensure requester has not already removed this user (cache check).
  - Delete any matching relationship using MatchService within a transaction.
  - Add to RemovedCache and persist to RemovedUserRepository.
  - Respond with localized success message.

**Section sources**

- [route.ts:8-8](../../../src/modules/removed-user/route.ts#L8-L8)
- [controller.ts:7-24](../../../src/modules/removed-user/controller.ts#L7-L24)
- [service.ts:10-23](../../../src/modules/removed-user/service.ts#L10-L23)
- [service.ts:15-23](../../../src/modules/match/service.ts#L15-L23)
- [remove.cache.ts:22-31](../../../src/cache/remove.cache.ts#L22-L31)
- [repo.ts:12-19](../../../src/modules/removed-user/repo.ts#L12-L19)
- [message.ts:1-8](../../../src/modules/removed-user/message.ts#L1-L8)

## Troubleshooting Guide

- Validation Failures
  - DTO validation errors are caught by global middleware and returned with formatted field-specific messages.
- Business Rule Violations
  - Attempting to block/unblock oneself or removing already-removed users triggers localized error messages.
- Cache vs Database Consistency
  - If cache and database diverge, re-sync by loading existing relationships from the database into cache during initialization or refresh flows.
- Transaction Rollback
  - Removal failures roll back the transaction, preventing partial state changes.

**Section sources**

- [global.middleware.ts:22-33](../../../src/middlewares/global.middleware.ts#L22-L33)
- [service.ts:52-103](../../../src/modules/blocked-user/service.ts#L52-L103)
- [service.ts:42-54](../../../src/modules/removed-user/service.ts#L42-L54)
- [service.ts:56-71](../../../src/modules/removed-user/service.ts#L56-L71)

## Conclusion

The Blocked Users and Removal System provides robust, scalable mechanisms for managing user relationships with strong caching, transactional integrity, and audit-friendly persistence. The modular design ensures clear separation of concerns, while DTO validation and centralized error handling improve reliability. The system supports practical workflows for blocking/unblocking and removal, with built-in safeguards against misuse and redundancy.
