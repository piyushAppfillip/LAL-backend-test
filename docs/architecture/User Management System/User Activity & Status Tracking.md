# User Activity & Status Tracking

<cite>
**Referenced Files in This Document**
- [user-activity-status.cache.ts](../../../src/cache/user-activity-status.cache.ts)
- [cache.util.ts](../../../src/utils/cache.util.ts)
- [redis.config.ts](../../../src/config/redis.config.ts)
- [socket.ts](../../../src/modules/chat/socket.ts)
- [user-activity-status.event.ts](../../../src/modules/chat/events/user-activity-status.event.ts)
- [middleware.ts](../../../src/modules/chat/middleware.ts)
- [types.ts](../../../src/modules/chat/types.ts)
- [block.cache.ts](../../../src/cache/block.cache.ts)
- [notification-tokens\controller.ts](../../../src/modules/user/notification-tokens/controller.ts)
- [notification-tokens\service.ts](../../../src/modules/user/notification-tokens/service.ts)
- [notification-tokens\repo.ts](../../../src/modules/user/notification-tokens/repo.ts)
- [notification-tokens\model.ts](../../../src/modules/user/notification-tokens/model.ts)
- [notification-tokens\route.ts](../../../src/modules/user/notification-tokens/route.ts)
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

This document describes the user activity and status tracking system, focusing on:

- Real-time user presence tracking via WebSocket connections and Socket.IO
- Activity status management using Redis-backed sets for online/offline state
- Notification token handling for push notifications, including device lifecycle and storage
- Cache structure and TTL strategies for activity status
- Broadcasting mechanisms and cache invalidation patterns
- Examples of activity tracking scenarios, status broadcasting, and notification delivery workflows
- Performance optimization, real-time synchronization, and scalability considerations

## Project Structure

The system spans several modules:

- Chat module: WebSocket initialization, authentication, and activity status events
- Cache utilities: Redis client integration and generic cache helpers
- User activity cache: Redis set-based online user tracking
- Block cache: Related user relationship caches used during cache refresh/clear
- Notification tokens: Express routes, service, repository, and entity for storing tokens

```mermaid
graph TB
subgraph "Realtime Layer"
S["SocketManager<br/>socket.ts"]
E["UserActivityStatusEvent<br/>user-activity-status.event.ts"]
M["Socket Middleware<br/>middleware.ts"]
end
subgraph "Caching Layer"
U["CacheUtil<br/>cache.util.ts"]
A["UserActivityStatusCache<br/>user-activity-status.cache.ts"]
B["BlockCache<br/>block.cache.ts"]
R["Redis Client<br/>redis.config.ts"]
end
subgraph "Notifications"
RT["Route<br/>notification-tokens/route.ts"]
CTRL["Controller<br/>notification-tokens/controller.ts"]
SVC["Service<br/>notification-tokens/service.ts"]
REPO["Repository<br/>notification-tokens/repo.ts"]
MODEL["Model<br/>notification-tokens/model.ts"]
end
S --> E
S --> M
E --> A
E --> B
A --> U
U --> R
RT --> CTRL
CTRL --> SVC
SVC --> REPO
REPO --> MODEL
```

**Diagram sources**

