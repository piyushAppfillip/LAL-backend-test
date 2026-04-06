# User Profile Management

<cite>
**Referenced Files in This Document**
- [controller.ts](../../../src/modules/user-profile/controller.ts)
- [service.ts](../../../src/modules/user-profile/service.ts)
- [model.ts](../../../src/modules/user-profile/model.ts)
- [dto.ts](../../../src/modules/user-profile/dto.ts)
- [route.ts](../../../src/modules/user-profile/route.ts)
- [enums.ts](../../../src/modules/user-profile/enums.ts)
- [repo.ts](../../../src/modules/user-profile/repo.ts)
- [message.ts](../../../src/modules/user-profile/message.ts)
- [mapper.ts](../../../src/modules/user/mapper.ts)
- [user.model.ts](../../../src/modules/user/model.ts)
- [language.service.ts](../../../src/modules/language/service.ts)
- [language.model.ts](../../../src/modules/language/model.ts)
- [constants.ts](../../../src/constants.ts)
- [user.service.ts](../../../src/modules/user/service.ts)
- [User Management System.md](../../../docs/architecture/User Management System.md)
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

This document provides comprehensive documentation for the user profile management functionality. It covers profile creation, editing, and maintenance processes, including personal information management, demographic data handling, and integration with preferences and languages. It documents the user profile controller endpoints, verification workflows, and profile visibility settings. It explains the profile service implementation with data validation, business rule enforcement, and integration with preference systems. It also details the profile model structure, related entities, field constraints, and data relationships. Examples of profile CRUD operations, validation scenarios, and common use cases are included, along with privacy considerations, verification processes, and performance recommendations.

## Project Structure

The user profile management feature is organized into a dedicated module with clear separation of concerns:

- Model: Defines the database entity and its fields.
- DTO: Validates incoming request payloads.
- Repository: Encapsulates database operations.
- Service: Implements business logic and orchestrates transactions.
- Controller: Exposes HTTP endpoints and handles responses.
- Routes: Mounts endpoints under a router.
- Enums: Provides constrained values for demographic and preference fields.
- Mapper: Transforms persisted data into normalized user-facing responses.
- Language Integration: Saves and manages user languages via a separate service and model.

```mermaid
graph TB
subgraph "User Profile Module"
M["Model (UserProfile)"]
D["DTO (PersonalDetailsDTO)"]
R["Repository (UserProfileRepository)"]
S["Service (UserProfileService)"]
C["Controller (UserProfileController)"]
RT["Routes (/personal-details)"]
E["Enums (BodyTypeEnum, RelationshipStatusEnum, ChildrenEnum, HeightUnit)"]
MSG["Messages (USER_PROFILE_SUCCESS_MESSAGES)"]
end
subgraph "Integration"
U["User (User)"]
LSvc["LanguageService"]
LM["Language (Language)"]
USvc["UserService (User)"]
Mapper["transformUserResponse (Mapper)"]
end
RT --> C
C --> S
S --> R
S --> LSvc
R --> M
M --> U
LSvc --> LM
USvc --> Mapper
S --> MSG
```

**Diagram sources**

