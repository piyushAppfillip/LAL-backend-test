# Matching Workflow Optimization

<cite>
**Referenced Files in This Document**
- [match.service.ts](../../../src/modules/match/service.ts)
- [match.repo.ts](../../../src/modules/match/repo.ts)
- [match.model.ts](../../../src/modules/match/model.ts)
- [reaction.service.ts](../../../src/modules/reaction/service.ts)
- [reaction.repo.ts](../../../src/modules/reaction/repo.ts)
- [user.service.ts](../../../src/modules/user/service.ts)
- [user.repo.ts](../../../src/modules/user/repo.ts)
- [user-photo.service.ts](../../../src/modules/user-photo/service.ts)
- [user-photo.repo.ts](../../../src/modules/user-photo/repo.ts)
- [rekognition.util.ts](../../../src/utils/rekognition.util.ts)
- [aws-rekognition.cache.ts](../../../src/cache/aws-rekognition.cache.ts)
- [similar-users.cache.ts](../../../src/cache/similar-users.cache.ts)
- [cache.util.ts](../../../src/utils/cache.util.ts)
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

This document explains the end-to-end facial recognition-based matching workflow optimized for performance and scalability. It covers the full pipeline from user photo submission and verification, through face detection and similarity computation, to result caching and recommendation delivery. It also documents orchestration patterns, repository-style data access, cache invalidation strategies, and operational monitoring approaches to maintain data consistency and system responsiveness under load.

## Project Structure

The matching workflow spans several modules and utilities:

- User module orchestrates photo uploads, verification, and similarity discovery.
- Reaction module manages likes/dislikes and match creation.
- Match module persists mutual matches.
- AWS Rekognition utilities and caches provide scalable similarity computation.
- Repository pattern ensures efficient, transactional data access.

```mermaid
graph TB
subgraph "User Module"
USvc["UserService"]
URepo["UserRepository"]
UPicSvc["UserPhotoService"]
UPicRepo["UserPhotoRepository"]
end
subgraph "Reaction Module"
RSvc["ReactionService"]
RRepo["ReactionRepository"]
end
subgraph "Match Module"
MSvc["MatchService"]
MRepo["MatchRepository"]
MModel["Match Model"]
end
subgraph "Recognition & Caching"
RU["RekognitionUtil"]
ARCache["AwsRekognitionCache"]
SUCache["SimilarUsersCache"]
CUtil["CacheUtil"]
end
USvc --> UPicSvc
USvc --> RU
USvc --> URepo
UPicSvc --> UPicRepo
RSvc --> RRepo
RSvc --> MSvc
MSvc --> MRepo
MRepo --> MModel
RU --> ARCache
RU --> CUtil
USvc --> SUCache
```

**Diagram sources**

