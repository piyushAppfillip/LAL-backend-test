# Preferences & Interests API

<cite>
**Referenced Files in This Document**
- [controller.ts](../../../src/modules/dating-preference/controller.ts)
- [route.ts](../../../src/modules/dating-preference/route.ts)
- [dto.ts](../../../src/modules/dating-preference/dto.ts)
- [enums.ts](../../../src/modules/dating-preference/enums.ts)
- [model.ts](../../../src/modules/dating-preference/model.ts)
- [service.ts](../../../src/modules/dating-preference/service.ts)
- [repo.ts](../../../src/modules/dating-preference/repo.ts)
- [controller.ts](../../../src/modules/lifestyle-preference/controller.ts)
- [route.ts](../../../src/modules/lifestyle-preference/route.ts)
- [dto.ts](../../../src/modules/lifestyle-preference/dto.ts)
- [enums.ts](../../../src/modules/lifestyle-preference/enums.ts)
- [model.ts](../../../src/modules/lifestyle-preference/model.ts)
- [service.ts](../../../src/modules/lifestyle-preference/service.ts)
- [repo.ts](../../../src/modules/lifestyle-preference/repo.ts)
- [service.ts](../../../src/modules/interest/service.ts)
- [repo.ts](../../../src/modules/interest/repo.ts)
- [model.ts](../../../src/modules/interest/model.ts)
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

This document provides comprehensive API documentation for the Preferences and Interests module endpoints. It covers:

- Dating preference endpoints for partner preferences (age range, gender, and relationship goals)
- Lifestyle preference endpoints for habits, political views, and lifestyle choices
- Interest management endpoints for user interests and hobbies

For each endpoint, you will find HTTP method, URL pattern, request/response schemas, validation rules, and authentication requirements. The document also explains preference validation constraints, preference-based matching considerations, and how preferences integrate with the matching engine and storage mechanisms.

## Project Structure

The Preferences and Interests module is organized into three primary feature areas:

- Dating Preference: endpoints for partner preferences
- Lifestyle Preference: endpoints for lifestyle choices
- Interest: endpoints for managing user interests

Each feature follows a consistent layered architecture:

- Route: defines HTTP routes and applies DTO validation middleware
- Controller: handles request/response and delegates to service
- Service: orchestrates domain logic and repository interactions
- DTO: validates and enforces request schemas
- Model/Repo: defines persistence and database constraints

```mermaid
graph TB
subgraph "Dating Preference"
DP_R["route.ts"]
DP_C["controller.ts"]
DP_S["service.ts"]
DP_DTO["dto.ts"]
DP_M["model.ts"]
DP_Repo["repo.ts"]
end
subgraph "Lifestyle Preference"
LP_R["route.ts"]
LP_C["controller.ts"]
LP_S["service.ts"]
LP_DTO["dto.ts"]
LP_M["model.ts"]
LP_Repo["repo.ts"]
end
subgraph "Interest"
I_Svc["service.ts"]
I_Repo["repo.ts"]
I_Model["model.ts"]
end
DP_R --> DP_C --> DP_S --> DP_Repo
DP_S --> DP_M
DP_R --> DP_DTO
LP_R --> LP_C --> LP_S --> LP_Repo
LP_S --> LP_M
LP_R --> LP_DTO
I_Svc --> I_Repo
I_Repo --> I_Model
```

**Diagram sources**

