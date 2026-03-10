# Facial Recognition Matching

<cite>
**Referenced Files in This Document**
- [rekognition.util.ts](file://src/utils/rekognition.util.ts)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts)
- [env.config.ts](file://src/config/env.config.ts)
- [cache.util.ts](file://src/utils/cache.util.ts)
- [user.service.ts](file://src/modules/user/service.ts)
- [user.controller.ts](file://src/modules/user/controller.ts)
- [user.message.ts](file://src/modules/user/message.ts)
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
This document explains the facial recognition matching system built on AWS Rekognition. It covers face detection and comparison workflows, similarity scoring, threshold configurations, face collection management, image preprocessing via S3 retrieval, and the caching layer for embeddings and comparison results. It also documents AWS integration specifics, API call patterns, error handling strategies, and practical guidance for scaling to large datasets.

## Project Structure
The facial recognition feature spans three primary areas:
- AWS integration configuration for Rekognition and S3
- Utility layer for Rekognition operations and S3 image retrieval
- Cache layer for storing similar-face search results
- Application module orchestrating user verification and similar-face discovery

```mermaid
graph TB
subgraph "Configuration"
ENV["env.config.ts"]
REKCFG["aws-rekognition.config.ts"]
S3CFG["aws-s3.config.ts"]
end
subgraph "Utilities"
RU["RekognitionUtil<br/>rekognition.util.ts"]
CU["CacheUtil<br/>cache.util.ts"]
end
subgraph "Caching"
ARC["AwsRekognitionCache<br/>aws-rekognition.cache.ts"]
end
subgraph "Application"
USVC["UserService<br/>user.service.ts"]
UCTRL["UserController<br/>user.controller.ts"]
MSG["User Messages<br/>user.message.ts"]
end
ENV --> REKCFG
ENV --> S3CFG
REKCFG --> RU
S3CFG --> RU
RU --> ARC
ARC --> CU
USVC --> RU
USVC --> CU
UCTRL --> USVC
MSG --> USVC
```

**Diagram sources**
- [env.config.ts](file://src/config/env.config.ts#L130-L150)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L203)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [user.controller.ts](file://src/modules/user/controller.ts#L52-L79)
- [user.message.ts](file://src/modules/user/message.ts#L40-L101)

**Section sources**
- [env.config.ts](file://src/config/env.config.ts#L130-L150)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L203)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [user.controller.ts](file://src/modules/user/controller.ts#L52-L79)
- [user.message.ts](file://src/modules/user/message.ts#L40-L101)

## Core Components
- Rekognition client initialization with region and IAM credentials
- S3 client for retrieving images by key
- Rekognition utility offering:
  - Face detection
  - Face comparison with configurable similarity threshold
  - Indexing new faces into the collection
  - Searching similar faces by image
  - Listing faces in the collection
- Cache utility for Redis-backed caching with TTL and prefix-based invalidation
- AWS Rekognition cache wrapper for per-user similar-face search caching
- User service orchestrating verification and similar-face discovery
- User controller exposing endpoints for similar-face retrieval

Key responsibilities:
- RekognitionUtil encapsulates all AWS Rekognition operations and S3 image retrieval
- AwsRekognitionCache wraps CacheUtil to cache similar-face results per user
- CacheUtil provides generic Redis operations with TTL and filtering support
- UserService integrates RekognitionUtil and database queries to return filtered similar users
- UserController exposes endpoints and translates requests into service calls

**Section sources**
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L19-L203)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L3-L39)
- [cache.util.ts](file://src/utils/cache.util.ts#L37-L53)
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [user.controller.ts](file://src/modules/user/controller.ts#L52-L79)

## Architecture Overview
The system follows a layered architecture:
- Presentation layer: UserController
- Application layer: UserService
- Integration layer: RekognitionUtil (AWS Rekognition/S3)
- Persistence/cache layer: CacheUtil (Redis)

```mermaid
sequenceDiagram
participant Client as "Client"
participant Ctrl as "UserController"
participant Svc as "UserService"
participant RU as "RekognitionUtil"
participant S3 as "S3Client"
participant RKG as "RekognitionClient"
participant Cache as "AwsRekognitionCache"
Client->>Ctrl : GET /users/similar-faces
Ctrl->>Svc : getUsersWithSimilarFaces(userId, filters)
Svc->>Svc : getUserAndVerifiedPictureById(userId)
Svc->>RU : searchUsersWithSimilarFaces(userId, s3Key)
RU->>Cache : getOrFetch(userId, fetchFn)
alt Cache miss
RU->>S3 : GetObject(s3Key)
S3-->>RU : Image buffer
RU->>RKG : SearchFacesByImage(Image, CollectionId)
RKG-->>RU : FaceMatches (sorted by similarity desc)
RU-->>Cache : Similar users
Cache-->>Svc : Similar users
else Cache hit
Cache-->>Svc : Similar users
end
Svc->>Svc : findActiveUsersById(filteredIds, filters)
Svc-->>Ctrl : Formatted result
Ctrl-->>Client : 200 OK with similar users
```

**Diagram sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L52-L79)
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L61)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L17-L20)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)

## Detailed Component Analysis

### Rekognition Utility
Responsibilities:
- Detect faces in an image
- Compare two images and enforce a similarity threshold
- Index a newly verified face into the Rekognition collection
- Search for similar faces by image
- List all faces in the collection (with pagination)
- Normalize image inputs from buffers or S3 keys

Similarity scoring and thresholds:
- CompareFaces uses a fixed SimilarityThreshold of 90
- SearchFacesByImage uses FaceMatchThreshold of 0 and returns results sorted by similarity in descending order by AWS Rekognition

Image preprocessing:
- Accepts either a Buffer or an S3 key string
- Retrieves image bytes from S3 when given a key
- Streams and concatenates S3 object body into a Buffer

Error handling:
- Throws structured errors for missing faces and verification failures
- Propagates AWS SDK errors upstream for consistent handling

```mermaid
flowchart TD
Start(["compareFace Entry"]) --> LoadSource["Load source image buffer from S3 by key"]
LoadSource --> BuildCmd["Build CompareFacesCommand with SimilarityThreshold=90"]
BuildCmd --> SendReq["Send to RekognitionClient"]
SendReq --> CheckMatches{"FaceMatches present?"}
CheckMatches --> |No| ThrowErr["Throw Bad Request with USER_VERIFICATION_FAILED"]
CheckMatches --> |Yes| IndexNew["IndexFacesFromBuffer(userId, target)"]
IndexNew --> ReturnResp["Return CompareFaces response"]
ThrowErr --> End(["Exit"])
ReturnResp --> End
```

**Diagram sources**
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L74-L102)

**Section sources**
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L63-L102)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L108-L138)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L140-L169)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L171-L202)
- [user.message.ts](file://src/modules/user/message.ts#L77-L88)

### Face Collection Management
Operations:
- ListFaces: Paginates through all indexed faces in the collection
- IndexFaces: Adds a detected face to the collection with ExternalImageId tied to the user
- SearchFacesByImage: Performs similarity search against the collection

Notes:
- ExternalImageId is used to map Rekognition face records back to user IDs
- Results from SearchFacesByImage are sorted by similarity in descending order by AWS Rekognition

```mermaid
sequenceDiagram
participant Svc as "UserService"
participant RU as "RekognitionUtil"
participant RKG as "RekognitionClient"
Svc->>RU : getAllOtherRemainingUsersInCollection(userId, excludeUserIds)
loop Until NextToken is empty
RU->>RKG : ListFaces(CollectionId, MaxResults=100)
RKG-->>RU : Faces + NextToken
end
RU-->>Svc : Filtered faces with ExternalImageId
```

**Diagram sources**
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L20-L57)

**Section sources**
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L20-L57)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L140-L169)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L171-L183)