- [user.service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)
- [user-photo.service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [reaction.service.ts:30-74](../../../src/modules/reaction/service.ts#L30-L74)
- [match.service.ts:4-38](../../../src/modules/match/service.ts#L4-L38)
- [match.repo.ts:6-126](../../../src/modules/match/repo.ts#L6-L126)
- [match.model.ts:12-28](../../../src/modules/match/model.ts#L12-L28)
- [rekognition.util.ts:19-203](../../../src/utils/rekognition.util.ts#L19-L203)
- [aws-rekognition.cache.ts:3-39](../../../src/cache/aws-rekognition.cache.ts#L3-L39)
- [similar-users.cache.ts:3-44](../../../src/cache/similar-users.cache.ts#L3-L44)
- [cache.util.ts:4-346](../../../src/utils/cache.util.ts#L4-L346)

**Section sources**

- [user.service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)
- [user-photo.service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [reaction.service.ts:30-74](../../../src/modules/reaction/service.ts#L30-L74)
- [match.service.ts:4-38](../../../src/modules/match/service.ts#L4-L38)
- [match.repo.ts:6-126](../../../src/modules/match/repo.ts#L6-L126)
- [match.model.ts:12-28](../../../src/modules/match/model.ts#L12-L28)
- [rekognition.util.ts:19-203](../../../src/utils/rekognition.util.ts#L19-L203)
- [aws-rekognition.cache.ts:3-39](../../../src/cache/aws-rekognition.cache.ts#L3-L39)
- [similar-users.cache.ts:3-44](../../../src/cache/similar-users.cache.ts#L3-L44)
- [cache.util.ts:4-346](../../../src/utils/cache.util.ts#L4-L346)

## Core Components

- User Service: Orchestrates photo upload/validation, face detection, similarity search via Rekognition, and builds paginated recommendations with match scores.
- Reaction Service: Manages like/dislike actions, detects mutual likes, and creates matches atomically.
- Match Service/Repository: Persists and queries matches with composite uniqueness and ordering.
- Rekognition Utilities: Performs face detection, comparison, indexing, and similarity search with caching.
- Caching Layer: Provides per-user and filter-aware caching for similarity results and Rekognition outputs.

**Section sources**

- [user.service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)
- [reaction.service.ts:30-74](../../../src/modules/reaction/service.ts#L30-L74)
- [match.service.ts:4-38](../../../src/modules/match/service.ts#L4-L38)
- [match.repo.ts:6-126](../../../src/modules/match/repo.ts#L6-L126)
- [rekognition.util.ts:19-203](../../../src/utils/rekognition.util.ts#L19-L203)
- [aws-rekognition.cache.ts:3-39](../../../src/cache/aws-rekognition.cache.ts#L3-L39)
- [similar-users.cache.ts:3-44](../../../src/cache/similar-users.cache.ts#L3-L44)

## Architecture Overview

The matching pipeline integrates AWS Rekognition for face similarity with internal user data and caches for performance.

```mermaid
sequenceDiagram
participant Client as "Client"
participant UserSvc as "UserService"
participant PhotoSvc as "UserPhotoService"
participant Recog as "RekognitionUtil"
participant Cache as "AwsRekognitionCache"
participant UserRepo as "UserRepository"
participant ReactionSvc as "ReactionService"
participant MatchSvc as "MatchService"
Client->>UserSvc : "Upload/verify photo"
UserSvc->>PhotoSvc : "Save photos"
UserSvc->>Recog : "compareFace(...) or detectFace(...)"
alt Cache hit
Cache-->>UserSvc : "Cached similarity"
else Cache miss
Recog->>Recog : "SearchFacesByImage / IndexFaces"
Recog-->>UserSvc : "Fresh similarity"
UserSvc->>Cache : "Store similarity"
end
UserSvc->>UserRepo : "findActiveUsersById(userIds, filters)"
UserSvc-->>Client : "Paginated users with matchScore"
Client->>ReactionSvc : "Like"
ReactionSvc->>ReactionSvc : "Acquire pair lock"
ReactionSvc->>ReactionSvc : "Insert/update reaction"
ReactionSvc->>ReactionSvc : "Find reverse like"
alt Mutual like
ReactionSvc->>MatchSvc : "Create match"
end
```

**Diagram sources**

- [user.service.ts:248-292](../../../src/modules/user/service.ts#L248-L292)
- [user-photo.service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [rekognition.util.ts:74-102](../../../src/utils/rekognition.util.ts#L74-L102)
- [aws-rekognition.cache.ts:17-20](../../../src/cache/aws-rekognition.cache.ts#L17-L20)
- [user.repo.ts:524-702](../../../src/modules/user/repo.ts#L524-L702)
- [reaction.service.ts:30-74](../../../src/modules/reaction/service.ts#L30-L74)
- [match.service.ts:5-13](../../../src/modules/match/service.ts#L5-L13)

## Detailed Component Analysis

### Photo Processing and Verification

- Upload and validation: Ensures profile and verification images meet requirements (e.g., face presence).
- Verification flow: Compares verification image against the stored profile image; on success, indexes the verification image into the Rekognition collection and marks the user as verified.
- Atomicity: Uses transactions to coordinate S3 upload, photo persistence, and user verification flag updates.

```mermaid
sequenceDiagram
participant Client as "Client"
participant UserSvc as "UserService"
participant PhotoSvc as "UserPhotoService"
participant Recog as "RekognitionUtil"
participant Cache as "CacheUtil"
Client->>UserSvc : "POST verify"
UserSvc->>UserSvc : "validateVerificationFile()"
UserSvc->>UserSvc : "validateVerificationEligibility()"
UserSvc->>UserSvc : "validateVerificationImageHasFace()"
UserSvc->>Recog : "compareFace(sourceKey, buffer)"
Recog-->>UserSvc : "Similarity result"
UserSvc->>PhotoSvc : "saveVerifiedPicture(...)"
UserSvc->>UserSvc : "markUserAsVerifiedById(...)"
UserSvc->>Cache : "invalidateAll()"
UserSvc-->>Client : "{ similarity }"
```

**Diagram sources**

- [user.service.ts:248-292](../../../src/modules/user/service.ts#L248-L292)
- [user-photo.service.ts:14-16](../../../src/modules/user-photo/service.ts#L14-L16)
- [rekognition.util.ts:74-102](../../../src/utils/rekognition.util.ts#L74-L102)
- [cache.util.ts:233-241](../../../src/utils/cache.util.ts#L233-L241)

**Section sources**

- [user.service.ts:248-292](../../../src/modules/user/service.ts#L248-L292)
- [user-photo.service.ts:14-16](../../../src/modules/user-photo/service.ts#L14-L16)
- [rekognition.util.ts:74-102](../../../src/utils/rekognition.util.ts#L74-L102)
- [cache.util.ts:233-241](../../../src/utils/cache.util.ts#L233-L241)

### Face Detection and Similarity Computation

- Face detection validates uploaded images contain a face.
- Similarity search leverages Rekognition’s collection to return ranked candidates excluding the user.
- Caching avoids repeated Rekognition calls for the same user within TTL.

```mermaid
flowchart TD
Start(["Start Similarity Search"]) --> LoadPic["Load verified S3 key"]
LoadPic --> Detect["DetectFaces(...)"]
Detect --> HasFace{"Face detected?"}
HasFace --> |No| ThrowErr["Throw validation error"]
HasFace --> |Yes| Search["SearchFacesByImage(...)"]
Search --> Filter["Filter out self and build {userId,similarity}"]
Filter --> CacheHit{"Cache hit?"}
CacheHit --> |Yes| ReturnCached["Return cached results"]
CacheHit --> |No| StoreCache["Store in cache"]
StoreCache --> ReturnFresh["Return fresh results"]
ReturnCached --> End(["End"])
ReturnFresh --> End
ThrowErr --> End
```

**Diagram sources**

- [user.service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)
- [rekognition.util.ts:63-102](../../../src/utils/rekognition.util.ts#L63-L102)
- [aws-rekognition.cache.ts:17-20](../../../src/cache/aws-rekognition.cache.ts#L17-L20)

**Section sources**

- [user.service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)
- [rekognition.util.ts:63-102](../../../src/utils/rekognition.util.ts#L63-L102)
- [aws-rekognition.cache.ts:17-20](../../../src/cache/aws-rekognition.cache.ts#L17-L20)

### Recommendation Delivery and Ranking

- After obtaining similarity-ranked user IDs, the system queries user profiles with filters (age, height, gender) and pagination.
- Response includes matchScore derived from similarity and paginated metadata.

```mermaid
sequenceDiagram
participant UserSvc as "UserService"
participant Recog as "RekognitionUtil"
participant UserRepo as "UserRepository"
UserSvc->>Recog : "searchUsersWithSimilarFaces(userId, key)"
Recog-->>UserSvc : "[{userId,similarity}]"
UserSvc->>UserRepo : "findActiveUsersById(userIds, filters)"
UserRepo-->>UserSvc : "Users with profile data"
UserSvc-->>UserSvc : "formatSimilarUsersResponse(...)"
UserSvc-->>Client : "Paginated users with matchScore"
```

**Diagram sources**

- [user.service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)
- [user.repo.ts:524-702](../../../src/modules/user/repo.ts#L524-L702)

**Section sources**

- [user.service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)
- [user.repo.ts:524-702](../../../src/modules/user/repo.ts#L524-L702)

### Match Orchestration and Repository Pattern

- Reaction service enforces idempotent like/dislike, mutual detection, and atomic match creation.
- Repository pattern centralizes SQL queries and transactions for consistency and testability.
- Match repository encapsulates unique constraints and composite lookups.

```mermaid
classDiagram
class ReactionService {
+like(giver, data, lang)
+dislike(giver, data, lang)
-insertLikeAndDetectMutual(pair, data, manager)
-handleMutualLike(pair, notify, manager, lang)
}
class ReactionRepository {
+saveOrUpdateReaction(data, manager)
+findLike(pair)
+findReverseLike(pair, manager)
+findReactionStatus(pair)
+deleteLikeReaction(pair, manager)
+updateReactionStatusToAccepted(pair, manager)
+updateReactionStatusToRejected(pair, manager)
+acquirePairLock(id1, id2, manager)
}
class MatchService {
+createMatch(data, manager)
+deleteMatch(user1Id, user2Id, manager)
+getMatchByUserIds(user1Id, user2Id)
+getMatchesByUserId(userId)
}
class MatchRepository {
+saveMatch(matchData, manager)
+deleteMatchByUserId(data, manager)
+findMatchByUserIds(user1Id, user2Id)
+findMatchesByUserId(userId)
+findMyMatches(userId)
}
class Match {
+string id
+User user1
+User user2
+Date matchedAt
}
ReactionService --> ReactionRepository : "uses"
ReactionService --> MatchService : "creates match"
MatchService --> MatchRepository : "persists"
MatchRepository --> Match : "manages"
```

**Diagram sources**

- [reaction.service.ts:25-206](../../../src/modules/reaction/service.ts#L25-L206)
- [reaction.repo.ts:7-152](../../../src/modules/reaction/repo.ts#L7-L152)
- [match.service.ts:4-38](../../../src/modules/match/service.ts#L4-L38)
- [match.repo.ts:6-126](../../../src/modules/match/repo.ts#L6-L126)
- [match.model.ts:12-28](../../../src/modules/match/model.ts#L12-L28)

**Section sources**

- [reaction.service.ts:25-206](../../../src/modules/reaction/service.ts#L25-L206)
- [reaction.repo.ts:7-152](../../../src/modules/reaction/repo.ts#L7-L152)
- [match.service.ts:4-38](../../../src/modules/match/service.ts#L4-L38)
- [match.repo.ts:6-126](../../../src/modules/match/repo.ts#L6-L126)
- [match.model.ts:12-28](../../../src/modules/match/model.ts#L12-L28)

### Cache Invalidation and Data Consistency

- Per-user similarity cache supports filter-aware invalidation to ensure stale results are not served when filters change.
- Global cache invalidation is available after verification to refresh downstream recomputations.
- Redis-based cache utilities support TTL, pattern-based invalidation, and set operations.

```mermaid
flowchart TD
A["User updates filters"] --> B["Compute cache key with filters"]
B --> C{"Filters changed?"}
C --> |Yes| D["Invalidate cache key"]
C --> |No| E["Serve cached result"]
D --> F["Next request fetches fresh data"]
E --> End(["End"])
F --> End
```

**Diagram sources**

- [similar-users.cache.ts:18-25](../../../src/cache/similar-users.cache.ts#L18-L25)
- [cache.util.ts:63-103](../../../src/utils/cache.util.ts#L63-L103)

**Section sources**

- [similar-users.cache.ts:18-25](../../../src/cache/similar-users.cache.ts#L18-L25)
- [aws-rekognition.cache.ts:17-20](../../../src/cache/aws-rekognition.cache.ts#L17-L20)
- [cache.util.ts:63-103](../../../src/utils/cache.util.ts#L63-L103)
- [cache.util.ts:199-211](../../../src/utils/cache.util.ts#L199-L211)

## Dependency Analysis

- User Service depends on UserPhoto, RekognitionUtil, and UserRepository to assemble recommendations.
- Reaction Service coordinates with Match Service and Notification Producer upon mutual likes.
- Match Service/Repository encapsulate persistence with unique constraints and composite indices.
- Caches depend on Redis via CacheUtil for fast reads and TTL-based freshness.

```mermaid
graph LR
UserSvc["UserService"] --> UserRepo["UserRepository"]
UserSvc --> PhotoSvc["UserPhotoService"]
UserSvc --> Recog["RekognitionUtil"]
UserSvc --> CacheSU["SimilarUsersCache"]
PhotoSvc --> PhotoRepo["UserPhotoRepository"]
Recog --> CacheAR["AwsRekognitionCache"]
RSvc["ReactionService"] --> MSvc["MatchService"]
MSvc --> MRepo["MatchRepository"]
MRepo --> MModel["Match"]
CacheSU --> CUtil["CacheUtil"]
CacheAR --> CUtil
```

**Diagram sources**

- [user.service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)
- [user-photo.service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [reaction.service.ts:30-74](../../../src/modules/reaction/service.ts#L30-L74)
- [match.service.ts:4-38](../../../src/modules/match/service.ts#L4-L38)
- [match.repo.ts:6-126](../../../src/modules/match/repo.ts#L6-L126)
- [match.model.ts:12-28](../../../src/modules/match/model.ts#L12-L28)
- [rekognition.util.ts:19-203](../../../src/utils/rekognition.util.ts#L19-L203)
- [aws-rekognition.cache.ts:3-39](../../../src/cache/aws-rekognition.cache.ts#L3-L39)
- [similar-users.cache.ts:3-44](../../../src/cache/similar-users.cache.ts#L3-L44)
- [cache.util.ts:4-346](../../../src/utils/cache.util.ts#L4-L346)

**Section sources**

- [user.service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)
- [reaction.service.ts:30-74](../../../src/modules/reaction/service.ts#L30-L74)
- [match.service.ts:4-38](../../../src/modules/match/service.ts#L4-L38)
- [match.repo.ts:6-126](../../../src/modules/match/repo.ts#L6-L126)
- [match.model.ts:12-28](../../../src/modules/match/model.ts#L12-L28)
- [rekognition.util.ts:19-203](../../../src/utils/rekognition.util.ts#L19-L203)
- [aws-rekognition.cache.ts:3-39](../../../src/cache/aws-rekognition.cache.ts#L3-L39)
- [similar-users.cache.ts:3-44](../../../src/cache/similar-users.cache.ts#L3-L44)
- [cache.util.ts:4-346](../../../src/utils/cache.util.ts#L4-L346)

## Performance Considerations

- Parallelization and batching
  - Use Promise.all for independent tasks during edits and verification to reduce latency.
  - Batch photo saves to minimize round-trips.
- Intelligent caching
  - Reuse AwsRekognitionCache and SimilarUsersCache with TTL to avoid repeated Rekognition calls.
  - Filter-aware caching ensures correctness when filters change.
- Database efficiency
  - Use findActiveUsersById with array-position ordering and pagination to keep memory bounded.
  - Composite indices and unique constraints prevent duplicates and speed lookups.
- External service optimization
  - Reuse Rekognition collection; index verification images after successful comparison.
  - Tune SimilarityThreshold and quality filters to balance accuracy and cost.
- Transactions and locks
  - Use advisory locks in ReactionRepository to serialize pair operations and avoid race conditions.
- Monitoring and metrics
  - Track Rekognition latency, cache hit rates, and DB query durations.
  - Instrument UserService methods for end-to-end latency and error rates.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Common errors and resolutions
  - No face detected: Validate images before upload and re-run detection.
  - Verification mismatch: Ensure the verification image matches the profile image; on failure, throw a user-facing error.
  - Duplicate like: Enforce idempotency via ReactionsRepository’s upsert with conflict target.
  - Cache misses: Verify cache key generation and TTL; use filter-aware cache when filters vary.
- Data consistency checks
  - Mutual match creation occurs only when reverse like exists; verify transaction boundaries.
  - Unique constraints on matches prevent duplicates; inspect logs for constraint violations.
- Cache invalidation
  - Invalidate per-user caches after verification to reflect updated Rekognition state.
  - Use pattern-based invalidation for broad purges when necessary.

**Section sources**

- [user.service.ts:489-543](../../../src/modules/user/service.ts#L489-L543)
- [reaction.repo.ts:14-29](../../../src/modules/reaction/repo.ts#L14-L29)
- [match.repo.ts:13-25](../../../src/modules/match/repo.ts#L13-L25)
- [cache.util.ts:199-211](../../../src/utils/cache.util.ts#L199-L211)

## Conclusion

The matching workflow combines robust photo verification, scalable Rekognition similarity computation, and efficient caching to deliver responsive recommendations. The repository pattern and transactional operations ensure data integrity, while filter-aware caching and TTL-based invalidation maintain correctness under dynamic user preferences. With careful monitoring and targeted optimizations, the system scales to handle increased load and evolving feature requirements.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Practical Examples and Tuning Tips

- Bottleneck identification
  - Measure UserService getUsersWithSimilarFaces end-to-end latency; if Rekognition dominates, consider increasing collection size limits or adjusting thresholds.
  - Monitor CacheUtil getOrFetchWithFilters to detect frequent filter changes causing cache churn.
- Performance tuning
  - Increase Rekognition MaxFaces cautiously to capture more candidates; balance with latency and cost.
  - Adjust SimilarUsersCache TTL to trade off freshness vs. cold-start penalties.
  - Use paginationPageSize=10 consistently to bound payload sizes and DB scans.

[No sources needed since this section provides general guidance]
