# Lifestyle Preferences

<cite>
**Referenced Files in This Document**
- [model.ts](file://src/modules/lifestyle-preference/model.ts)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts)
- [enums.ts](file://src/modules/lifestyle-preference/enums.ts)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts)
- [service.ts](file://src/modules/lifestyle-preference/service.ts)
- [controller.ts](file://src/modules/lifestyle-preference/controller.ts)
- [route.ts](file://src/modules/lifestyle-preference/route.ts)
- [message.ts](file://src/modules/lifestyle-preference/message.ts)
- [app.ts](file://src/app.ts)
- [data-source.ts](file://src/config/data-source.ts)
- [user.repo.ts](file://src/modules/user/repo.ts)
- [user.model.ts](file://src/modules/user/model.ts)
- [match.service.ts](file://src/modules/match/service.ts)
- [match.repo.ts](file://src/modules/match/repo.ts)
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
This document describes the lifestyle preferences system, which captures user habits and personal choices across four categories: smoking, political views, diet, and workout routine. It documents the entity model, DTOs, enums, repository pattern, service implementation, and HTTP API. It also explains how lifestyle preferences integrate with user queries and how they can influence compatibility scoring and recommendations.

## Project Structure
The lifestyle preferences module follows a layered architecture:
- Model: TypeORM entity representing the lifestyle preferences table.
- Enums: Enumerations for each preference category.
- DTO: Validation schema for incoming requests.
- Repository: Data access layer with upsert logic keyed by user.
- Service: Business logic for retrieval and persistence.
- Controller: HTTP endpoint handler.
- Route: Express route registration with validation middleware.
- Messages: Localized success messages.

```mermaid
graph TB
subgraph "Lifestyle Preference Module"
M["Model<br/>LifestylePreference"]
E["Enums<br/>SmokingEnum, PoliticalEnum, DietEnum, WorkoutEnum"]
D["DTO<br/>LifestylePreferenceDTO"]
R["Repository<br/>LifestylePreferenceRepository"]
S["Service<br/>LifestylePreferenceService"]
C["Controller<br/>LifestylePreferenceController"]
RT["Route<br/>Express Router"]
MSG["Messages<br/>LIFESTYLE_PREFERENCE_SUCCESS_MESSAGES"]
end
subgraph "Integration"
U["User Model<br/>User"]
UR["User Repo<br/>UserRepository"]
MS["Match Service<br/>MatchService"]
MR["Match Repo<br/>MatchRepository"]
end
RT --> C
C --> S
S --> R
R --> M
M --> U
UR --> M
MS --> MR
MSG -.-> C
```

**Diagram sources**
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L6-L26)
- [enums.ts](file://src/modules/lifestyle-preference/enums.ts#L1-L34)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L4-L26)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L5-L46)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L6-L30)
- [controller.ts](file://src/modules/lifestyle-preference/controller.ts#L6-L26)
- [route.ts](file://src/modules/lifestyle-preference/route.ts#L1-L14)
- [message.ts](file://src/modules/lifestyle-preference/message.ts#L1-L8)
- [user.model.ts](file://src/modules/user/model.ts#L19-L85)
- [user.repo.ts](file://src/modules/user/repo.ts#L300-L320)
- [match.service.ts](file://src/modules/match/service.ts#L4-L38)
- [match.repo.ts](file://src/modules/match/repo.ts#L48-L129)

**Section sources**
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [enums.ts](file://src/modules/lifestyle-preference/enums.ts#L1-L34)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L1-L27)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L1-L47)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L1-L31)
- [controller.ts](file://src/modules/lifestyle-preference/controller.ts#L1-L27)
- [route.ts](file://src/modules/lifestyle-preference/route.ts#L1-L15)
- [message.ts](file://src/modules/lifestyle-preference/message.ts#L1-L9)
- [app.ts](file://src/app.ts#L21-L21)
- [data-source.ts](file://src/config/data-source.ts#L22-L22)

## Core Components
- Entity: LifestylePreference
  - UUID primary key.
  - One-to-one relationship with User via user_id.
  - Columns for smoking, politicalViews, diet, and workoutRoutine mapped to database columns.
- Enums: SmokingEnum, PoliticalEnum, DietEnum, WorkoutEnum define allowed values per category.
- DTO: LifestylePreferenceDTO validates that each field is present and one of the enum values.
- Repository: Provides findByUserId and save with upsert semantics keyed on user_id.
- Service: Orchestrates retrieval and persistence, returning normalized response fields.
- Controller: Extracts user ID from request context and returns localized success message.
- Route: POST / with validation middleware.
- Messages: Localized success message for saving preferences.

Key behaviors:
- Upsert on user_id ensures a user has at most one lifestyle preference row.
- Response fields normalize database snake_case to camelCase for client consumption.

**Section sources**
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L6-L26)
- [enums.ts](file://src/modules/lifestyle-preference/enums.ts#L1-L34)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L4-L26)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L12-L43)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L7-L27)
- [controller.ts](file://src/modules/lifestyle-preference/controller.ts#L7-L23)
- [route.ts](file://src/modules/lifestyle-preference/route.ts#L8-L12)
- [message.ts](file://src/modules/lifestyle-preference/message.ts#L1-L8)

## Architecture Overview
The module integrates with the broader application via:
- TypeORM DataSource registers the LifestylePreference entity.
- User repository joins lifestyle_preferences to support user-centric queries.
- Match service/repository operate independently but can be extended to incorporate lifestyle compatibility.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Router as "Route"
participant Controller as "Controller"
participant Service as "Service"
participant Repo as "Repository"
participant DB as "Database"
Client->>Router : "POST /lifestyle-preference"
Router->>Controller : "validateDTO(LifestylePreferenceDTO)"
Controller->>Service : "saveLifestylePreference(userId, body)"
Service->>Repo : "save({user_id, fields})"
Repo->>DB : "INSERT ... ON CONFLICT (user_id) DO UPDATE ..."
DB-->>Repo : "RETURNING *"
Repo-->>Service : "LifestylePreference"
Service-->>Controller : "{id, smoking, politicalViews, diet, workoutRoutine}"
Controller-->>Client : "{message, ...result}"
```

**Diagram sources**
- [route.ts](file://src/modules/lifestyle-preference/route.ts#L8-L12)
- [controller.ts](file://src/modules/lifestyle-preference/controller.ts#L7-L23)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L11-L27)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L20-L43)

## Detailed Component Analysis

### Entity Model: LifestylePreference
- Relationship: OneToOne with User on user_id with CASCADE delete.
- Columns:
  - smoking: enum
  - politicalViews: enum
  - diet: enum
  - workoutRoutine: enum
- Notes: The entity does not currently enforce uniqueness constraints beyond the foreign key; upsert in repository guarantees single row per user.

```mermaid
classDiagram
class User {
+string id
+string email
+string fullName
+Role role
+Interest[] interests
+Language[] languages
}
class LifestylePreference {
+string id
+User user
+SmokingEnum smoking
+PoliticalEnum politicalViews
+DietEnum diet
+WorkoutEnum workoutRoutine
}
LifestylePreference --> User : "OneToOne (onDelete=CASCADE)"
```

**Diagram sources**
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L6-L26)
- [user.model.ts](file://src/modules/user/model.ts#L19-L85)

**Section sources**
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L6-L26)
- [user.model.ts](file://src/modules/user/model.ts#L19-L85)

### Enums: Categories and Values
- SmokingEnum: never, socially, regularly, prefer_not_to_say
- PoliticalEnum: liberal, moderate, conservative, not_political, prefer_not_to_say
- DietEnum: vegan, omnivore, vegetarian, pescatarian, keto, other, skip_for_now
- WorkoutEnum: daily, three_four_week, one_two_week, rarely, never, skip_for_now

These enums define the canonical set of values stored in the database and validated by the DTO.

**Section sources**
- [enums.ts](file://src/modules/lifestyle-preference/enums.ts#L1-L34)

### DTO: Validation Schema
- Fields:
  - smoking: required enum value
  - politicalViews: required enum value
  - diet: required enum value
  - workoutRoutine: required enum value
- Validation ensures each field is present and one of the allowed enum values.

**Section sources**
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L4-L26)

### Repository Pattern: Persistence and Upsert
- findByUserId: fetches a user’s lifestyle preference by nested user.id.
- save: inserts a new record or updates existing record on conflict with user_id.
  - Uses a column mapping to translate DTO keys to database column names.
  - Returns the inserted/updated row.

```mermaid
flowchart TD
Start(["save(data)"]) --> BuildMap["Build column mapping<br/>DTO key -> db column"]
BuildMap --> FilterKeys["Filter out 'user' key"]
FilterKeys --> MapCols["Map keys to columns"]
MapCols --> InsertOrUpdate["INSERT ... ON CONFLICT (user_id) DO UPDATE ..."]
InsertOrUpdate --> Returning["RETURNING *"]
Returning --> End(["LifestylePreference"])
```

**Diagram sources**
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L20-L43)

**Section sources**
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L12-L43)

### Service Implementation: Retrieval and Persistence
- getLifestylePreferenceByUserId: delegates to repository.
- saveLifestylePreference:
  - Builds a persisted object with user relation and preference fields.
  - Delegates to repository save.
  - Returns a normalized response with camelCase field names aligned to client expectations.

**Section sources**
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L7-L27)

### Controller and Route: API Endpoint
- Route: POST /lifestyle-preference with validation middleware.
- Controller:
  - Reads user ID from request context.
  - Calls service to save preferences.
  - Returns localized success message and preference payload.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route"
participant Ctrl as "Controller"
participant Svc as "Service"
Client->>Route : "POST /lifestyle-preference"
Route->>Ctrl : "saveLifestylePreference"
Ctrl->>Svc : "saveLifestylePreference(userId, body)"
Svc-->>Ctrl : "normalized result"
Ctrl-->>Client : "{message, ...result}"
```

**Diagram sources**
- [route.ts](file://src/modules/lifestyle-preference/route.ts#L8-L12)
- [controller.ts](file://src/modules/lifestyle-preference/controller.ts#L7-L23)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L11-L27)

**Section sources**
- [route.ts](file://src/modules/lifestyle-preference/route.ts#L1-L15)
- [controller.ts](file://src/modules/lifestyle-preference/controller.ts#L1-L27)
- [message.ts](file://src/modules/lifestyle-preference/message.ts#L1-L8)

### API Endpoints and Schemas
- Base Path: /lifestyle-preference
- Method: POST /
- Authentication: Requires authenticated user context (middleware integration via route).
- Request Body: LifestylePreferenceDTO
- Response:
  - message: localized success message
  - id: string
  - smoking: enum value
  - politicalViews: enum value
  - diet: enum value
  - workoutRoutine: enum value

Validation:
- All fields required and must match enum values.

Notes:
- There is no GET, PUT, or DELETE endpoint for lifestyle preferences in the current implementation.

**Section sources**
- [route.ts](file://src/modules/lifestyle-preference/route.ts#L8-L12)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L4-L26)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L11-L27)
- [controller.ts](file://src/modules/lifestyle-preference/controller.ts#L7-L23)
- [message.ts](file://src/modules/lifestyle-preference/message.ts#L1-L8)

### Data Transformation Logic
- Repository returns raw database rows; service normalizes field names to camelCase for client consumption.
- Column mapping ensures correct database column names are used during upsert.

**Section sources**
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L23-L32)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L20-L26)

### Integration with User Queries
- User repository joins lifestyle_preferences on user_id to enrich user-centric queries.
- This enables downstream features like recommendation filtering or similarity computations to include lifestyle attributes.

**Section sources**
- [user.repo.ts](file://src/modules/user/repo.ts#L306-L320)
- [user.repo.ts](file://src/modules/user/repo.ts#L442-L450)
- [user.repo.ts](file://src/modules/user/repo.ts#L620-L628)

### Compatibility Factors and Recommendation Algorithms
- Current implementation does not include explicit scoring or compatibility calculation logic for lifestyle preferences.
- To implement compatibility scoring:
  - Define weights per category (e.g., diet weight w_diet, politicalViews weight w_pol, etc.).
  - Normalize enum values to comparable scores or binary match indicators.
  - Compute a weighted sum or product of match strengths across categories.
  - Combine with other factors (e.g., dating preferences, interests) to produce a composite score.
- Integration points:
  - Extend user queries to compute similarity scores using joined lifestyle preferences.
  - Integrate computed scores into match listings and recommendation endpoints.

[No sources needed since this section proposes future enhancements without analyzing specific files]

## Dependency Analysis
- DataSource registration includes the LifestylePreference entity.
- User repository joins lifestyle_preferences to support user queries.
- Match service/repository operate independently; they can be extended to incorporate lifestyle compatibility.

```mermaid
graph LR
DS["DataSource"] --> LP["LifestylePreference Entity"]
LP --> U["User Entity"]
UR["User Repository"] --> LP
MS["Match Service"] --> MR["Match Repository"]
MS -. optional extension .-> LP
```

**Diagram sources**
- [data-source.ts](file://src/config/data-source.ts#L22-L22)
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L6-L26)
- [user.repo.ts](file://src/modules/user/repo.ts#L306-L320)
- [match.service.ts](file://src/modules/match/service.ts#L4-L38)
- [match.repo.ts](file://src/modules/match/repo.ts#L48-L129)

**Section sources**
- [data-source.ts](file://src/config/data-source.ts#L22-L22)
- [user.repo.ts](file://src/modules/user/repo.ts#L306-L320)
- [match.service.ts](file://src/modules/match/service.ts#L4-L38)
- [match.repo.ts](file://src/modules/match/repo.ts#L48-L129)

## Performance Considerations
- Upsert efficiency: Using INSERT ... ON CONFLICT avoids separate SELECT/UPDATE calls, reducing round-trips.
- Column mapping minimizes SQL verbosity and improves maintainability.
- Consider indexing user_id for fast lookups if query volume increases.
- When extending compatibility scoring, precompute category scores or cache frequent comparisons to reduce runtime cost.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Validation errors:
  - Ensure all fields are present and belong to the allowed enum values.
  - Confirm DTO usage in route middleware.
- Authentication context:
  - Verify that the authenticated user ID is available in the request context.
- Upsert behavior:
  - Confirm that user_id is unique per user to avoid unexpected updates.
- Response shape:
  - Service normalizes field names; confirm client expects camelCase fields.

**Section sources**
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L4-L26)
- [route.ts](file://src/modules/lifestyle-preference/route.ts#L8-L12)
- [controller.ts](file://src/modules/lifestyle-preference/controller.ts#L9-L11)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L20-L26)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L34-L40)

## Conclusion
The lifestyle preferences module provides a robust foundation for capturing and persisting user habits across four categories. Its repository upsert pattern ensures a single preference per user, while the service and controller layers offer a clean API surface. Integration with user queries enables downstream features to leverage lifestyle data. Extending compatibility scoring and recommendation algorithms to include lifestyle preferences is straightforward and can be achieved by combining lifestyle matches with other user attributes.

## Appendices

### Appendix A: Request/Response Examples
- Request (application/json):
  - smoking: one of SmokingEnum values
  - politicalViews: one of PoliticalEnum values
  - diet: one of DietEnum values
  - workoutRoutine: one of WorkoutEnum values
- Response (application/json):
  - message: localized success message
  - id: string
  - smoking: enum value
  - politicalViews: enum value
  - diet: enum value
  - workoutRoutine: enum value

**Section sources**
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L4-L26)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L20-L26)
- [message.ts](file://src/modules/lifestyle-preference/message.ts#L1-L8)