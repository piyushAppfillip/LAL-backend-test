# Similarity Scoring Algorithms

<cite>
**Referenced Files in This Document**
- [cache.util.ts](../../../src/utils/cache.util.ts)
- [similar-users.cache.ts](../../../src/cache/similar-users.cache.ts)
- [aws-rekognition.cache.ts](../../../src/cache/aws-rekognition.cache.ts)
- [rekognition.util.ts](../../../src/utils/rekognition.util.ts)
- [Preference-Based Matching.md](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md)
- [Facial Recognition Matching.md](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md)
- [Matching & Recommendation Engine.md](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md)
- [Match Discovery Workflow.md](../../../docs/architecture/Matching & Recommendation Engine/Match Discovery Workflow.md)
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

This document explains the similarity scoring algorithms used in user matching, focusing on the hybrid approach that combines facial recognition similarity with preference-based compatibility. It documents how facial similarity scores are derived from AWS Rekognition and mapped into match scores, how preference filters are applied to refine candidate sets, and how the resulting scores are cached and retrieved. It also covers ranking and sorting mechanisms, batch processing considerations, performance optimizations, and strategies for mitigating bias and tuning thresholds to optimize matching accuracy.

## Project Structure

The similarity scoring pipeline spans configuration, utilities, cache layers, and application services:

- AWS Rekognition integration for face detection, comparison, and similarity search
- Preference-based filtering and compatibility computation
- Caching layers for Rekognition similarity results and filtered similar users
- Services orchestrating discovery, filtering, and response formatting

```mermaid
graph TB
subgraph "Configuration"
ENV["Environment Config"]
REKCFG["AWS Rekognition Config"]
S3CFG["AWS S3 Config"]
end
subgraph "Utilities"
RU["RekognitionUtil"]
CU["CacheUtil"]
end
subgraph "Caching"
ARC["AwsRekognitionCache"]
SUC["SimilarUsersCache"]
end
subgraph "Application"
USVC["UserService"]
RSVC["ReactionService"]
MSVC["MatchService"]
end
ENV --> REKCFG
ENV --> S3CFG
REKCFG --> RU
S3CFG --> RU
RU --> ARC
ARC --> CU
SUC --> CU
USVC --> RU
USVC --> SUC
RSVC --> MSVC
```

**Diagram sources**

