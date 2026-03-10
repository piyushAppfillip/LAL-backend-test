# User Preferences Integration

<cite>
**Referenced Files in This Document**
- [model.ts](file://src/modules/dating-preference/model.ts)
- [dto.ts](file://src/modules/dating-preference/dto.ts)
- [enums.ts](file://src/modules/dating-preference/enums.ts)
- [service.ts](file://src/modules/dating-preference/service.ts)
- [repo.ts](file://src/modules/dating-preference/repo.ts)
- [controller.ts](file://src/modules/dating-preference/controller.ts)
- [model.ts](file://src/modules/lifestyle-preference/model.ts)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts)
- [enums.ts](file://src/modules/lifestyle-preference/enums.ts)
- [service.ts](file://src/modules/lifestyle-preference/service.ts)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts)
- [controller.ts](file://src/modules/lifestyle-preference/controller.ts)
- [model.ts](file://src/modules/interest/model.ts)
- [service.ts](file://src/modules/interest/service.ts)
- [model.ts](file://src/modules/user/model.ts)
- [service.ts](file://src/modules/match/service.ts)
- [service.ts](file://src/modules/user-profile/service.ts)
- [controller.ts](file://src/modules/user/controller.ts)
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
This document describes the user preferences integration system that powers dating preferences, lifestyle preferences, and interest management. It explains how preference entities relate to users, how validation enforces acceptable values, and how preferences influence matching and recommendation workflows. It also documents service implementations for CRUD operations, preference aggregation, and preference-based filtering, along with integration patterns to the matching system and preference change notifications.

## Project Structure
The preferences system is organized into three primary modules:
- Dating Preference: manages age range, gender orientation, and relationship intent
- Lifestyle Preference: manages health and social lifestyle choices
- Interest: manages user interests linked to profiles

Each module follows a consistent pattern: model (entity), DTO (validation), service (business logic), repository (data persistence), and controller (HTTP interface). Users are linked to preferences via foreign keys, and interests are many-to-many with users.

```mermaid
graph TB
subgraph "Dating Preference Module"
DP_Model["DatingPreference Model"]
DP_DTO["DatingPreference DTO"]
DP_Service["DatingPreference Service"]
DP_Repo["DatingPreference Repo"]
DP_Controller["DatingPreference Controller"]
end
subgraph "Lifestyle Preference Module"
LP_Model["LifestylePreference Model"]
LP_DTO["LifestylePreference DTO"]
LP_Service["LifestylePreference Service"]
LP_Repo["LifestylePreference Repo"]
LP_Controller["LifestylePreference Controller"]
end
subgraph "Interest Module"
I_Model["Interest Model"]
I_Service["Interest Service"]
end
subgraph "User Module"
U_Model["User Model"]
end
DP_Model --> U_Model
LP_Model --> U_Model
I_Model <- --> U_Model
DP_Controller --> DP_Service
DP_Service --> DP_Repo
DP_Repo --> DP_Model
LP_Controller --> LP_Service
LP_Service --> LP_Repo
LP_Repo --> LP_Model
I_Service --> I_Model
```

**Diagram sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [dto.ts](file://src/modules/dating-preference/dto.ts#L1-L27)
- [service.ts](file://src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L1-L47)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L1-L27)
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L1-L27)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L1-L47)
- [controller.ts](file://src/modules/lifestyle-preference/controller.ts#L1-L27)
- [model.ts](file://src/modules/interest/model.ts#L1-L15)
- [model.ts](file://src/modules/user/model.ts#L1-L86)

**Section sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [dto.ts](file://src/modules/dating-preference/dto.ts#L1-L27)
- [enums.ts](file://src/modules/dating-preference/enums.ts#L1-L13)
- [service.ts](file://src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L1-L47)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L1-L27)
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L1-L27)
- [enums.ts](file://src/modules/lifestyle-preference/enums.ts#L1-L34)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L1-L47)
- [controller.ts](file://src/modules/lifestyle-preference/controller.ts#L1-L27)
- [model.ts](file://src/modules/interest/model.ts#L1-L15)
- [service.ts](file://src/modules/interest/service.ts#L1-L17)
- [model.ts](file://src/modules/user/model.ts#L1-L86)

## Core Components
- Dating Preference
  - Entity: links to User, stores min/max age, interested-in, and looking-for fields
  - Validation: DTO enforces integer ages within bounds and enum constraints
  - Service: fetches and persists preferences per user with upsert semantics
  - Repository: handles insert-or-update by user_id returning the saved row
  - Controller: exposes endpoint to save dating preferences

- Lifestyle Preference
  - Entity: links to User, optional lifestyle enums for smoking, politics, diet, workout
  - Validation: DTO enforces enum presence for all four fields
  - Service: fetches and persists lifestyle preferences per user with upsert semantics
  - Repository: handles insert-or-update by user_id returning the saved row
  - Controller: exposes endpoint to save lifestyle preferences

- Interest
  - Entity: interest name with unique constraint, many-to-many with User
  - Service: saves user interests via repository under a transactional manager

- User
  - Entity: defines user profile and relationships to interests and languages

- Matching Integration
  - Match service creates and deletes matches between users
  - While not directly computing scores, match outcomes integrate with downstream recommendation and notification systems

**Section sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [dto.ts](file://src/modules/dating-preference/dto.ts#L1-L27)
- [service.ts](file://src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L1-L47)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L1-L27)
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L1-L27)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L1-L47)
- [controller.ts](file://src/modules/lifestyle-preference/controller.ts#L1-L27)
- [model.ts](file://src/modules/interest/model.ts#L1-L15)
- [service.ts](file://src/modules/interest/service.ts#L1-L17)
- [model.ts](file://src/modules/user/model.ts#L1-L86)
- [service.ts](file://src/modules/match/service.ts#L1-L42)

## Architecture Overview
The preferences system adheres to layered architecture:
- Controllers handle HTTP requests and delegate to services
- Services encapsulate business logic and orchestrate repositories
- Repositories abstract persistence and enforce upsert semantics by user_id
- Entities define relationships and constraints

```mermaid
sequenceDiagram
participant C as "Client"
participant DCtrl as "DatingPreferenceController"
participant DService as "DatingPreferenceService"
participant DRepo as "DatingPreferenceRepository"
participant DModel as "DatingPreference"
C->>DCtrl : "POST /dating-preference"
DCtrl->>DService : "saveDatingPreference(userId, dto)"
DService->>DRepo : "save({user_id, minAge, maxAge, interestedIn, lookingFor})"
DRepo->>DModel : "insert or update by user_id"
DModel-->>DRepo : "saved row"
DRepo-->>DService : "saved entity"
DService-->>DCtrl : "formatted response"
DCtrl-->>C : "200 OK with saved preference"
```

**Diagram sources**
- [controller.ts](file://src/modules/dating-preference/controller.ts#L1-L27)
- [service.ts](file://src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L1-L47)
- [model.ts](file://src/modules/dating-preference/model.ts#L1-L38)

```mermaid
sequenceDiagram
participant C as "Client"
participant LCtrl as "LifestylePreferenceController"
participant LService as "LifestylePreferenceService"
participant LRepo as "LifestylePreferenceRepository"
participant LModel as "LifestylePreference"
C->>LCtrl : "POST /lifestyle-preference"
LCtrl->>LService : "saveLifestylePreference(userId, dto)"
LService->>LRepo : "save({user_id, smoking, politicalViews, diet, workoutRoutine})"
LRepo->>LModel : "insert or update by user_id"
LModel-->>LRepo : "saved row"
LRepo-->>LService : "saved entity"
LService-->>LCtrl : "formatted response"
LCtrl-->>C : "200 OK with saved preference"
```

**Diagram sources**
- [controller.ts](file://src/modules/lifestyle-preference/controller.ts#L1-L27)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L1-L47)
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)

## Detailed Component Analysis

### Dating Preference Module
- Entity relationships
  - One-to-one link to User via user_id
  - Enumerations for interestedIn and lookingFor
  - Age constraints enforced by database CHECK constraints and DTO validation
- Validation rules
  - minAge and maxAge are integers within a bounded range
  - maxAge must be greater than or equal to minAge
  - Enum fields are required and must match predefined values
- Persistence behavior
  - Upsert by user_id using OR UPDATE to avoid duplicates
  - Returns normalized column names in response payload
- Controller integration
  - Accepts DTO, resolves current user, delegates to service

```mermaid
classDiagram
class User {
+string id
+string email
+string fullName
}
class DatingPreference {
+string id
+number minAge
+number maxAge
+InterestedInEnum interestedIn
+LookingForEnum lookingFor
}
DatingPreference --> User : "belongsTo"
```

**Diagram sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [model.ts](file://src/modules/user/model.ts#L1-L86)

**Section sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [dto.ts](file://src/modules/dating-preference/dto.ts#L1-L27)
- [enums.ts](file://src/modules/dating-preference/enums.ts#L1-L13)
- [service.ts](file://src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L1-L47)
- [controller.ts](file://src/modules/dating-preference/controller.ts#L1-L27)

### Lifestyle Preference Module
- Entity relationships
  - One-to-one link to User via user_id
  - Optional enums for lifestyle choices
- Validation rules
  - All four enums are required and must match predefined values
- Persistence behavior
  - Upsert by user_id using OR UPDATE to avoid duplicates
  - Returns normalized column names in response payload
- Controller integration
  - Accepts DTO, resolves current user, delegates to service

```mermaid
classDiagram
class User {
+string id
+string email
+string fullName
}
class LifestylePreference {
+string id
+SmokingEnum smoking
+PoliticalEnum politicalViews
+DietEnum diet
+WorkoutEnum workoutRoutine
}
LifestylePreference --> User : "belongsTo"
```

**Diagram sources**
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [model.ts](file://src/modules/user/model.ts#L1-L86)

**Section sources**
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L1-L27)
- [enums.ts](file://src/modules/lifestyle-preference/enums.ts#L1-L34)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L1-L47)
- [controller.ts](file://src/modules/lifestyle-preference/controller.ts#L1-L27)

### Interest Management
- Entity relationships
  - Interest has a unique name and many-to-many association with User
- Persistence behavior
  - Saves user interests via repository under a provided EntityManager
- Integration points
  - Interacts with user profile and language services during onboarding/profile updates

```mermaid
classDiagram
class User {
+string id
+string email
+string fullName
+Interest[] interests
}
class Interest {
+string id
+string name
+User[] users
}
Interest <.. User : "many-to-many"
```

**Diagram sources**
- [model.ts](file://src/modules/interest/model.ts#L1-L15)
- [model.ts](file://src/modules/user/model.ts#L1-L86)

**Section sources**
- [model.ts](file://src/modules/interest/model.ts#L1-L15)
- [service.ts](file://src/modules/interest/service.ts#L1-L17)
- [model.ts](file://src/modules/user/model.ts#L1-L86)

### Preference Categories and Validation Scenarios
- Dating Preference
  - Age range validation: minAge and maxAge must be integers within a bounded range and satisfy minAge ≤ maxAge
  - Enum validation: interestedIn and lookingFor must be among predefined values
- Lifestyle Preference
  - Enum validation: smoking, politicalViews, diet, workoutRoutine must be among predefined values
- Interest
  - Unique interest names; many-to-many with users

```mermaid
flowchart TD
Start(["Save Preference"]) --> Validate["Validate DTO"]
Validate --> Valid{"Valid?"}
Valid --> |No| Error["Return Validation Error"]
Valid --> |Yes| Upsert["Upsert by user_id"]
Upsert --> Success["Return Saved Preference"]
Error --> End(["Exit"])
Success --> End
```

**Diagram sources**
- [dto.ts](file://src/modules/dating-preference/dto.ts#L1-L27)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L1-L27)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L20-L43)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L20-L43)

## Dependency Analysis
- Dating Preference depends on:
  - User entity for foreign key relationship
  - DTO and enums for validation and accepted values
  - Repository for upsert persistence
- Lifestyle Preference depends on:
  - User entity for foreign key relationship
  - DTO and enums for validation and accepted values
  - Repository for upsert persistence
- Interest depends on:
  - User entity for many-to-many relationship
- Matching integrates indirectly through match outcomes and notifications

```mermaid
graph LR
DP["DatingPreference"] --> U["User"]
LP["LifestylePreference"] --> U
I["Interest"] --< --> U
M["MatchService"] -. "match outcomes" .- U
```

**Diagram sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [model.ts](file://src/modules/interest/model.ts#L1-L15)
- [model.ts](file://src/modules/user/model.ts#L1-L86)
- [service.ts](file://src/modules/match/service.ts#L1-L42)

**Section sources**
- [model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [model.ts](file://src/modules/interest/model.ts#L1-L15)
- [model.ts](file://src/modules/user/model.ts#L1-L86)
- [service.ts](file://src/modules/match/service.ts#L1-L42)

## Performance Considerations
- Upsert by user_id avoids duplicate rows and reduces write contention
- Using OR UPDATE with returning * minimizes round-trips
- Consider adding database indexes on user_id for preference tables if query volume increases
- Keep DTO validations strict to prevent unnecessary writes and maintain data quality

## Troubleshooting Guide
Common issues and resolutions:
- Validation errors on preference save
  - Ensure minAge and maxAge are integers within the allowed range and minAge ≤ maxAge
  - Ensure enum fields match the allowed values for interestedIn and lookingFor (dating) or smoking, politicalViews, diet, workoutRoutine (lifestyle)
- Upsert not updating existing record
  - Confirm user_id is present and correct; upsert relies on user_id uniqueness
- Interest save failures
  - Verify interest names are unique; ensure EntityManager is provided when saving interests

**Section sources**
- [dto.ts](file://src/modules/dating-preference/dto.ts#L1-L27)
- [dto.ts](file://src/modules/lifestyle-preference/dto.ts#L1-L27)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L20-L43)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L20-L43)
- [model.ts](file://src/modules/interest/model.ts#L1-L15)

## Conclusion
The user preferences integration system provides robust, validated preference management for dating, lifestyle, and interests. Its layered design ensures clear separation of concerns, while upsert semantics simplify preference updates. Integrations with the matching system and user profiles enable coherent matching and recommendation workflows.

## Appendices

### Preference Workflows and Examples
- Save dating preference
  - Endpoint: POST /dating-preference
  - Payload: minAge, maxAge, interestedIn, lookingFor
  - Outcome: Upsert by user_id; returns normalized preference fields
- Save lifestyle preference
  - Endpoint: POST /lifestyle-preference
  - Payload: smoking, politicalViews, diet, workoutRoutine
  - Outcome: Upsert by user_id; returns normalized preference fields
- Save user interests
  - Service method: saveInterests({ userId, interests }, EntityManager)
  - Outcome: Links user to interests under a transactional context

**Section sources**
- [controller.ts](file://src/modules/dating-preference/controller.ts#L1-L27)
- [service.ts](file://src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/dating-preference/repo.ts#L1-L47)
- [controller.ts](file://src/modules/lifestyle-preference/controller.ts#L1-L27)
- [service.ts](file://src/modules/lifestyle-preference/service.ts#L1-L31)
- [repo.ts](file://src/modules/lifestyle-preference/repo.ts#L1-L47)
- [service.ts](file://src/modules/interest/service.ts#L1-L17)

### Preference Impact on Matching and Filtering
- Matching outcomes
  - Matches are created between users; downstream systems can leverage preference data for recommendations
- Profile filtering
  - Filtering endpoints accept parameters such as interestedIn, minAge, maxAge, minHeight, maxHeight
  - These parameters align with dating preference fields and can be combined with other profile attributes

**Section sources**
- [service.ts](file://src/modules/match/service.ts#L1-L42)
- [controller.ts](file://src/modules/user/controller.ts#L52-L82)