- [socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)
- [user-activity-status.event.ts:9-106](../../../src/modules/chat/events/user-activity-status.event.ts#L9-L106)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [cache.util.ts:4-347](../../../src/utils/cache.util.ts#L4-L347)
- [user-activity-status.cache.ts:3-54](../../../src/cache/user-activity-status.cache.ts#L3-L54)
- [block.cache.ts:3-153](../../../src/cache/block.cache.ts#L3-L153)
- [redis.config.ts:1-29](../../../src/config/redis.config.ts#L1-L29)
- [notification-tokens\route.ts:1-11](../../../src/modules/user/notification-tokens/route.ts#L1-L11)
- [notification-tokens\controller.ts:1-21](../../../src/modules/user/notification-tokens/controller.ts#L1-L21)
- [notification-tokens\service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)
- [notification-tokens\repo.ts:1-38](../../../src/modules/user/notification-tokens/repo.ts#L1-L38)
- [notification-tokens\model.ts:1-16](../../../src/modules/user/notification-tokens/model.ts#L1-L16)

**Section sources**

- [socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)
- [user-activity-status.event.ts:9-106](../../../src/modules/chat/events/user-activity-status.event.ts#L9-L106)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [cache.util.ts:4-347](../../../src/utils/cache.util.ts#L4-L347)
- [user-activity-status.cache.ts:3-54](../../../src/cache/user-activity-status.cache.ts#L3-L54)
- [block.cache.ts:3-153](../../../src/cache/block.cache.ts#L3-L153)
- [redis.config.ts:1-29](../../../src/config/redis.config.ts#L1-L29)
- [notification-tokens\route.ts:1-11](../../../src/modules/user/notification-tokens/route.ts#L1-L11)
- [notification-tokens\controller.ts:1-21](../../../src/modules/user/notification-tokens/controller.ts#L1-L21)
- [notification-tokens\service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)
- [notification-tokens\repo.ts:1-38](../../../src/modules/user/notification-tokens/repo.ts#L1-L38)
- [notification-tokens\model.ts:1-16](../../../src/modules/user/notification-tokens/model.ts#L1-L16)

## Core Components

- UserActivityStatusCache: Manages a Redis set of currently online users with add/remove/is-member/list/count/clear operations.
- CacheUtil: Provides Redis primitives including set operations, generic get-or-fetch with TTL, and cache invalidation helpers.
- SocketManager and UserActivityStatusEvent: On connection, join user room, refresh related caches, mark user online, and broadcast status; on disconnect, clear related caches, mark user offline, and broadcast status.
- Socket middleware: Authenticates sockets using JWT and enforces payload size limits.
- Notification tokens: Express route, controller, service, repository, and entity for managing push notification tokens per user.

**Section sources**

- [user-activity-status.cache.ts:3-54](../../../src/cache/user-activity-status.cache.ts#L3-L54)
- [cache.util.ts:266-347](../../../src/utils/cache.util.ts#L266-L347)
- [socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)
- [user-activity-status.event.ts:9-106](../../../src/modules/chat/events/user-activity-status.event.ts#L9-L106)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [notification-tokens\route.ts:1-11](../../../src/modules/user/notification-tokens/route.ts#L1-L11)
- [notification-tokens\controller.ts:1-21](../../../src/modules/user/notification-tokens/controller.ts#L1-L21)
- [notification-tokens\service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)
- [notification-tokens\repo.ts:1-38](../../../src/modules/user/notification-tokens/repo.ts#L1-L38)
- [notification-tokens\model.ts:1-16](../../../src/modules/user/notification-tokens/model.ts#L1-L16)

## Architecture Overview

The system integrates WebSocket presence with Redis-backed caching and a separate notification token storage layer.

```mermaid
sequenceDiagram
participant Client as "Client App"
participant Socket as "SocketManager<br/>socket.ts"
participant Auth as "SocketAuthMiddleware<br/>middleware.ts"
participant Event as "UserActivityStatusEvent<br/>user-activity-status.event.ts"
participant Cache as "UserActivityStatusCache<br/>user-activity-status.cache.ts"
participant Util as "CacheUtil<br/>cache.util.ts"
participant Redis as "Redis<br/>redis.config.ts"
Client->>Socket : Connect with JWT token
Socket->>Auth : Validate token and attach user
Auth-->>Socket : Authenticated socket
Socket->>Event : markUserOnline(socket)
Event->>Cache : setOnlineStatus(userId, true)
Cache->>Util : setAdd("users-online", userId)
Util->>Redis : SADD + optional EXPIRE
Event->>Event : load related caches (blocks/removed)
Event->>Client : Broadcast "user-online" to peers
Client-->>Socket : Disconnect
Socket->>Event : markUserOffline(socket)
Event->>Cache : setOnlineStatus(userId, false)
Cache->>Util : SREM "users-online", userId
Event->>Event : clear related caches (blocks/removed)
Event->>Client : Broadcast "user-offline" to peers
```

**Diagram sources**

- [socket.ts:64-100](../../../src/modules/chat/socket.ts#L64-L100)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [user-activity-status.event.ts:10-48](../../../src/modules/chat/events/user-activity-status.event.ts#L10-L48)
- [user-activity-status.cache.ts:11-19](../../../src/cache/user-activity-status.cache.ts#L11-L19)
- [cache.util.ts:274-286](../../../src/utils/cache.util.ts#L274-L286)
- [redis.config.ts:13-29](../../../src/config/redis.config.ts#L13-L29)

## Detailed Component Analysis

### User Activity Status Cache

- Purpose: Track online users in a Redis set keyed by a constant label.
- Operations:
  - Add user to online set on connection
  - Remove user from online set on disconnect
  - Check membership for online status
  - List online users and count
  - Clear all online users (admin/tooling)

```mermaid
classDiagram
class UserActivityStatusCache {
+setOnlineStatus(userId, isOnline) Promise~void~
+isUserOnline(userId) Promise~boolean|null~
+getOnlineUsers() Promise~string[]~
+getOnlineUserCount() Promise~number~
+clearAllOnlineUsers() Promise~void~
}
class CacheUtil {
+setAdd(key, members, ttl?) Promise~void~
+setRemove(key, members) Promise~number~
+setIsMember(key, member) Promise~boolean|null~
+setGetMembers(key) Promise~string[]~
+setGetCount(key) Promise~number~
+delete(key) Promise~void~
}
UserActivityStatusCache --> CacheUtil : "uses"
```

**Diagram sources**

- [user-activity-status.cache.ts:3-54](../../../src/cache/user-activity-status.cache.ts#L3-L54)
- [cache.util.ts:266-347](../../../src/utils/cache.util.ts#L266-L347)

**Section sources**

- [user-activity-status.cache.ts:3-54](../../../src/cache/user-activity-status.cache.ts#L3-L54)
- [cache.util.ts:274-345](../../../src/utils/cache.util.ts#L274-L345)

### Cache Utilities and Redis Integration

- Provides generic Redis operations including set operations, get-or-fetch with TTL, and cache invalidation helpers.
- Set operations support optional TTL on add.
- Centralized Redis client configured with retry strategy and connection health logging.

```mermaid
flowchart TD
Start(["CacheUtil.setAdd"]) --> CheckTTL{"Has TTL?"}
CheckTTL --> |Yes| SADD["SADD members"]
SADD --> EXPIRE["EXPIRE key ttl"]
CheckTTL --> |No| SADD2["SADD members"]
EXPIRE --> Done(["Done"])
SADD2 --> Done
```

**Diagram sources**

- [cache.util.ts:274-286](../../../src/utils/cache.util.ts#L274-L286)
- [redis.config.ts:13-29](../../../src/config/redis.config.ts#L13-L29)

**Section sources**

- [cache.util.ts:274-286](../../../src/utils/cache.util.ts#L274-L286)
- [redis.config.ts:13-29](../../../src/config/redis.config.ts#L13-L29)

### WebSocket Presence and Status Broadcasting

- SocketManager initializes Socket.IO with resilient transport settings, applies authentication and payload-size middleware, and registers handlers.
- On connection:
  - Joins user-specific room
  - Loads related caches (blocks/removed)
  - Marks user online in activity cache
  - Broadcasts "user-online" to peers
- On disconnect:
  - Clears related caches
  - Marks user offline
  - Broadcasts "user-offline"

```mermaid
sequenceDiagram
participant S as "SocketManager"
participant E as "UserActivityStatusEvent"
participant C as "UserActivityStatusCache"
participant U as "CacheUtil"
participant R as "Redis"
S->>E : markUserOnline(socket)
E->>E : join user room
E->>E : load related caches
E->>C : setOnlineStatus(userId, true)
C->>U : setAdd("users-online", userId)
U->>R : SADD + optional EXPIRE
E->>S : broadcast "user-online"
S->>E : markUserOffline(socket)
E->>E : clear related caches
E->>C : setOnlineStatus(userId, false)
C->>U : setRemove("users-online", userId)
U->>R : SREM
E->>S : broadcast "user-offline"
```

**Diagram sources**

- [socket.ts:64-100](../../../src/modules/chat/socket.ts#L64-L100)
- [user-activity-status.event.ts:10-48](../../../src/modules/chat/events/user-activity-status.event.ts#L10-L48)
- [user-activity-status.cache.ts:11-19](../../../src/cache/user-activity-status.cache.ts#L11-L19)
- [cache.util.ts:274-301](../../../src/utils/cache.util.ts#L274-L301)

**Section sources**

- [socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)
- [user-activity-status.event.ts:9-106](../../../src/modules/chat/events/user-activity-status.event.ts#L9-L106)
- [types.ts:79-81](../../../src/modules/chat/types.ts#L79-L81)

### Notification Tokens Service

- Route: Exposes a PUT endpoint to update a user’s notification token.
- Controller: Extracts authenticated user ID and delegates to service.
- Service: Upserts token into repository.
- Repository: TypeORM repository for token entity with upsert, find, and delete operations.
- Model: Entity mapping with unique token constraint and cascade delete on user removal.

```mermaid
classDiagram
class NotificationTokenRoute {
+PUT /notification-token
}
class NotificationTokenController {
+updateToken(req,res)
}
class NotificationTokenService {
+updateToken(userId, token)
+findTokensByUserId(userId)
+deleteByTokenAndUserId(userId, token)
}
class NotificationTokenRepository {
+upsert(userId, token)
+findTokensByUserId(userId)
+findByUserId(userId)
+deleteByTokenAndUserId(userId, token)
+deleteByUserId(userId)
}
class NotificationToken {
+id
+token
+user
}
NotificationTokenRoute --> NotificationTokenController : "routes to"
NotificationTokenController --> NotificationTokenService : "calls"
NotificationTokenService --> NotificationTokenRepository : "uses"
NotificationTokenRepository --> NotificationToken : "manages"
```

**Diagram sources**

- [notification-tokens\route.ts:1-11](../../../src/modules/user/notification-tokens/route.ts#L1-L11)
- [notification-tokens\controller.ts:1-21](../../../src/modules/user/notification-tokens/controller.ts#L1-L21)
- [notification-tokens\service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)
- [notification-tokens\repo.ts:1-38](../../../src/modules/user/notification-tokens/repo.ts#L1-L38)
- [notification-tokens\model.ts:1-16](../../../src/modules/user/notification-tokens/model.ts#L1-L16)

**Section sources**

- [notification-tokens\route.ts:1-11](../../../src/modules/user/notification-tokens/route.ts#L1-L11)
- [notification-tokens\controller.ts:1-21](../../../src/modules/user/notification-tokens/controller.ts#L1-L21)
- [notification-tokens\service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)
- [notification-tokens\repo.ts:1-38](../../../src/modules/user/notification-tokens/repo.ts#L1-L38)
- [notification-tokens\model.ts:1-16](../../../src/modules/user/notification-tokens/model.ts#L1-L16)

### Cache Invalidation and Refresh Patterns

- During user online: loads related caches (e.g., blocks/removed) to keep UI state consistent.
- During user offline: clears related caches to prevent stale data.
- These patterns ensure cache coherence without relying on TTL for presence.

```mermaid
flowchart TD
Conn["User Connect"] --> Load["Load related caches"]
Load --> Online["Mark Online in 'users-online' set"]
Online --> Broadcast["Broadcast 'user-online'"]
Disc["User Disconnect"] --> Clear["Clear related caches"]
Clear --> Offline["Mark Offline in 'users-online' set"]
Offline --> Broadcast2["Broadcast 'user-offline'"]
```

**Diagram sources**

- [user-activity-status.event.ts:19-48](../../../src/modules/chat/events/user-activity-status.event.ts#L19-L48)
- [block.cache.ts:79-95](../../../src/cache/block.cache.ts#L79-L95)

**Section sources**

- [user-activity-status.event.ts:19-48](../../../src/modules/chat/events/user-activity-status.event.ts#L19-L48)
- [block.cache.ts:79-141](../../../src/cache/block.cache.ts#L79-L141)

## Dependency Analysis

- SocketManager depends on:
  - SocketAuthMiddleware for JWT verification and attaching user identity
  - UserActivityStatusEvent for presence transitions and broadcasting
- UserActivityStatusEvent depends on:
  - UserActivityStatusCache for online/offline state
  - BlockCache and RemovedCache for cache refresh/clear routines
- UserActivityStatusCache depends on:
  - CacheUtil for Redis set operations
- CacheUtil depends on:
  - Redis client configured in redis.config.ts
- Notification tokens stack depends on:
  - Express route -> controller -> service -> repository -> entity
  - TypeORM data source for persistence

```mermaid
graph LR
Socket["socket.ts"] --> Auth["middleware.ts"]
Socket --> Event["user-activity-status.event.ts"]
Event --> Cache["user-activity-status.cache.ts"]
Cache --> Util["cache.util.ts"]
Util --> Redis["redis.config.ts"]
Event --> Block["block.cache.ts"]
Route["notification-tokens/route.ts"] --> Ctrl["notification-tokens/controller.ts"]
Ctrl --> Svc["notification-tokens/service.ts"]
Svc --> Repo["notification-tokens/repo.ts"]
Repo --> Model["notification-tokens/model.ts"]
```

**Diagram sources**

- [socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [user-activity-status.event.ts:9-106](../../../src/modules/chat/events/user-activity-status.event.ts#L9-L106)
- [user-activity-status.cache.ts:3-54](../../../src/cache/user-activity-status.cache.ts#L3-L54)
- [cache.util.ts:4-347](../../../src/utils/cache.util.ts#L4-L347)
- [redis.config.ts:1-29](../../../src/config/redis.config.ts#L1-L29)
- [block.cache.ts:3-153](../../../src/cache/block.cache.ts#L3-L153)
- [notification-tokens\route.ts:1-11](../../../src/modules/user/notification-tokens/route.ts#L1-L11)
- [notification-tokens\controller.ts:1-21](../../../src/modules/user/notification-tokens/controller.ts#L1-L21)
- [notification-tokens\service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)
- [notification-tokens\repo.ts:1-38](../../../src/modules/user/notification-tokens/repo.ts#L1-L38)
- [notification-tokens\model.ts:1-16](../../../src/modules/user/notification-tokens/model.ts#L1-L16)

**Section sources**

- [socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)
- [user-activity-status.event.ts:9-106](../../../src/modules/chat/events/user-activity-status.event.ts#L9-L106)
- [user-activity-status.cache.ts:3-54](../../../src/cache/user-activity-status.cache.ts#L3-L54)
- [cache.util.ts:4-347](../../../src/utils/cache.util.ts#L4-L347)
- [redis.config.ts:1-29](../../../src/config/redis.config.ts#L1-L29)
- [block.cache.ts:3-153](../../../src/cache/block.cache.ts#L3-L153)
- [notification-tokens\route.ts:1-11](../../../src/modules/user/notification-tokens/route.ts#L1-L11)
- [notification-tokens\controller.ts:1-21](../../../src/modules/user/notification-tokens/controller.ts#L1-L21)
- [notification-tokens\service.ts:1-18](../../../src/modules/user/notification-tokens/service.ts#L1-L18)
- [notification-tokens\repo.ts:1-38](../../../src/modules/user/notification-tokens/repo.ts#L1-L38)
- [notification-tokens\model.ts:1-16](../../../src/modules/user/notification-tokens/model.ts#L1-L16)

## Performance Considerations

- Redis set operations are O(1) for add/remove/is-member and O(n) for smembers/scard, suitable for typical user counts.
- Avoid TTL on the online set to prevent premature eviction; rely on explicit add/remove on connect/disconnect.
- Use bulk set operations where possible (e.g., loading caches) to minimize round-trips.
- Apply payload size middleware to prevent oversized messages that could strain memory and bandwidth.
- For large-scale deployments, consider sharding or partitioning user rooms and distributing Socket.IO instances behind a load balancer.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Authentication failures:
  - Ensure JWT secret matches and token is present in handshake headers or auth object.
  - Review middleware error handling and emitted error messages.
- Presence not updating:
  - Confirm Redis connectivity and that set operations succeed.
  - Verify that disconnect handler executes and marks user offline.
- Stale presence:
  - Check that related caches are loaded on connect and cleared on disconnect.
- Notification token not found:
  - Ensure the route is called with a valid token and user context.
  - Confirm repository upsert and find operations work as expected.

**Section sources**

- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [socket.ts:85-100](../../../src/modules/chat/socket.ts#L85-L100)
- [user-activity-status.event.ts:19-48](../../../src/modules/chat/events/user-activity-status.event.ts#L19-L48)
- [cache.util.ts:274-301](../../../src/utils/cache.util.ts#L274-L301)
- [notification-tokens\controller.ts:5-17](../../../src/modules/user/notification-tokens/controller.ts#L5-L17)
- [notification-tokens\service.ts:4-14](../../../src/modules/user/notification-tokens/service.ts#L4-L14)
- [notification-tokens\repo.ts:12-34](../../../src/modules/user/notification-tokens/repo.ts#L12-L34)

## Conclusion

The user activity and status tracking system combines resilient WebSocket presence with efficient Redis-backed caching and a dedicated notification token storage layer. It supports real-time broadcasting, cache refresh/clear routines, and scalable operation patterns. Proper middleware configuration, cache invalidation strategies, and observability around Redis connectivity and Socket.IO transport settings are essential for production-grade reliability and performance.
