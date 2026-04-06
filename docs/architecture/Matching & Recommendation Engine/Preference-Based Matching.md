# Preference-Based Matching

<cite>
**Referenced Files in This Document**
- [Preference-Based Matching.md](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md)
- [Dating Preferences.md](../../../docs/architecture/Preference & Interest Management/Dating Preferences.md)
- [Lifestyle Preferences.md](../../../docs/architecture/Preference & Interest Management/Lifestyle Preferences.md)
- [reaction.service.ts](../../../src/modules/reaction/service.ts)
- [match.service.ts](../../../src/modules/match/service.ts)
- [match.repo.ts](../../../src/modules/match/repo.ts)
- [dating-preference.service.ts](../../../src/modules/dating-preference/service.ts)
- [dating-preference.model.ts](../../../src/modules/dating-preference/model.ts)
- [lifestyle-preference.service.ts](../../../src/modules/lifestyle-preference/service.ts)
- [lifestyle-preference.model.ts](../../../src/modules/lifestyle-preference/model.ts)
- [interest.service.ts](../../../src/modules/interest/service.ts)
- [user-profile.service.ts](../../../src/modules/user-profile/service.ts)
- [user.model.ts](../../../src/modules/user/model.ts)
- [user.repo.ts](../../../src/modules/user/repo.ts)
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

This document explains the preference-based matching system used to discover compatible users. It covers how dating preferences, lifestyle preferences, and user interests are combined to compute compatibility scores, how the preference matching service orchestrates the process, and how the similar users cache optimizes performance. It also documents match discovery, preference update workflows, real-time matching updates, and performance considerations for large datasets.

## Project Structure

The matching pipeline spans several modules:

- Preference capture: dating preferences and lifestyle preferences are persisted per user.
- Profile and interests: personal profile details and interests are maintained.
- Reaction engine: processes likes/dislikes and computes match scores.
- Match persistence: stores confirmed matches.
- Caching: caches similar users with filter-aware invalidation.

```mermaid
graph TB
subgraph "Preferences"
DP["DatingPreference<br/>min/max age, orientation, intent"]
LP["LifestylePreference<br/>smoking, politics, diet, workout"]
end
subgraph "Profile & Interests"
UP["UserProfile<br/>bio, DOB, occupation, demographics"]
INT["Interests<br/>user-interests join"]
end
subgraph "Matching Core"
RS["ReactionService<br/>like/dislike, match score"]
MS["MatchService<br/>persist match"]
MR["MatchRepository<br/>find my matches"]
end
subgraph "Caching"
SU["SimilarUsersCache<br/>filter-aware cache"]
CU["CacheUtil<br/>Redis helpers"]
end
DP --> RS
LP --> RS
UP --> RS
INT --> RS
RS --> MS
MS --> MR
RS --> SU
SU --> CU
```

**Diagram sources**

