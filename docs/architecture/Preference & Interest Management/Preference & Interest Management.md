# Preference & Interest Management

<cite>
**Referenced Files in This Document**
- [model.ts](file://src/modules/dating-preference/model.ts)
- [dto.ts](file://src/modules/dating-preference/dto.ts)
- [enums.ts](file://src/modules/dating-preference/enums.ts)
- [service.ts](file://src/modules/dating-preference/service.ts)
- [repo.ts](file://src/modules/dating-preference/repo.ts)
- [controller.ts](file://src/modules/dating-preference/controller.ts)
- [route.ts](file://src/modules/dating-preference/route.ts)
- [model.ts](file://src/modules/lifestyle-preference/model.ts)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts)
- [enums.ts](file://src/modules/lifestyle-preference/enums.ts)
- [service.ts](file://src/modules/lifestyle-preference/service.ts)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts)
- [model.ts](file://src/modules/interest/model.ts)
- [repo.ts](file://src/modules/interest/repo.ts)
- [service.ts](file://src/modules/interest/service.ts)
- [model.ts](file://src/modules/user/model.ts)
- [repo.ts](file://src/modules/user/repo.ts)
- [service.ts](file://src/modules/match/service.ts)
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
This document describes the preference and interest management subsystem of the Look-A-Like Match platform. It covers:
- Dating preferences: age range, gender attraction, and relationship intent
- Lifestyle preferences: smoking, political views, diet, and workout routine
- Interest management: user interest taxonomy and persistence
- Data models, repositories, services, and controllers
- How preferences influence matching, filtering, and recommendation flows
- API specifications for preference management endpoints
- Preference validation rules and common workflows

## Project Structure
The preference and interest system is organized into focused modules under src/modules:
- Dating preference module: models, DTOs, enums, service, repository, controller, and route
- Lifestyle preference module: models, DTOs, enums, service, repository
- Interest module: models, repository, and service
- User module: entity and repository queries that join preferences and interests during user retrieval
- Match module: service for match creation and lookup

```mermaid
graph TB
subgraph "Dating Preference Module"
DP_Model["DatingPreference Model"]
DP_DTO["DatingPreference DTO"]
DP_Enums["InterestedInEnum / LookingForEnum"]
DP_Service["DatingPreferenceService"]
DP_Repo["DatingPreferenceRepository"]
DP_Controller["DatingPreferenceController"]
DP_Route["Route '/preferences/dating'"]
end
subgraph "Lifestyle Preference Module"
LP_Model["LifestylePreference Model"]
LP_DTO["LifestylePreference DTO"]
LP_Enums["SmokingEnum / PoliticalEnum / DietEnum / WorkoutEnum"]
LP_Service["LifestylePreferenceService"]
LP_Repo["LifestylePreferenceRepository"]
end
subgraph "Interest Module"
I_Model["Interest Model"]
I_Repo["InterestRepository"]
I_Service["InterestService"]
end
subgraph "User Module"
U_Model["User Model"]
U_Repo["UserRepository"]
end
subgraph "Match Module"
M_Service["MatchService"]
end
DP_Route --> DP_Controller --> DP_Service --> DP_Repo --> DP_Model
DP_DTO --> DP_Service
DP_Enums --> DP_DTO
LP_Service --> LP_Repo --> LP_Model
LP_DTO --> LP_Service
LP_Enums --> LP_DTO
I_Service --> I_Repo --> I_Model
U_Model --> I_Model
U_Repo --> U_Model
M_Service --> U_Model
```

**Diagram sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [dto.ts](file://src/modules/dating-preference/dto.ts#L1-L27)
- [enums.ts](file://src/modules/dating-preference/enums.ts#L1-L13)
- [service.ts](file://src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L1-L47)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L1-L27)
- [route.ts](file://src/modules/dating-preference/route.ts#L1-L11)
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L1-L27)
- [enums.ts](file://src/modules/lifestyle-preference/enums.ts#L1-L34)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L1-L47)
- [model.ts](file://src/modules/interest/model.ts#L1-L15)
- [repo.ts](file://src/modules/interest/repo.ts#L1-L52)
- [service.ts](file://src/modules/interest/service.ts#L1-L17)
- [model.ts](file://src/modules/user/model.ts#L1-L86)
- [repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [service.ts](file://src/modules/match/service.ts#L1-L42)

**Section sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [dto.ts](file://src/modules/dating-preference/dto.ts#L1-L27)
- [enums.ts](file://src/modules/dating-preference/enums.ts#L1-L13)
- [service.ts](file://src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L1-L47)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L1-L27)
- [route.ts](file://src/modules/dating-preference/route.ts#L1-L11)
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L1-L27)
- [enums.ts](file://src/modules/lifestyle-preference/enums.ts#L1-L34)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L1-L47)
- [model.ts](file://src/modules/interest/model.ts#L1-L15)
- [repo.ts](file://src/modules/interest/repo.ts#L1-L52)
- [service.ts](file://src/modules/interest/service.ts#L1-L17)
- [model.ts](file://src/modules/user/model.ts#L1-L86)
- [repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [service.ts](file://src/modules/match/service.ts#L1-L42)

## Core Components
- DatingPreference: Stores user’s minimum/maximum age preferences, gender attraction, and relationship intent. Enforced via database checks and enum-backed columns.
- LifestylePreference: Stores smoking, political views, diet, and workout routine preferences per user.
- Interest: Stores unique interest names and links them to users via a many-to-many relationship.
- User: Aggregates profile, interests, languages, lifestyle preferences, dating preferences, prompts, and photos. Joined in user queries for matching and recommendation contexts.
- MatchService: Manages match creation and lookup, enabling preference-aware recommendation flows.

Key responsibilities:
- Validation: DTOs enforce required enums and numeric bounds.
- Persistence: Repositories encapsulate insert-or-update semantics and conflict resolution.
- Retrieval: User repository joins preferences and interests for user-centric views.
- Matching: MatchService supports match lifecycle; combined with user filters, it enables preference-driven discovery.

**Section sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L13-L37)
- [dto.ts](file://src/modules/dating-preference/dto.ts#L4-L26)
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L5-L26)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L4-L26)
- [model.ts](file://src/modules/interest/model.ts#L4-L14)
- [model.ts](file://src/modules/user/model.ts#L70-L84)
- [service.ts](file://src/modules/match/service.ts#L4-L38)

## Architecture Overview
The preference and interest system follows a layered architecture:
- Controllers handle HTTP requests and delegate to services.
- Services orchestrate domain logic and coordinate repositories.
- Repositories abstract persistence and encapsulate SQL/ORM operations.
- Models define entities and relationships.
- User repository queries join preferences and interests to support matching and recommendation.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route"
participant Controller as "DatingPreferenceController"
participant Service as "DatingPreferenceService"
participant Repo as "DatingPreferenceRepository"
participant DB as "Database"
Client->>Route : POST /preferences/dating
Route->>Controller : validateDTO(DatingPreferenceDTO)
Controller->>Service : saveDatingPreference(userId, body)
Service->>Repo : save({user_id, minAge, maxAge, interestedIn, lookingFor})
Repo->>DB : INSERT ... ON UPDATE (unique by user_id)
DB-->>Repo : RETURNING *
Repo-->>Service : saved preference row
Service-->>Controller : mapped response
Controller-->>Client : 200 OK with preference
```

**Diagram sources**
- [route.ts](file://src/modules/dating-preference/route.ts#L8-L8)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L7-L23)
- [service.ts](file://src/modules/dating-preference/service.ts#L11-L27)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L20-L43)

## Detailed Component Analysis

### Dating Preference Module
- Data model: Defines minAge, maxAge, interestedIn, and lookingFor with database checks ensuring sensible ranges and enums.
- DTO: Validates integers, min/max bounds, and enum membership.
- Service: Persists preferences with upsert semantics keyed by user_id.
- Repository: Uses insert-or-update to maintain one preference record per user.
- Controller: Extracts current user ID from request and returns localized success message.

```mermaid
classDiagram
class DatingPreference {
+string id
+number minAge
+number maxAge
+InterestedInEnum interestedIn
+LookingForEnum lookingFor
+User user
}
class DatingPreferenceService {
+getDatingPreferenceByUserId(userId) DatingPreference?
+saveDatingPreference(userId, data) Object
}
class DatingPreferenceRepository {
+findByUserId(userId) DatingPreference?
+save(datingPreferenceData) DatingPreference
}
class DatingPreferenceController {
+saveDatingPreference(req,res) Response
}
DatingPreferenceController --> DatingPreferenceService : "calls"
DatingPreferenceService --> DatingPreferenceRepository : "persists"
DatingPreferenceRepository --> DatingPreference : "manages"
DatingPreference --> User : "belongs to"
```

**Diagram sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L18-L37)
- [service.ts](file://src/modules/dating-preference/service.ts#L6-L28)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L5-L46)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L6-L26)

**Section sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L13-L37)
- [dto.ts](file://src/modules/dating-preference/dto.ts#L4-L26)
- [service.ts](file://src/modules/dating-preference/service.ts#L6-L28)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L12-L43)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L6-L26)
- [route.ts](file://src/modules/dating-preference/route.ts#L8-L8)
- [enums.ts](file://src/modules/dating-preference/enums.ts#L1-L13)

### Lifestyle Preference Module
- Data model: Enum-backed columns for smoking, political views, diet, and workout routine.
- DTO: Validates presence and enum membership for each field.
- Service: Persists preferences with upsert semantics keyed by user_id.
- Repository: Insert-or-update mapping aligns column names and updates only provided fields.

```mermaid
classDiagram
class LifestylePreference {
+string id
+SmokingEnum smoking
+PoliticalEnum politicalViews
+DietEnum diet
+WorkoutEnum workoutRoutine
+User user
}
class LifestylePreferenceService {
+getLifestylePreferenceByUserId(userId) LifestylePreference?
+saveLifestylePreference(userId, data) Object
}
class LifestylePreferenceRepository {
+findByUserId(userId) LifestylePreference?
+save(lifestylePreferenceData) LifestylePreference
}
LifestylePreferenceService --> LifestylePreferenceRepository : "persists"
LifestylePreferenceRepository --> LifestylePreference : "manages"
LifestylePreference --> User : "belongs to"
```

**Diagram sources**
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L7-L26)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L6-L28)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L12-L43)

**Section sources**
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L5-L26)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L4-L26)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L6-L28)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L12-L43)
- [enums.ts](file://src/modules/lifestyle-preference/enums.ts#L1-L34)

### Interest Management Module
- Data model: Unique interest names with many-to-many association to users.
- Repository: Upserts interest names (on-conflict do nothing), prunes stale associations, and inserts current ones.
- Service: Accepts user ID and interest name list; delegates persistence to repository within a transactional EntityManager.

```mermaid
flowchart TD
Start(["Save Interests"]) --> CheckEmpty["interestNames empty?"]
CheckEmpty --> |Yes| Exit["Return early"]
CheckEmpty --> |No| UpsertNames["Upsert interest names<br/>ON CONFLICT (name) DO NOTHING"]
UpsertNames --> DeleteOld["Delete associations not in provided names"]
DeleteOld --> InsertNew["Insert associations for provided names<br/>ON CONFLICT DO NOTHING"]
InsertNew --> Done(["Done"])
```

**Diagram sources**
- [repo.ts](file://src/modules/interest/repo.ts#L4-L48)
- [service.ts](file://src/modules/interest/service.ts#L4-L13)
- [model.ts](file://src/modules/interest/model.ts#L4-L14)

**Section sources**
- [model.ts](file://src/modules/interest/model.ts#L4-L14)
- [repo.ts](file://src/modules/interest/repo.ts#L4-L48)
- [service.ts](file://src/modules/interest/service.ts#L4-L13)

### User Model and Preference Aggregation
- User entity defines many-to-many relationships with interests and languages.
- UserRepository queries join lifestyle preferences, dating preferences, prompts, and photos to produce enriched user profiles used in matching and recommendation contexts.

```mermaid
erDiagram
USER {
uuid id PK
string full_name
text email UK
text password_hash
string auth_type
text fcm_token
string country
string city
string state
boolean is_onboarded
boolean is_verified
boolean is_suspended
boolean is_profile_view_notification_enabled
boolean is_match_notification_enabled
timestamp created_at
}
INTEREST {
uuid id PK
string name UK
}
USER_INTERESTS {
uuid user_id FK
uuid interest_id FK
}
LIFESTYLE_PREFERENCES {
uuid id PK
uuid user_id FK
enum smoking
enum political_views
enum diet
enum workout_routine
}
DATING_PREFERENCES {
uuid id PK
uuid user_id FK
number min_age
number max_age
enum interested_in
enum looking_for
}
USER ||--o{ USER_INTERESTS : "has"
INTEREST ||--o{ USER_INTERESTS : "selected_by"
USER ||--|| LIFESTYLE_PREFERENCES : "has_one"
USER ||--|| DATING_PREFERENCES : "has_one"
```

**Diagram sources**
- [model.ts](file://src/modules/user/model.ts#L20-L84)
- [model.ts](file://src/modules/interest/model.ts#L5-L14)
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L7-L26)
- [model.ts](file://src/modules/dating-preference/model.ts#L18-L37)

**Section sources**
- [model.ts](file://src/modules/user/model.ts#L70-L84)
- [repo.ts](file://src/modules/user/repo.ts#L225-L254)
- [repo.ts](file://src/modules/user/repo.ts#L403-L407)
- [repo.ts](file://src/modules/user/repo.ts#L462-L487)

### Preference Influence on Matching and Filtering
- Gender and age filters: The user repository enforces gender filtering (including “everyone”) and age ranges derived from date of birth.
- Height constraints: Filters support metric and imperial units with min/max thresholds.
- Exclusions: Users who have removed each other are excluded from candidate lists.
- Recommendation pipeline: Preferences inform candidate selection; matches are created when mutual likes occur.

```mermaid
flowchart TD
Start(["Filter Candidates"]) --> LoadPrefs["Load requester's preferences"]
LoadPrefs --> BuildFilters["Build filters:<br/>gender (interestedIn)<br/>age range<br/>height range"]
BuildFilters --> Query["Query users with filters"]
Query --> ExcludeBlocked["Exclude users who removed each other"]
ExcludeBlocked --> Results["Return paginated candidates"]
```

**Diagram sources**
- [repo.ts](file://src/modules/user/repo.ts#L462-L487)
- [repo.ts](file://src/modules/user/repo.ts#L450-L454)

**Section sources**
- [repo.ts](file://src/modules/user/repo.ts#L462-L487)
- [repo.ts](file://src/modules/user/repo.ts#L450-L454)

## Dependency Analysis
- Controllers depend on services; services depend on repositories; repositories depend on TypeORM data source and database.
- Entities define relationships; DTOs validate inputs; enums constrain acceptable values.
- User repository joins preferences and interests to support downstream services like matching and recommendation.

```mermaid
graph LR
DP_Controller["DatingPreferenceController"] --> DP_Service["DatingPreferenceService"]
DP_Service --> DP_Repo["DatingPreferenceRepository"]
DP_Repo --> DP_Model["DatingPreference"]
LP_Service --> LP_Repo["LifestylePreferenceRepository"]
LP_Repo --> LP_Model["LifestylePreference"]
I_Service["InterestService"] --> I_Repo["InterestRepository"]
I_Repo --> I_Model["Interest"]
U_Repo["UserRepository"] --> U_Model["User"]
U_Model --> I_Model
U_Model --> LP_Model
U_Model --> DP_Model
```

**Diagram sources**
- [controller.ts](file://src/modules/dating-preference/controller.ts#L1-L27)
- [service.ts](file://src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L1-L47)
- [model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L1-L47)
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [service.ts](file://src/modules/interest/service.ts#L1-L17)
- [repo.ts](file://src/modules/interest/repo.ts#L1-L52)
- [model.ts](file://src/modules/interest/model.ts#L1-L15)
- [repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [model.ts](file://src/modules/user/model.ts#L1-L86)

**Section sources**
- [controller.ts](file://src/modules/dating-preference/controller.ts#L1-L27)
- [service.ts](file://src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L1-L47)
- [model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L1-L47)
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [service.ts](file://src/modules/interest/service.ts#L1-L17)
- [repo.ts](file://src/modules/interest/repo.ts#L1-L52)
- [model.ts](file://src/modules/interest/model.ts#L1-L15)
- [repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [model.ts](file://src/modules/user/model.ts#L1-L86)

## Performance Considerations
- Upsert strategy: Both dating and lifestyle preference repositories use insert-or-update with conflict resolution on user_id, minimizing write contention and avoiding duplicate rows.
- Interest synchronization: The interest repository performs batch upserts for names and targeted deletes/inserts for associations, reducing round-trips and maintaining consistency.
- Query joins: User repository joins multiple tables for enriched profiles; ensure appropriate indexing on foreign keys and frequently filtered columns (e.g., user_id, gender, date_of_birth).
- Pagination: Candidate queries use LIMIT/OFFSET; consider cursor-based pagination for very large datasets.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Validation errors on preference DTOs: Ensure minAge and maxAge are integers within allowed bounds and enums match supported values.
- Upsert failures: Confirm uniqueness constraints (user_id for preferences, interest name for interests) and that the EntityManager is properly injected for interest updates.
- Gender filtering anomalies: Verify that interestedIn value is set appropriately; “everyone” includes all genders except “prefer not to say” when explicitly requested.
- Age/height mismatch: Ensure date of birth and unit fields are correctly populated; height filters depend on unit and min/max thresholds.

**Section sources**
- [dto.ts](file://src/modules/dating-preference/dto.ts#L4-L26)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L4-L26)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L20-L43)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L20-L43)
- [repo.ts](file://src/modules/interest/repo.ts#L4-L48)
- [repo.ts](file://src/modules/user/repo.ts#L462-L487)

## Conclusion
The preference and interest management system provides robust, validated, and efficient mechanisms for capturing user preferences and interests. By leveraging upsert semantics, strict DTO validation, and comprehensive user queries, the platform ensures accurate matching and recommendation flows. The modular design allows for straightforward extension and maintenance.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Specifications

- Base Path
  - /preferences/dating

- Authentication
  - Required: Bearer token in Authorization header

- Content-Type
  - application/json

- Endpoints

  - POST /
    - Description: Save or update dating preferences for the authenticated user
    - Request Body: DatingPreferenceDTO
    - Responses:
      - 200 OK: Returns saved preference object with mapped column names
      - 400 Bad Request: Validation errors
      - 500 Internal Server Error: Server-side failure

- Request Body Schema (DatingPreferenceDTO)
  - minAge: integer, min 18, max 80
  - maxAge: integer, min 18, max 80, must be >= minAge
  - interestedIn: enum ["male","female","everyone"]
  - lookingFor: enum ["long_term","short_term","friendship","not_sure"]

- Notes
  - Upsert behavior: Only one record per user; existing record is updated on subsequent saves.

**Section sources**
- [route.ts](file://src/modules/dating-preference/route.ts#L8-L8)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L7-L23)
- [dto.ts](file://src/modules/dating-preference/dto.ts#L4-L26)
- [enums.ts](file://src/modules/dating-preference/enums.ts#L1-L13)
- [service.ts](file://src/modules/dating-preference/service.ts#L11-L27)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L20-L43)

### Preference-Based Matching Logic Examples
- Mutual like creates a match: When two users have liked each other, a match record is created.
- Candidate filtering: Users are filtered by requester’s dating preferences (gender attraction, age range) and optional height constraints; exclusions apply for removed users.

```mermaid
sequenceDiagram
participant A as "User A"
participant B as "User B"
participant MatchSvc as "MatchService"
participant DB as "Database"
A->>B : Like
B->>A : Like
MatchSvc->>DB : createMatch({user1Id : A.id, user2Id : B.id})
DB-->>MatchSvc : Match created
MatchSvc-->>A : Match confirmed
MatchSvc-->>B : Match confirmed
```

**Diagram sources**
- [service.ts](file://src/modules/match/service.ts#L4-L23)
- [repo.ts](file://src/modules/user/repo.ts#L450-L454)

**Section sources**
- [service.ts](file://src/modules/match/service.ts#L4-L23)
- [repo.ts](file://src/modules/user/repo.ts#L450-L454)

### Interest Taxonomy and Aggregation
- Interest taxonomy: Interest names are stored as unique strings; associations are managed via user_interests junction table.
- Aggregation: User queries aggregate interest names into JSON arrays for consumption by client applications.

**Section sources**
- [model.ts](file://src/modules/interest/model.ts#L4-L14)
- [repo.ts](file://src/modules/interest/repo.ts#L4-L48)
- [repo.ts](file://src/modules/user/repo.ts#L225-L234)