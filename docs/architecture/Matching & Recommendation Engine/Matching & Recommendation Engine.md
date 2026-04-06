# Matching & Recommendation Engine

<cite>
**Referenced Files in This Document**
- [Matching & Recommendation Engine.md](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md)
- [Facial Recognition Matching.md](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md)
- [Preference-Based Matching.md](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md)
- [Match Discovery Workflow.md](../../../docs/architecture/Matching & Recommendation Engine/Match Discovery Workflow.md)
- [rekognition.util.ts](../../../src/utils/rekognition.util.ts)
- [aws-rekognition.cache.ts](../../../src/cache/aws-rekognition.cache.ts)
- [similar-users.cache.ts](../../../src/cache/similar-users.cache.ts)
- [cache.util.ts](../../../src/utils/cache.util.ts)
- [aws-rekognition.config.ts](../../../src/config/aws-rekognition.config.ts)
- [redis.config.ts](../../../src/config/redis.config.ts)
- [user.service.ts](../../../src/modules/user/service.ts)
- [user-photo.service.ts](../../../src/modules/user-photo/service.ts)
- [dating-preference.service.ts](../../../src/modules/dating-preference/service.ts)
- [lifestyle-preference.service.ts](../../../src/modules/lifestyle-preference/service.ts)
- [reaction.service.ts](../../../src/modules/reaction/service.ts)
- [reaction.repo.ts](../../../src/modules/reaction/repo.ts)
- [match.service.ts](../../../src/modules/match/service.ts)
- [match.repo.ts](../../../src/modules/match/repo.ts)
- [user.repo.ts](../../../src/modules/user/repo.ts)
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

This document describes the facial recognition-based and preference-driven matching engine for the Look-A-Like Match platform. It explains how AWS Rekognition is integrated for facial detection, indexing, and similarity search; how similarity scores are derived and surfaced; how the recommendation pipeline works; and how caching and transactional workflows ensure performance and correctness at scale. It also documents preference-based matching, real-time workflows, and operational guidance for troubleshooting and scaling.

## Project Structure

The matching engine spans several layers:

- Application bootstrap and routing orchestrate requests.
- Services encapsulate domain logic for users, reactions, matches, and preferences.
- Utilities integrate AWS SDKs for Rekognition and S3.
- Cache utilities and dedicated cache wrappers provide layered caching for performance.
- Repositories abstract persistence and complex queries.

```mermaid
graph TB
subgraph "HTTP Layer"
APP["Express App<br/>routes"]
AUTH["Auth Middleware"]
end
subgraph "Services"
USvc["UserService"]
RSvc["ReactionService"]
MSvc["MatchService"]
DPSvc["DatingPreferenceService"]
UPSvc["UserProfileService"]
UPhtSvc["UserPhotoService"]
end
subgraph "Utilities"
RU["RekognitionUtil"]
CU["CacheUtil"]
ARC["AwsRekognitionCache"]
SUC["SimilarUsersCache"]
end
subgraph "Persistence"
MR["MatchRepository"]
UR["UserRepository"]
end
subgraph "AWS"
RCL["RekognitionClient"]
S3["S3 Client"]
COL["Rekognition Collection"]
end
APP --> AUTH
AUTH --> USvc
AUTH --> RSvc
AUTH --> MSvc
AUTH --> DPSvc
USvc --> RU
USvc --> UPhtSvc
RSvc --> MSvc
MSvc --> MR
RU --> RCL
RU --> S3
RCL --> COL
USvc --> SUC
RU --> ARC
SUC --> CU
ARC --> CU
```

**Diagram sources**