- [controller.ts:1-27](../../../src/modules/user-profile/controller.ts#L1-L27)
- [service.ts:1-86](../../../src/modules/user-profile/service.ts#L1-L86)
- [model.ts:1-48](../../../src/modules/user-profile/model.ts#L1-L48)
- [dto.ts:1-41](../../../src/modules/user-profile/dto.ts#L1-L41)
- [repo.ts:1-74](../../../src/modules/user-profile/repo.ts#L1-L74)
- [enums.ts:1-31](../../../src/modules/user-profile/enums.ts#L1-L31)
- [message.ts:1-9](../../../src/modules/user-profile/message.ts#L1-L9)
- [user.model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)
- [language.service.ts:1-17](../../../src/modules/language/service.ts#L1-L17)
- [language.model.ts:1-15](../../../src/modules/language/model.ts#L1-L15)
- [mapper.ts:1-84](../../../src/modules/user/mapper.ts#L1-L84)
- [user.service.ts:226-546](../../../src/modules/user/service.ts#L226-L546)

**Section sources**

- [controller.ts:1-27](../../../src/modules/user-profile/controller.ts#L1-L27)
- [service.ts:1-86](../../../src/modules/user-profile/service.ts#L1-L86)
- [model.ts:1-48](../../../src/modules/user-profile/model.ts#L1-L48)
- [dto.ts:1-41](../../../src/modules/user-profile/dto.ts#L1-L41)
- [repo.ts:1-74](../../../src/modules/user-profile/repo.ts#L1-L74)
- [enums.ts:1-31](../../../src/modules/user-profile/enums.ts#L1-L31)
- [message.ts:1-9](../../../src/modules/user-profile/message.ts#L1-L9)
- [user.model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)
- [language.service.ts:1-17](../../../src/modules/language/service.ts#L1-L17)
- [language.model.ts:1-15](../../../src/modules/language/model.ts#L1-L15)
- [mapper.ts:1-84](../../../src/modules/user/mapper.ts#L1-L84)
- [user.service.ts:226-546](../../../src/modules/user/service.ts#L226-L546)

## Core Components

- UserProfile entity defines the profile schema with personal and demographic attributes and maintains referential integrity with the User entity.
- PersonalDetailsDTO validates demographic updates (e.g., body type, relationship status, children preference, height, unit, languages).
- UserProfileRepository encapsulates insert-or-update and partial update operations for profiles.
- UserProfileService coordinates transactional updates, integrates language preferences, and formats responses.
- UserProfileController exposes a PATCH endpoint for updating personal details and delegates to the service.
- Routes mount the endpoint and apply DTO validation middleware.
- Enums constrain values for body type, relationship status, children preference, and height units.
- Mapper transforms persisted data into normalized user responses, including profile visibility rules.
- LanguageService and Language model support saving and managing user languages during profile updates.

**Section sources**

- [model.ts:1-48](../../../src/modules/user-profile/model.ts#L1-L48)
- [dto.ts:1-41](../../../src/modules/user-profile/dto.ts#L1-L41)
- [repo.ts:1-74](../../../src/modules/user-profile/repo.ts#L1-L74)
- [service.ts:1-86](../../../src/modules/user-profile/service.ts#L1-L86)
- [controller.ts:1-27](../../../src/modules/user-profile/controller.ts#L1-L27)
- [route.ts:1-15](../../../src/modules/user-profile/route.ts#L1-L15)
- [enums.ts:1-31](../../../src/modules/user-profile/enums.ts#L1-L31)
- [mapper.ts:1-84](../../../src/modules/user/mapper.ts#L1-L84)
- [language.service.ts:1-17](../../../src/modules/language/service.ts#L1-L17)
- [language.model.ts:1-15](../../../src/modules/language/model.ts#L1-L15)

## Architecture Overview

The profile management feature follows a layered architecture:

- Presentation: Controller exposes endpoints.
- Application: Service orchestrates business logic and transactions.
- Persistence: Repository abstracts database operations.
- Integration: LanguageService persists language preferences alongside profile updates.
- Response: Mapper normalizes data for client consumption.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Router as "Route (/personal-details)"
participant Controller as "UserProfileController"
participant Service as "UserProfileService"
participant LangSvc as "LanguageService"
participant Repo as "UserProfileRepository"
participant DB as "Database"
Client->>Router : PATCH /personal-details (PersonalDetailsDTO)
Router->>Controller : validateDTO(PersonalDetailsDTO)
Controller->>Service : updatePersonalDetails(userId, payload)
Service->>Service : start transaction
Service->>LangSvc : saveLanguages(userId, languages)
LangSvc-->>Service : ok
Service->>Repo : updatePersonalDetailsByUserId(userId, demographics)
Repo->>DB : UPDATE user_profiles
DB-->>Repo : row
Repo-->>Service : updated profile
Service->>Service : commit transaction
Service-->>Controller : formatted profile
Controller-->>Client : {message, result}
```

**Diagram sources**

- [route.ts:8-12](../../../src/modules/user-profile/route.ts#L8-L12)
- [controller.ts:7-23](../../../src/modules/user-profile/controller.ts#L7-L23)
- [service.ts:32-64](../../../src/modules/user-profile/service.ts#L32-L64)
- [language.service.ts:5-13](../../../src/modules/language/service.ts#L5-L13)
- [repo.ts:39-70](../../../src/modules/user-profile/repo.ts#L39-L70)

## Detailed Component Analysis

### Model: UserProfile

UserProfile is a strongly typed entity with:

- Identity: UUID primary key.
- Relationship: One-to-one with User via user_id and CASCADE delete.
- Personal: bio (text), dateOfBirth (date), occupation (varchar), gender (enum).
- Demographics: height (number), unit (varchar), bodyType (enum), relationshipStatus (enum), childrenPreference (enum).

Constraints and relationships:

- GenderEnum is sourced from constants.
- Enums for demographics and preferences are defined in enums.ts.
- The entity supports nullable demographic fields to reflect optional data.

```mermaid
classDiagram
class User {
+string id
+string email
+boolean isVerified
+boolean isSuspended
+... other fields
}
class UserProfile {
+string id
+string bio
+number height
+string unit
+date dateOfBirth
+string occupation
+GenderEnum gender
+BodyTypeEnum bodyType
+RelationshipStatusEnum relationshipStatus
+ChildrenEnum childrenPreference
+user User
}
UserProfile --> User : "OneToOne (onDelete=CASCADE)"
```

**Diagram sources**

- [model.ts:6-47](../../../src/modules/user-profile/model.ts#L6-L47)
- [user.model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [constants.ts:10-16](../../../src/constants.ts#L10-L16)
- [enums.ts:1-31](../../../src/modules/user-profile/enums.ts#L1-L31)

**Section sources**

- [model.ts:1-48](../../../src/modules/user-profile/model.ts#L1-L48)
- [user.model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)
- [constants.ts:10-16](../../../src/constants.ts#L10-L16)
- [enums.ts:1-31](../../../src/modules/user-profile/enums.ts#L1-L31)

### DTO: PersonalDetailsDTO

Validation ensures:

- Demographic fields are present and enum-constrained.
- Height is numeric and unit is one of the supported units.
- Languages form a non-empty array of trimmed, lowercase strings.

```mermaid
flowchart TD
Start(["Validate PersonalDetailsDTO"]) --> CheckBodyType["Check bodyType enum"]
CheckBodyType --> CheckRelationship["Check relationshipStatus enum"]
CheckRelationship --> CheckChildren["Check childrenPreference enum"]
CheckChildren --> CheckHeight["Check height number"]
CheckHeight --> CheckUnit["Check unit enum"]
CheckUnit --> CheckLanguages["Check languages array not empty<br/>and each item is a non-empty string"]
CheckLanguages --> Valid{"All valid?"}
Valid --> |Yes| Pass["Accept payload"]
Valid --> |No| Fail["Reject with validation errors"]
```

**Diagram sources**

- [dto.ts:5-40](../../../src/modules/user-profile/dto.ts#L5-L40)

**Section sources**

- [dto.ts:1-41](../../../src/modules/user-profile/dto.ts#L1-L41)

### Repository: UserProfileRepository

Responsibilities:

- Save operation performs insert-or-update by user_id returning the inserted/updated row.
- Partial update supports selective demographic fields and throws if no rows are affected.

```mermaid
flowchart TD
SaveStart(["save(userProfileData)"]) --> BuildColumns["Map keys to column names"]
BuildColumns --> InsertOrUpdate["INSERT ... OR UPDATE columns ON conflict(user_id)"]
InsertOrUpdate --> ReturnSaved["Return inserted/updated row"]
UpdateStart(["updatePersonalDetailsByUserId(userId, data)"]) --> FilterFields["Filter provided fields"]
FilterFields --> UpdateQuery["UPDATE user_profiles SET ... WHERE user_id = :userId RETURNING *"]
UpdateQuery --> Found{"Rows affected?"}
Found --> |Yes| ReturnUpdated["Return updated row"]
Found --> |No| ThrowError["Throw 'User profile not found'"]
```

**Diagram sources**

- [repo.ts:12-37](../../../src/modules/user-profile/repo.ts#L12-L37)
- [repo.ts:39-70](../../../src/modules/user-profile/repo.ts#L39-L70)

**Section sources**

- [repo.ts:1-74](../../../src/modules/user-profile/repo.ts#L1-L74)

### Service: UserProfileService

Key behaviors:

- Transactional updatePersonalDetails:
  - Starts a transaction.
  - Persists languages via LanguageService.
  - Updates demographic fields via repository.
  - Commits on success, rolls back on error, and releases the query runner.
- Response formatting normalizes database columns to camelCase keys for consumers.

```mermaid
sequenceDiagram
participant Caller as "Controller"
participant Svc as "UserProfileService"
participant QR as "QueryRunner"
participant Lang as "LanguageService"
participant Repo as "UserProfileRepository"
Caller->>Svc : updatePersonalDetails(userId, payload)
Svc->>QR : connect() + startTransaction()
Svc->>Lang : saveLanguages(userId, languages)
Lang-->>Svc : ok
Svc->>Repo : updatePersonalDetailsByUserId(userId, demographics)
Repo-->>Svc : updated profile
Svc->>QR : commitTransaction()
Svc-->>Caller : formatted profile
Note over Svc,QR : On error : rollbackTransaction(), release()
```

**Diagram sources**

- [service.ts:32-64](../../../src/modules/user-profile/service.ts#L32-L64)
- [language.service.ts:5-13](../../../src/modules/language/service.ts#L5-L13)
- [repo.ts:39-70](../../../src/modules/user-profile/repo.ts#L39-L70)

**Section sources**

- [service.ts:1-86](../../../src/modules/user-profile/service.ts#L1-L86)
- [language.service.ts:1-17](../../../src/modules/language/service.ts#L1-L17)

### Controller: UserProfileController

- Exposes a single endpoint to update personal details.
- Reads userId from authenticated request context and passes it to the service.
- Returns localized success messages and the formatted profile result.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Ctrl as "UserProfileController"
participant Svc as "UserProfileService"
participant Msg as "Messages"
Client->>Ctrl : PATCH /personal-details
Ctrl->>Ctrl : extract userId from request
Ctrl->>Svc : updatePersonalDetails(userId, body)
Svc-->>Ctrl : formatted profile
Ctrl->>Msg : getLocalizedMessage(...)
Ctrl-->>Client : {message, result}
```

**Diagram sources**

- [controller.ts:7-23](../../../src/modules/user-profile/controller.ts#L7-L23)
- [message.ts:1-9](../../../src/modules/user-profile/message.ts#L1-L9)

**Section sources**

- [controller.ts:1-27](../../../src/modules/user-profile/controller.ts#L1-L27)
- [message.ts:1-9](../../../src/modules/user-profile/message.ts#L1-L9)

### Routes: Mounting Endpoint

- Defines PATCH /personal-details.
- Applies DTO validation middleware before invoking the controller.

**Section sources**

- [route.ts:1-15](../../../src/modules/user-profile/route.ts#L1-L15)

### Enums: Constraints for Demographics and Preferences

- BodyTypeEnum: slim, athletic, average, curvy, muscular, plus_size, skip_for_now.
- RelationshipStatusEnum: single, divorced, widowed, separated, skip_for_now.
- ChildrenEnum: yes, no, maybe, open_to_discussion, skip_for_now.
- HeightUnit: cm, ft.

These enums are used in both DTO validation and model columns to enforce domain constraints.

**Section sources**

- [enums.ts:1-31](../../../src/modules/user-profile/enums.ts#L1-L31)

### Mapper: Normalized User Response

- The mapper transforms persisted data into a normalized shape for clients.
- It respects visibility rules (e.g., excludes gender when set to prefer-not-to-say) and omits fields marked as skip-for-now.

**Section sources**

- [mapper.ts:1-84](../../../src/modules/user/mapper.ts#L1-L84)

### Verification Workflows and Profile Visibility

- Verification involves face detection and comparison against the profile picture.
- Upon successful verification, the user’s verified status is updated, caches are invalidated, and the system proceeds with visibility adjustments.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Controller as "UserController"
participant Service as "UserService"
participant PhotoSvc as "UserPhotoService"
participant Rekognition as "RekognitionUtil"
participant S3 as "S3Util"
Client->>Controller : POST /verify
Controller->>Service : verifyUser(userId, file)
Service->>Service : validateVerificationFile()
Service->>Service : validateVerificationEligibility()
Service->>Service : validateVerificationImageHasFace()
Service->>Rekognition : compareFace(sourceKey, buffer)
Rekognition-->>Service : similarity score
Service->>S3 : uploadFile()
Service->>PhotoSvc : saveVerifiedPicture()
Service->>Service : markUserAsVerifiedById()
Service->>Service : invalidate caches()
Service-->>Controller : {similarity}
Controller-->>Client : success
```

**Diagram sources**

- [user.service.ts:248-546](../../../src/modules/user/service.ts#L248-L546)
- [User Management System.md:379-414](../../../docs/architecture/User Management System.md#L379-L414)

**Section sources**

- [user.service.ts:248-546](../../../src/modules/user/service.ts#L248-L546)
- [User Management System.md:379-414](../../../docs/architecture/User Management System.md#L379-L414)

## Dependency Analysis

- Controller depends on Service.
- Service depends on Repository, LanguageService, and constants/enums.
- Repository depends on TypeORM DataSource and the UserProfile entity.
- Model depends on User and enum definitions.
- Mapper depends on constants and enums for visibility rules.
- UserService integrates profile updates and verification workflows.

```mermaid
graph LR
Controller["UserProfileController"] --> Service["UserProfileService"]
Service --> Repository["UserProfileRepository"]
Service --> LanguageSvc["LanguageService"]
Repository --> Model["UserProfile (entity)"]
Model --> UserModel["User (entity)"]
Service --> Enums["Enums (BodyTypeEnum, etc.)"]
Service --> Constants["Constants (GenderEnum)"]
Mapper["transformUserResponse"] --> Model
Mapper --> Enums
Mapper --> Constants
UserService["UserService"] --> Mapper
UserService --> Service
```

**Diagram sources**

- [controller.ts:1-27](../../../src/modules/user-profile/controller.ts#L1-L27)
- [service.ts:1-86](../../../src/modules/user-profile/service.ts#L1-L86)
- [repo.ts:1-74](../../../src/modules/user-profile/repo.ts#L1-L74)
- [model.ts:1-48](../../../src/modules/user-profile/model.ts#L1-L48)
- [user.model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)
- [enums.ts:1-31](../../../src/modules/user-profile/enums.ts#L1-L31)
- [constants.ts:10-16](../../../src/constants.ts#L10-L16)
- [mapper.ts:1-84](../../../src/modules/user/mapper.ts#L1-L84)
- [user.service.ts:226-546](../../../src/modules/user/service.ts#L226-L546)

**Section sources**

- [controller.ts:1-27](../../../src/modules/user-profile/controller.ts#L1-L27)
- [service.ts:1-86](../../../src/modules/user-profile/service.ts#L1-L86)
- [repo.ts:1-74](../../../src/modules/user-profile/repo.ts#L1-L74)
- [model.ts:1-48](../../../src/modules/user-profile/model.ts#L1-L48)
- [user.model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)
- [enums.ts:1-31](../../../src/modules/user-profile/enums.ts#L1-L31)
- [constants.ts:10-16](../../../src/constants.ts#L10-L16)
- [mapper.ts:1-84](../../../src/modules/user/mapper.ts#L1-L84)
- [user.service.ts:226-546](../../../src/modules/user/service.ts#L226-L546)

## Performance Considerations

- Transactional updates: The service wraps language persistence and profile updates in a single transaction to maintain consistency and reduce partial writes.
- Upsert pattern: The repository uses an insert-or-update strategy by user_id to avoid separate existence checks.
- Selective updates: The repository only sets provided fields, minimizing write overhead.
- Response normalization: The mapper avoids unnecessary fields and applies visibility rules to reduce payload sizes.
- Caching invalidation: After verification, caches are invalidated to prevent stale data exposure.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Validation failures:
  - Ensure bodyType, relationshipStatus, childrenPreference, height, unit, and languages meet enum and type constraints.
  - Verify languages array is non-empty and each element is a non-empty string.
- Profile not found:
  - The repository throws an error if no rows are affected by the update; confirm the user has an existing profile.
- Transaction errors:
  - If language persistence fails, the transaction rolls back; check language service and database connectivity.
- Verification errors:
  - Face detection requires a valid image; ensure the uploaded file contains a detectable face and meets eligibility criteria.

**Section sources**

- [dto.ts:1-41](../../../src/modules/user-profile/dto.ts#L1-L41)
- [repo.ts:65-69](../../../src/modules/user-profile/repo.ts#L65-L69)
- [service.ts:58-63](../../../src/modules/user-profile/service.ts#L58-L63)
- [user.service.ts:489-543](../../../src/modules/user/service.ts#L489-L543)

## Conclusion

The user profile management feature provides a robust, validated, and transactionally consistent mechanism for maintaining personal and demographic data. It integrates seamlessly with language preferences and aligns with broader user management workflows, including verification and visibility controls. The modular design ensures maintainability, while the DTOs, enums, and repository patterns enforce data integrity and performance.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Endpoints

- PATCH /personal-details
  - Description: Update personal details including demographics and languages.
  - Authentication: Required.
  - Request body: PersonalDetailsDTO.
  - Responses:
    - 200 OK: { message, result: formatted profile }.
    - 400 Bad Request: Validation errors.
    - 500 Internal Server Error: Transaction failure or internal error.

**Section sources**

- [route.ts:8-12](../../../src/modules/user-profile/route.ts#L8-L12)
- [controller.ts:7-23](../../../src/modules/user-profile/controller.ts#L7-L23)
- [dto.ts:1-41](../../../src/modules/user-profile/dto.ts#L1-L41)

### Example Scenarios

- Profile creation:
  - Occurs via saveUserProfile during onboarding; uses insert-or-update by user_id.
- Profile editing:
  - PATCH /personal-details updates demographics and languages within a transaction.
- Verification:
  - POST /verify validates faces and compares images, then marks the user as verified and invalidates caches.

**Section sources**

- [service.ts:10-30](../../../src/modules/user-profile/service.ts#L10-L30)
- [service.ts:32-64](../../../src/modules/user-profile/service.ts#L32-L64)
- [user.service.ts:248-546](../../../src/modules/user/service.ts#L248-L546)

### Privacy and Visibility

- Gender and other sensitive fields are omitted from user responses when set to prefer-not-to-say.
- Fields marked as skip_for_now are excluded from personal details to respect user preferences.

**Section sources**

- [mapper.ts:23-46](../../../src/modules/user/mapper.ts#L23-L46)
- [constants.ts:10-16](../../../src/constants.ts#L10-L16)
- [enums.ts:1-31](../../../src/modules/user-profile/enums.ts#L1-L31)
