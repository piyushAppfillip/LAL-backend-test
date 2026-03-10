# Match Discovery Workflow

<cite>
**Referenced Files in This Document**
- [match.service.ts](file://src/modules/match/service.ts)
- [match.repo.ts](file://src/modules/match/repo.ts)
- [match.model.ts](file://src/modules/match/model.ts)
- [reaction.service.ts](file://src/modules/reaction/service.ts)
- [reaction.repo.ts](file://src/modules/reaction/repo.ts)
- [user.service.ts](file://src/modules/user/service.ts)
- [user.repo.ts](file://src/modules/user/repo.ts)
- [notification.service.ts](file://src/modules/notification/service.ts)
- [notification.repo.ts](file://src/modules/notification/repo.ts)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts)
- [dating.preference.service.ts](file://src/modules/dating-preference/service.ts)
- [dating.preference.repo.ts](file://src/modules/dating-preference/repo.ts)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts)
- [similar.users.cache.ts](file://src/cache/similar-users.cache.ts)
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
This document explains the end-to-end match discovery workflow and process orchestration in the system. It covers how users are discovered, how matches are validated and persisted, and how notifications are delivered upon successful matches. The documentation details the match service coordination, repository patterns, transaction management, user discovery algorithms, batch matching processes, real-time match triggering, validation and duplicate prevention, and match lifecycle management from initial discovery to match confirmation.

## Project Structure
The match discovery workflow spans several modules:
- Reaction module: handles like/dislike actions and triggers match creation when mutual likes occur.
- Match module: persists matches and exposes queries for match retrieval.
- User module: supports user discovery via facial recognition and preference filtering.
- Notification module: produces and consumes notifications for match events.
- Supporting utilities: AWS Rekognition integration and caching for similar users.

```mermaid
graph TB
subgraph "Discovery"
UP["User Profile<br/>and Preferences"]
DP["Dating Preferences"]
RU["Rekognition Util"]
SUC["Similar Users Cache"]
end
subgraph "Reaction"
RS["Reaction Service"]
RR["Reaction Repo"]
end
subgraph "Match"
MS["Match Service"]
MR["Match Repo"]
MM["Match Model"]
end
subgraph "Notification"
NS["Notification Service"]
NR["Notification Repo"]
NP["Notification Producer"]
NC["Notification Consumer"]
end
UP --> DP
DP --> RU
RU --> SUC
SUC --> RS
RS --> RR
RS --> MS
MS --> MR
MR --> MM
MS --> NP
NP --> NC
NC --> NS
NS --> NR
```

**Diagram sources**
- [reaction.service.ts](file://src/modules/reaction/service.ts#L29-L57)
- [reaction.repo.ts](file://src/modules/reaction/repo.ts#L13-L29)
- [match.service.ts](file://src/modules/match/service.ts#L5-L13)
- [match.repo.ts](file://src/modules/match/repo.ts#L13-L25)
- [match.model.ts](file://src/modules/match/model.ts#L12-L29)
- [notification.service.ts](file://src/modules/notification/service.ts#L110-L134)
- [notification.repo.ts](file://src/modules/notification/repo.ts#L14-L18)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L15-L18)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [dating.preference.service.ts](file://src/modules/dating-preference/service.ts#L11-L27)
- [dating.preference.repo.ts](file://src/modules/dating-preference/repo.ts#L20-L43)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L61)
- [similar.users.cache.ts](file://src/cache/similar-users.cache.ts#L18-L25)

**Section sources**
- [reaction.service.ts](file://src/modules/reaction/service.ts#L29-L57)
- [match.service.ts](file://src/modules/match/service.ts#L5-L13)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L15-L18)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [dating.preference.service.ts](file://src/modules/dating-preference/service.ts#L11-L27)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L61)
- [similar.users.cache.ts](file://src/cache/similar-users.cache.ts#L18-L25)

## Core Components
- Reaction Service: Orchestrates like/dislike actions, validates state, updates reaction records, and creates matches on mutual likes. It runs all steps inside a single database transaction to ensure atomicity.
- Match Service/Repository: Persist matches and provide lookup by user IDs and by user ID. Uses OR IGNORE semantics to prevent duplicates and maintains a unique constraint at the database level.
- User Service/Repository: Provides user discovery by similar faces and filters, and supports onboarding and verification flows that enable accurate matching.
- Notification Service/Producer/Consumer: Produces match notifications and delivers them asynchronously via BullMQ workers.
- Dating Preference Service/Repository: Stores and retrieves user preferences that inform discovery filters.
- Rekognition Utility: Performs face detection, comparison, and similarity search against AWS Rekognition collections.
- Similar Users Cache: Caches similar user lists per user with TTL and filter-aware invalidation.

**Section sources**
- [reaction.service.ts](file://src/modules/reaction/service.ts#L29-L57)
- [match.service.ts](file://src/modules/match/service.ts#L5-L13)
- [match.repo.ts](file://src/modules/match/repo.ts#L13-L25)
- [match.model.ts](file://src/modules/match/model.ts#L12-L29)
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [user.repo.ts](file://src/modules/user/repo.ts#L341-L509)
- [notification.service.ts](file://src/modules/notification/service.ts#L110-L134)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L15-L18)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [dating.preference.service.ts](file://src/modules/dating-preference/service.ts#L11-L27)
- [dating.preference.repo.ts](file://src/modules/dating-preference/repo.ts#L20-L43)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L61)
- [similar.users.cache.ts](file://src/cache/similar-users.cache.ts#L18-L25)

## Architecture Overview
The match discovery pipeline integrates user discovery, reaction handling, match persistence, and asynchronous notifications.

```mermaid
sequenceDiagram
participant Client as "Client App"
participant RS as "ReactionService"
participant RR as "ReactionRepository"
participant MS as "MatchService"
participant MR as "MatchRepository"
participant NP as "NotificationProducer"
participant NC as "NotificationConsumer"
participant NS as "NotificationService"
Client->>RS : "like(giver, {reactionReceiverId, matchScore})"
RS->>RR : "saveOrUpdateReaction(LIKE)"
RS->>RR : "findDirectAndReverseLike()"
alt "reverse like exists"
RS->>RR : "updateReactionStatusToAccepted()"
RS->>MS : "createMatch(user1Id, user2Id)"
MS->>MR : "saveMatch(OR IGNORE)"
MR-->>MS : "Match record"
MS-->>RS : "Match"
RS->>NP : "produce(MATCH notification)"
NP->>NC : "enqueue job"
NC->>NS : "execute handler"
NS-->>Client : "notification delivered"
else "no reverse like"
RS-->>Client : "pending like"
end
```

**Diagram sources**
- [reaction.service.ts](file://src/modules/reaction/service.ts#L29-L57)
- [reaction.repo.ts](file://src/modules/reaction/repo.ts#L13-L29)
- [match.service.ts](file://src/modules/match/service.ts#L5-L13)
- [match.repo.ts](file://src/modules/match/repo.ts#L13-L25)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L15-L18)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [notification.service.ts](file://src/modules/notification/service.ts#L110-L134)

## Detailed Component Analysis

### Reaction-Based Match Orchestration
- Validation: Ensures users are not removed from each other’s perspectives and prevents duplicate likes/dislikes.
- Reaction Persistence: Upserts the like/dislike with conflict handling on the giver-receiver pair.
- Mutual Like Handling: When a reverse like exists, the system transitions the reverse like to accepted, creates a match, and sends a notification.
- Transactionality: All operations are executed within a TypeORM transaction to guarantee consistency.

```mermaid
flowchart TD
Start(["like() called"]) --> Validate["Validate not removed<br/>and not already liked"]
Validate --> SaveReaction["Upsert reaction (LIKE)"]
SaveReaction --> CheckReverse["Check reverse like exists"]
CheckReverse --> |Yes| AcceptReverse["Update reverse like ACCEPTED"]
AcceptReverse --> CreateMatch["Create match via MatchService"]
CreateMatch --> Notify["Produce MATCH notification"]
Notify --> End(["Done"])
CheckReverse --> |No| Pending(["Return pending like"])
Pending --> End
```

**Diagram sources**
- [reaction.service.ts](file://src/modules/reaction/service.ts#L29-L57)
- [reaction.repo.ts](file://src/modules/reaction/repo.ts#L13-L29)
- [match.service.ts](file://src/modules/match/service.ts#L5-L13)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L15-L18)

**Section sources**
- [reaction.service.ts](file://src/modules/reaction/service.ts#L29-L57)
- [reaction.repo.ts](file://src/modules/reaction/repo.ts#L41-L70)

### Match Persistence and Duplicate Prevention
- Match Creation: Uses an insert-or-ignore pattern to avoid duplicate pairs and relies on a unique composite index on user1_id and user2_id.
- Deletion: Supports deletion by either ordering of users to clean up stale entries.
- Lookup: Provides bidirectional lookups and ordered retrieval by match time.

```mermaid
classDiagram
class Match {
+uuid id
+User user1
+User user2
+timestamp matchedAt
}
class MatchRepository {
+saveMatch(matchData, manager) Match
+deleteMatchByUserId(data, manager) Match?
+findMatchByUserIds(user1Id, user2Id) Match?
+findMatchesByUserId(userId) Match[]
+findMyMatches(userId) rows
}
class MatchService {
+createMatch(data, manager) Match
+deleteMatch(user1Id, user2Id, manager) Match?
+getMatchByUserIds(user1Id, user2Id) Match?
+getMatchesByUserId(userId) Match[]
}
MatchService --> MatchRepository : "delegates"
MatchRepository --> Match : "persists"
```

**Diagram sources**
- [match.model.ts](file://src/modules/match/model.ts#L12-L29)
- [match.repo.ts](file://src/modules/match/repo.ts#L13-L63)
- [match.service.ts](file://src/modules/match/service.ts#L5-L38)

**Section sources**
- [match.model.ts](file://src/modules/match/model.ts#L12-L29)
- [match.repo.ts](file://src/modules/match/repo.ts#L13-L63)
- [match.service.ts](file://src/modules/match/service.ts#L5-L38)

### User Discovery Algorithms and Filters
- Facial Similarity: Uses AWS Rekognition to search for similar users based on verified profile photos. Results are cached with filter-aware keys and TTL.
- Active User Filtering: Retrieves active, verified users excluding those who have removed the requester or been removed by the target.
- Preference Matching: Applies gender, age, and height filters derived from dating preferences and user profiles.

```mermaid
flowchart TD
UStart(["Discover Similar Users"]) --> LoadVerified["Load verified picture for user"]
LoadVerified --> RekSearch["Search similar faces via Rekognition"]
RekSearch --> CacheGet["Get or fetch similar users from cache"]
CacheGet --> Filter["Filter by dating preferences and removals"]
Filter --> Return(["Return similar users with scores"])
```

**Diagram sources**
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [user.repo.ts](file://src/modules/user/repo.ts#L341-L509)
- [dating.preference.service.ts](file://src/modules/dating-preference/service.ts#L7-L9)
- [dating.preference.repo.ts](file://src/modules/dating-preference/repo.ts#L12-L18)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L61)
- [similar.users.cache.ts](file://src/cache/similar-users.cache.ts#L18-L25)

**Section sources**
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [user.repo.ts](file://src/modules/user/repo.ts#L341-L509)
- [dating.preference.service.ts](file://src/modules/dating-preference/service.ts#L7-L9)
- [dating.preference.repo.ts](file://src/modules/dating-preference/repo.ts#L12-L18)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L61)
- [similar.users.cache.ts](file://src/cache/similar-users.cache.ts#L18-L25)

### Real-Time Notification Delivery
- Producer: Adds match notifications to the queue with recipient, type, channel, and payload.
- Consumer: Processes jobs with rate limiting and logs completion/failure.
- Service: Coordinates notification storage and grouping for the client.

```mermaid
sequenceDiagram
participant RS as "ReactionService"
participant NP as "NotificationProducer"
participant NC as "NotificationConsumer"
participant NS as "NotificationService"
RS->>NP : "produce(MATCH)"
NP-->>NC : "enqueue job"
NC->>NC : "process job (rate-limited)"
NC->>NS : "execute handler"
NS-->>RS : "notification stored"
```

**Diagram sources**
- [reaction.service.ts](file://src/modules/reaction/service.ts#L208-L216)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L15-L18)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [notification.service.ts](file://src/modules/notification/service.ts#L110-L134)

**Section sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L15-L18)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [notification.service.ts](file://src/modules/notification/service.ts#L110-L134)

### Transaction Management for Match Persistence
- Reaction Service wraps like/dislike, reverse-like acceptance, and match creation in a single transaction to ensure atomicity.
- Match Repository uses a manager instance passed from the caller to persist within the same transaction.
- Rollback on errors ensures partial writes are not committed.

```mermaid
flowchart TD
TStart(["Begin Transaction"]) --> Ops["Persist reactions and match"]
Ops --> Commit{"Success?"}
Commit --> |Yes| TCommit["Commit"]
Commit --> |No| TRollback["Rollback"]
TCommit --> TEnd(["End"])
TRollback --> TEnd
```

**Diagram sources**
- [reaction.service.ts](file://src/modules/reaction/service.ts#L29-L57)
- [reaction.service.ts](file://src/modules/reaction/service.ts#L260-L275)
- [match.service.ts](file://src/modules/match/service.ts#L5-L13)
- [match.repo.ts](file://src/modules/match/repo.ts#L13-L25)

**Section sources**
- [reaction.service.ts](file://src/modules/reaction/service.ts#L29-L57)
- [reaction.service.ts](file://src/modules/reaction/service.ts#L260-L275)
- [match.service.ts](file://src/modules/match/service.ts#L5-L13)
- [match.repo.ts](file://src/modules/match/repo.ts#L13-L25)

### Batch Matching Processes
- Similar user discovery leverages Rekognition collection search to return candidates efficiently.
- Pagination and filtering are applied server-side to limit result sets and improve performance.
- Cache invalidation is triggered after verification and onboarding to keep similarity results fresh.

**Section sources**
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [user.repo.ts](file://src/modules/user/repo.ts#L341-L509)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L61)
- [similar.users.cache.ts](file://src/cache/similar-users.cache.ts#L31-L43)

### Match Lifecycle Management
- Initial Discovery: Verified user’s photo is used to find similar users.
- Interaction: Like/dislike reactions are recorded with match scores.
- Confirmation: Mutual like triggers acceptance of reverse like, match creation, and notification.
- Retrieval: Matches can be queried by user ID for dashboard/history views.

**Section sources**
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [reaction.service.ts](file://src/modules/reaction/service.ts#L29-L57)
- [match.service.ts](file://src/modules/match/service.ts#L25-L38)
- [match.repo.ts](file://src/modules/match/repo.ts#L47-L63)

## Dependency Analysis
- Reaction Service depends on Reaction Repository, Match Service, and Notification Producer.
- Match Service depends on Match Repository and TypeORM EntityManager.
- User Service depends on Rekognition Utility and Similar Users Cache for discovery.
- Notification Producer/Consumer depend on Redis-backed BullMQ queue.
- Dating Preference Service/Repository provides filtering context for discovery.

```mermaid
graph LR
RS["ReactionService"] --> RR["ReactionRepository"]
RS --> MS["MatchService"]
MS --> MR["MatchRepository"]
RS --> NP["NotificationProducer"]
NP --> NC["NotificationConsumer"]
MS --> MM["MatchModel"]
US["UserService"] --> RU["RekognitionUtil"]
US --> SUC["SimilarUsersCache"]
US --> DP["DatingPreferenceService"]
```

**Diagram sources**
- [reaction.service.ts](file://src/modules/reaction/service.ts#L29-L57)
- [match.service.ts](file://src/modules/match/service.ts#L5-L13)
- [match.repo.ts](file://src/modules/match/repo.ts#L13-L25)
- [match.model.ts](file://src/modules/match/model.ts#L12-L29)
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [dating.preference.service.ts](file://src/modules/dating-preference/service.ts#L11-L27)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L15-L18)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L61)
- [similar.users.cache.ts](file://src/cache/similar-users.cache.ts#L18-L25)

**Section sources**
- [reaction.service.ts](file://src/modules/reaction/service.ts#L29-L57)
- [match.service.ts](file://src/modules/match/service.ts#L5-L13)
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L15-L18)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [dating.preference.service.ts](file://src/modules/dating-preference/service.ts#L11-L27)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L61)
- [similar.users.cache.ts](file://src/cache/similar-users.cache.ts#L18-L25)

## Performance Considerations
- Caching: Similar users are cached per user with filter-aware keys and TTL to reduce repeated Rekognition calls.
- Pagination: Discovery and history queries use LIMIT/OFFSET to bound result sizes.
- Indexes: Unique composite index on match pair and database-level checks prevent invalid self-matches.
- Queue Throttling: Notification consumer limits throughput to avoid overload.
- Transaction Scope: Minimizes long-held locks by keeping transaction boundaries tight.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Duplicate Match Errors: Ensure unique constraints and OR IGNORE logic are functioning; verify that user pairs are normalized (order-insensitive).
- Missing Notifications: Confirm the producer enqueues jobs and the consumer is running; check Redis connectivity and queue backlog.
- Rejected Matches: Verify reverse like acceptance and match creation steps; inspect transaction rollback scenarios.
- Slow Discovery: Review cache hit rates and Rekognition thresholds; adjust collection indexing and cache invalidation triggers.
- Validation Failures: Check removal validations and user verification prerequisites before discovery.

**Section sources**
- [match.repo.ts](file://src/modules/match/repo.ts#L13-L25)
- [match.model.ts](file://src/modules/match/model.ts#L12-L29)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L15-L18)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)
- [reaction.service.ts](file://src/modules/reaction/service.ts#L105-L126)
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)

## Conclusion
The match discovery workflow integrates user facial similarity, preference-based filtering, reaction orchestration, atomic persistence, and asynchronous notifications. Robust transaction management, caching, and queue-based delivery ensure correctness and scalability. The system’s modular design allows clear separation of concerns and straightforward extension for advanced matching features.