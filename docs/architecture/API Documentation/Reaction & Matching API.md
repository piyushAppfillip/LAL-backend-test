# Reaction & Matching API

<cite>
**Referenced Files in This Document**
- [controller.ts](../../../src/modules/reaction/controller.ts)
- [route.ts](../../../src/modules/reaction/route.ts)
- [service.ts](../../../src/modules/reaction/service.ts)
- [dto.ts](../../../src/modules/reaction/dto.ts)
- [enums.ts](../../../src/modules/reaction/enums.ts)
- [model.ts](../../../src/modules/reaction/model.ts)
- [repo.ts](../../../src/modules/reaction/repo.ts)
- [types.ts](../../../src/modules/reaction/types.ts)
- [message.ts](../../../src/modules/reaction/message.ts)
- [service.ts](../../../src/modules/match/service.ts)
- [repo.ts](../../../src/modules/match/repo.ts)
- [service.ts](../../../src/modules/blocked-user/service.ts)
- [service.ts](../../../src/modules/dating-preference/service.ts)
- [openapi.yaml](../../../openapi.yaml)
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

This document provides comprehensive API documentation for the Reaction and Matching module endpoints. It covers:

- Reaction endpoints for like and dislike operations
- Match discovery and creation workflows
- Reaction processing pipeline, validation logic, and real-time notifications
- Parameter specifications for match scores, variants, and receiver identification
- Relationship between reactions and matches
- Blocking system integration and preference-based matching filters
- Practical examples of reaction workflows and common integration patterns for dating platforms

## Project Structure

The Reaction and Matching module is organized into controller, route, service, repository, DTO, model, enums, types, and message files. The OpenAPI specification defines the public endpoints and request/response schemas.

```mermaid
graph TB
Client["Client"]
Router["Reaction Routes<br/>POST /reaction/like<br/>POST /reaction/dislike"]
Controller["Reaction Controller"]
Service["Reaction Service"]
MatchService["Match Service"]
Repo["Reaction Repository"]
MatchRepo["Match Repository"]
Model["Reaction Model"]
Enums["Reaction Enums"]
DTOs["SaveLikeDto / SaveDislikeDto"]
BlockedSvc["Blocked User Service"]
PrefSvc["Dating Preference Service"]
Client --> Router
Router --> Controller
Controller --> Service
Service --> Repo
Service --> MatchService
MatchService --> MatchRepo
Repo --> Model
Service --> Enums
Controller --> DTOs
Service --> BlockedSvc
Service --> PrefSvc
```

**Diagram sources**