- [Matching & Recommendation Engine.md:46-90](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md#L46-L90)
- [aws-rekognition.config.ts:1-11](../../../src/config/aws-rekognition.config.ts#L1-L11)
- [redis.config.ts:1-29](../../../src/config/redis.config.ts#L1-L29)

**Section sources**

- [Matching & Recommendation Engine.md:38-109](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md#L38-L109)

## Core Components

- Rekognition integration: Facial detection, indexing, and similarity search via AWS SDK commands.
- Similarity scoring: Scores returned by Rekognition are used as match scores.
- Preference-based matching: Age range and gender interests are enforced during discovery.
- Real-time matching: Mutual likes trigger a match creation and notifications.
- Caching: Two-tier caching for Rekognition similarity results and filtered similar users.

**Section sources**

- [Facial Recognition Matching.md:90-110](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L90-L110)
- [Preference-Based Matching.md:94-101](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L94-L101)
- [Match Discovery Workflow.md:105-113](../../../docs/architecture/Matching & Recommendation Engine/Match Discovery Workflow.md#L105-L113)

## Architecture Overview

The matching engine follows a clean architecture:

- Controllers and routes delegate to services.
- Services orchestrate repositories, utilities, and caches.
- AWS SDKs are encapsulated in utilities for Rekognition and S3.
- Transactions ensure atomicity for reactions and matches.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route"
participant U as "UserService"
participant RU as "RekognitionUtil"
participant S3 as "S3"
participant R as "RekognitionClient"
participant DB as "PostgreSQL"
Client->>Route : GET /user/similar-faces
Route->>U : getUsersWithSimilarFaces(userId, filters)
U->>U : getUserAndVerifiedPictureById(userId)
U->>RU : searchUsersWithSimilarFaces(userId, key)
RU->>S3 : getObject(key)
RU->>R : SearchFacesByImage(Image=Buffer)
R-->>RU : FaceMatches[]
RU-->>U : Similar users with similarity
U->>DB : findActiveUsersById(userIds, filters)
DB-->>U : Users with counts
U-->>Route : Paginated similar users with matchScore
Route-->>Client : Response
```

**Diagram sources**

- [Match Discovery Workflow.md:132-158](../../../docs/architecture/Matching & Recommendation Engine/Match Discovery Workflow.md#L132-L158)
- [user.service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)
- [rekognition.util.ts:59-61](../../../src/utils/rekognition.util.ts#L59-L61)

## Detailed Component Analysis

### AWS Rekognition Integration

- Client initialization uses environment-provided credentials and region.
- Supported operations:
  - DetectFaces: Validates presence of a face in an image buffer or S3 key.
  - IndexFaces: Adds a face record to the collection with ExternalImageId (userId).
  - SearchFacesByImage: Finds similar faces with configurable MaxFaces and thresholds.
  - CompareFaces: Compares a source (profile) and target (verification) image; throws if no matches found.
- Image retrieval: S3 objects are streamed and normalized to Buffers for Rekognition.

```mermaid
flowchart TD
Start(["compareFace Entry"]) --> LoadSource["Load source image buffer from S3 key"]
LoadSource --> NormalizeTarget["Normalize verification image to Buffer"]
NormalizeTarget --> Compare["CompareFaces(source, target)"]
Compare --> Matches{"FaceMatches present?"}
Matches --> |No| ThrowErr["Throw Bad Request"]
Matches --> |Yes| Index["IndexFaces(target)"]
Index --> Return["Return similarity score"]
```

**Diagram sources**

- [Facial Recognition Matching.md:189-199](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L189-L199)
- [rekognition.util.ts:74-102](../../../src/utils/rekognition.util.ts#L74-L102)

**Section sources**

- [aws-rekognition.config.ts:1-11](../../../src/config/aws-rekognition.config.ts#L1-L11)
- [aws-rekognition.cache.ts:3-39](../../../src/cache/aws-rekognition.cache.ts#L3-L39)
- [rekognition.util.ts:63-102](../../../src/utils/rekognition.util.ts#L63-L102)
- [rekognition.util.ts:171-202](../../../src/utils/rekognition.util.ts#L171-L202)

### Similarity Scoring and Recommendation Strategies

- Similarity scoring:
  - Rekognition SearchFacesByImage returns FaceMatches sorted by similarity in descending order.
  - The service maps results to {userId, faceId, similarity, confidence}, excluding self-matches.
- Recommendation strategy:
  - Similar users are fetched by IDs and enriched with user details and counts.
  - Pagination is computed client-side from totalCount.
  - matchScore is populated from similarity.

```mermaid
flowchart TD
A["SearchFacesByImage"] --> B["Filter ExternalImageId != userId"]
B --> C["Map to {userId, similarity, confidence}"]
C --> D["findActiveUsersById(userIds, filters)"]
D --> E["Compute pagination from totalCount"]
E --> F["Attach matchScore = similarity"]
```

**Diagram sources**

- [Facial Recognition Matching.md:202-209](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L202-L209)
- [user.service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)

**Section sources**

- [rekognition.util.ts:171-197](../../../src/utils/rekognition.util.ts#L171-L197)
- [user.service.ts:636-666](../../../src/modules/user/service.ts#L636-L666)

### Preference-Based Matching System

- Age constraints and gender interests are enforced during discovery.
- DatingPreferenceService persists and retrieves user preferences (minAge, maxAge, interestedIn, lookingFor).
- UserService applies filters when retrieving similar users.

```mermaid
classDiagram
class DatingPreferenceService {
+getDatingPreferenceByUserId(userId)
+saveDatingPreference(userId, data)
}
class UserService {
+getUsersWithSimilarFaces(userId, lang, filters)
}
DatingPreferenceService --> UserService : "provides preferences"
```

**Diagram sources**

- [Preference-Based Matching.md:224-234](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L224-L234)
- [dating-preference.service.ts:6-27](../../../src/modules/dating-preference/service.ts#L6-L27)
- [user.service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)

**Section sources**

- [dating-preference.service.ts:6-27](../../../src/modules/dating-preference/service.ts#L6-L27)
- [user.service.ts:24-33](../../../src/modules/user/service.ts#L24-L33)

### Real-Time Matching Workflows

- ReactionService handles like/dislike actions:
  - Validates removal status and existing reactions.
  - Creates or updates reactions with matchScore.
  - On mutual like, updates reverse like to accepted and creates a match.
  - Emits a notification event for match.
- MatchService persists matches and exposes lookup helpers.

```mermaid
sequenceDiagram
participant Client as "Client"
participant RS as "ReactionService"
participant MS as "MatchService"
participant DB as "PostgreSQL"
Client->>RS : like(giver, {reactionReceiverId, matchScore})
RS->>RS : validateUserNotRemoved()
RS->>RS : validateAndCheckLike()
RS->>DB : saveOrUpdateReaction(LIKE)
alt mutual like
RS->>DB : updateReactionStatusToAccepted()
RS->>MS : createMatch(user1Id, user2Id)
MS->>DB : insert match
RS-->>Client : {like, match}
else not mutual
RS-->>Client : {like}
end
```

**Diagram sources**

- [Match Discovery Workflow.md:133-158](../../../docs/architecture/Matching & Recommendation Engine/Match Discovery Workflow.md#L133-L158)
- [reaction.service.ts:30-74](../../../src/modules/reaction/service.ts#L30-L74)
- [match.service.ts:4-38](../../../src/modules/match/service.ts#L4-L38)

**Section sources**

- [reaction.service.ts:105-164](../../../src/modules/reaction/service.ts#L105-L164)
- [reaction.service.ts:177-219](../../../src/modules/reaction/service.ts#L177-L219)
- [match.service.ts:4-38](../../../src/modules/match/service.ts#L4-L38)

### Cache Strategies for Performance Optimization

- AwsRekognitionCache:
  - Caches Rekognition similarity results per user with a 1-hour TTL.
  - Provides invalidate and invalidateAll helpers.
- SimilarUsersCache:
  - Caches filtered similar users keyed by userId and serialized filters.
  - TTL is 1 hour; supports filter-aware invalidation.
- CacheUtil:
  - Provides generic getOrFetch and getOrFetchWithFilters with MD5-filter hashing.
  - Supports set/get/delete/invalidate/clear operations and Redis SET helpers.

```mermaid
classDiagram
class AwsRekognitionCache {
-CACHE_PREFIX
-CACHE_TTL
+getOrFetch(userId, fetchFn)
+invalidate(userId)
+invalidateAll()
}
class SimilarUsersCache {
-CACHE_PREFIX
-CACHE_TTL
+getOrFetch(userId, filters, fetchFn)
+invalidate(userId)
+invalidateAll()
}
class CacheUtil {
+getOrFetch(key, fetchFn, ttl)
+getOrFetchWithFilters(key, filters, fetchFn, ttl)
+invalidate(key)
+clearByPrefix(prefix)
+invalidateAll()
}
AwsRekognitionCache --> CacheUtil : "uses"
SimilarUsersCache --> CacheUtil : "uses"
```

**Diagram sources**

- [Facial Recognition Matching.md:249-262](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L249-L262)
- [Preference-Based Matching.md:264-282](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L264-L282)
- [aws-rekognition.cache.ts:3-39](../../../src/cache/aws-rekognition.cache.ts#L3-L39)
- [similar-users.cache.ts:3-44](../../../src/cache/similar-users.cache.ts#L3-L44)
- [cache.util.ts:37-103](../../../src/utils/cache.util.ts#L37-L103)

**Section sources**

- [aws-rekognition.cache.ts:3-39](../../../src/cache/aws-rekognition.cache.ts#L3-L39)
- [similar-users.cache.ts:3-44](../../../src/cache/similar-users.cache.ts#L3-L44)
- [cache.util.ts:37-103](../../../src/utils/cache.util.ts#L37-L103)

### Image Processing Workflows

- Profile picture upload validates face presence before saving.
- Verification compares a user's profile image with a verification image; on success, the verification image is indexed and marked as verified.
- Both flows rely on RekognitionUtil for DetectFaces and CompareFaces/IndexFaces.

```mermaid
flowchart TD
A["Upload profile image"] --> B["DetectFaces on S3 key"]
B --> C{"Face detected?"}
C --> |No| E["Throw error"]
C --> |Yes| F["Save photos"]
G["Verify user"] --> H["DetectFaces on verification buffer"]
H --> I{"Face detected?"}
I --> |No| J["Throw error"]
I --> |Yes| K["CompareFaces(source=profile, target=verification)"]
K --> L{"Matches found?"}
L --> |No| J
L --> |Yes| M["IndexFaces(target)"]
M --> N["Save verified photo + mark verified/onboarded"]
```

**Diagram sources**

- [Facial Recognition Matching.md:336-350](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L336-L350)
- [user.service.ts:232-292](../../../src/modules/user/service.ts#L232-L292)
- [user-photo.service.ts:5-26](../../../src/modules/user-photo/service.ts#L5-L26)

**Section sources**

- [user.service.ts:232-292](../../../src/modules/user/service.ts#L232-L292)
- [user-photo.service.ts:5-26](../../../src/modules/user-photo/service.ts#L5-L26)
- [rekognition.util.ts:63-102](../../../src/utils/rekognition.util.ts#L63-L102)

### Match Discovery Mechanisms

- Similar users discovery:
  - Uses Rekognition similarity search and enriches with user details.
  - Applies filters (page, interestedIn, min/maxAge) and pagination.
- Mutual matches:
  - MatchRepository executes a SQL query joining matches, reactions, users, and photos to produce a ranked list of mutual matches with matchScore.

```mermaid
sequenceDiagram
participant U as "UserService"
participant RU as "RekognitionUtil"
participant DB as "PostgreSQL"
U->>RU : searchUsersWithSimilarFaces(userId, key)
RU-->>U : [{userId, similarity}, ...]
U->>DB : findActiveUsersById(userIds, filters)
DB-->>U : Users + totalCount
U-->>U : formatSimilarUsersResponse()
```

**Diagram sources**

- [Match Discovery Workflow.md:369-380](../../../docs/architecture/Matching & Recommendation Engine/Match Discovery Workflow.md#L369-L380)
- [user.service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)
- [match.repo.ts:66-126](../../../src/modules/match/repo.ts#L66-L126)

**Section sources**

- [user.service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)
- [match.repo.ts:66-126](../../../src/modules/match/repo.ts#L66-L126)

## Dependency Analysis

- External dependencies:
  - AWS Rekognition and S3 SDKs for facial analysis and image storage.
  - PostgreSQL for relational data and match/reaction persistence.
  - Redis for caching.
- Internal dependencies:
  - Services depend on repositories, utilities, and caches.
  - ReactionService depends on MatchService for creating matches.
  - UserService orchestrates RekognitionUtil and user photo services.

```mermaid
graph LR
RU["RekognitionUtil"] --> RCL["RekognitionClient"]
RU --> S3["S3 Client"]
USvc["UserService"] --> RU
USvc --> UPhtSvc["UserPhotoService"]
RSvc["ReactionService"] --> MSvc["MatchService"]
MSvc --> MR["MatchRepository"]
USvc --> SUC["SimilarUsersCache"]
RU --> ARC["AwsRekognitionCache"]
SUC --> CU["CacheUtil"]
ARC --> CU
```

**Diagram sources**

- [Matching & Recommendation Engine.md:389-423](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md#L389-L423)
- [aws-rekognition.config.ts:1-11](../../../src/config/aws-rekognition.config.ts#L1-L11)
- [aws-rekognition.cache.ts:1-40](../../../src/cache/aws-rekognition.cache.ts#L1-L40)
- [similar-users.cache.ts:1-45](../../../src/cache/similar-users.cache.ts#L1-L45)
- [cache.util.ts:1-347](../../../src/utils/cache.util.ts#L1-L347)

**Section sources**

- [aws-rekognition.config.ts:1-11](../../../src/config/aws-rekognition.config.ts#L1-L11)
- [aws-rekognition.cache.ts:1-40](../../../src/cache/aws-rekognition.cache.ts#L1-L40)
- [similar-users.cache.ts:1-45](../../../src/cache/similar-users.cache.ts#L1-L45)
- [cache.util.ts:1-347](../../../src/utils/cache.util.ts#L1-L347)

## Performance Considerations

- Caching:
  - Rekognition similarity results cached per user for 1 hour.
  - Filter-aware caching for similar users ensures cache hits when filters remain unchanged.
- Batch operations:
  - Rekognition ListFaces uses pagination to iterate the entire collection.
- Indexing:
  - IndexFaces is invoked after successful verification to improve future searches.
- Transactions:
  - Reactions and matches are created within transactions to maintain consistency.
- Scaling:
  - Redis-backed cache reduces repeated Rekognition calls.
  - Pagination limits response sizes.
  - Consider sharding or partitioning collections and user IDs if growth demands.

## Troubleshooting Guide

Common issues and resolutions:

- Missing environment variables:
  - Ensure AWS Rekognition region, collection ID, S3 bucket name/region, IAM keys, and Redis URL are configured.
- No face detected:
  - Uploads and verifications fail if DetectFaces does not find a face; re-upload with clearer images.
- Verification fails:
  - CompareFaces requires sufficient similarity; ensure the verification image matches the profile.
- Cache invalidation:
  - Use cache invalidation APIs to refresh stale results after user actions (e.g., after verification).
- Redis connectivity:
  - Confirm Redis connection is established at startup.

**Section sources**

- [Facial Recognition Matching.md:357-380](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L357-L380)
- [Preference-Based Matching.md:339-354](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L339-L354)
- [Match Discovery Workflow.md:400-414](../../../docs/architecture/Matching & Recommendation Engine/Match Discovery Workflow.md#L400-L414)

## Conclusion

The Look-A-Like Match platform leverages AWS Rekognition for robust facial recognition and similarity scoring, integrates Redis for efficient caching, and uses transactional services to ensure data consistency. Preference-based filtering and real-time mutual matching provide a strong foundation for user discovery. With proper cache invalidation and environment configuration, the system scales effectively for large user bases.

## Appendices

### Environment Variables Reference

- Required variables include app, database, Redis, SMTP, AWS S3, AWS Rekognition, and IAM credentials.

**Section sources**

- [Matching & Recommendation Engine.md:472-476](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md#L472-L476)