### Cache Layer for Similar-Face Search
- Per-user cache key: aws-search-similar-faces:{userId}
- TTL: 3600 seconds (1 hour)
- Uses CacheUtil.getOrFetch to serve cached results or compute and store fresh ones
- Provides invalidate and invalidateAll helpers for targeted or global invalidation

```mermaid
classDiagram
class AwsRekognitionCache {
+getOrFetch(userId, fetchFn) Promise<T>
+invalidate(userId) Promise<void>
+invalidateAll() Promise<void>
}
class CacheUtil {
+getOrFetch(key, fetchFn, ttl) Promise<T>
+invalidate(key) Promise<void>
+clearByPrefix(prefix) Promise<void>
}
AwsRekognitionCache --> CacheUtil : "uses"
```

**Diagram sources**
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L3-L39)
- [cache.util.ts](file://src/utils/cache.util.ts#L37-L53)

**Section sources**
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L3-L39)
- [cache.util.ts](file://src/utils/cache.util.ts#L37-L53)

### User Module Integration
- Controller endpoint retrieves filters from query parameters and delegates to UserService
- UserService validates presence of a verified picture, calls RekognitionUtil for similar faces, queries matching users, and formats the response
- Errors are localized using user message catalogs

```mermaid
sequenceDiagram
participant Client as "Client"
participant Ctrl as "UserController"
participant Svc as "UserService"
participant RU as "RekognitionUtil"
Client->>Ctrl : GET /users/similar-faces?page=&filters...
Ctrl->>Svc : getUsersWithSimilarFaces(userId, languageCode, filters)
Svc->>Svc : getUserAndVerifiedPictureById(userId)
Svc->>RU : searchUsersWithSimilarFaces(userId, s3Key)
RU-->>Svc : similarUserIds
Svc-->>Ctrl : formatted result
Ctrl-->>Client : 200 OK
```

**Diagram sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L52-L79)
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L61)