- [route.ts:1-12](../../../src/modules/reaction/route.ts#L1-L12)
- [controller.ts:1-59](../../../src/modules/reaction/controller.ts#L1-L59)
- [service.ts:1-286](../../../src/modules/reaction/service.ts#L1-L286)
- [repo.ts:1-155](../../../src/modules/reaction/repo.ts#L1-L155)
- [service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)
- [repo.ts:1-130](../../../src/modules/match/repo.ts#L1-L130)
- [model.ts:1-41](../../../src/modules/reaction/model.ts#L1-L41)
- [enums.ts:1-16](../../../src/modules/reaction/enums.ts#L1-L16)
- [dto.ts:1-26](../../../src/modules/reaction/dto.ts#L1-L26)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [service.ts:1-31](../../../src/modules/dating-preference/service.ts#L1-L31)

**Section sources**

- [route.ts:1-12](../../../src/modules/reaction/route.ts#L1-L12)
- [controller.ts:1-59](../../../src/modules/reaction/controller.ts#L1-L59)
- [service.ts:1-286](../../../src/modules/reaction/service.ts#L1-L286)
- [repo.ts:1-155](../../../src/modules/reaction/repo.ts#L1-L155)
- [service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)
- [repo.ts:1-130](../../../src/modules/match/repo.ts#L1-L130)
- [model.ts:1-41](../../../src/modules/reaction/model.ts#L1-L41)
- [enums.ts:1-16](../../../src/modules/reaction/enums.ts#L1-L16)
- [dto.ts:1-26](../../../src/modules/reaction/dto.ts#L1-L26)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [service.ts:1-31](../../../src/modules/dating-preference/service.ts#L1-L31)
- [openapi.yaml:374-412](../../../openapi.yaml#L374-L412)

## Core Components

- Reaction Controller: Exposes POST endpoints for like and dislike, extracts user identity from middleware, and delegates to the service layer.
- Reaction Service: Orchestrates reaction persistence, mutual detection, match creation, notifications, and transaction boundaries.
- Reaction Repository: Handles database operations for reactions, including inserts, updates, reverse lookups, and advisory locks.
- Match Service and Repository: Create matches for mutual likes and fetch match history with enriched data.
- DTOs: Define validated request schemas for like and dislike payloads.
- Enums: Define reaction types, statuses, and variants.
- Messages: Localized success and error messages for reactions and notifications.
- Blocked User Service: Integrates with the blocking system to prevent reactions against blocked users.
- Dating Preference Service: Provides preference-based filtering context for match discovery.

**Section sources**

- [controller.ts:6-56](../../../src/modules/reaction/controller.ts#L6-L56)
- [service.ts:25-285](../../../src/modules/reaction/service.ts#L25-L285)
- [repo.ts:7-155](../../../src/modules/reaction/repo.ts#L7-L155)
- [service.ts:4-41](../../../src/modules/match/service.ts#L4-L41)
- [repo.ts:6-130](../../../src/modules/match/repo.ts#L6-L130)
- [dto.ts:4-25](../../../src/modules/reaction/dto.ts#L4-L25)
- [enums.ts:1-16](../../../src/modules/reaction/enums.ts#L1-L16)
- [message.ts:1-83](../../../src/modules/reaction/message.ts#L1-L83)
- [service.ts:43-46](../../../src/modules/blocked-user/service.ts#L43-L46)
- [service.ts:7-27](../../../src/modules/dating-preference/service.ts#L7-L27)

## Architecture Overview

The Reaction and Matching API follows a layered architecture:

- HTTP layer: Routes define endpoints and bind DTO validators.
- Controller layer: Extracts user context and invokes service methods.
- Service layer: Implements business logic, transactions, and cross-module integrations.
- Persistence layer: Repositories encapsulate database operations.
- Notifications: Asynchronous producers emit notifications for likes and matches.

```mermaid
sequenceDiagram
participant C as "Client"
participant R as "Reaction Routes"
participant CTRL as "Reaction Controller"
participant SVC as "Reaction Service"
participant TX as "Transaction Manager"
participant RR as "Reaction Repository"
participant MS as "Match Service"
participant MR as "Match Repository"
C->>R : POST /reaction/like
R->>CTRL : validateDTO(SaveLikeDto)
CTRL->>SVC : like(giver, payload, lang)
SVC->>TX : begin transaction
TX->>RR : saveOrUpdateReaction(PENDING)
TX->>RR : findReverseLike()
alt Mutual Like
TX->>RR : updateReactionStatusToAccepted(both sides)
TX->>MS : createMatch(user1, user2)
MS->>MR : saveMatch(...)
else Not Mutual
TX->>RR : keep pending
end
TX-->>SVC : commit
SVC-->>CTRL : {like, match?}
CTRL-->>C : 200 JSON
```

**Diagram sources**

- [route.ts:8-9](../../../src/modules/reaction/route.ts#L8-L9)
- [controller.ts:7-31](../../../src/modules/reaction/controller.ts#L7-L31)
- [service.ts:30-74](../../../src/modules/reaction/service.ts#L30-L74)
- [repo.ts:14-58](../../../src/modules/reaction/repo.ts#L14-L58)
- [service.ts:5-13](../../../src/modules/match/service.ts#L5-L13)
- [repo.ts:13-25](../../../src/modules/match/repo.ts#L13-L25)

## Detailed Component Analysis

### Endpoints Overview

- Base Path: /reaction
- Authentication: Required (Bearer JWT)
- Supported Languages: Endpoint messages support localization via request headers

Endpoints:

- POST /reaction/like
  - Description: Record a like or unlike (variant) for a receiver with a match score.
  - Request Body: SaveLikeDto
  - Response: JSON containing reaction metadata and optional match object
- POST /reaction/dislike
  - Description: Record a dislike for a receiver with a match score.
  - Request Body: SaveDislikeDto
  - Response: JSON containing reaction metadata

Security and Localization:

- Security Scheme: bearerAuth (JWT)
- Language Code: Extracted from request headers for localized messages

**Section sources**

- [openapi.yaml:374-412](../../../openapi.yaml#L374-L412)
- [openapi.yaml:493-497](../../../openapi.yaml#L493-L497)
- [controller.ts:10,25](../../../src/modules/reaction/controller.ts#L10,L25)
- [route.ts:8-9](../../../src/modules/reaction/route.ts#L8-L9)

### Request Schemas

#### SaveLikeDto

- reactionReceiverId: string (UUID v4)
- matchScore: number (required)
- variant: string (optional; enum-like value like "like" or "unlike")

Validation:

- reactionReceiverId: required UUID
- matchScore: required number
- variant: optional field controlling like/unlike behavior

Response Payload:

- id: string (UUID)
- reactionType: string ("like")
- reactionGiverId: string (UUID)
- reactionReceiverId: string (UUID)
- createdAt: datetime
- match: object|null (present only on mutual match)

**Section sources**

- [dto.ts:4-15](../../../src/modules/reaction/dto.ts#L4-L15)
- [service.ts:30-74](../../../src/modules/reaction/service.ts#L30-L74)
- [service.ts:232-241](../../../src/modules/reaction/service.ts#L232-L241)

#### SaveDislikeDto

- reactionReceiverId: string (UUID v4)
- matchScore: number (required)

Validation:

- reactionReceiverId: required UUID
- matchScore: required number

Response Payload:

- id: string (UUID)
- reactionGiverId: string (UUID)
- reactionReceiverId: string (UUID)
- createdAt: datetime

**Section sources**

- [dto.ts:17-25](../../../src/modules/reaction/dto.ts#L17-L25)
- [service.ts:76-99](../../../src/modules/reaction/service.ts#L76-L99)
- [service.ts:243-250](../../../src/modules/reaction/service.ts#L243-L250)

### Response Schemas

#### Like Response

- id: string (UUID)
- reactionType: "like"
- reactionGiverId: string (UUID)
- reactionReceiverId: string (UUID)
- createdAt: datetime
- match: Match object|null
  - id: string (UUID)
  - user1Id: string (UUID)
  - user2Id: string (UUID)
  - matchedAt: datetime

#### Dislike Response

- id: string (UUID)
- reactionGiverId: string (UUID)
- reactionReceiverId: string (UUID)
- createdAt: datetime

**Section sources**

- [service.ts:232-259](../../../src/modules/reaction/service.ts#L232-L259)
- [service.ts:243-250](../../../src/modules/reaction/service.ts#L243-L250)

### Reaction Processing Pipeline

#### Like Workflow

1. Extract user identity from middleware and language code from headers.
2. Validate that neither user has removed the other.
3. If variant equals "unlike", delete existing like; otherwise:
   - Prevent duplicate likes.
   - Insert or update reaction with status "pending".
   - Detect reverse like (mutual).
4. If mutual:
   - Accept reactions on both sides.
   - Create match record.
   - Optionally send match notification based on receiver’s settings.
5. Send like notification to receiver if enabled.
6. Return response with reaction and optional match.

```mermaid
flowchart TD
Start(["POST /reaction/like"]) --> GetCtx["Extract user and language"]
GetCtx --> RemovedCheck["Check removal status"]
RemovedCheck --> |Removed by me| ErrRemovedByMe["Throw error"]
RemovedCheck --> |Removed by them| ErrRemovedYou["Throw error"]
RemovedCheck --> Variant{"Variant == 'unlike'?"}
Variant --> |Yes| DeleteLike["Delete existing like"]
Variant --> |No| DupCheck["Prevent duplicate like"]
DupCheck --> SaveOrUpdate["Insert/update reaction (PENDING)"]
SaveOrUpdate --> ReverseLike["Find reverse like"]
ReverseLike --> IsMutual{"Mutual?"}
IsMutual --> |Yes| AcceptBoth["Accept reactions on both sides"]
AcceptBoth --> CreateMatch["Create match"]
CreateMatch --> NotifyMatch["Send match notification if enabled"]
IsMutual --> |No| NotifyLike["Send like notification if enabled"]
NotifyLike --> ReturnLike["Return like response"]
NotifyMatch --> ReturnLike
DeleteLike --> ReturnLike
ErrRemovedByMe --> End(["End"])
ErrRemovedYou --> End
ReturnLike --> End
```

**Diagram sources**

- [controller.ts:7-31](../../../src/modules/reaction/controller.ts#L7-L31)
- [service.ts:30-74](../../../src/modules/reaction/service.ts#L30-L74)
- [service.ts:105-122](../../../src/modules/reaction/service.ts#L105-L122)
- [service.ts:124-132](../../../src/modules/reaction/service.ts#L124-L132)
- [service.ts:154-175](../../../src/modules/reaction/service.ts#L154-L175)
- [service.ts:177-206](../../../src/modules/reaction/service.ts#L177-L206)
- [service.ts:208-213](../../../src/modules/reaction/service.ts#L208-L213)
- [service.ts:232-241](../../../src/modules/reaction/service.ts#L232-L241)

#### Dislike Workflow

1. Extract user identity and language code.
2. Validate that neither user has removed the other.
3. Check for existing dislike or reverse like.
4. If reverse like exists, reject it (set status to rejected).
5. Save dislike reaction with status "rejected".
6. Return response with reaction metadata.

```mermaid
flowchart TD
DStart(["POST /reaction/dislike"]) --> DGetCtx["Extract user and language"]
DGetCtx --> DRemovedCheck["Check removal status"]
DRemovedCheck --> |Removed by me| DErrRemovedByMe["Throw error"]
DRemovedCheck --> |Removed by them| DErrRemovedYou["Throw error"]
DRemovedCheck --> DCheck["Check existing dislike and reverse like"]
DCheck --> HasReverse{"Reverse like exists?"}
HasReverse --> |Yes| RejectReverse["Reject reverse like"]
HasReverse --> |No| SkipReject["Skip rejection"]
RejectReverse --> SaveDislike["Save dislike (REJECTED)"]
SkipReject --> SaveDislike
SaveDislike --> DReturn["Return dislike response"]
DErrRemovedByMe --> DEnd(["End"])
DErrRemovedYou --> DEnd
DReturn --> DEnd
```

**Diagram sources**

- [controller.ts:33-55](../../../src/modules/reaction/controller.ts#L33-L55)
- [service.ts:76-99](../../../src/modules/reaction/service.ts#L76-L99)
- [service.ts:105-122](../../../src/modules/reaction/service.ts#L105-L122)
- [service.ts:134-148](../../../src/modules/reaction/service.ts#L134-L148)
- [service.ts:208-213](../../../src/modules/reaction/service.ts#L208-L213)
- [service.ts:215-226](../../../src/modules/reaction/service.ts#L215-L226)

### Match Discovery and Scoring

- Match Creation: Occurs automatically upon mutual like acceptance.
- Match Retrieval: Enriched match records with match score, other user details, interests, and profile photo are returned via a dedicated query.
- Preference Filters: Dating preferences (min/max age, interestedIn, lookingFor) inform discovery and filtering contexts.

```mermaid
sequenceDiagram
participant U1 as "User 1"
participant U2 as "User 2"
participant RS as "Reaction Service"
participant MS as "Match Service"
participant MR as "Match Repository"
U1->>RS : like(user2, {matchScore, variant})
U2->>RS : like(user1, {matchScore})
RS->>MS : createMatch(user1, user2)
MS->>MR : saveMatch(...)
MR-->>MS : match record
MS-->>RS : match
RS-->>U1 : like response with match
RS-->>U2 : like response with match
```

**Diagram sources**

- [service.ts:177-206](../../../src/modules/reaction/service.ts#L177-L206)
- [service.ts:5-13](../../../src/modules/match/service.ts#L5-L13)
- [repo.ts:13-25](../../../src/modules/match/repo.ts#L13-L25)

**Section sources**

- [service.ts:177-206](../../../src/modules/reaction/service.ts#L177-L206)
- [service.ts:25-38](../../../src/modules/match/service.ts#L25-L38)
- [repo.ts:66-126](../../../src/modules/match/repo.ts#L66-L126)
- [service.ts:7-27](../../../src/modules/dating-preference/service.ts#L7-L27)

### Blocking System Integration

- Before accepting any reaction, the system checks removal status between users.
- If either user has removed the other, the operation fails with appropriate errors.
- The blocking service exposes utilities to determine if a user is blocked, which complements removal checks.

**Section sources**

- [service.ts:105-122](../../../src/modules/reaction/service.ts#L105-L122)
- [service.ts:43-46](../../../src/modules/blocked-user/service.ts#L43-L46)

### Preference-Based Matching Filters

- Dating preferences (minAge, maxAge, interestedIn, lookingFor) are stored per user and can be used to filter potential matches during discovery.
- These preferences are retrieved via the dating preference service.

**Section sources**

- [service.ts:7-27](../../../src/modules/dating-preference/service.ts#L7-L27)

### Real-Time Matching Notifications

- On mutual like, a match notification is produced if the receiver has enabled match notifications.
- On non-mutual like, a like notification is produced if the receiver has enabled like notifications.
- Notifications are emitted asynchronously via a notification producer.

**Section sources**

- [service.ts:60-71](../../../src/modules/reaction/service.ts#L60-L71)
- [service.ts:194-203](../../../src/modules/reaction/service.ts#L194-L203)

## Dependency Analysis

- Controller depends on service and DTO validation middleware.
- Service depends on repositories, match service, user service, notification producer, and error utilities.
- Repositories depend on TypeORM and database connections.
- Match service depends on match repository.
- Blocking and preference services integrate with reaction service for contextual validations and filtering.

```mermaid
graph LR
CTRL["Reaction Controller"] --> SVC["Reaction Service"]
CTRL --> DTO["SaveLikeDto / SaveDislikeDto"]
SVC --> REPO["Reaction Repository"]
SVC --> MSVC["Match Service"]
MSVC --> MREPO["Match Repository"]
SVC --> BLK["Blocked User Service"]
SVC --> PREF["Dating Preference Service"]
REPO --> MODEL["Reaction Model"]
SVC --> ENUMS["Reaction Enums"]
```

**Diagram sources**

- [controller.ts:1-59](../../../src/modules/reaction/controller.ts#L1-L59)
- [service.ts:1-286](../../../src/modules/reaction/service.ts#L1-L286)
- [repo.ts:1-155](../../../src/modules/reaction/repo.ts#L1-L155)
- [service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)
- [repo.ts:1-130](../../../src/modules/match/repo.ts#L1-L130)
- [model.ts:1-41](../../../src/modules/reaction/model.ts#L1-L41)
- [enums.ts:1-16](../../../src/modules/reaction/enums.ts#L1-L16)
- [dto.ts:1-26](../../../src/modules/reaction/dto.ts#L1-L26)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [service.ts:1-31](../../../src/modules/dating-preference/service.ts#L1-L31)

**Section sources**

- [controller.ts:1-59](../../../src/modules/reaction/controller.ts#L1-L59)
- [service.ts:1-286](../../../src/modules/reaction/service.ts#L1-L286)
- [repo.ts:1-155](../../../src/modules/reaction/repo.ts#L1-L155)
- [service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)
- [repo.ts:1-130](../../../src/modules/match/repo.ts#L1-L130)
- [model.ts:1-41](../../../src/modules/reaction/model.ts#L1-L41)
- [enums.ts:1-16](../../../src/modules/reaction/enums.ts#L1-L16)
- [dto.ts:1-26](../../../src/modules/reaction/dto.ts#L1-L26)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [service.ts:1-31](../../../src/modules/dating-preference/service.ts#L1-L31)

## Performance Considerations

- Advisory Locks: Mutual detection acquires a transaction-level advisory lock on the pair to avoid race conditions.
- Upsert Pattern: Uses insert-or-update with conflict target on giver-receiver pair to prevent duplicates efficiently.
- Transactions: All reaction and match operations occur within a single transaction to maintain consistency.
- Notifications: Emitted asynchronously to avoid blocking the main request path.
- Database Queries: Match retrieval uses a single optimized SQL query joining reactions, users, profiles, interests, and photos.

**Section sources**

- [repo.ts:14-29](../../../src/modules/reaction/repo.ts#L14-L29)
- [repo.ts:145-151](../../../src/modules/reaction/repo.ts#L145-L151)
- [service.ts:265-282](../../../src/modules/reaction/service.ts#L265-L282)
- [repo.ts:66-126](../../../src/modules/match/repo.ts#L66-L126)

## Troubleshooting Guide

Common Errors and Causes:

- Already Liked: Attempting to like a profile twice.
- Already Disliked: Attempting to dislike a profile twice.
- Removed by You: Trying to react after removing the other user.
- Removed by Them: Trying to react after being removed by the other user.

Resolution Steps:

- Validate request payload against DTOs.
- Ensure variant is set to "unlike" when removing a previous like.
- Check removal status before attempting reactions.
- Confirm notification settings if expecting real-time notifications.

**Section sources**

- [service.ts:105-122](../../../src/modules/reaction/service.ts#L105-L122)
- [service.ts:124-132](../../../src/modules/reaction/service.ts#L124-L132)
- [service.ts:134-148](../../../src/modules/reaction/service.ts#L134-L148)
- [message.ts:22-49](../../../src/modules/reaction/message.ts#L22-L49)

## Conclusion

The Reaction and Matching API provides a robust, transactional foundation for dating platform interactions. It supports like/dislike operations with variant control, automatic mutual match detection, and asynchronous notifications. Integration with blocking and preference systems ensures respectful and filtered discovery. The documented endpoints, schemas, and workflows enable consistent client integrations across platforms.

## Appendices

### Endpoint Reference

- POST /reaction/like
  - Authentication: Required (Bearer JWT)
  - Request Body: SaveLikeDto
  - Responses:
    - 200: JSON with reaction metadata and optional match object
  - Notes: Supports variant "unlike" to remove a previous like

- POST /reaction/dislike
  - Authentication: Required (Bearer JWT)
  - Request Body: SaveDislikeDto
  - Responses:
    - 200: JSON with reaction metadata

**Section sources**

- [openapi.yaml:374-412](../../../openapi.yaml#L374-L412)
- [route.ts:8-9](../../../src/modules/reaction/route.ts#L8-L9)
- [dto.ts:4-25](../../../src/modules/reaction/dto.ts#L4-L25)

### Data Models

```mermaid
erDiagram
REACTION {
uuid id PK
uuid reaction_giver_id FK
uuid reaction_receiver_id FK
float match_score
enum reaction_type
enum status
timestamp created_at
}
USER {
uuid id PK
}
MATCH {
uuid id PK
uuid user1_id FK
uuid user2_id FK
timestamp matched_at
}
USER ||--o{ REACTION : "gives"
USER ||--o{ REACTION : "receives"
USER ||--o{ MATCH : "member1"
USER ||--o{ MATCH : "member2"
```

**Diagram sources**

- [model.ts:14-41](../../../src/modules/reaction/model.ts#L14-L41)
- [service.ts:5-13](../../../src/modules/match/service.ts#L5-L13)

### Practical Examples

- Like Flow
  - Client sends POST /reaction/like with reactionReceiverId, matchScore, variant="like".
  - If reverse like exists, reactions become accepted and a match is created.
  - Client receives reaction id, timestamps, and match object if applicable.

- Unlike Flow
  - Client sends POST /reaction/like with variant="unlike".
  - Previous like is deleted; no match is created.

- Dislike Flow
  - Client sends POST /reaction/dislike with reactionReceiverId, matchScore.
  - If reverse like exists, it is rejected; dislike is saved as rejected.

**Section sources**

- [controller.ts:7-31](../../../src/modules/reaction/controller.ts#L7-L31)
- [controller.ts:33-55](../../../src/modules/reaction/controller.ts#L33-L55)
- [service.ts:30-74](../../../src/modules/reaction/service.ts#L30-L74)
- [service.ts:76-99](../../../src/modules/reaction/service.ts#L76-L99)
