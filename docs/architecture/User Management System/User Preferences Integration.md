# User Preferences Integration

<cite>
**Referenced Files in This Document**
- [model.ts](../../../src/modules/dating-preference/model.ts)
- [dto.ts](../../../src/modules/dating-preference/dto.ts)
- [enums.ts](../../../src/modules/dating-preference/enums.ts)
- [service.ts](../../../src/modules/dating-preference/service.ts)
- [repo.ts](../../../src/modules/dating-preference/repo.ts)
- [model.ts](../../../src/modules/lifestyle-preference/model.ts)
- [dto.ts](../../../src/modules/lifestyle-preference/dto.ts)
- [enums.ts](../../../src/modules/lifestyle-preference/enums.ts)
- [service.ts](../../../src/modules/lifestyle-preference/service.ts)
- [repo.ts](../../../src/modules/lifestyle-preference/repo.ts)
- [model.ts](../../../src/modules/interest/model.ts)
- [service.ts](../../../src/modules/interest/service.ts)
- [repo.ts](../../../src/modules/interest/repo.ts)
- [model.ts](../../../src/modules/user/model.ts)
- [model.ts](../../../src/modules/match/model.ts)
- [model.ts](../../../src/modules/match/repo.ts)
- [model.ts](../../../src/modules/match/service.ts)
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

This document describes the user preferences integration system responsible for collecting, validating, persisting, and leveraging user preferences to drive matching and recommendation outcomes. It covers three primary preference domains:

- Dating preferences: age range, gender attraction, and relationship intent
- Lifestyle preferences: smoking, politics, diet, and workout routine
- Interests: user-selected hobbies and activities

The system enforces strict validation rules at the DTO level, persists preferences via dedicated repositories, and integrates with the matching engine to compute compatibility scores. Preference conflicts are resolved deterministically through upsert semantics and database constraints.

## Project Structure

The preference subsystem is organized by domain under src/modules with consistent patterns:

- Model: TypeORM entity definitions with constraints and relationships
- DTO: Validation schemas using class-validator
- Enums: Enumerated preference values
- Service: Business logic for CRUD and preference aggregation
- Repository: Data persistence and query helpers

```mermaid
graph TB
subgraph "Dating Preferences"
DP_Model["DatingPreference Model"]
DP_Enums["InterestedInEnum / LookingForEnum"]
DP_DTO["DatingPreferenceDTO"]
DP_Service["DatingPreferenceService"]
DP_Repo["DatingPreferenceRepository"]
end
subgraph "Lifestyle Preferences"
LP_Model["LifestylePreference Model"]
LP_Enums["SmokingEnum / PoliticalEnum / DietEnum / WorkoutEnum"]
LP_DTO["LifestylePreferenceDTO"]
LP_Service["LifestylePreferenceService"]
LP_Repo["LifestylePreferenceRepository"]
end
subgraph "Interests"
I_Model["Interest Model"]
I_Service["InterestService"]
I_Repo["InterestRepository"]
end
U_Model["User Model"]
M_Model["Match Model"]
DP_Model --- U_Model
LP_Model --- U_Model
I_Model --- U_Model
DP_Service --> DP_Repo
LP_Service --> LP_Repo
I_Service --> I_Repo
M_Model --> DP_Model
M_Model --> LP_Model
M_Model --> I_Model
```

**Diagram sources**

