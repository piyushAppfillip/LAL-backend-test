# User Matching & Optimization

<cite>
**Referenced Files in This Document**
- [similar-users.cache.ts](file://src/cache/similar-users.cache.ts)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts)
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts)
- [cache.util.ts](file://src/utils/cache.util.ts)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts)
- [user.controller.ts](file://src/modules/user/controller.ts)
- [user.service.ts](file://src/modules/user/service.ts)
- [user.repo.ts](file://src/modules/user/repo.ts)
- [match.service.ts](file://src/modules/match/service.ts)
- [match.repo.ts](file://src/modules/match/repo.ts)
- [dating-preference.service.ts](file://src/modules/dating-preference/service.ts)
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
This document explains the user matching and optimization features implemented in the system. It covers:
- Facial recognition-based similar users discovery via AWS Rekognition
- Preference-based filtering and activity-aware matching
- Caching strategies for similar users and Rekognition results
- Matching score calculation and integration with the match persistence layer
- Geographic proximity considerations and user activity tracking
- Cache invalidation strategies and performance optimization techniques

## Project Structure
The matching and optimization features span several layers:
- Controllers orchestrate requests and translate query parameters into service calls
- Services encapsulate business logic, including preference filtering and cache-aware lookups
- Repositories handle database queries and pagination
- Utilities integrate with AWS Rekognition and manage Redis caching
- Cache modules provide typed wrappers around cache utilities

```mermaid
graph TB
subgraph "HTTP Layer"
UC["UserController"]
end
subgraph "Services"
US["UserService"]
MPS["MatchService"]
end
subgraph "Repositories"
UR["UserRepository"]
MR["MatchRepository"]
end
subgraph "Caching"
SUC["SimilarUsersCache"]
ARK["AwsRekognitionCache"]
CU["CacheUtil"]
UAS["UserActivityStatusCache"]
end
subgraph "AWS Integration"
RU["RekognitionUtil"]
RC["RekognitionClient"]
end
UC --> US
UC --> MPS
US --> UR
MPS --> MR
US --> SUC
US --> ARK
SUC --> CU
ARK --> CU
US --> RU
RU --> RC
UC --> UAS
```

**Diagram sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [user.service.ts](file://src/modules/user/service.ts#L1-L561)
- [user.repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [match.service.ts](file://src/modules/match/service.ts#L1-L42)
- [match.repo.ts](file://src/modules/match/repo.ts#L1-L130)
- [similar-users.cache.ts](file://src/cache/similar-users.cache.ts#L1-L45)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L1-L54)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)

**Section sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [user.service.ts](file://src/modules/user/service.ts#L1-L561)
- [user.repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [match.service.ts](file://src/modules/match/service.ts#L1-L42)
- [match.repo.ts](file://src/modules/match/repo.ts#L1-L130)
- [similar-users.cache.ts](file://src/cache/similar-users.cache.ts#L1-L45)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L1-L54)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)

## Core Components
- SimilarUsersCache: Provides cache-aware retrieval of similar users with filter-aware invalidation
- AwsRekognitionCache: Caches Rekognition-based similar face search results
- CacheUtil: Generic Redis cache utility with TTL, filter-aware caching, and set operations
- RekognitionUtil: Integrates with AWS Rekognition for face detection, indexing, and similarity search
- UserService: Orchestrates facial similarity discovery, applies preference filters, and formats results
- MatchService/MatchRepository: Persist and query matches between users
- UserActivityStatusCache: Tracks online presence using Redis sets
- DatingPreferenceService: Supplies user preferences for matching filters

**Section sources**
- [similar-users.cache.ts](file://src/cache/similar-users.cache.ts#L1-L45)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [user.service.ts](file://src/modules/user/service.ts#L1-L561)
- [match.service.ts](file://src/modules/match/service.ts#L1-L42)
- [match.repo.ts](file://src/modules/match/repo.ts#L1-L130)
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L1-L54)
- [dating-preference.service.ts](file://src/modules/dating-preference/service.ts#L1-L31)

## Architecture Overview
The matching pipeline integrates AWS Rekognition with preference-based filtering and Redis caching. The flow below maps to actual code paths.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Ctrl as "UserController"
participant Svc as "UserService"
participant Rec as "UserRepository"
participant Rku as "RekognitionUtil"
participant ARK as "AwsRekognitionCache"
participant SUC as "SimilarUsersCache"
participant CU as "CacheUtil"
participant DB as "PostgreSQL"
participant RK as "AWS Rekognition"
Client->>Ctrl : GET /api/users/me/similar-faces?page&filters
Ctrl->>Svc : getUsersWithSimilarFaces(userId, filters)
Svc->>Svc : validate verified picture
Svc->>Rku : searchUsersWithSimilarFaces(userId, s3Key)
Rku->>ARK : getOrFetch(userId, fetchFn)
ARK->>CU : getOrFetch(key, fetchFn, TTL)
alt Cache hit
CU-->>ARK : cached results
else Cache miss
ARK->>Rku : fetchSimilarFaces(userId, key)
Rku->>RK : SearchFacesByImage(collection, image)
RK-->>Rku : FaceMatches[]
Rku-->>ARK : normalized results
ARK->>CU : set(key, results, TTL)
end
Svc->>Rec : findActiveUsersById(userId, ids, filters, lang)
Rec->>DB : SQL query with filters
DB-->>Rec : paginated user rows
Svc->>Svc : formatSimilarUsersResponse(similarUsers, scores)
Svc-->>Ctrl : formatted result
Ctrl-->>Client : 200 OK
```

**Diagram sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L52-L82)
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [user.repo.ts](file://src/modules/user/repo.ts#L341-L509)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L61)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L17-L20)
- [cache.util.ts](file://src/utils/cache.util.ts#L37-L53)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L171-L202)

## Detailed Component Analysis

### Facial Recognition-Based Similar Users Discovery
- Entry point: UserController delegates to UserService
- Validation: Ensures the user has a verified picture before similarity search
- Rekognition integration:
  - Searches for similar faces in the collection
  - Normalizes results to user IDs, face IDs, similarity, and confidence
- Cache layer:
  - AwsRekognitionCache wraps CacheUtil.getOrFetch with a 1-hour TTL
  - SimilarUsersCache adds filter-aware caching for user-specific lists

```mermaid
flowchart TD
Start(["Start Similar Users Discovery"]) --> Validate["Validate verified picture exists"]
Validate --> |Valid| CallRek["Call RekognitionUtil.searchUsersWithSimilarFaces"]
CallRek --> CacheCheck{"AwsRekognitionCache hit?"}
CacheCheck --> |Yes| UseCached["Use cached similar users"]
CacheCheck --> |No| SearchRK["SearchFacesByImage in Rekognition"]
SearchRK --> Normalize["Normalize to {userId,similarity,confidence}"]
Normalize --> CacheStore["Store in AwsRekognitionCache (TTL=1h)"]
CacheStore --> UseCached
UseCached --> FilterDB["Filter by preferences via UserRepository"]
FilterDB --> Format["Format response with matchScore"]
Format --> End(["Return result"])
```

**Diagram sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L52-L82)
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L61)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L17-L20)
- [cache.util.ts](file://src/utils/cache.util.ts#L37-L53)
- [user.repo.ts](file://src/modules/user/repo.ts#L341-L509)

**Section sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L52-L82)
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L61)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [user.repo.ts](file://src/modules/user/repo.ts#L341-L509)

### Preference-Based Filtering and Matching Score Calculation
- Filters supported:
  - Page, interestedIn, minAge, maxAge
  - minHeightCm/minHeightFt and maxHeightCm/maxHeightFt (converted internally)
- UserRepository applies:
  - Gender filter (including “everyone”)
  - Age range filter
  - Height range filter (supports cm and ft)
  - Exclusions for removed users and reactions
- Matching score:
  - UserService computes matchScore from Rekognition similarity
  - Pagination handled with totalCount and page size

```mermaid
flowchart TD
QStart(["Query Similar Users"]) --> Parse["Parse filters (page, ages, heights)"]
Parse --> Repo["UserRepository.findActiveUsersById(userIds, filters)"]
Repo --> SQL["SQL with filters and joins"]
SQL --> Rows["Paginated rows"]
Rows --> Score["Compute matchScore from similarity"]
Score --> Paginate["Build pagination (page, pageSize, total)"]
Paginate --> QEnd(["Return formatted result"])
```

**Diagram sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L57-L68)
- [user.service.ts](file://src/modules/user/service.ts#L408-L438)
- [user.repo.ts](file://src/modules/user/repo.ts#L341-L509)

**Section sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L52-L82)
- [user.service.ts](file://src/modules/user/service.ts#L408-L438)
- [user.repo.ts](file://src/modules/user/repo.ts#L341-L509)

### Activity-Based Matching and User Activity Tracking
- Online presence is tracked using Redis sets:
  - Add/remove user when status toggles
  - Query membership and counts
- Activity status cache supports real-time features and targeted matching
- Integration points:
  - Socket or event handlers can update online/offline status
  - Matching logic can optionally filter by online status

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
}
UserActivityStatusCache --> CacheUtil : "uses"
```

**Diagram sources**
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L1-L54)
- [cache.util.ts](file://src/utils/cache.util.ts#L266-L345)

**Section sources**
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L1-L54)
- [cache.util.ts](file://src/utils/cache.util.ts#L266-L345)

### Cache Strategies and Invalidation
- SimilarUsersCache:
  - Uses filter-aware caching to invalidate when filters change
  - TTL of 1 hour per user
- AwsRekognitionCache:
  - Stores Rekognition similarity results with 1-hour TTL
- General cache invalidation:
  - Prefix-based invalidation for bulk cleanup
  - Full invalidation available (use carefully)
- User verification triggers global cache invalidation to refresh downstream data

```mermaid
sequenceDiagram
participant Svc as "UserService"
participant ARK as "AwsRekognitionCache"
participant SUC as "SimilarUsersCache"
participant CU as "CacheUtil"
Svc->>ARK : invalidate(userId)
ARK->>CU : invalidate(key)
Svc->>SUC : invalidate(userId)
SUC->>CU : invalidate(key)
Svc->>CU : invalidateAll()
CU-->>Svc : cleared
```

**Diagram sources**
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L26-L30)
- [similar-users.cache.ts](file://src/cache/similar-users.cache.ts#L31-L35)
- [cache.util.ts](file://src/utils/cache.util.ts#L217-L241)
- [user.service.ts](file://src/modules/user/service.ts#L250-L255)

**Section sources**
- [similar-users.cache.ts](file://src/cache/similar-users.cache.ts#L1-L45)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [user.service.ts](file://src/modules/user/service.ts#L250-L255)

### AWS Rekognition Integration
- Client initialization:
  - RekognitionClient configured with region and IAM credentials
- Supported operations:
  - DetectFaces: validates presence of a face
  - CompareFaces: verifies identity against a stored profile
  - IndexFaces: adds a detected face to the collection
  - SearchFacesByImage: finds similar faces in the collection
- Caching:
  - Results cached in AwsRekognitionCache with 1-hour TTL
- Error handling:
  - Throws descriptive errors for missing faces or verification failures

```mermaid
classDiagram
class RekognitionUtil {
+detectFace(image) Promise
+compareFace(args, lang) Promise
+searchUsersWithSimilarFaces(userId, key) Promise
-indexFacesFromBuffer(userId, buffer, lang) Promise
-fetchSimilarFaces(userId, key) Promise
}
class AwsRekognitionCache {
+getOrFetch(userId, fetchFn) Promise
+invalidate(userId) Promise
+invalidateAll() Promise
}
class RekognitionClient {
+send(command) Promise
}
RekognitionUtil --> AwsRekognitionCache : "uses"
RekognitionUtil --> RekognitionClient : "uses"
```

**Diagram sources**
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)

**Section sources**
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)

### Matching Persistence and Retrieval
- Match creation and deletion:
  - Insert or ignore on conflict to avoid duplicates
  - Deletion supports bidirectional user pairs
- Retrieval:
  - Find matches by user IDs
  - List all matches for a user ordered by matchedAt

```mermaid
sequenceDiagram
participant Svc as "MatchService"
participant Repo as "MatchRepository"
participant DB as "PostgreSQL"
Svc->>Repo : saveMatch({user1,user2})
Repo->>DB : INSERT ... OR IGNORE
DB-->>Repo : inserted row
Repo-->>Svc : Match
Svc->>Repo : findMatchesByUserId(userId)
Repo->>DB : SELECT ... ORDER BY matched_at DESC
DB-->>Repo : Match[]
Repo-->>Svc : Matches
```

**Diagram sources**
- [match.service.ts](file://src/modules/match/service.ts#L4-L27)
- [match.repo.ts](file://src/modules/match/repo.ts#L13-L63)

**Section sources**
- [match.service.ts](file://src/modules/match/service.ts#L1-L42)
- [match.repo.ts](file://src/modules/match/repo.ts#L1-L130)

## Dependency Analysis
- Controllers depend on Services
- Services depend on Repositories and Utilities
- Caches depend on CacheUtil
- RekognitionUtil depends on RekognitionClient and S3 client
- DatingPreferenceService supplies preferences used by matching logic

```mermaid
graph LR
UC["UserController"] --> US["UserService"]
US --> UR["UserRepository"]
US --> MPS["MatchService"]
MPS --> MR["MatchRepository"]
US --> SUC["SimilarUsersCache"]
US --> ARK["AwsRekognitionCache"]
SUC --> CU["CacheUtil"]
ARK --> CU
US --> RU["RekognitionUtil"]
RU --> RC["RekognitionClient"]
US --> DPS["DatingPreferenceService"]
```

**Diagram sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [user.service.ts](file://src/modules/user/service.ts#L1-L561)
- [user.repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [match.service.ts](file://src/modules/match/service.ts#L1-L42)
- [match.repo.ts](file://src/modules/match/repo.ts#L1-L130)
- [similar-users.cache.ts](file://src/cache/similar-users.cache.ts#L1-L45)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [dating-preference.service.ts](file://src/modules/dating-preference/service.ts#L1-L31)

**Section sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [user.service.ts](file://src/modules/user/service.ts#L1-L561)
- [user.repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [match.service.ts](file://src/modules/match/service.ts#L1-L42)
- [match.repo.ts](file://src/modules/match/repo.ts#L1-L130)
- [similar-users.cache.ts](file://src/cache/similar-users.cache.ts#L1-L45)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [dating-preference.service.ts](file://src/modules/dating-preference/service.ts#L1-L31)

## Performance Considerations
- Caching
  - Rekognition similarity results cached for 1 hour
  - Similar users lists cached with filter-aware invalidation
  - Use prefix-based invalidation to clear related caches efficiently
- Database
  - UserRepository queries use LIMIT/OFFSET for pagination
  - Filters are applied in SQL to minimize round trips
- AWS Rekognition
  - SearchFacesByImage returns results sorted by similarity
  - Quality filters reduce low-quality matches
- Redis operations
  - Set operations enable efficient online presence tracking
  - TTL-aware storage prevents stale data accumulation

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Rekognition errors
  - Verify IAM credentials and collection ID are configured
  - Ensure images are accessible via S3 and meet quality thresholds
- Cache misses
  - Confirm CacheUtil connectivity and TTL values
  - Use prefix invalidation to force refresh when filters change
- Matching failures
  - Check that users are verified and onboarded
  - Validate preference filters and excluded users

**Section sources**
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [user.service.ts](file://src/modules/user/service.ts#L250-L255)

## Conclusion
The system combines AWS Rekognition-based facial similarity with robust preference filtering and Redis-backed caching to deliver scalable user matching. Filter-aware cache invalidation, set-based activity tracking, and transactional persistence ensure correctness and performance. Extending the system can incorporate geographic proximity and additional preference dimensions while maintaining the established caching and integration patterns.