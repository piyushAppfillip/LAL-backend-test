# Caching & Infrastructure

<cite>
**Referenced Files in This Document**
- [src/cache/aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts)
- [src/cache/otp.cache.ts](file://src/cache/otp.cache.ts)
- [src/cache/similar-users.cache.ts](file://src/cache/similar-users.cache.ts)
- [src/cache/block.cache.ts](file://src/cache/block.cache.ts)
- [src/cache/remove.cache.ts](file://src/cache/remove.cache.ts)
- [src/cache/user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts)
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts)
- [src/config/redis.config.ts](file://src/config/redis.config.ts)
- [src/config/env.config.ts](file://src/config/env.config.ts)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts)
- [src/modules/user/service.ts](file://src/modules/user/service.ts)
- [src/modules/otp/service.ts](file://src/modules/otp/service.ts)
- [src/constants.ts](file://src/constants.ts)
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
This document provides comprehensive caching and infrastructure documentation for the Look-A-Like Match platform. It covers Redis configuration and connection pooling, cache implementation patterns, TTL management, and cache invalidation policies. It also documents AWS service integrations for Rekognition and S3, including configuration and IAM credentials, and outlines practical examples of cache usage in user matching, OTP verification, and similar users discovery. Finally, it includes guidance on scaling, backups, disaster recovery, performance optimization, memory management, distributed caching patterns, and security configurations.

## Project Structure
The caching and infrastructure features are organized around dedicated cache modules, a unified cache utility, Redis configuration, and AWS client configurations. Services integrate these utilities to implement caching strategies for user matching, OTP handling, and activity status.

```mermaid
graph TB
subgraph "Caching Layer"
CU["CacheUtil<br/>Redis operations"]
AR["AwsRekognitionCache"]
SU["SimilarUsersCache"]
OTP["OtpCache"]
BL["BlockCache"]
RM["RemovedCache"]
AS["UserActivityStatusCache"]
end
subgraph "AWS Integrations"
RC["RekognitionClient"]
SC["S3Client"]
end
subgraph "Services"
USvc["UserService"]
OSvc["OtpService"]
end
CU --> |"set/get/invalidate"| Redis["Redis Server"]
AR --> CU
SU --> CU
OTP --> CU
BL --> CU
RM --> CU
AS --> CU
USvc --> |"calls"| AR
USvc --> |"calls"| SU
USvc --> |"invalidates"| CU
OSvc --> |"calls"| OTP
USvc --> |"reads/writes"| SC
USvc --> |"reads/writes"| RC
```

**Diagram sources**
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [src/cache/aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [src/cache/similar-users.cache.ts](file://src/cache/similar-users.cache.ts#L1-L45)
- [src/cache/otp.cache.ts](file://src/cache/otp.cache.ts#L1-L62)
- [src/cache/block.cache.ts](file://src/cache/block.cache.ts#L1-L153)
- [src/cache/remove.cache.ts](file://src/cache/remove.cache.ts#L1-L153)
- [src/cache/user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L1-L54)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L561)
- [src/modules/otp/service.ts](file://src/modules/otp/service.ts#L1-L23)

**Section sources**
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/config/env.config.ts](file://src/config/env.config.ts#L1-L156)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)

## Core Components
- Redis configuration and connection pooling:
  - Host/port resolution from environment variables.
  - Client initialization with retry strategy and connection lifecycle hooks.
  - Exported client for use across utilities and caches.
- Unified cache utility:
  - Generic get-or-fetch with TTL and filter-aware caching.
  - Set-based operations for membership checks and counters.
  - Pattern-based invalidation and prefix-based clearing.
- Cache modules:
  - OTP cache with per-action TTLs.
  - Similar users cache with filter-aware caching and TTL.
  - AWS Rekognition cache with TTL and prefix-based invalidation.
  - Block/Removed caches using Redis sets with bidirectional lists.
  - User activity status cache using a global online set.

**Section sources**
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [src/cache/otp.cache.ts](file://src/cache/otp.cache.ts#L1-L62)
- [src/cache/similar-users.cache.ts](file://src/cache/similar-users.cache.ts#L1-L45)
- [src/cache/aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [src/cache/block.cache.ts](file://src/cache/block.cache.ts#L1-L153)
- [src/cache/remove.cache.ts](file://src/cache/remove.cache.ts#L1-L153)
- [src/cache/user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L1-L54)

## Architecture Overview
The platform integrates Redis for caching and AWS SDK clients for Rekognition and S3. Services orchestrate cache usage to reduce latency and offload expensive computations.

```mermaid
sequenceDiagram
participant Client as "Client"
participant UserSvc as "UserService"
participant RecogUtil as "RekognitionUtil"
participant RecogCache as "AwsRekognitionCache"
participant CacheUtil as "CacheUtil"
participant Redis as "Redis"
Client->>UserSvc : "GET /users/ : id/similar-faces"
UserSvc->>RecogUtil : "searchUsersWithSimilarFaces(userId, key)"
RecogUtil->>RecogCache : "getOrFetch(userId, fetchFn)"
RecogCache->>CacheUtil : "getOrFetch(key, fetchFn, TTL)"
CacheUtil->>Redis : "GET key"
alt "Cache hit"
Redis-->>CacheUtil : "JSON payload"
CacheUtil-->>RecogCache : "cached result"
RecogCache-->>RecogUtil : "result"
else "Cache miss"
RecogUtil->>RecogUtil : "fetchSimilarFaces(userId, key)"
RecogUtil-->>CacheUtil : "fresh result"
CacheUtil->>Redis : "SET key EX TTL JSON"
CacheUtil-->>RecogCache : "result"
RecogCache-->>RecogUtil : "result"
end
RecogUtil-->>UserSvc : "similar users"
UserSvc-->>Client : "200 OK"
```

**Diagram sources**
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L61)
- [src/cache/aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L17-L20)
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L37-L53)

**Section sources**
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [src/cache/aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L1-L347)

## Detailed Component Analysis

### Redis Configuration and Connection Pooling
- Host and port are resolved from environment variables with defaults.
- Client is initialized with a retry strategy and max retries configured.
- Connection lifecycle events log errors and successful connections.
- A ping-based health check ensures connectivity at startup.

```mermaid
flowchart TD
Start(["App Startup"]) --> ReadEnv["Read REDIS_HOST/PORT/URL"]
ReadEnv --> InitClient["Initialize Redis Client<br/>with retry strategy"]
InitClient --> Ping["Ping Redis to verify connectivity"]
Ping --> Ready(["Connected"])
InitClient --> OnErr["Log 'Redis Client Error'"]
OnErr --> Retry["Retry up to N times"]
```

**Diagram sources**
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L4-L22)

**Section sources**
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)

### Cache Utility Patterns
- Generic get-or-fetch with TTL and fallback to fetch function on cache miss.
- Filter-aware caching stores both filters and result; compares filters and invalidates when changed.
- Set operations support membership checks, adding/removing members, and counting.
- Pattern-based invalidation and prefix-based clearing enable targeted cache invalidation.

```mermaid
classDiagram
class CacheUtil {
+generateKey(prefix, params) string
+getOrFetch(key, fetchFn, ttl) Promise
+getOrFetchWithFilters(key, filters, fetchFn, ttl) Promise
+set(key, value, ttl) Promise
+get(key) Promise
+delete(key) Promise
+invalidate(key) Promise
+invalidatePattern(pattern) Promise
+clearByPrefix(prefix) Promise
+setAdd(key, members, ttl?) Promise
+setRemove(key, members) Promise
+setIsMember(key, member) Promise
+setGetMembers(key) Promise
+setGetCount(key) Promise
}
```

**Diagram sources**
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L1-L347)

**Section sources**
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L1-L347)

### OTP Cache Implementation
- Keys are scoped by email and action (signup/forgot-password).
- TTL varies by action via environment configuration.
- Supports storing, retrieving, deleting, and bulk invalidation by email.

```mermaid
flowchart TD
A["Resend OTP"] --> Gen["Generate OTP"]
Gen --> Store["Store in cache with action-specific TTL"]
Store --> Send["Send OTP via email"]
A2["Verify OTP"] --> Retrieve["Retrieve OTP by email+action"]
Retrieve --> Found{"OTP found?"}
Found --> |Yes| Valid["Validate OTP"]
Found --> |No| Err["Throw error"]
```

**Diagram sources**
- [src/modules/otp/service.ts](file://src/modules/otp/service.ts#L10-L19)
- [src/cache/otp.cache.ts](file://src/cache/otp.cache.ts#L24-L51)
- [src/constants.ts](file://src/constants.ts#L3-L6)

**Section sources**
- [src/cache/otp.cache.ts](file://src/cache/otp.cache.ts#L1-L62)
- [src/modules/otp/service.ts](file://src/modules/otp/service.ts#L1-L23)
- [src/constants.ts](file://src/constants.ts#L1-L107)

### Similar Users Discovery Cache
- Uses filter-aware caching to avoid serving stale results when filters change.
- TTL is applied consistently for performance.
- Supports per-user invalidation and global invalidation by prefix.

```mermaid
sequenceDiagram
participant Client as "Client"
participant UserSvc as "UserService"
participant SimCache as "SimilarUsersCache"
participant CacheUtil as "CacheUtil"
participant DB as "Database"
Client->>UserSvc : "GET /users/ : id/similar?page=1&filters..."
UserSvc->>SimCache : "getOrFetch(userId, filters, fetchFn)"
SimCache->>CacheUtil : "getOrFetchWithFilters(key, filters, fetchFn, TTL)"
CacheUtil->>CacheUtil : "Compare previous filters"
alt "Filters unchanged"
CacheUtil-->>SimCache : "cached result"
else "Filters changed"
CacheUtil->>CacheUtil : "invalidate(key)"
CacheUtil-->>SimCache : "stale cache"
UserSvc->>DB : "Fetch fresh similar users"
DB-->>UserSvc : "results"
CacheUtil->>CacheUtil : "store {filters, result}"
end
SimCache-->>UserSvc : "result"
UserSvc-->>Client : "200 OK"
```

**Diagram sources**
- [src/cache/similar-users.cache.ts](file://src/cache/similar-users.cache.ts#L18-L25)
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L63-L103)

**Section sources**
- [src/cache/similar-users.cache.ts](file://src/cache/similar-users.cache.ts#L1-L45)
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L55-L103)

### AWS Rekognition Cache
- Centralizes caching for similar face searches with a fixed TTL.
- Provides per-user and global invalidation methods.

```mermaid
flowchart TD
Start(["Search Faces Request"]) --> GetKey["Build cache key by userId"]
GetKey --> GetOrFetch["CacheUtil.getOrFetch(key, fetchFn, TTL)"]
GetOrFetch --> Hit{"Cache hit?"}
Hit --> |Yes| Return["Return cached result"]
Hit --> |No| Fetch["Call Rekognition and fetch results"]
Fetch --> Store["Store result in cache with TTL"]
Store --> Return
```

**Diagram sources**
- [src/cache/aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L17-L20)
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L37-L53)

**Section sources**
- [src/cache/aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)

### Block and Removed Caches
- Bidirectional caches maintain both “I blocked” and “blocked by” sets.
- Uses Redis sets for efficient membership checks and counts.
- Supports loading from database, adding/removing members, and clearing.

```mermaid
classDiagram
class BlockCache {
+addBlock(blockerId, blockedId) Promise
+removeBlock(blockerId, blockedId) Promise
+hasBlocked(blockerId, blockedId) Promise
+getBlockedUsers(blockerId) Promise
+loadUserBlocks(blockerId, ids) Promise
+clearUserBlocks(blockerId) Promise
+isBlockedBy(userId, blockerId) Promise
+getBlockedByUsers(userId) Promise
+loadBlockedBy(userId, ids) Promise
+clearBlockedBy(userId) Promise
+getBlockedByCount(userId) Promise
}
class RemovedCache {
+addRemoved(removerId, removedId) Promise
+removeRemoved(removerId, removedId) Promise
+hasRemoved(removerId, removedId) Promise
+getRemovedUsers(removerId) Promise
+loadUserRemovals(removerId, ids) Promise
+clearUserRemovals(removerId) Promise
+isRemovedBy(userId, removerId) Promise
+getRemovedByUsers(userId) Promise
+loadRemovedBy(userId, ids) Promise
+clearRemovedBy(userId) Promise
+getRemovedByCount(userId) Promise
}
```

**Diagram sources**
- [src/cache/block.cache.ts](file://src/cache/block.cache.ts#L1-L153)
- [src/cache/remove.cache.ts](file://src/cache/remove.cache.ts#L1-L153)

**Section sources**
- [src/cache/block.cache.ts](file://src/cache/block.cache.ts#L1-L153)
- [src/cache/remove.cache.ts](file://src/cache/remove.cache.ts#L1-L153)

### User Activity Status Cache
- Maintains a global set of online users.
- Supports adding/removing users and retrieving counts and members.

```mermaid
flowchart TD
Join["User Socket Join"] --> Add["Add to 'users-online' set"]
Leave["User Socket Leave"] --> Remove["Remove from 'users-online' set"]
Count["Get Online Count"] --> SC["SCARD 'users-online'"]
List["List Online Users"] --> SM["SMEMBERS 'users-online'"]
```

**Diagram sources**
- [src/cache/user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L11-L52)
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L266-L345)

**Section sources**
- [src/cache/user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L1-L54)

### AWS Service Integrations
- Rekognition client configured with region and IAM credentials from environment.
- S3 client configured similarly with region and IAM credentials.
- Environment validation enforces presence of required AWS variables.

```mermaid
graph LR
Env["env.config.ts"] --> RC["aws-rekognition.config.ts"]
Env --> SC["aws-s3.config.ts"]
RC --> Rek["RekognitionClient"]
SC --> S3["S3Client"]
```

**Diagram sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L29-L49)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)

**Section sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L1-L156)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)

### Cache Usage Examples

#### User Matching (Similar Faces)
- The service retrieves a verified picture, calls Rekognition via a cache-wrapped method, and enriches results with user data.
- Cache TTL is applied to similar faces results; invalidation occurs globally during verification updates.

```mermaid
sequenceDiagram
participant UserSvc as "UserService"
participant RecogUtil as "RekognitionUtil"
participant RecogCache as "AwsRekognitionCache"
participant CacheUtil as "CacheUtil"
participant DB as "Database"
UserSvc->>RecogUtil : "searchUsersWithSimilarFaces(userId, key)"
RecogUtil->>RecogCache : "getOrFetch(userId, fetchFn)"
RecogCache->>CacheUtil : "getOrFetch(key, fetchFn, TTL)"
alt "Cache hit"
CacheUtil-->>RecogCache : "cached similar users"
else "Cache miss"
RecogUtil->>RecogUtil : "fetchSimilarFaces(userId, key)"
RecogUtil-->>CacheUtil : "fresh results"
CacheUtil->>CacheUtil : "store with TTL"
end
RecogCache-->>RecogUtil : "results"
RecogUtil-->>UserSvc : "similar users"
UserSvc->>DB : "lookup users by ids"
DB-->>UserSvc : "user profiles"
UserSvc-->>UserSvc : "format response"
```

**Diagram sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L132-L150)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L61)
- [src/cache/aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L17-L20)

**Section sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L132-L150)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L61)
- [src/cache/aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)

#### OTP Verification
- OTP is generated, stored in cache with action-specific TTL, and emailed to the user.
- Verification retrieves OTP from cache and validates against the provided value.

```mermaid
sequenceDiagram
participant OtpSvc as "OtpService"
participant OtpCache as "OtpCache"
participant Email as "EmailUtil"
participant UserSvc as "UserService"
OtpSvc->>OtpCache : "setOtp(email, action, otp)"
OtpCache->>OtpCache : "store with action TTL"
OtpSvc->>Email : "sendOtpEmail(email, action, otp)"
UserSvc->>OtpCache : "getOtp(email, action)"
OtpCache-->>UserSvc : "otp or null"
UserSvc->>UserSvc : "verifyOtp"
```

**Diagram sources**
- [src/modules/otp/service.ts](file://src/modules/otp/service.ts#L10-L19)
- [src/cache/otp.cache.ts](file://src/cache/otp.cache.ts#L24-L51)
- [src/constants.ts](file://src/constants.ts#L3-L6)

**Section sources**
- [src/modules/otp/service.ts](file://src/modules/otp/service.ts#L1-L23)
- [src/cache/otp.cache.ts](file://src/cache/otp.cache.ts#L1-L62)
- [src/constants.ts](file://src/constants.ts#L1-L107)

#### Similar Users Discovery with Filters
- The cache module stores both filters and results, ensuring correctness when filters change.

```mermaid
flowchart TD
Req["Request similar users with filters"] --> Cache["SimilarUsersCache.getOrFetch(userId, filters, fetchFn)"]
Cache --> Compare["Compare previous filters"]
Compare --> |Same| Return["Return cached result"]
Compare --> |Different| Invalidate["Invalidate cache for key"]
Invalidate --> Fetch["Fetch fresh results"]
Fetch --> Store["Store {filters, result} with TTL"]
Store --> Return
```

**Diagram sources**
- [src/cache/similar-users.cache.ts](file://src/cache/similar-users.cache.ts#L18-L25)
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L63-L103)

**Section sources**
- [src/cache/similar-users.cache.ts](file://src/cache/similar-users.cache.ts#L1-L45)
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L55-L103)

## Dependency Analysis
- Cache modules depend on the unified CacheUtil for Redis operations.
- Rekognition and S3 utilities depend on AWS clients configured from environment.
- Services orchestrate cache usage and trigger invalidations on data changes.

```mermaid
graph TB
CU["CacheUtil"] --> AR["AwsRekognitionCache"]
CU --> SU["SimilarUsersCache"]
CU --> OTP["OtpCache"]
CU --> BL["BlockCache"]
CU --> RM["RemovedCache"]
CU --> AS["UserActivityStatusCache"]
RU["RekognitionUtil"] --> AR
RU --> RC["aws-rekognition.config.ts"]
RU --> SC["aws-s3.config.ts"]
US["UserService"] --> SU
US --> AR
US --> CU
OS["OtpService"] --> OTP
```

**Diagram sources**
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [src/cache/aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [src/cache/similar-users.cache.ts](file://src/cache/similar-users.cache.ts#L1-L45)
- [src/cache/otp.cache.ts](file://src/cache/otp.cache.ts#L1-L62)
- [src/cache/block.cache.ts](file://src/cache/block.cache.ts#L1-L153)
- [src/cache/remove.cache.ts](file://src/cache/remove.cache.ts#L1-L153)
- [src/cache/user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L1-L54)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L561)
- [src/modules/otp/service.ts](file://src/modules/otp/service.ts#L1-L23)

**Section sources**
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L561)
- [src/modules/otp/service.ts](file://src/modules/otp/service.ts#L1-L23)

## Performance Considerations
- TTL Management:
  - Use appropriate TTLs for hot/cold data. For example, similar users and Rekognition results use a fixed TTL to balance freshness and cost.
  - OTP TTLs vary by action to align with security and usability requirements.
- Filter-Aware Caching:
  - Store filters alongside results to prevent serving stale data when filters change.
- Set-Based Operations:
  - Use Redis sets for membership checks and counts to minimize memory overhead and improve performance.
- Connection Pooling:
  - Configure Redis client with retry strategy and appropriate timeouts to handle transient failures.
- Memory Management:
  - Prefer compact JSON payloads and avoid caching large binary blobs directly in Redis.
  - Use pattern-based invalidation to manage memory footprint.
- Distributed Caching:
  - Ensure consistent hashing and replication for high availability.
  - Use separate logical databases or namespaces to isolate environments.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Redis Connectivity:
  - Verify host, port, and URL environment variables.
  - Check connection lifecycle logs for errors and retries.
- Cache Misses:
  - Confirm TTL values and that fallback fetch functions are implemented correctly.
  - Validate filter equality logic when using filter-aware caching.
- OTP Issues:
  - Ensure action-specific TTLs are set and that emails are delivered.
  - Confirm cache key composition includes both email and action.
- AWS Credentials:
  - Validate IAM credentials and regions for Rekognition and S3.
  - Ensure required environment variables are present and correctly formatted.

**Section sources**
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L37-L53)
- [src/cache/otp.cache.ts](file://src/cache/otp.cache.ts#L12-L16)
- [src/config/env.config.ts](file://src/config/env.config.ts#L29-L49)

## Conclusion
The Look-A-Like Match platform leverages Redis for scalable caching and AWS services for facial recognition and media storage. The cache utility provides robust primitives for get-or-fetch, filter-aware caching, and set-based operations. OTP, similar users, Rekognition, block/removed, and activity caches demonstrate practical patterns for performance and correctness. Proper environment configuration, TTL management, and invalidation strategies are essential for reliability and scalability.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### AWS Permissions and Security
- IAM credentials must be provided via environment variables for Rekognition and S3 clients.
- Restrict permissions to only required actions (e.g., Rekognition collection access, S3 object read/write/delete).
- Use VPC endpoints or private subnets for internal traffic where applicable.
- Enable encryption at rest and in transit for S3 buckets and Redis.

**Section sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L39-L42)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L4-L10)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L4-L10)

### Infrastructure Scaling and Disaster Recovery
- Horizontal scaling:
  - Use multiple Redis instances or Redis Cluster for throughput and availability.
  - Scale application servers behind load balancers.
- Backup and DR:
  - Back up Redis snapshots regularly and store offsite.
  - Maintain S3 bucket versioning and cross-region replication.
  - Test recovery procedures periodically.

[No sources needed since this section provides general guidance]