- [Preference-Based Matching.md:42-80](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L42-L80)
- [reaction.service.ts:1-286](../../../src/modules/reaction/service.ts#L1-L286)
- [match.service.ts:1-42](../../../src/modules/match/service.ts#L1-L42)
- [match.repo.ts:1-130](../../../src/modules/match/repo.ts#L1-L130)
- [similar-users.cache.ts:1-45](../../../src/cache/similar-users.cache.ts#L1-L45)
- [cache.util.ts:1-347](../../../src/utils/cache.util.ts#L1-L347)

**Section sources**

- [Preference-Based Matching.md:34-93](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L34-L93)

## Core Components

- DatingPreferenceService and Model: persist and retrieve user’s age range, gender orientation, and relationship intent.
- LifestylePreferenceService and Model: persist and retrieve lifestyle choices (smoking, political views, diet, workout routine).
- UserProfileService and User model: maintain demographic and personal details; interests are many-to-many via join table.
- ReactionService: central engine for like/dislike actions, match score assignment, and mutual match creation.
- MatchService and MatchRepository: persist matches and query mutual matches with enriched data.
- SimilarUsersCache and CacheUtil: cache “similar users” lists keyed by user and filters, with automatic invalidation when filters change.

**Section sources**

- [Preference-Based Matching.md:94-114](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L94-L114)
- [Dating Preferences.md:105-139](../../../docs/architecture/Preference & Interest Management/Dating Preferences.md#L105-L139)
- [Lifestyle Preferences.md:101-127](../../../docs/architecture/Preference & Interest Management/Lifestyle Preferences.md#L101-L127)

## Architecture Overview

The system integrates preference data with reaction outcomes to produce matches. At runtime:

- Users submit preferences (dating and lifestyle) and interests.
- When a user likes another, the reaction service computes a match score and persists the reaction.
- If the other user reciprocates, a mutual like triggers a match record and a notification.
- The similar users cache stores computed candidate lists keyed by user and filters; it is invalidated when filters change.

```mermaid
sequenceDiagram
participant Client as "Client"
participant App as "Express App"
participant RS as "ReactionService"
participant MS as "MatchService"
participant DB as "Database"
Client->>App : "POST /reaction/like"
App->>RS : "like(giver, payload)"
RS->>DB : "saveOrUpdateReaction(..., matchScore)"
alt Reverse like exists
RS->>DB : "updateReactionStatusToAccepted(...)"
RS->>MS : "createMatch({user1,user2})"
MS->>DB : "insert into matches"
RS-->>Client : "{reaction, match}"
else No reverse like
RS-->>Client : "{reaction}"
end
```

**Diagram sources**

- [Preference-Based Matching.md:122-141](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L122-L141)
- [reaction.service.ts:30-74](../../../src/modules/reaction/service.ts#L30-L74)
- [match.service.ts:5-13](../../../src/modules/match/service.ts#L5-L13)

## Detailed Component Analysis

### Preference Capture Modules

- DatingPreferenceService
  - Retrieves and saves dating preferences (min/max age, interested-in, looking-for).
  - Returns normalized fields for downstream consumers.
- LifestylePreferenceService
  - Retrieves and saves lifestyle preferences (smoking, political views, diet, workout routine).
- Models
  - Enforce constraints (e.g., age bounds and min≤max).
  - Link preferences to User via foreign keys.

```mermaid
classDiagram
class User {
+string id
+string fullName
+string email
+boolean isOnboarded
+boolean isVerified
+boolean isSuspended
}
class DatingPreference {
+string id
+number minAge
+number maxAge
+InterestedInEnum interestedIn
+LookingForEnum lookingFor
}
class LifestylePreference {
+string id
+SmokingEnum smoking
+PoliticalEnum politicalViews
+DietEnum diet
+WorkoutEnum workoutRoutine
}
DatingPreference --> User : "belongsTo"
LifestylePreference --> User : "belongsTo"
```

**Diagram sources**

- [user.model.ts:20-85](../../../src/modules/user/model.ts#L20-L85)
- [dating-preference.model.ts:17-37](../../../src/modules/dating-preference/model.ts#L17-L37)
- [lifestyle-preference.model.ts:5-26](../../../src/modules/lifestyle-preference/model.ts#L5-L26)

**Section sources**

- [Dating Preferences.md:148-196](../../../docs/architecture/Preference & Interest Management/Dating Preferences.md#L148-L196)
- [Lifestyle Preferences.md:159-198](../../../docs/architecture/Preference & Interest Management/Lifestyle Preferences.md#L159-L198)

### Profile and Interests

- UserProfileService
  - Persists profile details and coordinates language updates in a transaction.
- User model
  - Defines many-to-many relationships to Interests and Languages via join tables.
- InterestService
  - Saves user interests in bulk via a repository method.

```mermaid
classDiagram
class User {
+string id
+string fullName
+string email
+UserProfile profile
+Interest[] interests
+Language[] languages
}
class Interest {
+string id
+string name
+User[] users
}
User "1" --> "*" Interest : "has"
```

**Diagram sources**

- [user.model.ts:70-84](../../../src/modules/user/model.ts#L70-L84)
- [interest.service.ts:5-13](../../../src/modules/interest/service.ts#L5-L13)

**Section sources**

- [Preference-Based Matching.md:197-231](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L197-L231)

### Reaction Engine and Scoring

- ReactionService
  - Validates removal status and existing reactions.
  - Creates like/dislike records with a match score.
  - On mutual like, updates reverse like status and creates a match.
  - Emits notifications on successful matches.
- MatchService and MatchRepository
  - Persist matches and retrieve mutual matches with enriched attributes (including match score and user details).

```mermaid
flowchart TD
Start(["Like action"]) --> Validate["Validate users not removed"]
Validate --> Exists{"Direct like exists?"}
Exists --> |Yes| Error["Throw already liked error"]
Exists --> |No| CreateLike["Create like with matchScore"]
CreateLike --> Reverse{"Reverse like exists?"}
Reverse --> |Yes| Mutual["Update reverse like accepted<br/>Create match<br/>Notify"]
Reverse --> |No| Done["Return like response"]
Mutual --> Done
```

**Diagram sources**

- [Preference-Based Matching.md:241-252](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L241-L252)
- [reaction.service.ts:128-219](../../../src/modules/reaction/service.ts#L128-L219)
- [match.service.ts:5-13](../../../src/modules/match/service.ts#L5-L13)

**Section sources**

- [Preference-Based Matching.md:232-262](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L232-L262)
- [reaction.service.ts:29-86](../../../src/modules/reaction/service.ts#L29-L86)
- [reaction.service.ts:171-219](../../../src/modules/reaction/service.ts#L171-L219)
- [match.service.ts:25-38](../../../src/modules/match/service.ts#L25-L38)
- [match.repo.ts:66-126](../../../src/modules/match/repo.ts#L66-L126)

### Similar Users Cache

- SimilarUsersCache
  - Provides filter-aware caching for “similar users.”
  - Uses CacheUtil.getOrFetchWithFilters to cache results keyed by user and filters.
  - Supports targeted invalidation per user and global prefix-based invalidation.
- CacheUtil
  - Implements Redis-backed caching with TTL support.
  - Compares filter objects to decide whether to reuse cached results or recompute.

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

- [Preference-Based Matching.md:272-282](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L272-L282)
- [similar-users.cache.ts:18-25](../../../src/cache/similar-users.cache.ts#L18-L25)
- [cache.util.ts:63-103](../../../src/utils/cache.util.ts#L63-L103)

**Section sources**

- [Preference-Based Matching.md:263-290](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L263-L290)
- [similar-users.cache.ts:1-45](../../../src/cache/similar-users.cache.ts#L1-L45)
- [cache.util.ts:63-103](../../../src/utils/cache.util.ts#L63-L103)

### Preference-Based Matching Logic and Integration

- Preference exposure in user retrieval
  - User repository joins dating_preferences and lifestyle_preferences on user_id to expose preference fields for discovery and matching.
- Matching pipeline
  - The overall matching service creates matches and retrieves mutual matches with scores.
  - While the matching algorithm considers multiple factors (interests, prompts, photos), dating preferences are integrated at the discovery stage via the user repository’s query that filters by interestedIn and age ranges.
- Discovery filtering
  - The user repository supports filters for interestedIn and minAge/maxAge, enabling preference-driven discovery.

```mermaid
graph TB
subgraph "Discovery"
UR["User Repository<br/>findActiveUsersById"]
DP["Dating Preferences<br/>dp.min_age, dp.max_age, dp.interested_in"]
LP["Lifestyle Preferences<br/>lp.smoking, lp.political_views, lp.diet, lp.workout_routine"]
end
subgraph "Matching"
MS["Match Service"]
MR["Match Repository"]
end
UR --> DP
UR --> LP
UR --> MS
MS --> MR
```

**Diagram sources**

- [Dating Preferences.md:352-371](../../../docs/architecture/Preference & Interest Management/Dating Preferences.md#L352-L371)
- [Lifestyle Preferences.md:317-336](../../../docs/architecture/Preference & Interest Management/Lifestyle Preferences.md#L317-L336)
- [user.repo.ts:524-659](../../../src/modules/user/repo.ts#L524-L659)
- [match.service.ts:4-38](../../../src/modules/match/service.ts#L4-L38)
- [match.repo.ts:66-126](../../../src/modules/match/repo.ts#L66-L126)

**Section sources**

- [Dating Preferences.md:343-376](../../../docs/architecture/Preference & Interest Management/Dating Preferences.md#L343-L376)
- [Lifestyle Preferences.md:317-336](../../../docs/architecture/Preference & Interest Management/Lifestyle Preferences.md#L317-L336)
- [user.repo.ts:524-659](../../../src/modules/user/repo.ts#L524-L659)

## Dependency Analysis

- Route registration mounts preference and reaction endpoints under shared auth middleware.
- ReactionService depends on MatchService for match persistence and emits notifications.
- MatchRepository performs a complex SQL query to return mutual matches with enriched data.
- SimilarUsersCache depends on CacheUtil for storage and invalidation primitives.

```mermaid
graph LR
APP["app.ts routes"] --> DP["DatingPreferenceService"]
APP --> LP["LifestylePreferenceService"]
APP --> RS["ReactionService"]
RS --> MS["MatchService"]
MS --> MR["MatchRepository"]
RS --> SU["SimilarUsersCache"]
SU --> CU["CacheUtil"]
```

**Diagram sources**

- [Preference-Based Matching.md:297-315](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L297-L315)
- [reaction.service.ts:9-12](../../../src/modules/reaction/service.ts#L9-L12)
- [match.service.ts:1-4](../../../src/modules/match/service.ts#L1-L4)
- [match.repo.ts:1-6](../../../src/modules/match/repo.ts#L1-L6)
- [similar-users.cache.ts:1-4](../../../src/cache/similar-users.cache.ts#L1-L4)
- [cache.util.ts:1-5](../../../src/utils/cache.util.ts#L1-L5)

**Section sources**

- [Preference-Based Matching.md:291-323](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L291-L323)
- [reaction.service.ts:9-12](../../../src/modules/reaction/service.ts#L9-L12)
- [match.service.ts:1-4](../../../src/modules/match/service.ts#L1-L4)
- [match.repo.ts:1-6](../../../src/modules/match/repo.ts#L1-L6)
- [similar-users.cache.ts:1-4](../../../src/cache/similar-users.cache.ts#L1-L4)
- [cache.util.ts:1-5](../../../src/utils/cache.util.ts#L1-L5)

## Performance Considerations

- Caching
  - SimilarUsersCache uses filter-aware caching to avoid recomputation when filters remain unchanged.
  - TTL prevents stale data while reducing repeated heavy computations.
- Database queries
  - MatchRepository uses a single optimized SQL query to fetch mutual matches with aggregated interests and photos.
  - Prefer filtering and indexing on frequently queried columns (e.g., user ids, matched_at).
- Transactions
  - ReactionService wraps match creation in a transaction to ensure atomicity and consistency.
- Scalability
  - For large datasets, consider partitioning or sharding user data and reactions.
  - Offload expensive similarity computations to background jobs and cache results.

## Troubleshooting Guide

- Cache errors
  - CacheUtil wraps operations and falls back to fetching fresh data on failure.
  - Use invalidate and clearByPrefix helpers to reset cache during maintenance or hotfixes.
- Filter mismatch
  - If similar users results appear outdated after changing filters, ensure getOrFetchWithFilters is invoked with the updated filter set so the cache is invalidated and refreshed.
- Match retrieval anomalies
  - Verify that mutual likes exist and statuses are ACCEPTED before expecting matches.
  - Confirm that MatchRepository query conditions align with expected user ids and reaction types.

**Section sources**

- [Preference-Based Matching.md:339-354](../../../docs/architecture/Matching & Recommendation Engine/Preference-Based Matching.md#L339-L354)
- [cache.util.ts:37-53](../../../src/utils/cache.util.ts#L37-L53)
- [cache.util.ts:195-211](../../../src/utils/cache.util.ts#L195-L211)
- [similar-users.cache.ts:31-43](../../../src/cache/similar-users.cache.ts#L31-L43)
- [match.repo.ts:66-126](../../../src/modules/match/repo.ts#L66-L126)

## Conclusion

The preference-based matching system integrates dating and lifestyle preferences with user interests and reactions to compute match scores and form mutual matches. The SimilarUsersCache accelerates discovery by storing filter-aware results, while ReactionService and MatchService ensure reliable, transactional persistence of matches. Together, these components provide a scalable foundation for real-time matching at scale.

## Appendices

### Practical Examples and Compatibility Scoring

- Preference matching calculations
  - Use user repository filters for interestedIn and minAge/maxAge to narrow candidates.
  - Join lifestyle preferences to include smoking, politicalViews, diet, and workoutRoutine in discovery.
- Compatibility scoring algorithms
  - Weighted scoring: assign weights per category (e.g., diet weight w_diet, politicalViews weight w_pol) and compute a weighted sum across matched categories.
  - Binary match indicators: treat each preference dimension as a pass/fail with category-specific weights.
- Preference conflict resolution
  - Prefer-not-to-say values can be treated as neutral or excluded depending on policy.
  - Disallowed combinations (e.g., mutually exclusive politicalViews) can reduce score to zero or negative.
- Preference-based recommendation strategies
  - Rank candidates by composite score and apply soft filters around top-k results.
  - Periodically recompute scores when preferences change and invalidate caches accordingly.
- Matching optimization techniques
  - Precompute category scores or cache frequent comparisons to reduce runtime cost.
  - Partition user data and reactions for horizontal scaling.

[No sources needed since this section provides general guidance]