- [model.ts:1-38](../../../src/modules/dating-preference/model.ts#L1-L38)
- [enums.ts:1-13](../../../src/modules/dating-preference/enums.ts#L1-L13)
- [dto.ts:1-27](../../../src/modules/dating-preference/dto.ts#L1-L27)
- [service.ts:1-31](../../../src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts:1-47](../../../src/modules/dating-preference/repo.ts#L1-L47)
- [model.ts:1-27](../../../src/modules/lifestyle-preference/model.ts#L1-L27)
- [enums.ts:1-34](../../../src/modules/lifestyle-preference/enums.ts#L1-L34)
- [dto.ts:1-27](../../../src/modules/lifestyle-preference/dto.ts#L1-L27)
- [service.ts:1-31](../../../src/modules/lifestyle-preference/service.ts#L1-L31)
- [repo.ts:1-47](../../../src/modules/lifestyle-preference/repo.ts#L1-L47)
- [model.ts:1-15](../../../src/modules/interest/model.ts#L1-L15)
- [service.ts:1-17](../../../src/modules/interest/service.ts#L1-L17)
- [repo.ts:1-52](../../../src/modules/interest/repo.ts#L1-L52)
- [model.ts](../../../src/modules/user/model.ts)
- [model.ts](../../../src/modules/match/model.ts)

**Section sources**

- [model.ts:1-38](../../../src/modules/dating-preference/model.ts#L1-L38)
- [dto.ts:1-27](../../../src/modules/dating-preference/dto.ts#L1-L27)
- [enums.ts:1-13](../../../src/modules/dating-preference/enums.ts#L1-L13)
- [service.ts:1-31](../../../src/modules/dating-preference/service.ts#L1-L31)
- [repo.ts:1-47](../../../src/modules/dating-preference/repo.ts#L1-L47)
- [model.ts:1-27](../../../src/modules/lifestyle-preference/model.ts#L1-L27)
- [dto.ts:1-27](../../../src/modules/lifestyle-preference/dto.ts#L1-L27)
- [enums.ts:1-34](../../../src/modules/lifestyle-preference/enums.ts#L1-L34)
- [service.ts:1-31](../../../src/modules/lifestyle-preference/service.ts#L1-L31)
- [repo.ts:1-47](../../../src/modules/lifestyle-preference/repo.ts#L1-L47)
- [model.ts:1-15](../../../src/modules/interest/model.ts#L1-L15)
- [service.ts:1-17](../../../src/modules/interest/service.ts#L1-L17)
- [repo.ts:1-52](../../../src/modules/interest/repo.ts#L1-L52)
- [model.ts](../../../src/modules/user/model.ts)
- [model.ts](../../../src/modules/match/model.ts)

## Core Components

- DatingPreference: Stores min/max age, gender attraction, and relationship intent with database-level checks ensuring valid ranges and sane defaults.
- LifestylePreference: Stores optional lifestyle choices with enum constraints for smoking, politics, diet, and workout routine.
- Interest: Denormalized interest taxonomy with many-to-many mapping to users.
- Services: Encapsulate preference CRUD and normalization for external APIs.
- Repositories: Persist preferences with upsert semantics keyed by user to avoid duplicates and maintain consistency.

Validation rules enforced:

- DatingPreferenceDTO: integer ages bounded between 18 and 80, minAge ≤ maxAge, and enum constraints for gender attraction and intent.
- LifestylePreferenceDTO: required enums for all four lifestyle attributes.
- InterestRepository: bulk insert of interest names with conflict resolution and reconciliation of user-interest associations.

**Section sources**

- [model.ts:13-16](../../../src/modules/dating-preference/model.ts#L13-L16)
- [dto.ts:4-26](../../../src/modules/dating-preference/dto.ts#L4-L26)
- [model.ts:15-25](../../../src/modules/lifestyle-preference/model.ts#L15-L25)
- [dto.ts:4-26](../../../src/modules/lifestyle-preference/dto.ts#L4-L26)
- [repo.ts:15-44](../../../src/modules/interest/repo.ts#L15-L44)

## Architecture Overview

The preference integration follows a layered architecture:

- Controllers receive requests and delegate to services
- Services validate inputs via DTOs, orchestrate repository operations, and normalize outputs
- Repositories encapsulate persistence with upsert logic and SQL-level conflict handling
- Models define constraints and relationships to the User entity

```mermaid
sequenceDiagram
participant Client as "Client"
participant Controller as "DatingPreferenceController"
participant Service as "DatingPreferenceService"
participant Repo as "DatingPreferenceRepository"
participant DB as "PostgreSQL"
Client->>Controller : "PUT /user/{userId}/preferences/dating"
Controller->>Service : "saveDatingPreference(userId, dto)"
Service->>Repo : "save({user_id, minAge, maxAge, interestedIn, lookingFor})"
Repo->>DB : "INSERT ... ON CONFLICT (user_id) DO UPDATE"
DB-->>Repo : "Row"
Repo-->>Service : "Saved preference"
Service-->>Controller : "Normalized response"
Controller-->>Client : "201/200 Created/Updated"
```

**Diagram sources**

- [service.ts:11-27](../../../src/modules/dating-preference/service.ts#L11-L27)
- [repo.ts:20-43](../../../src/modules/dating-preference/repo.ts#L20-L43)

## Detailed Component Analysis

### Dating Preferences

Dating preferences capture:

- Age range: minAge and maxAge with database CHECK constraints ensuring bounds and ordering
- Gender attraction: InterestedInEnum with values male, female, everyone
- Relationship intent: LookingForEnum with long-term, short-term, friendship, not_sure

Validation and persistence:

- DTO enforces integer age bounds and enum constraints
- Repository uses PostgreSQL ON CONFLICT (user_id) DO UPDATE to keep a single preference per user
- Service normalizes column names for API responses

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
+... other fields
}
DatingPreference --> User : "belongsTo"
```

**Diagram sources**

- [model.ts:18-37](../../../src/modules/dating-preference/model.ts#L18-L37)
- [model.ts](../../../src/modules/user/model.ts)

**Section sources**

- [model.ts:13-16](../../../src/modules/dating-preference/model.ts#L13-L16)
- [dto.ts:4-26](../../../src/modules/dating-preference/dto.ts#L4-L26)
- [service.ts:11-27](../../../src/modules/dating-preference/service.ts#L11-L27)
- [repo.ts:20-43](../../../src/modules/dating-preference/repo.ts#L20-L43)
- [enums.ts:1-13](../../../src/modules/dating-preference/enums.ts#L1-L13)

### Lifestyle Preferences

Lifestyle preferences include:

- Smoking: never, socially, regularly, prefer_not_to_say
- Political views: liberal, moderate, conservative, not_political, prefer_not_to_say
- Diet: vegan, omnivore, vegetarian, pescatarian, keto, other, skip_for_now
- Workout routine: daily, three_four_week, one_two_week, rarely, never, skip_for_now

Persistence:

- Optional fields with enum constraints
- Upsert by user_id ensures single record per user
- Service returns normalized keys for API consumers

```mermaid
classDiagram
class LifestylePreference {
+string id
+SmokingEnum smoking
+PoliticalEnum politicalViews
+DietEnum diet
+WorkoutEnum workoutRoutine
}
class User {
+string id
}
LifestylePreference --> User : "belongsTo"
```

**Diagram sources**

- [model.ts:7-26](../../../src/modules/lifestyle-preference/model.ts#L7-L26)
- [model.ts](../../../src/modules/user/model.ts)

**Section sources**

- [model.ts:15-25](../../../src/modules/lifestyle-preference/model.ts#L15-L25)
- [dto.ts:4-26](../../../src/modules/lifestyle-preference/dto.ts#L4-L26)
- [service.ts:11-27](../../../src/modules/lifestyle-preference/service.ts#L11-L27)
- [repo.ts:20-43](../../../src/modules/lifestyle-preference/repo.ts#L20-L43)
- [enums.ts:1-34](../../../src/modules/lifestyle-preference/enums.ts#L1-L34)

### Interests

Interests are stored as a lookup table with a unique name and mapped to users via a junction table user_interests. The repository performs:

- Bulk insert of interest names with ON CONFLICT (name) DO NOTHING
- Deletion of unselected user-interest associations
- Insertion of current user-interest associations with ON CONFLICT DO NOTHING

```mermaid
erDiagram
INTERESTS {
uuid id PK
varchar name UK
}
USER {
uuid id PK
... other fields
}
USER_INTERESTS {
uuid user_id FK
uuid interest_id FK
}
INTERESTS ||--o{ USER_INTERESTS : "mapped_by"
USER ||--o{ USER_INTERESTS : "mapped_by"
```

**Diagram sources**

- [model.ts:4-14](../../../src/modules/interest/model.ts#L4-L14)
- [repo.ts:16-44](../../../src/modules/interest/repo.ts#L16-L44)

**Section sources**

- [model.ts:9-13](../../../src/modules/interest/model.ts#L9-L13)
- [service.ts:4-13](../../../src/modules/interest/service.ts#L4-L13)
- [repo.ts:15-44](../../../src/modules/interest/repo.ts#L15-L44)

### Preference Aggregation and Matching Integration

Matching leverages:

- DatingPreference: age range overlap and gender attraction compatibility
- LifestylePreference: alignment of lifestyle enums (smoking, politics, diet, workout)
- Interest: shared interest count or Jaccard similarity

Aggregation logic:

- Normalize preference values to canonical forms
- Apply weights to preference categories based on platform policy
- Compute pairwise scores and filter by thresholds

```mermaid
flowchart TD
Start(["Start Matching"]) --> LoadPrefs["Load user preferences<br/>dating + lifestyle + interests"]
LoadPrefs --> Normalize["Normalize values<br/>age bands, enums, sets"]
Normalize --> Weights["Apply category weights"]
Weights --> Score["Compute compatibility score"]
Score --> Threshold{"Score > threshold?"}
Threshold --> |Yes| AddMatch["Add to candidate set"]
Threshold --> |No| Skip["Skip user"]
AddMatch --> End(["End"])
Skip --> End
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

**Section sources**

- [model.ts](../../../src/modules/match/model.ts)
- [model.ts](../../../src/modules/match/repo.ts)
- [model.ts](../../../src/modules/match/service.ts)

## Dependency Analysis

- Entities depend on User via OneToOne relationships
- Services depend on repositories for persistence
- Repositories depend on TypeORM DataSource for database operations
- Matching depends on preference entities for scoring

```mermaid
graph LR
User["User Model"] --> DP["DatingPreference Model"]
User --> LP["LifestylePreference Model"]
User <- --> I["Interest Model"]
DP --> DP_Service["DatingPreferenceService"]
LP --> LP_Service["LifestylePreferenceService"]
I --> I_Service["InterestService"]
DP_Service --> DP_Repo["DatingPreferenceRepository"]
LP_Service --> LP_Repo["LifestylePreferenceRepository"]
I_Service --> I_Repo["InterestRepository"]
DP_Repo --> DB["PostgreSQL"]
LP_Repo --> DB
I_Repo --> DB
```

**Diagram sources**

- [model.ts](../../../src/modules/user/model.ts)
- [model.ts:22-24](../../../src/modules/dating-preference/model.ts#L22-L24)
- [model.ts:11-13](../../../src/modules/lifestyle-preference/model.ts#L11-L13)
- [model.ts:12-13](../../../src/modules/interest/model.ts#L12-L13)
- [service.ts:1-31](../../../src/modules/dating-preference/service.ts#L1-L31)
- [service.ts:1-31](../../../src/modules/lifestyle-preference/service.ts#L1-L31)
- [service.ts:1-17](../../../src/modules/interest/service.ts#L1-L17)
- [repo.ts:1-47](../../../src/modules/dating-preference/repo.ts#L1-L47)
- [repo.ts:1-47](../../../src/modules/lifestyle-preference/repo.ts#L1-L47)
- [repo.ts:1-52](../../../src/modules/interest/repo.ts#L1-L52)

**Section sources**

- [model.ts](../../../src/modules/user/model.ts)
- [model.ts:22-24](../../../src/modules/dating-preference/model.ts#L22-L24)
- [model.ts:11-13](../../../src/modules/lifestyle-preference/model.ts#L11-L13)
- [model.ts:12-13](../../../src/modules/interest/model.ts#L12-L13)
- [service.ts:1-31](../../../src/modules/dating-preference/service.ts#L1-L31)
- [service.ts:1-31](../../../src/modules/lifestyle-preference/service.ts#L1-L31)
- [service.ts:1-17](../../../src/modules/interest/service.ts#L1-L17)
- [repo.ts:1-47](../../../src/modules/dating-preference/repo.ts#L1-L47)
- [repo.ts:1-47](../../../src/modules/lifestyle-preference/repo.ts#L1-L47)
- [repo.ts:1-52](../../../src/modules/interest/repo.ts#L1-L52)

## Performance Considerations

- Upsert by user_id avoids duplicate rows and reduces write amplification
- Bulk interest insertion minimizes round-trips during updates
- Database CHECK constraints enforce data integrity at rest
- Consider adding indexes on frequently queried preference columns if needed
- Use transactions for interest updates to ensure atomicity across inserts/deletes

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Age validation failures: Ensure minAge and maxAge are integers within 18–80 and minAge ≤ maxAge
- Enum validation failures: Confirm values belong to the allowed sets for InterestedInEnum, LookingForEnum, and Lifestyle enums
- Interest update anomalies: Verify that interest names are unique and that the user_id and interest names array are coherent
- Persistence errors: Check for ON CONFLICT clauses and ensure user_id uniqueness for preferences

**Section sources**

- [dto.ts:4-26](../../../src/modules/dating-preference/dto.ts#L4-L26)
- [dto.ts:4-26](../../../src/modules/lifestyle-preference/dto.ts#L4-L26)
- [repo.ts:15-44](../../../src/modules/interest/repo.ts#L15-L44)

## Conclusion

The user preferences integration system provides robust validation, efficient persistence, and clear extension points for matching. By enforcing strong constraints at the model and DTO levels, using deterministic upserts, and structuring preference data for fast queries, the system supports scalable and accurate user discovery.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Preference CRUD Examples

- Create/update dating preference: PUT /user/{userId}/preferences/dating
- Create/update lifestyle preference: PUT /user/{userId}/preferences/lifestyle
- Upsert interests: POST /user/{userId}/interests with array of interest names

[No sources needed since this section provides general guidance]

### Preference Conflict Resolution

- Dating and lifestyle preferences: ON CONFLICT (user_id) DO UPDATE ensures a single preference per user
- Interests: Delete non-specified associations, insert current ones with ON CONFLICT DO NOTHING

**Section sources**

- [repo.ts:34-40](../../../src/modules/dating-preference/repo.ts#L34-L40)
- [repo.ts:34-40](../../../src/modules/lifestyle-preference/repo.ts#L34-L40)
- [repo.ts:25-44](../../../src/modules/interest/repo.ts#L25-L44)
