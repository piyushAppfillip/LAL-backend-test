# User Profile Management

<cite>
**Referenced Files in This Document**
- [model.ts](file://src/modules/user-profile/model.ts)
- [dto.ts](file://src/modules/user-profile/dto.ts)
- [service.ts](file://src/modules/user-profile/service.ts)
- [controller.ts](file://src/modules/user-profile/controller.ts)
- [repo.ts](file://src/modules/user-profile/repo.ts)
- [route.ts](file://src/modules/user-profile/route.ts)
- [enums.ts](file://src/modules/user-profile/enums.ts)
- [message.ts](file://src/modules/user-profile/message.ts)
- [user.model.ts](file://src/modules/user/model.ts)
- [user-photo.model.ts](file://src/modules/user-photo/model.ts)
- [user-photo.service.ts](file://src/modules/user-photo/service.ts)
- [dating-preference.model.ts](file://src/modules/dating-preference/model.ts)
- [lifestyle-preference.model.ts](file://src/modules/lifestyle-preference/model.ts)
- [constants.ts](file://src/constants.ts)
- [user.repo.ts](file://src/modules/user/repo.ts)
- [interest.model.ts](file://src/modules/interest/model.ts)
- [interest.repo.ts](file://src/modules/interest/repo.ts)
- [interest.service.ts](file://src/modules/interest/service.ts)
- [language.model.ts](file://src/modules/language/model.ts)
- [language.service.ts](file://src/modules/language/service.ts)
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
This document describes the user profile management functionality, focusing on profile creation, modification, and validation. It covers personal information, physical attributes, lifestyle preferences, and profile completeness tracking. It also documents the profile entity structure, field relationships, business rules for updates, integration with preference systems, profile visibility controls, profile completion scoring, API specifications, request schemas, validation requirements, profile photo associations, profile status management, and profile search optimization. Examples of update workflows, validation scenarios, and error handling patterns are included.

## Project Structure
The user profile feature is implemented as a cohesive module with clear separation of concerns:
- Model defines the database entity and relationships.
- DTO validates incoming requests.
- Service encapsulates business logic and transactions.
- Repository abstracts persistence operations.
- Controller exposes HTTP endpoints.
- Route wires endpoints to controllers and DTO validation.
- Enums define allowed values for enumerated fields.
- Messages provide localized success responses.
- Integrations include user photos, dating preferences, lifestyle preferences, interests, and languages.

```mermaid
graph TB
subgraph "User Profile Module"
M["UserProfile Model"]
D["PersonalDetailsDTO"]
S["UserProfileService"]
R["UserProfileRepository"]
C["UserProfileController"]
RT["Route"]
E["Enums"]
MSG["Messages"]
end
subgraph "Related Modules"
U["User Model"]
UPH["UserPhoto Model"]
DP["DatingPreference Model"]
LP["LifestylePreference Model"]
INT["Interest Model"]
LANG["Language Model"]
end
RT --> C
C --> S
S --> R
S --> LANG
R --> M
M --> U
S --> UPH
S --> DP
S --> LP
S --> INT
D --> S
E --> D
MSG --> C
```

**Diagram sources**
- [model.ts](file://src/modules/user-profile/model.ts#L1-L48)
- [dto.ts](file://src/modules/user-profile/dto.ts#L1-L41)
- [service.ts](file://src/modules/user-profile/service.ts#L1-L86)
- [repo.ts](file://src/modules/user-profile/repo.ts#L1-L74)
- [controller.ts](file://src/modules/user-profile/controller.ts#L1-L20)
- [route.ts](file://src/modules/user-profile/route.ts#L1-L15)
- [enums.ts](file://src/modules/user-profile/enums.ts#L1-L31)
- [message.ts](file://src/modules/user-profile/message.ts#L1-L9)
- [user.model.ts](file://src/modules/user/model.ts#L1-L86)
- [user-photo.model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [dating-preference.model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [lifestyle-preference.model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [interest.model.ts](file://src/modules/interest/model.ts#L1-L15)
- [language.model.ts](file://src/modules/language/model.ts#L1-L15)

**Section sources**
- [model.ts](file://src/modules/user-profile/model.ts#L1-L48)
- [dto.ts](file://src/modules/user-profile/dto.ts#L1-L41)
- [service.ts](file://src/modules/user-profile/service.ts#L1-L86)
- [repo.ts](file://src/modules/user-profile/repo.ts#L1-L74)
- [controller.ts](file://src/modules/user-profile/controller.ts#L1-L20)
- [route.ts](file://src/modules/user-profile/route.ts#L1-L15)
- [enums.ts](file://src/modules/user-profile/enums.ts#L1-L31)
- [message.ts](file://src/modules/user-profile/message.ts#L1-L9)
- [user.model.ts](file://src/modules/user/model.ts#L1-L86)
- [user-photo.model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [dating-preference.model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [lifestyle-preference.model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [interest.model.ts](file://src/modules/interest/model.ts#L1-L15)
- [language.model.ts](file://src/modules/language/model.ts#L1-L15)

## Core Components
- UserProfile entity: Stores personal and physical attributes linked to a single User via a one-to-one relationship.
- PersonalDetailsDTO: Validates and transforms incoming personal details update payload.
- UserProfileService: Orchestrates profile updates, manages transactions, and coordinates with language preferences.
- UserProfileRepository: Handles insert/update operations with upsert semantics and targeted partial updates.
- UserProfileController: Exposes endpoint for updating personal details and returns localized success messages.
- Route: Defines the PATCH endpoint for personal details with DTO validation middleware.
- Enums: Define allowed values for body type, relationship status, children preference, and height units.
- Messages: Provides localized success messages for responses.

Key responsibilities:
- Validation: DTO ensures required fields and enumerated values are present and correct.
- Transactions: Service wraps language and profile updates in a transaction to maintain consistency.
- Upsert: Repository supports saving/updating profile records with conflict resolution.
- Formatting: Service normalizes response shape for client consumption.

**Section sources**
- [model.ts](file://src/modules/user-profile/model.ts#L1-L48)
- [dto.ts](file://src/modules/user-profile/dto.ts#L1-L41)
- [service.ts](file://src/modules/user-profile/service.ts#L1-L86)
- [repo.ts](file://src/modules/user-profile/repo.ts#L1-L74)
- [controller.ts](file://src/modules/user-profile/controller.ts#L1-L20)
- [route.ts](file://src/modules/user-profile/route.ts#L1-L15)
- [enums.ts](file://src/modules/user-profile/enums.ts#L1-L31)
- [message.ts](file://src/modules/user-profile/message.ts#L1-L9)

## Architecture Overview
The profile update flow integrates with language preferences and maintains transactional integrity. The route validates input, controller delegates to service, service updates languages and profile, and repository persists changes.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route"
participant Controller as "UserProfileController"
participant Service as "UserProfileService"
participant LangSvc as "LanguageService"
participant Repo as "UserProfileRepository"
Client->>Route : "PATCH /personal-details" with PersonalDetailsDTO
Route->>Controller : "updatePersonalDetails()"
Controller->>Service : "updatePersonalDetails(userId, data)"
Service->>LangSvc : "saveLanguages({userId, languages}, manager)"
LangSvc-->>Service : "void"
Service->>Repo : "updatePersonalDetailsByUserId(userId, fields, manager)"
Repo-->>Service : "UserProfile"
Service-->>Controller : "formatted result"
Controller-->>Client : "200 OK with localized message"
```

**Diagram sources**
- [route.ts](file://src/modules/user-profile/route.ts#L1-L15)
- [controller.ts](file://src/modules/user-profile/controller.ts#L1-L20)
- [service.ts](file://src/modules/user-profile/service.ts#L1-L86)
- [repo.ts](file://src/modules/user-profile/repo.ts#L1-L74)
- [dto.ts](file://src/modules/user-profile/dto.ts#L1-L41)

## Detailed Component Analysis

### UserProfile Entity
The UserProfile entity captures personal and physical attributes and links to a User. It includes:
- Identity: UUID primary key.
- Association: OneToOne with User on user_id.
- Personal: bio, occupation, date of birth, gender.
- Physical: height, unit.
- Preferences: body type, relationship status, children preference.

Constraints and relationships:
- GenderEnum is enforced via enum.
- Height unit is constrained to cm or ft.
- Relationship status and children preference are optional enums.
- Body type is optional.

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
class UserProfile {
+string id
+string bio
+number height
+string unit
+date dateOfBirth
+string occupation
+string gender
+string bodyType
+string relationshipStatus
+string childrenPreference
}
UserProfile --> User : "OneToOne(user_id)"
```

**Diagram sources**
- [model.ts](file://src/modules/user-profile/model.ts#L1-L48)
- [user.model.ts](file://src/modules/user/model.ts#L1-L86)

**Section sources**
- [model.ts](file://src/modules/user-profile/model.ts#L1-L48)
- [user.model.ts](file://src/modules/user/model.ts#L1-L86)

### PersonalDetailsDTO Validation
Validation rules ensure data integrity:
- Body type: Required enum value from BodyTypeEnum.
- Relationship status: Required enum value from RelationshipStatusEnum.
- Children preference: Required enum value from ChildrenEnum.
- Height: Required numeric value.
- Unit: Required enum value from HeightUnit.
- Languages: Non-empty array of trimmed, lowercased strings.

These rules prevent invalid or malformed inputs during profile personal details updates.

**Section sources**
- [dto.ts](file://src/modules/user-profile/dto.ts#L1-L41)
- [enums.ts](file://src/modules/user-profile/enums.ts#L1-L31)

### UserProfileService Business Logic
Responsibilities:
- saveUserProfile: Inserts or updates a profile record for a given user with basic fields.
- updatePersonalDetails: Coordinates language and profile updates in a transaction, then formats the response.
- formatProfileResponse: Normalizes returned fields for client consumption.

Transactions:
- Uses a TypeORM query runner to wrap language and profile updates.
- Commits on success, rolls back on errors, and releases the runner.

Integration points:
- LanguageService: Persists user languages associated with the user.
- UserProfileRepository: Performs partial updates for personal details.

**Section sources**
- [service.ts](file://src/modules/user-profile/service.ts#L1-L86)
- [language.service.ts](file://src/modules/language/service.ts#L1-L17)

### UserProfileRepository Persistence
Capabilities:
- save: Insert or update profile records with upsert semantics on user_id, returning the inserted/updated row.
- updatePersonalDetailsByUserId: Partially update allowed fields for a user, throwing if not found.

Upsert behavior:
- Uses OR UPDATE to merge changes on user_id conflict.

Partial update:
- Only provided fields are set, preventing unintended resets.

Error handling:
- Throws when no rows are affected by the update.

**Section sources**
- [repo.ts](file://src/modules/user-profile/repo.ts#L1-L74)

### UserProfileController and Route
- Route: Exposes PATCH /personal-details with validation middleware.
- Controller: Extracts user ID from request, retrieves language code, calls service, and returns a localized success message.

Middleware:
- validateDTO(PersonalDetailsDTO) ensures request body conforms to validation rules before invoking controller.

**Section sources**
- [route.ts](file://src/modules/user-profile/route.ts#L1-L15)
- [controller.ts](file://src/modules/user-profile/controller.ts#L1-L20)
- [message.ts](file://src/modules/user-profile/message.ts#L1-L9)

### Enums and Allowed Values
Enumerations define allowed values for profile fields:
- BodyTypeEnum: slim, athletic, average, curvy, muscular, plus_size, skip_for_now.
- RelationshipStatusEnum: single, divorced, widowed, separated, skip_for_now.
- ChildrenEnum: yes, no, maybe, open_to_discussion, skip_for_now.
- HeightUnit: cm, ft.

These enums are referenced by both the model and DTO to enforce domain constraints.

**Section sources**
- [enums.ts](file://src/modules/user-profile/enums.ts#L1-L31)
- [model.ts](file://src/modules/user-profile/model.ts#L1-L48)
- [dto.ts](file://src/modules/user-profile/dto.ts#L1-L41)

### Integration with Preference Systems
- DatingPreference: Stores min/max age, interested_in, and looking_for for matching logic.
- LifestylePreference: Stores smoking, political views, diet, and workout routine.
- Interests and Languages: Managed via dedicated models and repositories/services; persisted through LanguageService and InterestService.

These integrations enable comprehensive user profiles used for matching and filtering.

**Section sources**
- [dating-preference.model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [lifestyle-preference.model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [interest.model.ts](file://src/modules/interest/model.ts#L1-L15)
- [interest.repo.ts](file://src/modules/interest/repo.ts#L1-L52)
- [interest.service.ts](file://src/modules/interest/service.ts#L1-L17)
- [language.model.ts](file://src/modules/language/model.ts#L1-L15)
- [language.service.ts](file://src/modules/language/service.ts#L1-L17)

### Profile Photo Associations
- UserPhoto entity: Links photos to a user with S3 key, primary flag, and verification status.
- UserPhotoService: Provides methods to save photos, fetch profile and verified pictures, and return combined results.

Profile picture retrieval:
- userPhotoService.getProfilePictureByUserId(userId) returns the primary photo.
- userPhotoService.getVerifiedPictureByUserId(userId) returns the verified photo.
- userPhotoService.getProfileAndVerifiedPicturesByUserId(userId) returns both.

These are used by the user repository queries to enrich active user profiles with photo URLs.

**Section sources**
- [user-photo.model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [user-photo.service.ts](file://src/modules/user-photo/service.ts#L1-L30)
- [user.repo.ts](file://src/modules/user/repo.ts#L197-L324)

### Profile Visibility Controls and Status Management
Visibility and status flags:
- User entity includes isVerified, isSuspended, isOnboarded, and notification toggles.
- UserPhoto includes isPrimary and isVerified flags affecting visibility and presentation.

Search and filtering:
- User repository queries filter by isSuspended = false and isVerified = true for active listings.
- Matching pipeline excludes removed users and respects blocking relationships.

These controls ensure only eligible profiles appear in search and matches.

**Section sources**
- [user.model.ts](file://src/modules/user/model.ts#L1-L86)
- [user-photo.model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [user.repo.ts](file://src/modules/user/repo.ts#L341-L509)

### Profile Search Optimization
Optimized queries:
- Aggregation of interests, languages, lifestyle preferences, dating preferences, prompts, and photos in a single query per user.
- Filtering by interested_in, age range, and height (with unit-aware conversion).
- Pagination support with window functions for totalCount.

Performance considerations:
- JOINs and GROUP BY aggregate related data efficiently.
- Conditional expressions handle unit conversions and selective joins for photos.

**Section sources**
- [user.repo.ts](file://src/modules/user/repo.ts#L341-L509)

### Profile Completion Scoring
Scoring mechanism:
- Not implemented in the current codebase.
- Recommendation: Compute a percentage score based on presence of bio, height/unit, date_of_birth, occupation, gender, body_type, relationship_status, children_preference, languages, interests, lifestyle preferences, and photos.

Benefits:
- Enables visibility ranking and onboarding nudges.
- Supports targeted messaging to encourage profile completion.

[No sources needed since this section proposes a recommendation not present in the codebase]

## Dependency Analysis
The user profile module depends on:
- User entity for identity and status.
- Language and Interest services for associated preferences.
- UserPhoto service for photo metadata.
- Enumerations for validation and UI consistency.

```mermaid
graph LR
DTO["PersonalDetailsDTO"] --> SVC["UserProfileService"]
SVC --> REPO["UserProfileRepository"]
SVC --> LANG["LanguageService"]
SVC --> UPH["UserPhotoService"]
REPO --> ENT["UserProfile Entity"]
ENT --> USER["User Entity"]
SVC --> DPREF["DatingPreference"]
SVC --> LPREF["LifestylePreference"]
SVC --> INT["Interest"]
ENUM["Enums"] --> DTO
```

**Diagram sources**
- [dto.ts](file://src/modules/user-profile/dto.ts#L1-L41)
- [service.ts](file://src/modules/user-profile/service.ts#L1-L86)
- [repo.ts](file://src/modules/user-profile/repo.ts#L1-L74)
- [model.ts](file://src/modules/user-profile/model.ts#L1-L48)
- [user.model.ts](file://src/modules/user/model.ts#L1-L86)
- [user-photo.service.ts](file://src/modules/user-photo/service.ts#L1-L30)
- [dating-preference.model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [lifestyle-preference.model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [interest.model.ts](file://src/modules/interest/model.ts#L1-L15)
- [enums.ts](file://src/modules/user-profile/enums.ts#L1-L31)

**Section sources**
- [dto.ts](file://src/modules/user-profile/dto.ts#L1-L41)
- [service.ts](file://src/modules/user-profile/service.ts#L1-L86)
- [repo.ts](file://src/modules/user-profile/repo.ts#L1-L74)
- [model.ts](file://src/modules/user-profile/model.ts#L1-L48)
- [user.model.ts](file://src/modules/user/model.ts#L1-L86)
- [user-photo.service.ts](file://src/modules/user-photo/service.ts#L1-L30)
- [dating-preference.model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [lifestyle-preference.model.ts](file://src/modules/lifestyle-preference/model.ts#L1-L27)
- [interest.model.ts](file://src/modules/interest/model.ts#L1-L15)
- [enums.ts](file://src/modules/user-profile/enums.ts#L1-L31)

## Performance Considerations
- Transaction batching: Group related writes (languages + profile) reduces round-trips.
- Upsert strategy: Using OR UPDATE avoids separate existence checks.
- Aggregated queries: Single queries fetch profile, preferences, photos, and lists, minimizing N+1 problems.
- Filtering early: Apply filters (age, height, interested_in) in SQL to reduce result sets.
- Indexing: Consider adding indexes on frequently filtered columns (e.g., user_id, is_verified, is_suspended).

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Validation failures: Ensure all required fields are present and enum values match allowed sets.
- Profile not found: updatePersonalDetails throws when no profile exists for the user; verify user_id and profile creation.
- Transaction errors: Rollback occurs on exceptions; check language and profile update steps for failures.
- Missing photos: Verify isPrimary and isVerified flags; use appropriate service methods to retrieve profile or verified pictures.

**Section sources**
- [repo.ts](file://src/modules/user-profile/repo.ts#L65-L67)
- [service.ts](file://src/modules/user-profile/service.ts#L58-L63)

## Conclusion
The user profile management system provides a robust foundation for storing and updating personal and physical attributes, integrating with language preferences and preference modules. The design emphasizes validation, transactional integrity, and efficient querying. Extending the system with profile completion scoring and enhanced visibility controls would further improve user engagement and matching quality.

## Appendices

### API Specifications

- Base Path: /api/user-profile
- Content-Type: application/json

Endpoints
- PATCH /personal-details
  - Description: Update personal details including physical attributes and languages.
  - Authentication: Required (user context).
  - Request Schema (PersonalDetailsDTO):
    - bodyType: string (required; enum)
    - relationshipStatus: string (required; enum)
    - childrenPreference: string (required; enum)
    - height: number (required; positive)
    - unit: string (required; enum: cm, ft)
    - languages: string[] (required; non-empty; each trimmed and lowercased)
  - Responses:
    - 200 OK: {
        message: string,
        result: {
          profile: {
            id: string,
            userId: string,
            bio: string,
            height: number,
            unit: string,
            dateOfBirth: date,
            occupation: string,
            gender: string,
            bodyType: string,
            relationshipStatus: string,
            childrenPreference: string
          }
        }
      }
    - 400 Bad Request: Validation errors with field-specific messages.
    - 500 Internal Server Error: Transaction rollback or persistence failure.

**Section sources**
- [route.ts](file://src/modules/user-profile/route.ts#L1-L15)
- [dto.ts](file://src/modules/user-profile/dto.ts#L1-L41)
- [controller.ts](file://src/modules/user-profile/controller.ts#L1-L20)
- [message.ts](file://src/modules/user-profile/message.ts#L1-L9)

### Validation Scenarios
- Missing required fields: bodyType, relationshipStatus, childrenPreference, height, unit, languages.
- Invalid enum values: Any value outside defined enums.
- Empty languages array: Should fail validation.
- Non-numeric height: Should fail validation.

**Section sources**
- [dto.ts](file://src/modules/user-profile/dto.ts#L1-L41)

### Error Handling Patterns
- DTO validation: Immediate rejection with field-specific messages.
- Transaction rollback: On any error during language/profile updates.
- Profile not found: Explicit error thrown when update affects zero rows.

**Section sources**
- [service.ts](file://src/modules/user-profile/service.ts#L58-L63)
- [repo.ts](file://src/modules/user-profile/repo.ts#L65-L67)

### Profile Update Workflows
- Workflow 1: Update personal details
  - Validate DTO.
  - Save languages (if provided).
  - Update profile fields.
  - Commit transaction and return formatted result.

- Workflow 2: Upsert profile on initial creation
  - Save profile with user association.
  - On subsequent updates, upsert merges changes.

**Section sources**
- [service.ts](file://src/modules/user-profile/service.ts#L10-L30)
- [service.ts](file://src/modules/user-profile/service.ts#L32-L64)
- [repo.ts](file://src/modules/user-profile/repo.ts#L12-L37)

### Profile Photo Retrieval Examples
- Get profile picture: userPhotoService.getProfilePictureByUserId(userId)
- Get verified picture: userPhotoService.getVerifiedPictureByUserId(userId)
- Get both: userPhotoService.getProfileAndVerifiedPicturesByUserId(userId)

**Section sources**
- [user-photo.service.ts](file://src/modules/user-photo/service.ts#L14-L26)

### Profile Search Filters
- Supported filters:
  - interestedIn: gender filter (everyone, male, female, prefer_not_to_say)
  - minAge/maxAge: age range
  - minHeightCm/maxHeightCm: height range in cm
  - minHeightFt/maxHeightFt: height range in ft
- Pagination: page parameter with fixed limit.

**Section sources**
- [user.repo.ts](file://src/modules/user/repo.ts#L354-L509)