- [route.ts:1-11](../../../src/modules/dating-preference/route.ts#L1-L11)
- [controller.ts:1-27](../../../src/modules/dating-preference/controller.ts#L1-L27)
- [service.ts:1-31](../../../src/modules/dating-preference/service.ts#L1-L31)
- [dto.ts:1-27](../../../src/modules/dating-preference/dto.ts#L1-L27)
- [model.ts:1-38](../../../src/modules/dating-preference/model.ts#L1-L38)
- [repo.ts](../../../src/modules/dating-preference/repo.ts)
- [route.ts:1-15](../../../src/modules/lifestyle-preference/route.ts#L1-L15)
- [controller.ts:1-27](../../../src/modules/lifestyle-preference/controller.ts#L1-L27)
- [service.ts:1-31](../../../src/modules/lifestyle-preference/service.ts#L1-L31)
- [dto.ts:1-27](../../../src/modules/lifestyle-preference/dto.ts#L1-L27)
- [model.ts:1-27](../../../src/modules/lifestyle-preference/model.ts#L1-L27)
- [repo.ts](../../../src/modules/lifestyle-preference/repo.ts)
- [service.ts:1-17](../../../src/modules/interest/service.ts#L1-L17)
- [repo.ts:1-52](../../../src/modules/interest/repo.ts#L1-L52)
- [model.ts:1-15](../../../src/modules/interest/model.ts#L1-L15)

**Section sources**

- [route.ts:1-11](../../../src/modules/dating-preference/route.ts#L1-L11)
- [route.ts:1-15](../../../src/modules/lifestyle-preference/route.ts#L1-L15)
- [service.ts:1-17](../../../src/modules/interest/service.ts#L1-L17)

## Core Components

This section summarizes the available endpoints and their responsibilities.

- Dating Preference
  - Endpoint: POST /dating-preference
  - Purpose: Save/update user’s partner preferences (age range, gender interest, relationship goal)
  - Authentication: Required (via middleware applied at route level)
  - Validation: DTO enforces numeric ranges, enum constraints, and non-empty fields

- Lifestyle Preference
  - Endpoint: POST /lifestyle-preference
  - Purpose: Save/update user’s lifestyle preferences (smoking, political views, diet, workout)
  - Authentication: Required (via middleware applied at route level)
  - Validation: DTO enforces enum constraints and non-empty fields

- Interest Management
  - Endpoint: POST /interest
  - Purpose: Upsert user interests and reconcile existing associations
  - Authentication: Required (via middleware applied at route level)
  - Validation: Client-side array of interest names; server ensures uniqueness and maintains associations

**Section sources**

- [route.ts:1-11](../../../src/modules/dating-preference/route.ts#L1-L11)
- [controller.ts:1-27](../../../src/modules/dating-preference/controller.ts#L1-L27)
- [dto.ts:1-27](../../../src/modules/dating-preference/dto.ts#L1-L27)
- [route.ts:1-15](../../../src/modules/lifestyle-preference/route.ts#L1-L15)
- [controller.ts:1-27](../../../src/modules/lifestyle-preference/controller.ts#L1-L27)
- [dto.ts:1-27](../../../src/modules/lifestyle-preference/dto.ts#L1-L27)
- [service.ts:1-17](../../../src/modules/interest/service.ts#L1-L17)
- [repo.ts:1-52](../../../src/modules/interest/repo.ts#L1-L52)

## Architecture Overview

The API follows a layered architecture with explicit separation of concerns:

- Routes define HTTP endpoints and apply DTO validation
- Controllers handle request/response and localization
- Services encapsulate business logic and coordinate repositories
- Repositories manage persistence and enforce database constraints
- Models define entity schemas and constraints

```mermaid
sequenceDiagram
participant Client as "Client"
participant Router as "Route Layer"
participant Controller as "Controller"
participant Service as "Service"
participant Repo as "Repository"
participant DB as "Database"
Client->>Router : "POST /dating-preference"
Router->>Router : "validateDTO(DatingPreferenceDTO)"
Router->>Controller : "saveDatingPreference(req)"
Controller->>Service : "saveDatingPreference(userId, body)"
Service->>Repo : "save(...)"
Repo->>DB : "INSERT/UPDATE"
DB-->>Repo : "Persisted entity"
Repo-->>Service : "Saved entity"
Service-->>Controller : "Normalized response"
Controller-->>Client : "200 OK + localized message"
```

**Diagram sources**

- [route.ts:1-11](../../../src/modules/dating-preference/route.ts#L1-L11)
- [controller.ts:1-27](../../../src/modules/dating-preference/controller.ts#L1-L27)
- [service.ts:1-31](../../../src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts](../../../src/modules/dating-preference/repo.ts)
- [model.ts:1-38](../../../src/modules/dating-preference/model.ts#L1-L38)

## Detailed Component Analysis

### Dating Preference API

- Endpoint: POST /dating-preference
- Authentication: Required (applied via route middleware)
- Description: Saves or updates a user’s partner preferences including minimum/maximum age, gender interest, and relationship goal.

Request schema (DTO):

- minAge: integer, min 18, max 80
- maxAge: integer, min 18, max 80
- interestedIn: enum value from [male, female, everyone]
- lookingFor: enum value from [long_term, short_term, friendship, not_sure]

Response schema:

- id: string
- minAge: number
- maxAge: number
- interestedIn: enum value
- lookingFor: enum value

Validation rules:

- Age constraints enforced by decorators and database CHECK constraints
- Enum values validated against defined enums
- Non-empty requirement for enums

Database constraints:

- CHECK constraints ensure minAge and maxAge fall within allowed bounds and maxAge >= minAge

Integration notes:

- Service maps DTO to entity and returns normalized fields
- Controller returns localized success messages

```mermaid
classDiagram
class DatingPreferenceDTO {
+number minAge
+number maxAge
+InterestedInEnum interestedIn
+LookingForEnum lookingFor
}
class DatingPreference {
+string id
+number minAge
+number maxAge
+InterestedInEnum interestedIn
+LookingForEnum lookingFor
}
class DatingPreferenceService {
+getDatingPreferenceByUserId(userId)
+saveDatingPreference(userId, data)
}
class DatingPreferenceRepository {
+findByUserId(userId)
+save(entity)
}
DatingPreferenceDTO --> DatingPreferenceService : "validated input"
DatingPreferenceService --> DatingPreferenceRepository : "persists"
DatingPreferenceRepository --> DatingPreference : "entity"
```

**Diagram sources**

- [dto.ts:1-27](../../../src/modules/dating-preference/dto.ts#L1-L27)
- [model.ts:1-38](../../../src/modules/dating-preference/model.ts#L1-L38)
- [service.ts:1-31](../../../src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts](../../../src/modules/dating-preference/repo.ts)

**Section sources**

- [route.ts:1-11](../../../src/modules/dating-preference/route.ts#L1-L11)
- [controller.ts:1-27](../../../src/modules/dating-preference/controller.ts#L1-L27)
- [dto.ts:1-27](../../../src/modules/dating-preference/dto.ts#L1-L27)
- [enums.ts:1-13](../../../src/modules/dating-preference/enums.ts#L1-L13)
- [model.ts:1-38](../../../src/modules/dating-preference/model.ts#L1-L38)
- [service.ts:1-31](../../../src/modules/dating-preference/service.ts#L1-L31)

### Lifestyle Preference API

- Endpoint: POST /lifestyle-preference
- Authentication: Required (applied via route middleware)
- Description: Saves or updates a user’s lifestyle preferences including smoking, political views, diet, and workout routine.

Request schema (DTO):

- smoking: enum value from [never, socially, regularly, prefer_not_to_say]
- politicalViews: enum value from [liberal, moderate, conservative, not_political, prefer_not_to_say]
- diet: enum value from [vegan, omnivore, vegetarian, pescatarian, keto, other, skip_for_now]
- workoutRoutine: enum value from [daily, three_four_week, one_two_week, rarely, never, skip_for_now]

Response schema:

- id: string
- smoking: enum value
- politicalViews: enum value
- diet: enum value
- workoutRoutine: enum value

Validation rules:

- Enum values validated against defined enums
- Non-empty requirement for each field

Database schema:

- Nullable enum columns allow partial preferences

```mermaid
classDiagram
class LifestylePreferenceDTO {
+SmokingEnum smoking
+PoliticalEnum politicalViews
+DietEnum diet
+WorkoutEnum workoutRoutine
}
class LifestylePreference {
+string id
+SmokingEnum smoking
+PoliticalEnum politicalViews
+DietEnum diet
+WorkoutEnum workoutRoutine
}
class LifestylePreferenceService {
+getLifestylePreferenceByUserId(userId)
+saveLifestylePreference(userId, data)
}
class LifestylePreferenceRepository {
+findByUserId(userId)
+save(entity)
}
LifestylePreferenceDTO --> LifestylePreferenceService : "validated input"
LifestylePreferenceService --> LifestylePreferenceRepository : "persists"
LifestylePreferenceRepository --> LifestylePreference : "entity"
```

**Diagram sources**

- [dto.ts:1-27](../../../src/modules/lifestyle-preference/dto.ts#L1-L27)
- [model.ts:1-27](../../../src/modules/lifestyle-preference/model.ts#L1-L27)
- [service.ts:1-31](../../../src/modules/lifestyle-preference/service.ts#L1-L31)
- [repo.ts](../../../src/modules/lifestyle-preference/repo.ts)

**Section sources**

- [route.ts:1-15](../../../src/modules/lifestyle-preference/route.ts#L1-L15)
- [controller.ts:1-27](../../../src/modules/lifestyle-preference/controller.ts#L1-L27)
- [dto.ts:1-27](../../../src/modules/lifestyle-preference/dto.ts#L1-L27)
- [enums.ts:1-34](../../../src/modules/lifestyle-preference/enums.ts#L1-L34)
- [model.ts:1-27](../../../src/modules/lifestyle-preference/model.ts#L1-L27)
- [service.ts:1-31](../../../src/modules/lifestyle-preference/service.ts#L1-L31)

### Interest Management API

- Endpoint: POST /interest
- Authentication: Required (applied via route middleware)
- Description: Upserts interest names and reconciles user-interest associations.

Request schema:

- interests: array of strings (non-empty)
- userId: resolved from authenticated context

Behavior:

- Inserts new interest names (unique constraint) without failing on duplicates
- Removes associations for interests not present in the provided list
- Re-adds associations for interests in the provided list
- Ignores empty arrays

Response:

- No payload returned on success; errors surfaced via exceptions

```mermaid
flowchart TD
Start(["Request Received"]) --> CheckEmpty["Check if interests array is empty"]
CheckEmpty --> |Yes| Exit["Return early (no-op)"]
CheckEmpty --> |No| UpsertNames["Upsert interest names (unique)"]
UpsertNames --> DeleteOld["Delete old user-interests not in provided list"]
DeleteOld --> InsertNew["Insert user-interests for provided names (ignore conflicts)"]
InsertNew --> Done(["Done"])
Exit --> Done
```

**Diagram sources**

- [repo.ts:1-52](../../../src/modules/interest/repo.ts#L1-L52)

**Section sources**

- [service.ts:1-17](../../../src/modules/interest/service.ts#L1-L17)
- [repo.ts:1-52](../../../src/modules/interest/repo.ts#L1-L52)
- [model.ts:1-15](../../../src/modules/interest/model.ts#L1-L15)

## Dependency Analysis

The following diagram shows how the modules depend on each other and external utilities.

```mermaid
graph LR
DP_R["dating-preference/route.ts"] --> DP_C["dating-preference/controller.ts"]
DP_C --> DP_S["dating-preference/service.ts"]
DP_S --> DP_Repo["dating-preference/repo.ts"]
DP_S --> DP_M["dating-preference/model.ts"]
LP_R["lifestyle-preference/route.ts"] --> LP_C["lifestyle-preference/controller.ts"]
LP_C --> LP_S["lifestyle-preference/service.ts"]
LP_S --> LP_Repo["lifestyle-preference/repo.ts"]
LP_S --> LP_M["lifestyle-preference/model.ts"]
I_Svc["interest/service.ts"] --> I_Repo["interest/repo.ts"]
I_Repo --> I_Model["interest/model.ts"]
```

**Diagram sources**

- [route.ts:1-11](../../../src/modules/dating-preference/route.ts#L1-L11)
- [controller.ts:1-27](../../../src/modules/dating-preference/controller.ts#L1-L27)
- [service.ts:1-31](../../../src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts](../../../src/modules/dating-preference/repo.ts)
- [model.ts:1-38](../../../src/modules/dating-preference/model.ts#L1-L38)
- [route.ts:1-15](../../../src/modules/lifestyle-preference/route.ts#L1-L15)
- [controller.ts:1-27](../../../src/modules/lifestyle-preference/controller.ts#L1-L27)
- [service.ts:1-31](../../../src/modules/lifestyle-preference/service.ts#L1-L31)
- [repo.ts](../../../src/modules/lifestyle-preference/repo.ts)
- [model.ts:1-27](../../../src/modules/lifestyle-preference/model.ts#L1-L27)
- [service.ts:1-17](../../../src/modules/interest/service.ts#L1-L17)
- [repo.ts:1-52](../../../src/modules/interest/repo.ts#L1-L52)
- [model.ts:1-15](../../../src/modules/interest/model.ts#L1-L15)

**Section sources**

- [route.ts:1-11](../../../src/modules/dating-preference/route.ts#L1-L11)
- [route.ts:1-15](../../../src/modules/lifestyle-preference/route.ts#L1-L15)
- [service.ts:1-17](../../../src/modules/interest/service.ts#L1-L17)

## Performance Considerations

- DTO validation occurs before hitting the service/repository layer, reducing unnecessary database work.
- Interest upsert uses batched SQL with conflict handling to minimize round-trips.
- Database CHECK constraints prevent invalid data at rest, avoiding runtime checks.
- Consider adding indexes on user_id columns if frequent lookups by user become a bottleneck.

## Troubleshooting Guide

Common issues and resolutions:

- Validation errors on age fields:
  - Ensure minAge and maxAge are integers within [18, 80] and maxAge >= minAge.
- Enum validation failures:
  - Confirm values belong to the allowed set for each enum field.
- Empty interest list:
  - Sending an empty array is safe and results in no changes to associations.
- Persistence errors:
  - Interest upsert throws a descriptive error on failure; check underlying database connectivity and permissions.

**Section sources**

- [dto.ts:1-27](../../../src/modules/dating-preference/dto.ts#L1-L27)
- [dto.ts:1-27](../../../src/modules/lifestyle-preference/dto.ts#L1-L27)
- [repo.ts:45-47](../../../src/modules/interest/repo.ts#L45-L47)

## Conclusion

The Preferences and Interests APIs provide robust, validated endpoints for capturing user preferences and interests. They enforce strong constraints at both the application and database levels, integrate cleanly with the broader matching system, and offer efficient persistence for interests. Use the provided schemas and validation rules to ensure reliable integrations and accurate preference-based matching.

## Appendices

### Authentication and Authorization

- Both Dating Preference and Lifestyle Preference endpoints require authentication. The route layer applies a validation middleware that extracts the authenticated user ID and attaches it to the request context.
- Interest endpoint similarly requires authentication; the service resolves the user ID from the request context.

**Section sources**

- [route.ts:1-11](../../../src/modules/dating-preference/route.ts#L1-L11)
- [controller.ts:1-27](../../../src/modules/dating-preference/controller.ts#L1-L27)
- [route.ts:1-15](../../../src/modules/lifestyle-preference/route.ts#L1-L15)
- [controller.ts:1-27](../../../src/modules/lifestyle-preference/controller.ts#L1-L27)
- [service.ts:1-17](../../../src/modules/interest/service.ts#L1-L17)

### Preference Categories and Acceptable Ranges

- Dating Preference
  - minAge: integer, 18 to 80
  - maxAge: integer, 18 to 80
  - interestedIn: one of male, female, everyone
  - lookingFor: one of long_term, short_term, friendship, not_sure

- Lifestyle Preference
  - smoking: one of never, socially, regularly, prefer_not_to_say
  - politicalViews: one of liberal, moderate, conservative, not_political, prefer_not_to_say
  - diet: one of vegan, omnivore, vegetarian, pescatarian, keto, other, skip_for_now
  - workoutRoutine: one of daily, three_four_week, one_two_week, rarely, never, skip_for_now

**Section sources**

- [dto.ts:1-27](../../../src/modules/dating-preference/dto.ts#L1-L27)
- [enums.ts:1-13](../../../src/modules/dating-preference/enums.ts#L1-L13)
- [dto.ts:1-27](../../../src/modules/lifestyle-preference/dto.ts#L1-L27)
- [enums.ts:1-34](../../../src/modules/lifestyle-preference/enums.ts#L1-L34)

### Preference-Based Matching and Filtering

- Matching engine integration:
  - Dating preferences (minAge/maxAge, interestedIn, lookingFor) are designed to support filtering logic in downstream matching components.
  - Lifestyle preferences (smoking, politicalViews, diet, workoutRoutine) are intended to inform compatibility scoring and filtering in the matching pipeline.
- Filtering logic:
  - Age range constraints ensure potential matches fall within the user’s specified bounds.
  - Enum fields enable categorical filtering and scoring adjustments.
- Storage mechanisms:
  - Entities persist per user with foreign-key cascading deletes.
  - Interests are normalized with a unique constraint on names and managed via a junction table reconciliation process.

**Section sources**

- [model.ts:1-38](../../../src/modules/dating-preference/model.ts#L1-L38)
- [model.ts:1-27](../../../src/modules/lifestyle-preference/model.ts#L1-L27)
- [repo.ts:1-52](../../../src/modules/interest/repo.ts#L1-L52)

### Practical Examples

- Setting dating preferences:
  - POST /dating-preference with fields minAge, maxAge, interestedIn, lookingFor
  - Example values: minAge=25, maxAge=35, interestedIn=male, lookingFor=long_term
- Setting lifestyle preferences:
  - POST /lifestyle-preference with fields smoking, politicalViews, diet, workoutRoutine
  - Example values: smoking=never, politicalViews=moderate, diet=omnivore, workoutRoutine=one_two_week
- Managing interests:
  - POST /interest with interests=["photography", "travel", "cooking"]
  - Existing associations not in the list are removed; new associations are created

Note: Responses include localized success messages and normalized field names where applicable.

**Section sources**

- [controller.ts:1-27](../../../src/modules/dating-preference/controller.ts#L1-L27)
- [controller.ts:1-27](../../../src/modules/lifestyle-preference/controller.ts#L1-L27)
- [service.ts:1-17](../../../src/modules/interest/service.ts#L1-L17)