- [Facial Recognition Matching.md:38-78](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L38-L78)
- [Matching & Recommendation Engine.md:46-90](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md#L46-L90)

**Section sources**

- [Facial Recognition Matching.md:30-78](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L30-L78)
- [Matching & Recommendation Engine.md:38-90](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md#L38-L90)

## Core Components

- Facial similarity scoring via AWS Rekognition:
  - SearchFacesByImage returns results sorted by similarity in descending order
  - Similarity scores are extracted and mapped to matchScore for users
- Preference-based compatibility:
  - Dating and lifestyle preferences constrain candidate pools
  - Similar users cache stores filter-aware results with TTL
- Caching:
  - AwsRekognitionCache: per-user cache for Rekognition similarity results
  - SimilarUsersCache: filter-aware cache for similar users lists
  - CacheUtil: generic Redis operations with TTL and filter-aware invalidation

**Section sources**

- [Facial Recognition Matching.md:192-213](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L192-L213)
- [Preference-Based Matching.md:263-286](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L263-L286)
- [Matching & Recommendation Engine.md:282-328](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md#L282-L328)

## Architecture Overview

The hybrid matching pipeline integrates facial similarity and preference compatibility:

- Facial similarity: Rekognition similarity scores are mapped into matchScore
- Preference filtering: Candidates are filtered by age range, gender interest, and lifestyle preferences
- Ranking: Results are ranked by similarity score (descending)
- Caching: Results are cached per user and invalidated when filters change

```mermaid
sequenceDiagram
participant Client as "Client"
participant USVC as "UserService"
participant RU as "RekognitionUtil"
participant S3 as "S3"
participant RKG as "RekognitionClient"
participant Cache as "AwsRekognitionCache"
participant DB as "Database"
Client->>USVC : "GET /users/similar-faces?filters..."
USVC->>RU : "searchUsersWithSimilarFaces(userId, s3Key)"
RU->>Cache : "getOrFetch(userId, fetchFn)"
alt Cache miss
RU->>S3 : "GetObject(s3Key)"
S3-->>RU : "Image buffer"
RU->>RKG : "SearchFacesByImage(Image)"
RKG-->>RU : "FaceMatches (sorted by similarity desc)"
RU-->>Cache : "Similar users with similarity"
Cache-->>USVC : "Similar users"
else Cache hit
Cache-->>USVC : "Similar users"
end
USVC->>DB : "findActiveUsersById(userIds, filters)"
DB-->>USVC : "Users with counts"
USVC-->>Client : "Paginated similar users with matchScore"
```

**Diagram sources**

- [Facial Recognition Matching.md:128-154](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L128-L154)
- [Matching & Recommendation Engine.md:133-153](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md#L133-L153)

## Detailed Component Analysis

### Facial Recognition Similarity Scoring

- Rekognition SearchFacesByImage returns FaceMatches sorted by similarity in descending order
- The system filters out self-matches and maps results to {userId, faceId, similarity, confidence}
- matchScore is populated directly from similarity for facial similarity candidates

```mermaid
flowchart TD
Start(["SearchFacesByImage"]) --> FilterSelf["Filter ExternalImageId != userId"]
FilterSelf --> Map["Map to {userId, similarity, confidence}"]
Map --> Enrich["findActiveUsersById(userIds, filters)"]
Enrich --> Score["Attach matchScore = similarity"]
Score --> End(["Return ranked users"])
```

**Diagram sources**

- [rekognition.util.ts:171-197](../../../src/utils/rekognition.util.ts#L171-L197)
- [Matching & Recommendation Engine.md:192-208](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md#L192-L208)

**Section sources**

- [rekognition.util.ts:59-61](../../../src/utils/rekognition.util.ts#L59-L61)
- [rekognition.util.ts:171-197](../../../src/utils/rekognition.util.ts#L171-L197)
- [Matching & Recommendation Engine.md:192-208](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md#L192-L208)

### Preference-Based Compatibility and Similar Users Cache

- Preference filters (age range, gender interest, lifestyle preferences) are applied to narrow candidate sets
- SimilarUsersCache provides filter-aware caching keyed by user and serialized filters
- CacheUtil.getOrFetchWithFilters compares filter objects and invalidates when filters change

```mermaid
flowchart TD
A["getOrFetchWithFilters(userId, filters, fetchFn)"] --> B["Generate cache key from filters"]
B --> C{"Cached filters equal to current?"}
C --> |Yes| D["Return cached result"]
C --> |No| E["Invalidate old cache if present"]
E --> F["fetchFn() -> new result"]
F --> G["Store {filters,result} with TTL"]
G --> H["Return new result"]
```

**Diagram sources**

- [similar-users.cache.ts:18-25](../../../src/cache/similar-users.cache.ts#L18-L25)
- [cache.util.ts:63-103](../../../src/utils/cache.util.ts#L63-L103)

**Section sources**

- [Preference-Based Matching.md:263-286](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L263-L286)
- [similar-users.cache.ts:1-45](../../../src/cache/similar-users.cache.ts#L1-L45)
- [cache.util.ts:63-103](../../../src/utils/cache.util.ts#L63-L103)

### Hybrid Matching: Combining Facial Similarity and Preference Compatibility

- Facial similarity provides a baseline ranking (matchScore from Rekognition)
- Preference filters reduce the candidate pool and refine relevance
- Final ranking is primarily driven by facial similarity (descending), with preference compatibility ensuring eligibility

```mermaid
sequenceDiagram
participant USVC as "UserService"
participant RU as "RekognitionUtil"
participant SUC as "SimilarUsersCache"
participant DB as "Database"
USVC->>RU : "searchUsersWithSimilarFaces(userId, s3Key)"
RU-->>USVC : "Similar users with similarity"
USVC->>SUC : "getOrFetchWithFilters(userId, filters, fetchFn)"
SUC-->>USVC : "Filtered similar users"
USVC->>DB : "findActiveUsersById(userIds, filters)"
DB-->>USVC : "Users with counts"
USVC-->>USVC : "Rank by matchScore (similarity)"
```

**Diagram sources**

- [Facial Recognition Matching.md:128-154](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L128-L154)
- [Preference-Based Matching.md:263-286](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L263-L286)

**Section sources**

- [Facial Recognition Matching.md:192-213](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L192-L213)
- [Preference-Based Matching.md:263-286](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L263-L286)

### Cache Management with SimilarUsersCache

- Per-user cache key: similar-users:{userId}
- TTL: 1 hour
- Filter-aware invalidation: when filters change, cache is invalidated and recomputed
- Helpers: invalidate per user and invalidateAll by prefix

```mermaid
classDiagram
class SimilarUsersCache {
+getOrFetch(userId, filters, fetchFn) Promise<T>
+invalidate(userId) Promise<void>
+invalidateAll() Promise<void>
}
class CacheUtil {
+getOrFetchWithFilters(key, filters, fetchFn, ttl) Promise<T>
+invalidate(key) Promise<void>
+clearByPrefix(prefix) Promise<void>
}
SimilarUsersCache --> CacheUtil : "uses"
```

**Diagram sources**

- [similar-users.cache.ts:3-44](../../../src/cache/similar-users.cache.ts#L3-L44)
- [cache.util.ts:63-103](../../../src/utils/cache.util.ts#L63-L103)

**Section sources**

- [similar-users.cache.ts:1-45](../../../src/cache/similar-users.cache.ts#L1-L45)
- [cache.util.ts:63-103](../../../src/utils/cache.util.ts#L63-L103)

### Batch Processing and Parallelization Considerations

- Rekognition ListFaces uses pagination to iterate the entire collection
- IndexFaces and CompareFaces leverage QualityFilter set to HIGH to improve accuracy
- For bulk indexing or searching, consider batching operations and leveraging concurrency carefully to avoid rate limits

**Section sources**

- [Facial Recognition Matching.md:211-232](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L211-L232)
- [Facial Recognition Matching.md:346-353](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L346-L353)

### Ranking and Sorting Mechanisms

- Facial similarity: results are sorted by similarity in descending order by AWS Rekognition
- Preference compatibility: filters ensure only eligible candidates are included
- Final ranking: users are presented in descending order of matchScore (derived from similarity)

**Section sources**

- [Facial Recognition Matching.md:175-177](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L175-L177)
- [Matching & Recommendation Engine.md:196-208](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md#L196-L208)

### Practical Examples and Weight Distribution

- Facial similarity weight: Typically 60–80% of total matching influence
- Preference compatibility weight: Typically 20–40% of total matching influence
- Weight adjustment strategies:
  - Normalize facial similarity to [0, 1] scale if needed
  - Combine with preference compatibility using weighted sum or product
  - Apply tunable thresholds to prune low-similarity candidates before preference filtering
- Similarity threshold tuning:
  - CompareFaces SimilarityThreshold fixed at 90 for verification
  - SearchFacesByImage FaceMatchThreshold at 0 to retrieve all candidates; post-filter by similarity in downstream logic if desired

**Section sources**

- [Facial Recognition Matching.md:175-177](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L175-L177)
- [Facial Recognition Matching.md:350-352](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L350-L352)

### Algorithmic Bias Mitigation, Score Normalization, and Accuracy Optimization

- Bias mitigation:
  - Use QualityFilter set to HIGH to reduce false positives
  - Apply preference filters to ensure diverse and inclusive candidate sets
  - Regularly audit similarity distributions and adjust thresholds
- Score normalization:
  - Normalize Rekognition similarity to [0, 1] if integrating with other signals
  - Apply min-max scaling or z-score normalization depending on downstream aggregation
- Accuracy optimization:
  - Tune SimilarityThreshold and FaceMatchThreshold based on A/B testing metrics
  - Monitor false positive/negative rates and adjust quality and threshold parameters accordingly

**Section sources**

- [Facial Recognition Matching.md:346-353](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L346-L353)

## Dependency Analysis

- RekognitionUtil depends on AWS Rekognition client, S3 client, environment configuration, AwsRekognitionCache, and CacheUtil
- UserService depends on RekognitionUtil and database queries to assemble results
- SimilarUsersCache depends on CacheUtil for storage and invalidation primitives

```mermaid
graph LR
RU["RekognitionUtil"] --> RC["RekognitionClient"]
RU --> SC["S3Client"]
RU --> ENV["ENV"]
RU --> ARC["AwsRekognitionCache"]
ARC --> CU["CacheUtil"]
USVC["UserService"] --> RU
USVC --> CU
SUC["SimilarUsersCache"] --> CU
```

**Diagram sources**

- [Facial Recognition Matching.md:312-333](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L312-L333)
- [Matching & Recommendation Engine.md:398-422](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md#L398-L422)

**Section sources**

- [Facial Recognition Matching.md:301-344](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L301-L344)
- [Matching & Recommendation Engine.md:388-423](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md#L388-L423)

## Performance Considerations

- Caching:
  - Rekognition similarity results cached per user for 1 hour
  - Filter-aware caching for similar users ensures cache hits when filters remain unchanged
- Batch operations:
  - Rekognition ListFaces uses pagination to iterate the entire collection
- Indexing:
  - IndexFaces invoked after successful verification to improve future searches
- Transactions:
  - Reactions and matches created within transactions to maintain consistency
- Scaling:
  - Redis-backed cache reduces repeated Rekognition calls
  - Pagination limits response sizes

**Section sources**

- [Matching & Recommendation Engine.md:429-442](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md#L429-L442)
- [Preference-Based Matching.md:324-335](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L324-L335)

## Troubleshooting Guide

- Cache errors:
  - CacheUtil wraps operations and falls back to fetching fresh data on failure
  - Use invalidate and clearByPrefix helpers to reset cache during maintenance or hotfixes
- Filter mismatch:
  - If similar users results appear outdated after changing filters, ensure getOrFetchWithFilters is invoked with the updated filter set so the cache is invalidated and refreshed
- Similarity scoring anomalies:
  - Verify Rekognition similarity thresholds and confirm that results are sorted by similarity in descending order
  - Ensure Self-match filtering is applied to exclude the requesting user

**Section sources**

- [Preference-Based Matching.md:339-353](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L339-L353)
- [Facial Recognition Matching.md:357-380](../../../docs/architecture/Matching & Recommendation Engine/Facial Recognition Matching.md#L357-L380)

## Conclusion

The hybrid matching system combines AWS Rekognition facial similarity with preference-based filtering and Redis-backed caching to deliver scalable, real-time user matching. Facial similarity drives ranking, while preference filters ensure relevance and inclusivity. Filter-aware caching and transactional workflows provide performance and correctness guarantees. With careful threshold tuning, normalization, and bias mitigation strategies, the system can optimize matching accuracy and user satisfaction at scale.

## Appendices

- Environment variables reference includes AWS Rekognition region, collection ID, S3 bucket name/region, IAM keys, and Redis URL
- Practical guidance for scaling includes sharding user IDs, offloading expensive computations to background jobs, and monitoring AWS API quotas and latency

**Section sources**

- [Matching & Recommendation Engine.md:470-476](../../../docs/architecture/Matching & Recommendation Engine/Matching & Recommendation Engine.md#L470-L476)
