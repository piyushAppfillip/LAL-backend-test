# Dating Preferences

<cite>
**Referenced Files in This Document**
- [model.ts](file://src/modules/dating-preference/model.ts)
- [dto.ts](file://src/modules/dating-preference/dto.ts)
- [enums.ts](file://src/modules/dating-preference/enums.ts)
- [service.ts](file://src/modules/dating-preference/service.ts)
- [repo.ts](file://src/modules/dating-preference/repo.ts)
- [controller.ts](file://src/modules/dating-preference/controller.ts)
- [route.ts](file://src/modules/dating-preference/route.ts)
- [message.ts](file://src/modules/dating-preference/message.ts)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts)
- [user.repo.ts](file://src/modules/user/repo.ts)
- [user.controller.ts](file://src/modules/user/controller.ts)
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
This document describes the dating preferences system, including the entity model, validation rules, service and repository implementations, API endpoints, and how preferences integrate with the broader matching pipeline. It focuses on:
- The DatingPreference entity and its database constraints
- Age range constraints and acceptable ranges
- Gender orientation preferences and relationship type preferences
- Validation and data transformation
- API endpoints for saving and retrieving preferences
- Authentication and authorization requirements
- Preference-based matching logic and integration with the overall matching algorithm

## Project Structure
The dating preferences feature is organized into a dedicated module with clear separation of concerns:
- Model: defines the entity and database constraints
- DTO: validates and transforms incoming requests
- Enums: defines allowed values for gender orientation and relationship type
- Service: orchestrates persistence and response shaping
- Repository: encapsulates persistence logic and upsert behavior
- Controller and Route: expose the HTTP endpoint with validation and localization
- Messages: localized success messages

```mermaid
graph TB
subgraph "Dating Preference Module"
M["Model<br/>DatingPreference"]
D["DTO<br/>DatingPreferenceDTO"]
E["Enums<br/>InterestedInEnum, LookingForEnum"]
S["Service<br/>DatingPreferenceService"]
R["Repository<br/>DatingPreferenceRepository"]
C["Controller<br/>DatingPreferenceController"]
RT["Route<br/>POST /"]
MSG["Messages<br/>Success messages"]
end
subgraph "Integration"
URepo["User Repository<br/>findActiveUserById"]
MS["Match Service"]
MR["Match Repository"]
end
RT --> C
C --> S
S --> R
S --> D
R --> M
M --> E
URepo -. "joins dp on user_id" .- M
MS --> MR
```

**Diagram sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L13-L37)
- [dto.ts](file://src/modules/dating-preference/dto.ts#L4-L26)
- [enums.ts](file://src/modules/dating-preference/enums.ts#L1-L12)
- [service.ts](file://src/modules/dating-preference/service.ts#L6-L27)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L5-L43)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L6-L23)
- [route.ts](file://src/modules/dating-preference/route.ts#L8-L8)
- [user.repo.ts](file://src/modules/user/repo.ts#L308-L308)
- [match.service.ts](file://src/modules/match/service.ts#L4-L38)
- [match.repo.ts](file://src/modules/match/repo.ts#L66-L126)

**Section sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [dto.ts](file://src/modules/dating-preference/dto.ts#L1-L27)
- [enums.ts](file://src/modules/dating-preference/enums.ts#L1-L13)
- [service.ts](file://src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L1-L47)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L1-L27)
- [route.ts](file://src/modules/dating-preference/route.ts#L1-L11)
- [message.ts](file://src/modules/dating-preference/message.ts#L1-L9)
- [user.repo.ts](file://src/modules/user/repo.ts#L308-L308)
- [match.service.ts](file://src/modules/match/service.ts#L1-L42)
- [match.repo.ts](file://src/modules/match/repo.ts#L66-L126)

## Core Components
- DatingPreference entity
  - UUID primary key
  - One-to-one relationship with User via user_id
  - Columns: min_age, max_age, interested_in (enum), looking_for (enum)
  - Database CHECK constraints enforce:
    - min_age and max_age are within [18, 100]
    - max_age >= min_age
- DTO validations
  - minAge and maxAge are integers within [18, 80]
  - interestedIn and lookingFor are required enums
- Enums
  - InterestedInEnum: male, female, everyone
  - LookingForEnum: long_term, short_term, friendship, not_sure
- Service
  - Retrieves existing preference by user ID
  - Persists preference with upsert semantics and returns normalized response keys
- Repository
  - Provides findByUserId and save with OR UPDATE on user_id
  - Maps camelCase DTO keys to snake_case DB columns
- Controller and Route
  - POST / saves preferences after DTO validation and localization
- Messages
  - Localized success message for saved preferences

**Section sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L13-L37)
- [dto.ts](file://src/modules/dating-preference/dto.ts#L4-L26)
- [enums.ts](file://src/modules/dating-preference/enums.ts#L1-L12)
- [service.ts](file://src/modules/dating-preference/service.ts#L6-L27)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L12-L43)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L6-L23)
- [route.ts](file://src/modules/dating-preference/route.ts#L8-L8)
- [message.ts](file://src/modules/dating-preference/message.ts#L1-L9)

## Architecture Overview
The dating preferences feature follows a layered architecture:
- HTTP Layer: Route registers POST / with DTO validation middleware
- Controller: Extracts user ID from auth middleware and delegates to service
- Service: Transforms DTO to persistence payload and persists via repository
- Repository: Uses TypeORM with a custom insert-or-update query builder
- Persistence: Upsert on user_id ensures single preference per user
- Integration: User repository joins dating_preferences during user retrieval

```mermaid
sequenceDiagram
participant Client as "Client"
participant Router as "Route"
participant Middleware as "Global Middleware"
participant Controller as "Controller"
participant Service as "Service"
participant Repo as "Repository"
participant DB as "Database"
Client->>Router : "POST /"
Router->>Middleware : "validateDTO(DatingPreferenceDTO)"
Middleware-->>Router : "validated DTO"
Router->>Controller : "saveDatingPreference(req)"
Controller->>Service : "saveDatingPreference(userId, body)"
Service->>Repo : "save({user,minAge,maxAge,interestedIn,lookingFor})"
Repo->>DB : "INSERT ... OR UPDATE ON user_id"
DB-->>Repo : "row"
Repo-->>Service : "entity"
Service-->>Controller : "{id, minAge, maxAge, ...}"
Controller-->>Client : "200 OK with localized message"
```

**Diagram sources**
- [route.ts](file://src/modules/dating-preference/route.ts#L8-L8)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L22-L33)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L7-L23)
- [service.ts](file://src/modules/dating-preference/service.ts#L11-L27)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L20-L43)

## Detailed Component Analysis

### Entity Model: DatingPreference
- Constraints
  - CHECK constraints on min_age and max_age ensure values are within [18, 100]
  - max_age >= min_age enforced
- Relationship
  - OneToOne with User on user_id with CASCADE delete
- Columns
  - min_age: number
  - max_age: number
  - interested_in: enum (InterestedInEnum)
  - looking_for: enum (LookingForEnum)

```mermaid
classDiagram
class DatingPreference {
+string id
+number minAge
+number maxAge
+InterestedInEnum interestedIn
+LookingForEnum lookingFor
}
class User {
+string id
}
DatingPreference --> User : "OneToOne(user_id)"
```

**Diagram sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L18-L37)

**Section sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L13-L37)

### DTO and Validation Rules
- Fields
  - minAge: integer, min 18, max 80
  - maxAge: integer, min 18, max 80
  - interestedIn: required enum from InterestedInEnum
  - lookingFor: required enum from LookingForEnum
- Validation pipeline
  - Global middleware converts raw JSON to DTO instance and runs class-validator
  - Errors are formatted and returned as 400 with field-level messages

```mermaid
flowchart TD
Start(["Request Body"]) --> ToDTO["Convert to DTO"]
ToDTO --> Validate["Run class-validator"]
Validate --> HasErr{"Any errors?"}
HasErr --> |Yes| Format["Format errors"]
Format --> Return400["Return 400 with errors"]
HasErr --> |No| Next["Proceed to Controller"]
```

**Diagram sources**
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L22-L57)
- [dto.ts](file://src/modules/dating-preference/dto.ts#L4-L26)

**Section sources**
- [dto.ts](file://src/modules/dating-preference/dto.ts#L4-L26)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L22-L57)

### Enums: InterestedInEnum and LookingForEnum
- InterestedInEnum
  - Values: male, female, everyone
- LookingForEnum
  - Values: long_term, short_term, friendship, not_sure

These enums define the allowed preference values for gender orientation and relationship type.

**Section sources**
- [enums.ts](file://src/modules/dating-preference/enums.ts#L1-L12)

### Service Implementation: Save and Retrieve
- Retrieval
  - getDatingPreferenceByUserId(userId) delegates to repository
- Persistence
  - saveDatingPreference(userId, data):
    - Builds partial entity with user association
    - Calls repository.save with camelCase keys mapped to snake_case columns
    - Returns normalized shape with underscored keys for client consumption
- Response shaping
  - id, min_age, max_age, interested_in, looking_for

```mermaid
sequenceDiagram
participant Controller as "Controller"
participant Service as "Service"
participant Repo as "Repository"
Controller->>Service : "saveDatingPreference(userId, dto)"
Service->>Repo : "save({user,minAge,maxAge,interestedIn,lookingFor})"
Repo-->>Service : "entity"
Service-->>Controller : "{id, minAge, maxAge, interestedIn, lookingFor}"
```

**Diagram sources**
- [service.ts](file://src/modules/dating-preference/service.ts#L6-L27)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L20-L43)

**Section sources**
- [service.ts](file://src/modules/dating-preference/service.ts#L6-L27)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L12-L43)

### Repository Pattern: Upsert Behavior
- findByUserId
  - Queries by user.id
- save
  - Uses insert() with orUpdate(columnsToUpdate, ['user_id'])
  - Ensures upsert on user_id
  - Returns inserted row

```mermaid
flowchart TD
A["save(datingPreferenceData)"] --> B["Build column mapping"]
B --> C["Filter out user"]
C --> D["Prepare columnsToUpdate"]
D --> E["INSERT ... OR UPDATE ON user_id"]
E --> F["RETURNING *"]
```

**Diagram sources**
- [repo.ts](file://src/modules/dating-preference/repo.ts#L20-L43)

**Section sources**
- [repo.ts](file://src/modules/dating-preference/repo.ts#L12-L43)

### API Endpoints and Authentication
- Endpoint
  - POST /
  - Request body: DatingPreferenceDTO
  - Response: localized success message plus preference payload
- Authentication and Authorization
  - Route is protected by authentication middleware
  - Auth middleware extracts user info from JWT and attaches to req
  - Authorization middleware ensures role-based access (user role required)
- Localization
  - Success message is localized via message utility

```mermaid
sequenceDiagram
participant Client as "Client"
participant Auth as "Auth Middleware"
participant Route as "Route"
participant Ctrl as "Controller"
Client->>Auth : "Bearer <token>"
Auth->>Auth : "Verify JWT and attach user"
Auth-->>Route : "next()"
Route->>Ctrl : "saveDatingPreference"
Ctrl-->>Client : "200 OK with localized message"
```

**Diagram sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L132-L172)
- [route.ts](file://src/modules/dating-preference/route.ts#L8-L8)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L7-L23)

**Section sources**
- [route.ts](file://src/modules/dating-preference/route.ts#L8-L8)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L7-L23)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L132-L172)
- [message.ts](file://src/modules/dating-preference/message.ts#L1-L9)

### Preference-Based Matching Logic and Integration
- Preference exposure in user retrieval
  - User repository joins dating_preferences on user_id to expose minAge, maxAge, interestedIn, lookingFor
- Matching pipeline
  - The overall matching service creates matches and retrieves mutual matches with scores
  - While the matching algorithm considers multiple factors (interests, prompts, photos), dating preferences are integrated at the discovery stage via the user repository’s query that filters by interestedIn and age ranges
- Discovery filtering
  - The user repository supports filters for interestedIn and minAge/maxAge, enabling preference-driven discovery

```mermaid
graph TB
subgraph "Discovery"
UR["User Repository<br/>findActiveUsersById"]
DP["Dating Preferences<br/>dp.min_age, dp.max_age, dp.interested_in"]
end
subgraph "Matching"
MS["Match Service"]
MR["Match Repository"]
end
UR --> DP
UR --> MS
MS --> MR
```

**Diagram sources**
- [user.repo.ts](file://src/modules/user/repo.ts#L462-L473)
- [match.service.ts](file://src/modules/match/service.ts#L4-L38)
- [match.repo.ts](file://src/modules/match/repo.ts#L66-L126)

**Section sources**
- [user.repo.ts](file://src/modules/user/repo.ts#L462-L473)
- [match.service.ts](file://src/modules/match/service.ts#L4-L38)
- [match.repo.ts](file://src/modules/match/repo.ts#L66-L126)

## Dependency Analysis
- Internal dependencies
  - Controller depends on Service
  - Service depends on Repository and DTO
  - Repository depends on TypeORM DataSource and entity
  - Model depends on enums
- External dependencies
  - class-validator and class-transformer for DTO validation and transformation
  - TypeORM for ORM and query building
  - JWT for authentication middleware

```mermaid
graph LR
Controller["Controller"] --> Service["Service"]
Service --> Repository["Repository"]
Service --> DTO["DTO"]
Repository --> Model["Model"]
Model --> Enums["Enums"]
Controller --> Middleware["Global Middleware"]
Middleware --> Validator["class-validator"]
Service --> TypeORM["TypeORM"]
```

**Diagram sources**
- [controller.ts](file://src/modules/dating-preference/controller.ts#L3-L3)
- [service.ts](file://src/modules/dating-preference/service.ts#L1-L4)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L1-L3)
- [model.ts](file://src/modules/dating-preference/model.ts#L1-L11)
- [dto.ts](file://src/modules/dating-preference/dto.ts#L1-L2)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L22-L33)

**Section sources**
- [controller.ts](file://src/modules/dating-preference/controller.ts#L1-L27)
- [service.ts](file://src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L1-L47)
- [model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [dto.ts](file://src/modules/dating-preference/dto.ts#L1-L27)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L22-L33)

## Performance Considerations
- Upsert efficiency
  - Using INSERT ... OR UPDATE on user_id minimizes round-trips and avoids separate update checks
- Query selectivity
  - The user repository’s discovery query applies filters for interestedIn and age ranges, reducing result sets early
- Indexing
  - Consider adding an index on dating_preferences(user_id) to optimize retrieval and upsert performance
- Validation overhead
  - DTO validation occurs before persistence; keep validation rules concise to avoid latency in hot paths

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Validation errors
  - DTO validation failures return 400 with field-specific messages; review the formatted errors array for precise field names and constraints
- Authentication issues
  - Missing or invalid Bearer token leads to 401; ensure JWT_SECRET is configured and tokens are fresh
- Authorization issues
  - Non-user roles receive 403; confirm the authenticated user has the appropriate role
- Persistence conflicts
  - Upsert on user_id ensures idempotency; if duplicates occur, verify uniqueness of user_id

**Section sources**
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L6-L20)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L132-L172)

## Conclusion
The dating preferences system provides a robust, validated, and localized mechanism for capturing user gender orientation and relationship type preferences along with acceptable age ranges. Its integration with user retrieval and the broader matching pipeline enables preference-aware discovery and matching. The layered design with DTO validation, service orchestration, and repository upsert ensures maintainability and scalability.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Definition
- Base Path
  - /api/dating-preference (implicit from route registration)
- Authentication
  - Bearer <token> required
  - User role required
- Endpoint
  - POST /
- Request Schema (JSON)
  - minAge: integer, minimum 18, maximum 80
  - maxAge: integer, minimum 18, maximum 80
  - interestedIn: enum value from InterestedInEnum
  - lookingFor: enum value from LookingForEnum
- Response Schema (JSON)
  - message: localized success message
  - id: string
  - minAge: number
  - maxAge: number
  - interestedIn: enum value
  - lookingFor: enum value
- Status Codes
  - 200 OK on success
  - 400 Bad Request on validation errors
  - 401 Unauthorized on missing/expired token
  - 403 Forbidden on insufficient permissions

**Section sources**
- [route.ts](file://src/modules/dating-preference/route.ts#L8-L8)
- [dto.ts](file://src/modules/dating-preference/dto.ts#L4-L26)
- [enums.ts](file://src/modules/dating-preference/enums.ts#L1-L12)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L7-L23)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L132-L172)
- [message.ts](file://src/modules/dating-preference/message.ts#L1-L9)

### DTO and Enum Definitions
- DatingPreferenceDTO
  - minAge: integer, 18..80
  - maxAge: integer, 18..80
  - interestedIn: enum from InterestedInEnum
  - lookingFor: enum from LookingForEnum
- Enums
  - InterestedInEnum: male, female, everyone
  - LookingForEnum: long_term, short_term, friendship, not_sure

**Section sources**
- [dto.ts](file://src/modules/dating-preference/dto.ts#L4-L26)
- [enums.ts](file://src/modules/dating-preference/enums.ts#L1-L12)

### Preference-Based Discovery Filters
- Filters supported by user repository discovery
  - interestedIn: enum from InterestedInEnum
  - minAge: number
  - maxAge: number
- These filters enable preference-aware user discovery prior to matching

**Section sources**
- [user.repo.ts](file://src/modules/user/repo.ts#L462-L473)