**Section sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L52-L79)
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [user.message.ts](file://src/modules/user/message.ts#L20-L25)

## Dependency Analysis
- RekognitionUtil depends on:
  - AWS Rekognition client (configured via aws-rekognition.config.ts)
  - AWS S3 client (configured via aws-s3.config.ts)
  - Environment configuration (env.config.ts) for region, collection ID, and S3 bucket
  - AwsRekognitionCache for caching
  - CacheUtil for Redis operations
- UserService depends on RekognitionUtil and database queries to assemble results
- UserController depends on UserService and message catalogs

```mermaid
graph LR
RU["RekognitionUtil"] --> RC["RekognitionClient"]
RU --> SC["S3Client"]
RU --> ENV["ENV"]
RU --> ARC["AwsRekognitionCache"]
ARC --> CU["CacheUtil"]
USVC["UserService"] --> RU
USVC --> CU
UCTRL["UserController"] --> USVC
MSG["User Messages"] --> USVC
```

**Diagram sources**
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L17)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [env.config.ts](file://src/config/env.config.ts#L130-L150)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L39)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [user.controller.ts](file://src/modules/user/controller.ts#L52-L79)
- [user.message.ts](file://src/modules/user/message.ts#L40-L101)

**Section sources**
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L17)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [env.config.ts](file://src/config/env.config.ts#L130-L150)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L39)
- [cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [user.controller.ts](file://src/modules/user/controller.ts#L52-L79)
- [user.message.ts](file://src/modules/user/message.ts#L40-L101)

## Performance Considerations
- Caching: Similar-face search results are cached per user with a 1-hour TTL to reduce repeated Rekognition calls. Use invalidate or invalidateAll when the face collection changes.
- Pagination: ListFaces uses NextToken pagination to handle large collections efficiently.
- Quality filtering: IndexFaces and CompareFaces use QualityFilter set to HIGH to improve accuracy and reduce false positives.
- Threshold tuning:
  - CompareFaces SimilarityThreshold is fixed at 90; adjust if needed to balance precision/recall.
  - SearchFacesByImage FaceMatchThreshold is 0 to retrieve all candidates; post-filter by similarity in downstream logic if desired.
- Batch and parallelization: For bulk indexing or searching, consider batching operations and leveraging concurrency carefully to avoid rate limits.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No face detected:
  - Triggered when face detection returns no results or indexing yields no records
  - Error messages are localized using user message catalogs
- User verification failure:
  - Occurs when CompareFaces returns no matches above the configured threshold
- Unsupported S3 object body type:
  - Ensure the S3 object body is a readable stream, Uint8Array, or Buffer
- Cache misses or stale results:
  - Invalidate per-user cache or clear by prefix to refresh results after collection updates

Operational tips:
- Monitor AWS Rekognition API quotas and latency
- Verify environment variables for AWS region, collection ID, and IAM credentials
- Confirm S3 bucket region and permissions for object retrieval

**Section sources**
- [user.message.ts](file://src/modules/user/message.ts#L89-L101)
- [user.message.ts](file://src/modules/user/message.ts#L77-L88)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L108-L126)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L26-L38)
- [env.config.ts](file://src/config/env.config.ts#L29-L49)

## Conclusion
The facial recognition matching system leverages AWS Rekognition for robust face detection, comparison, and similarity search, backed by S3 for image storage and Redis for caching. The design emphasizes scalability through caching, pagination, quality filtering, and clear error handling. By tuning thresholds and leveraging the cache layer, the system supports efficient large-scale facial comparisons while maintaining reliability and user experience.