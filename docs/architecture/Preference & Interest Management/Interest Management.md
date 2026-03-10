# Interest Management

<cite>
**Referenced Files in This Document**
- [model.ts](file://src/modules/interest/model.ts)
- [service.ts](file://src/modules/interest/service.ts)
- [repo.ts](file://src/modules/interest/repo.ts)
- [model.ts](file://src/modules/user/model.ts)
- [repo.ts](file://src/modules/user/repo.ts)
- [repo.ts](file://src/modules/match/repo.ts)
- [model.ts](file://src/modules/reaction/model.ts)
- [service.ts](file://src/modules/reaction/service.ts)
- [enums.ts](file://src/modules/reaction/enums.ts)
- [dto.ts](file://src/modules/reaction/dto.ts)
- [model.ts](file://src/modules/match/model.ts)
- [model.ts](file://src/modules/dating-preference/model.ts)
- [enums.ts](file://src/modules/dating-preference/enums.ts)
- [1768908760771-AddIndexesToUserRelations.ts](file://migrations/1768908760771-AddIndexesToUserRelations.ts)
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
This document describes the interest management system in the codebase. It covers the Interest entity model, user interest associations, and the service/repository patterns used to manage interests. It also explains how interests are aggregated and surfaced in user-centric queries, and how interest-based matching contributes to compatibility calculations via match scores stored in reactions. The document outlines taxonomy structure, category hierarchies, and common workflows for interest management.

## Project Structure
The interest management feature is organized around three primary modules:
- Interest entity and mapping to users
- Interest service and repository for persistence
- User repository queries that aggregate interests for user listings and match views
- Reaction and Match repositories/models that surface match scores alongside interests

```mermaid
graph TB
subgraph "Interest Domain"
IModel["Interest Model<br/>interests table"]
IUserModel["User Model<br/>users ↔ interests join"]
IService["Interest Service"]
IRepo["Interest Repository"]
end
subgraph "User Domain"
URepo["User Repository<br/>interest aggregation"]
end
subgraph "Match & Reaction Domain"
RModel["Reaction Model<br/>match_score column"]
MRepo["Match Repository<br/>interest aggregation"]
RService["Reaction Service"]
end
IModel <- --> IUserModel
IService --> IRepo
URepo --> IModel
MRepo --> IModel
RService --> RModel
MRepo --> RModel
```

**Diagram sources**
- [model.ts](file://src/modules/interest/model.ts#L4-L14)
- [model.ts](file://src/modules/user/model.ts#L70-L76)
- [service.ts](file://src/modules/interest/service.ts#L4-L14)
- [repo.ts](file://src/modules/interest/repo.ts#L3-L48)
- [repo.ts](file://src/modules/user/repo.ts#L682-L691)
- [repo.ts](file://src/modules/match/repo.ts#L83-L92)
- [model.ts](file://src/modules/reaction/model.ts#L29-L30)
- [service.ts](file://src/modules/reaction/service.ts#L29-L56)

**Section sources**
- [model.ts](file://src/modules/interest/model.ts#L1-L15)
- [model.ts](file://src/modules/user/model.ts#L1-L86)
- [service.ts](file://src/modules/interest/service.ts#L1-L17)
- [repo.ts](file://src/modules/interest/repo.ts#L1-L52)
- [repo.ts](file://src/modules/user/repo.ts#L678-L792)
- [repo.ts](file://src/modules/match/repo.ts#L66-L126)
- [model.ts](file://src/modules/reaction/model.ts#L1-L41)
- [service.ts](file://src/modules/reaction/service.ts#L1-L279)

## Core Components
- Interest entity: A persisted entity representing a single interest with a unique name and a many-to-many relationship to users.
- User entity: Declares a many-to-many relationship with interests and uses a join table for user-interests linkage.
- Interest service: Provides a method to save a set of interests for a user via a transactional manager.
- Interest repository: Implements a three-step persistence pipeline to upsert interests, prune stale associations, and insert current associations.
- User repository: Aggregates user interests into JSON during user listings and match discovery.
- Match repository: Aggregates matched user interests into JSON alongside match score and profile metadata.
- Reaction model: Stores match_score, which is used in compatibility calculations and surfaced in match results.

Key implementation references:
- Interest entity and user association: [model.ts](file://src/modules/interest/model.ts#L4-L14), [model.ts](file://src/modules/user/model.ts#L70-L76)
- Interest save operation: [service.ts](file://src/modules/interest/service.ts#L4-L14), [repo.ts](file://src/modules/interest/repo.ts#L3-L48)
- Interest aggregation in user queries: [repo.ts](file://src/modules/user/repo.ts#L682-L691)
- Interest aggregation in match queries: [repo.ts](file://src/modules/match/repo.ts#L83-L92)
- Reaction match score: [model.ts](file://src/modules/reaction/model.ts#L29-L30)

**Section sources**
- [model.ts](file://src/modules/interest/model.ts#L1-L15)
- [model.ts](file://src/modules/user/model.ts#L70-L76)
- [service.ts](file://src/modules/interest/service.ts#L1-L17)
- [repo.ts](file://src/modules/interest/repo.ts#L1-L52)
- [repo.ts](file://src/modules/user/repo.ts#L682-L691)
- [repo.ts](file://src/modules/match/repo.ts#L83-L92)
- [model.ts](file://src/modules/reaction/model.ts#L29-L30)

## Architecture Overview
The interest management architecture follows a layered pattern:
- Entities define the domain model and relationships.
- Services orchestrate operations using a provided EntityManager for transactional safety.
- Repositories encapsulate data access and SQL-level operations for efficient bulk inserts and updates.
- Queries in user and match repositories aggregate interests into structured JSON for consumption by higher layers.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Service as "InterestService"
participant Repo as "InterestRepository"
participant DB as "PostgreSQL"
Client->>Service : "saveInterests(userId, interestNames)"
Service->>Repo : "save({userId, interests}, EntityManager)"
Repo->>DB : "Upsert interests (ON CONFLICT DO NOTHING)"
Repo->>DB : "Delete stale user_interests rows"
Repo->>DB : "Insert current user_interests (ON CONFLICT DO NOTHING)"
DB-->>Repo : "Rows affected"
Repo-->>Service : "void"
Service-->>Client : "Success"
```

**Diagram sources**
- [service.ts](file://src/modules/interest/service.ts#L4-L14)
- [repo.ts](file://src/modules/interest/repo.ts#L3-L48)

**Section sources**
- [service.ts](file://src/modules/interest/service.ts#L1-L17)
- [repo.ts](file://src/modules/interest/repo.ts#L1-L52)

## Detailed Component Analysis

### Interest Entity Model
The Interest entity defines a unique interest name and maintains a many-to-many relationship with users. The relationship is mapped via a join table managed by the User entity.

```mermaid
classDiagram
class Interest {
+string id
+string name
+User[] users
}
class User {
+string id
+string fullName
+string email
+Interest[] interests
}
Interest "1" <-- "many" User : "many-to-many"
```

- Uniqueness constraint on interest names prevents duplicates.
- Cascade delete ensures referential integrity when interests are removed.
- The join table is named and configured in the User entity.

**Diagram sources**
- [model.ts](file://src/modules/interest/model.ts#L4-L14)
- [model.ts](file://src/modules/user/model.ts#L70-L76)

**Section sources**
- [model.ts](file://src/modules/interest/model.ts#L1-L15)
- [model.ts](file://src/modules/user/model.ts#L70-L76)

### Interest Categories and Taxonomy
- Interests are represented as unique textual names.
- There is no explicit category hierarchy or taxonomy in the current implementation. Interests are flat and identified solely by their name.
- No category-specific enums or parent-child relationships are defined for interests.

Implications:
- Interest matching relies on exact name equality.
- To introduce categories or hierarchies, a separate category entity and mapping would be required.

**Section sources**
- [model.ts](file://src/modules/interest/model.ts#L9-L10)

### User Interest Associations
Users maintain a many-to-many relationship with interests via a join table. The association is bidirectional and cascades on deletion.

- Association definition and join table configuration: [model.ts](file://src/modules/user/model.ts#L70-L76)
- Aggregation of interests in user queries: [repo.ts](file://src/modules/user/repo.ts#L682-L691)
- Aggregation of interests in match queries: [repo.ts](file://src/modules/match/repo.ts#L83-L92)

**Section sources**
- [model.ts](file://src/modules/user/model.ts#L70-L76)
- [repo.ts](file://src/modules/user/repo.ts#L682-L691)
- [repo.ts](file://src/modules/match/repo.ts#L83-L92)

### Service Implementation for Managing User Interests
The InterestService delegates persistence to the InterestRepository, passing an EntityManager to ensure atomicity across multiple statements.

- Service method signature and delegation: [service.ts](file://src/modules/interest/service.ts#L4-L14)
- Repository save pipeline:
  - Upsert interests with conflict resolution
  - Delete stale user-interest associations
  - Insert current associations with conflict resolution
  - See [repo.ts](file://src/modules/interest/repo.ts#L3-L48)

```mermaid
flowchart TD
Start(["save(userId, interestNames)"]) --> CheckEmpty{"interestNames empty?"}
CheckEmpty --> |Yes| Exit["Return early"]
CheckEmpty --> |No| Upsert["Upsert interests (ON CONFLICT DO NOTHING)"]
Upsert --> DeleteStale["Delete stale user_interests rows"]
DeleteStale --> InsertCurrent["Insert current user_interests (ON CONFLICT DO NOTHING)"]
InsertCurrent --> Done(["Commit"])
```

**Diagram sources**
- [repo.ts](file://src/modules/interest/repo.ts#L3-L48)

**Section sources**
- [service.ts](file://src/modules/interest/service.ts#L1-L17)
- [repo.ts](file://src/modules/interest/repo.ts#L1-L52)

### Repository Patterns for Interest Data Access
The InterestRepository encapsulates:
- Bulk insertion/upsert of interest names
- Deletion of associations not present in the provided set
- Insertion of current associations with conflict handling

These operations are executed within a transactional context supplied by the service layer.

- Upsert and association maintenance: [repo.ts](file://src/modules/interest/repo.ts#L15-L44)

User and match repositories aggregate interests using SQL JSON aggregation functions:
- User listing interests aggregation: [repo.ts](file://src/modules/user/repo.ts#L682-L691)
- Match listing interests aggregation: [repo.ts](file://src/modules/match/repo.ts#L83-L92)

**Section sources**
- [repo.ts](file://src/modules/interest/repo.ts#L1-L52)
- [repo.ts](file://src/modules/user/repo.ts#L682-L691)
- [repo.ts](file://src/modules/match/repo.ts#L83-L92)

### Interest Aggregation and Relationship Management
Aggregation is performed using SQL constructs:
- JSON aggregation of interest objects per user
- Filtering to avoid null entries
- Joined relations to interests via the user_interests join table

This enables downstream consumers to receive structured interest data alongside user profiles and match results.

- User interests aggregation: [repo.ts](file://src/modules/user/repo.ts#L682-L691)
- Match interests aggregation: [repo.ts](file://src/modules/match/repo.ts#L83-L92)

**Section sources**
- [repo.ts](file://src/modules/user/repo.ts#L682-L691)
- [repo.ts](file://src/modules/match/repo.ts#L83-L92)

### Interest-Based Matching and Compatibility Scoring
While the interest taxonomy is flat, the system supports interest-aware matching via:
- Interest aggregation in user and match queries
- Match score stored in the Reaction model
- Match score surfaced in match results

```mermaid
sequenceDiagram
participant Client as "Client"
participant ReactionSvc as "ReactionService"
participant ReactionRepo as "ReactionRepository"
participant MatchRepo as "MatchRepository"
participant DB as "PostgreSQL"
Client->>ReactionSvc : "like(giver, SaveLikeDto { matchScore })"
ReactionSvc->>ReactionRepo : "saveOrUpdateReaction(..., matchScore)"
alt Mutual like
ReactionSvc->>MatchRepo : "createMatch(...)"
end
MatchRepo-->>Client : "Match with matchScore and interests"
```

- Match score storage: [model.ts](file://src/modules/reaction/model.ts#L29-L30)
- Match retrieval with interests and match score: [repo.ts](file://src/modules/match/repo.ts#L66-L126)
- Reaction flow orchestration: [service.ts](file://src/modules/reaction/service.ts#L29-L56)

Note: The current implementation does not compute matchScore based on shared interests. The matchScore value is provided via DTO and stored as-is.

**Diagram sources**
- [service.ts](file://src/modules/reaction/service.ts#L29-L56)
- [model.ts](file://src/modules/reaction/model.ts#L29-L30)
- [repo.ts](file://src/modules/match/repo.ts#L66-L126)

**Section sources**
- [model.ts](file://src/modules/reaction/model.ts#L1-L41)
- [service.ts](file://src/modules/reaction/service.ts#L1-L279)
- [repo.ts](file://src/modules/match/repo.ts#L66-L126)

### Examples of Interest-Based Matching and Scoring Mechanisms
The codebase does not include built-in algorithms that derive matchScore from shared interests. However, the following conceptual approaches illustrate how such mechanisms could be integrated:

- Shared interest count: Count of intersecting interests between users and normalize by combined interest counts.
- Weighted interest categories: If categories were introduced, weight matches by category importance.
- Preference alignment: Incorporate dating preferences (e.g., interested_in, looking_for) to refine compatibility.

These examples are conceptual and not implemented in the current codebase.

[No sources needed since this section doesn't analyze specific source files]

## Dependency Analysis
The interest management system exhibits clear separation of concerns:
- Interest entity depends on User entity via a many-to-many relationship.
- Interest service depends on Interest repository.
- User repository depends on interest-related join tables for aggregation.
- Match repository depends on interest-related join tables for aggregation.
- Reaction model stores matchScore, which is surfaced in match queries.

```mermaid
graph LR
Interest["Interest Model"] --> User["User Model"]
InterestService["InterestService"] --> InterestRepo["InterestRepository"]
UserRepo["UserRepository"] --> Interest["Interest Model"]
MatchRepo["MatchRepository"] --> Interest["Interest Model"]
ReactionModel["Reaction Model"] --> MatchRepo["MatchRepository"]
```

**Diagram sources**
- [model.ts](file://src/modules/interest/model.ts#L4-L14)
- [model.ts](file://src/modules/user/model.ts#L70-L76)
- [service.ts](file://src/modules/interest/service.ts#L4-L14)
- [repo.ts](file://src/modules/interest/repo.ts#L3-L48)
- [repo.ts](file://src/modules/user/repo.ts#L682-L691)
- [repo.ts](file://src/modules/match/repo.ts#L83-L92)
- [model.ts](file://src/modules/reaction/model.ts#L29-L30)

**Section sources**
- [model.ts](file://src/modules/interest/model.ts#L1-L15)
- [model.ts](file://src/modules/user/model.ts#L70-L76)
- [service.ts](file://src/modules/interest/service.ts#L1-L17)
- [repo.ts](file://src/modules/interest/repo.ts#L1-L52)
- [repo.ts](file://src/modules/user/repo.ts#L682-L691)
- [repo.ts](file://src/modules/match/repo.ts#L83-L92)
- [model.ts](file://src/modules/reaction/model.ts#L1-L41)

## Performance Considerations
- Current migration script for indexes includes commented-out statements for user_interests. Enabling these indexes would improve performance for:
  - user_id lookups
  - interest_id lookups
  - uniqueness checks on user-interest pairs
- The InterestRepository performs bulk operations with parameterized arrays to minimize round trips and leverage PostgreSQL’s bulk capabilities.
- Aggregation queries in user and match repositories use JOINs and JSON aggregation; appropriate indexing on join keys is recommended.

Recommendations:
- Uncomment and apply the indexes for user_interests in a future migration.
- Monitor query plans for aggregation queries and consider adding composite indexes if needed.

**Section sources**
- [1768908760771-AddIndexesToUserRelations.ts](file://migrations/1768908760771-AddIndexesToUserRelations.ts#L1-L45)
- [repo.ts](file://src/modules/interest/repo.ts#L15-L44)
- [repo.ts](file://src/modules/user/repo.ts#L682-L691)
- [repo.ts](file://src/modules/match/repo.ts#L83-L92)

## Troubleshooting Guide
Common issues and resolutions:
- Duplicate interest names: The upsert step handles conflicts gracefully; ensure names are normalized before saving.
- Stale associations: The deletion step removes associations not present in the submitted set; verify the input array is accurate.
- Transaction failures: The repository throws a descriptive error on failure; wrap calls in transaction managers and log errors appropriately.
- Missing indexes: Without proper indexes, bulk operations and joins may degrade; enable the suggested indexes.

Operational references:
- Error handling in repository: [repo.ts](file://src/modules/interest/repo.ts#L45-L47)
- Transaction management in reaction service: [service.ts](file://src/modules/reaction/service.ts#L260-L275)

**Section sources**
- [repo.ts](file://src/modules/interest/repo.ts#L45-L47)
- [service.ts](file://src/modules/reaction/service.ts#L260-L275)

## Conclusion
The interest management system provides a clean, transactional mechanism for associating users with interests and aggregating those interests in user and match contexts. While the current implementation treats interests as flat names, the underlying architecture supports straightforward extension to introduce categories and hierarchical taxonomies. Compatibility scoring is currently decoupled from shared interests and driven by external matchScore values, but the existing data model and aggregation pathways enable future enhancements to incorporate interest-based scoring.

## Appendices

### Interest Taxonomy and Category Hierarchies
- Flat taxonomy: Interests are identified by unique names; no category hierarchy exists.
- Potential extension: Introduce a category entity and a many-to-one or many-to-many mapping to interests to enable hierarchical categorization.

[No sources needed since this section doesn't analyze specific source files]

### Common Interest Management Workflows
- Set user interests:
  - Submit an array of interest names.
  - Service invokes repository to upsert names, prune stale associations, and insert current associations.
- View user profile with interests:
  - Query aggregates interests into JSON for display.
- View matches with interests and scores:
  - Query aggregates interests and surfaces matchScore alongside profile data.

**Section sources**
- [service.ts](file://src/modules/interest/service.ts#L4-L14)
- [repo.ts](file://src/modules/interest/repo.ts#L3-L48)
- [repo.ts](file://src/modules/user/repo.ts#L682-L691)
- [repo.ts](file://src/modules/match/repo.ts#L83-L92)
- [model.ts](file://src/modules/reaction/model.ts#L29-L30)