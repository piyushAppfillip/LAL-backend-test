# Core User Operations

<cite>
**Referenced Files in This Document**
- [controller.ts](file://src/modules/user/controller.ts)
- [service.ts](file://src/modules/user/service.ts)
- [repo.ts](file://src/modules/user/repo.ts)
- [model.ts](file://src/modules/user/model.ts)
- [dto.ts](file://src/modules/user/dto.ts)
- [route.ts](file://src/modules/user/route.ts)
- [enums.ts](file://src/modules/user/enums.ts)
- [message.ts](file://src/modules/user/message.ts)
- [middleware.ts](file://src/modules/user/middleware.ts)
- [mapper.ts](file://src/modules/user/mapper.ts)
- [constants.ts](file://src/constants.ts)
- [openapi.yaml](file://openapi.yaml)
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
This document describes the core user operations in the Look-A-Like Match platform. It focuses on user registration, profile retrieval, user history tracking, and onboarding completion. It explains the controller-service-repository pattern, data validation processes, business logic flow, API specifications, authentication requirements, user entity structure, field definitions, validation rules, pagination patterns, error handling strategies, and internationalization support.

## Project Structure
The user module follows a layered architecture:
- Routes define HTTP endpoints and bind them to controllers.
- Controllers handle HTTP requests, extract parameters, and delegate to services.
- Services encapsulate business logic, orchestrate repositories, and coordinate external integrations.
- Repositories manage database queries and transactions.
- DTOs validate and transform request payloads.
- Enums, messages, and mappers standardize behavior and responses.
- Middleware handles cross-cutting concerns like file uploads and S3 cleanup.

```mermaid
graph TB
subgraph "HTTP Layer"
R["Routes<br/>route.ts"]
C["Controllers<br/>controller.ts"]
end
subgraph "Business Layer"
S["Services<br/>service.ts"]
M["Mappers<br/>mapper.ts"]
end
subgraph "Persistence Layer"
Repo["Repositories<br/>repo.ts"]
Model["Model<br/>model.ts"]
end
subgraph "Validation & Config"
DTO["DTOs<br/>dto.ts"]
Enums["Enums<br/>enums.ts"]
Msg["Messages<br/>message.ts"]
Const["Constants<br/>constants.ts"]
end
R --> C
C --> S
S --> Repo
S --> M
Repo --> Model
C --> DTO
S --> DTO
S --> Enums
S --> Msg
S --> Const
```

**Diagram sources**
- [route.ts](file://src/modules/user/route.ts#L1-L35)
- [controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [service.ts](file://src/modules/user/service.ts#L1-L561)
- [repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [model.ts](file://src/modules/user/model.ts#L1-L86)
- [dto.ts](file://src/modules/user/dto.ts#L1-L79)
- [enums.ts](file://src/modules/user/enums.ts#L1-L6)
- [message.ts](file://src/modules/user/message.ts#L1-L102)
- [constants.ts](file://src/constants.ts#L1-L107)

**Section sources**
- [route.ts](file://src/modules/user/route.ts#L1-L35)
- [controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [service.ts](file://src/modules/user/service.ts#L1-L561)
- [repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [model.ts](file://src/modules/user/model.ts#L1-L86)
- [dto.ts](file://src/modules/user/dto.ts#L1-L79)
- [enums.ts](file://src/modules/user/enums.ts#L1-L6)
- [message.ts](file://src/modules/user/message.ts#L1-L102)
- [constants.ts](file://src/constants.ts#L1-L107)

## Core Components
- Controller: Exposes endpoints for user details retrieval, user history, onboarding, profile picture upload, and identity verification. It extracts language preferences, validates inputs, and delegates to the service layer.
- Service: Implements business logic, orchestrates validations, coordinates external services (AWS Rekognition, S3), manages transactions, and formats responses.
- Repository: Encapsulates SQL queries and transactions for user-related persistence operations.
- DTO: Validates incoming payloads for onboarding and other operations.
- Mapper: Transforms raw database results into standardized user response objects.
- Enums: Defines categories for history filtering.
- Messages: Provides localized success and error messages.
- Constants: Supplies shared utilities like gender enums and unit conversions.

**Section sources**
- [controller.ts](file://src/modules/user/controller.ts#L9-L180)
- [service.ts](file://src/modules/user/service.ts#L40-L561)
- [repo.ts](file://src/modules/user/repo.ts#L7-L866)
- [dto.ts](file://src/modules/user/dto.ts#L1-L79)
- [mapper.ts](file://src/modules/user/mapper.ts#L1-L76)
- [enums.ts](file://src/modules/user/enums.ts#L1-L6)
- [message.ts](file://src/modules/user/message.ts#L1-L102)
- [constants.ts](file://src/constants.ts#L8-L14)

## Architecture Overview
The user operations follow a clean controller-service-repository pattern with explicit separation of concerns. Controllers handle HTTP concerns, services encapsulate business logic, and repositories manage persistence. Validation occurs via DTOs and service-level checks. Internationalization is supported through localized messages and dynamic query language selection.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route"
participant Ctrl as "UserController"
participant Svc as "UserService"
participant Repo as "UserRepository"
participant Ext as "External Services"
Client->>Route : HTTP Request
Route->>Ctrl : Invoke handler
Ctrl->>Svc : Call business method
Svc->>Repo : Execute query/transaction
Svc->>Ext : Optional external calls (e.g., Rekognition)
Repo-->>Svc : Raw data
Svc-->>Ctrl : Business result
Ctrl-->>Client : JSON response with localized message
```

**Diagram sources**
- [route.ts](file://src/modules/user/route.ts#L10-L33)
- [controller.ts](file://src/modules/user/controller.ts#L10-L176)
- [service.ts](file://src/modules/user/service.ts#L77-L256)
- [repo.ts](file://src/modules/user/repo.ts#L197-L324)

## Detailed Component Analysis

### Controller Responsibilities
- getUserDetails: Retrieves the authenticated user’s profile and sends a localized success message.
- getUserDetailsById: Retrieves another user’s profile with optional notification logic when enabled.
- getUsersWithSimilarFaces: Filters and paginates users based on facial similarity and preferences.
- getHistory: Aggregates user interaction history with counts and pagination.
- onboarding: Completes onboarding by updating location, saving profile, and interests.
- uploadProfilePictures: Validates and uploads profile and additional images.
- verifyUser: Verifies identity using facial comparison and marks user as verified and onboarded.

Key behaviors:
- Language detection via headers for localized messages.
- Pagination defaults to page 1 with fixed page size.
- File upload middleware deletes old images before new uploads.
- Specific error handling for external processing failures.

**Section sources**
- [controller.ts](file://src/modules/user/controller.ts#L10-L176)
- [middleware.ts](file://src/modules/user/middleware.ts#L6-L20)

### Service Layer Logic
- getUserDetailsById: Validates existence and suspension status, optionally triggers profile view notifications, and transforms the result.
- getUsersWithSimilarFaces: Requires verified profile picture, performs face search, filters by preferences, and formats results with pagination.
- getHistory: Builds counts for matches, likes, and liked-me, aggregates history items, and paginates.
- completeOnboarding: Executes a transaction to update location, save profile, and interests.
- uploadProfilePictures: Validates files, ensures face presence in profile picture, prepares photo data, and saves photos.
- verifyUser: Validates eligibility, detects faces, compares faces via Rekognition, persists verified image, updates statuses, invalidates caches, and returns similarity score.

Validation and error handling:
- Throws BadRequestException for missing or invalid inputs.
- Converts specific external errors into user-friendly messages.
- Uses localized messages for success and error responses.

Pagination:
- Fixed page size of 10 across all paginated endpoints.
- Calculates total pages and hasNextPage/hasPrevPage flags.

**Section sources**
- [service.ts](file://src/modules/user/service.ts#L77-L256)
- [service.ts](file://src/modules/user/service.ts#L408-L489)
- [service.ts](file://src/modules/user/service.ts#L263-L366)

### Repository Queries
- findActiveUserById: Joins users with profiles, interests, languages, lifestyle preferences, dating preferences, prompts, and photos; supports language-specific prompt questions; includes unread counters.
- findActiveUsersById: Filters users by gender, age, and height; excludes blocked users and reactions; orders by provided similarity order.
- findUserHistory: Aggregates reactions and matches, computes counts, and paginates results.
- findUserAndProfilePictureById/findUserAndVerifiedPictureById: Fetches user with primary or verified photo metadata.
- findFcmTokenByUserId/updateFcmTokenByEmail/updatePasswordByEmail/save/updateLocationById/updateIsVerifiedById/updateIsOnboardedById: Standard persistence operations.

SQL features:
- Dynamic language selection for prompt questions.
- Window functions for pagination totals.
- JSON aggregation for collections (interests, languages, photos, prompts).
- Conditional joins and filters for privacy and preferences.

**Section sources**
- [repo.ts](file://src/modules/user/repo.ts#L197-L324)
- [repo.ts](file://src/modules/user/repo.ts#L341-L509)
- [repo.ts](file://src/modules/user/repo.ts#L644-L810)
- [repo.ts](file://src/modules/user/repo.ts#L812-L862)

### DTOs and Validation
- OnboardingDTO: Enforces nested LocationDTO and ProfileDTO, validates interests array, trims and normalizes interest strings.
- ProfileDTO: Bio length constraints, date of birth validation, occupation and gender requirements.
- LocationDTO: Country required and trimmed; city/state optional but present in payload.
- CreateLivenessSessionDto: Optional client request token with length limits.

Validation pipeline:
- DTOs validated via middleware before reaching controllers/services.
- Additional runtime validations in services (e.g., face detection, eligibility checks).

**Section sources**
- [dto.ts](file://src/modules/user/dto.ts#L18-L70)
- [route.ts](file://src/modules/user/route.ts#L17-L29)

### User Entity Structure
- Columns include identifiers, credentials, authentication type, location, onboarding/verification flags, notification preferences, creation timestamp, and foreign keys.
- Associations: Role (many-to-one), Interests (many-to-many), Languages (many-to-many).

Constraints and defaults:
- Unique email, UUID primary key.
- Boolean flags default to false except notification preferences default to true.
- Role association required.

**Section sources**
- [model.ts](file://src/modules/user/model.ts#L20-L85)

### API Specifications

#### Authentication
- Security scheme: Bearer JWT.
- All user endpoints require authentication except public auth endpoints.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L11-L12)
- [openapi.yaml](file://openapi.yaml#L217-L235)

#### Endpoints

- GET /user/details
  - Description: Retrieve authenticated user’s profile.
  - Responses: 200 with user object.
  - Notes: Uses language header for localized messages.

- GET /user/details/{id}
  - Description: Retrieve another user’s profile.
  - Path parameters: id (string, required).
  - Responses: 200 with user object.

- GET /user/history
  - Description: Retrieve user history with counts and pagination.
  - Query parameters:
    - page (integer, default 1)
    - name (string)
    - category (string enum: liked, like_me, matches)
  - Responses: 200 with history data and pagination.

- GET /user/similar-faces
  - Description: Find users with similar faces.
  - Query parameters:
    - page (integer, default 1)
    - interestedIn (string)
    - minAge/maxAge (integers)
    - minHeight/maxHeight (integers)
  - Responses: 200 with similar users and pagination.

- POST /user/onboarding
  - Description: Complete onboarding with location, profile, and interests.
  - Request body: OnboardingDTO.
  - Responses: 200 with message and result.

- PUT /user/pictures/upload
  - Description: Upload profile picture and additional images.
  - Form fields:
    - profilePicture (single file)
    - images (multiple files)
  - Responses: 200 with message and result.

- POST /user/verify
  - Description: Verify identity via uploaded image.
  - Form field: image (single file).
  - Responses: 200 with similarity score.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L236-L333)
- [route.ts](file://src/modules/user/route.ts#L10-L33)

#### Request/Response Schemas

- OnboardingDTO
  - location: { country, city, state }
  - profile: { bio, dateOfBirth, occupation, gender }
  - interests: string[]
  - Validation: Nested DTOs, array not empty, interest normalization.

- User Details Response
  - Fields include user identity, profile, personal details, interests, languages, lifestyle preferences, dating preferences, prompts, photos, and counters.
  - Nullability: Some fields may be null depending on data availability.

- History Response
  - data.history: Array of items with category, id, createdAt, isMatch, matchScore, and user details.
  - data.counts: { likedCount, likeMeCount, matchesCount }
  - pagination: { page, pageSize, total, totalPages, hasNextPage, hasPrevPage }

- Similar Faces Response
  - data: Array of users with matchScore and standard user fields.
  - pagination: Same structure as history.

- Verification Response
  - similarity: Number indicating face match confidence.

**Section sources**
- [dto.ts](file://src/modules/user/dto.ts#L53-L70)
- [mapper.ts](file://src/modules/user/mapper.ts#L4-L75)
- [service.ts](file://src/modules/user/service.ts#L440-L489)
- [service.ts](file://src/modules/user/service.ts#L408-L438)

### Business Logic Flow

#### Onboarding Completion
```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route"
participant Ctrl as "UserController"
participant Svc as "UserService"
participant Prof as "UserProfileService"
participant Int as "InterestService"
participant Repo as "UserRepository"
Client->>Route : POST /user/onboarding
Route->>Ctrl : validateDTO(OnboardingDTO)
Ctrl->>Svc : completeOnboarding(userId, data)
Svc->>Repo : updateLocationById(userId, location)
Svc->>Prof : saveUserProfile({userId, ...profile})
Svc->>Int : saveInterests({userId, interests})
Svc-->>Ctrl : {user, profile}
Ctrl-->>Client : 200 with localized message
```

**Diagram sources**
- [route.ts](file://src/modules/user/route.ts#L17-L17)
- [controller.ts](file://src/modules/user/controller.ts#L107-L123)
- [service.ts](file://src/modules/user/service.ts#L174-L192)

#### Similar Faces Discovery
```mermaid
flowchart TD
Start(["Start"]) --> LoadUser["Load user with verified picture"]
LoadUser --> ValidateVerified{"Has verified picture?"}
ValidateVerified --> |No| Error["Throw validation error"]
ValidateVerified --> |Yes| Detect["Rekognition search similar faces"]
Detect --> FetchUsers["Fetch active users by IDs with filters"]
FetchUsers --> Format["Format response with pagination"]
Format --> End(["End"])
Error --> End
```

**Diagram sources**
- [service.ts](file://src/modules/user/service.ts#L132-L150)
- [repo.ts](file://src/modules/user/repo.ts#L341-L509)

#### Identity Verification
```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route"
participant Ctrl as "UserController"
participant Svc as "UserService"
participant Photo as "UserPhotoService"
participant Rek as "RekognitionUtil"
participant S3 as "S3Util"
participant Repo as "UserRepository"
Client->>Route : POST /user/verify
Route->>Ctrl : uploadMemory.single("image")
Ctrl->>Svc : verifyUser(userId, file)
Svc->>Photo : getProfileAndVerifiedPicturesByUserId(userId)
Svc->>Svc : validateVerificationEligibility
Svc->>Svc : validateVerificationImageHasFace
Svc->>Rek : compareFace(sourceImageKey, verificationImageBuffer)
Svc->>S3 : uploadFile(users/{userId}/verification)
Svc->>Photo : saveVerifiedPicture({isVerified : true})
Svc->>Repo : updateIsVerifiedById(userId)
Svc->>Repo : updateIsOnboardedById(userId)
Svc-->>Ctrl : {similarity}
Ctrl-->>Client : 200 with localized message
```

**Diagram sources**
- [route.ts](file://src/modules/user/route.ts#L32-L32)
- [controller.ts](file://src/modules/user/controller.ts#L151-L176)
- [service.ts](file://src/modules/user/service.ts#L210-L256)

## Dependency Analysis
- Controllers depend on services and utilities for localization and headers.
- Services depend on repositories, DTOs, mappers, external utilities, and constants.
- Repositories depend on TypeORM DataSource and SQL queries.
- DTOs depend on class-validator and class-transformer.
- Enums and messages are shared across services and controllers.
- Middleware depends on services and utilities for S3 cleanup.

```mermaid
graph LR
Ctrl["UserController"] --> Svc["UserService"]
Svc --> Repo["UserRepository"]
Svc --> DTO["OnboardingDTO"]
Svc --> M["transformUserResponse"]
Svc --> Enums["Category"]
Svc --> Msg["Messages"]
Svc --> Const["Constants"]
Ctrl --> DTO
Ctrl --> Msg
Repo --> Model["User"]
```

**Diagram sources**
- [controller.ts](file://src/modules/user/controller.ts#L1-L8)
- [service.ts](file://src/modules/user/service.ts#L1-L16)
- [repo.ts](file://src/modules/user/repo.ts#L1-L5)
- [model.ts](file://src/modules/user/model.ts#L1-L14)

**Section sources**
- [controller.ts](file://src/modules/user/controller.ts#L1-L8)
- [service.ts](file://src/modules/user/service.ts#L1-L16)
- [repo.ts](file://src/modules/user/repo.ts#L1-L5)
- [model.ts](file://src/modules/user/model.ts#L1-L14)

## Performance Considerations
- Pagination: Fixed page size of 10 reduces memory overhead and improves response predictability.
- SQL window functions: COUNT(*) OVER() calculates total counts efficiently in a single pass.
- JSON aggregation: Coalesces arrays and avoids N+1 queries by aggregating related data in SQL.
- Transactions: Onboarding and verification wrap multiple writes to ensure consistency and reduce partial states.
- Caching: Verification invalidates caches to keep downstream reads fresh.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- User not found or suspended: Validation throws a bad request error with localized message.
- Missing or invalid files: Upload endpoints validate presence and content; errors are localized.
- No face detected: Face detection in profile and verification images triggers validation errors.
- Verification failures: External processing errors are caught and mapped to user-friendly messages.
- Pagination anomalies: Ensure page parameter is a positive integer; defaults to page 1.

Operational tips:
- Use language headers to receive localized messages.
- Verify that profile pictures meet face detection requirements.
- Confirm that verification images contain clear frontal faces.

**Section sources**
- [service.ts](file://src/modules/user/service.ts#L263-L366)
- [controller.ts](file://src/modules/user/controller.ts#L164-L175)
- [message.ts](file://src/modules/user/message.ts#L40-L101)

## Conclusion
The user module implements robust, localized, and scalable user operations with clear separation of concerns. The controller-service-repository pattern, combined with DTO validation, SQL-driven pagination, and transactional integrity, ensures reliable behavior. Internationalization and consistent response formatting improve user experience across locales.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### User Entity Field Definitions
- Identity: id (UUID), fullName, email (unique), authType, fcmToken.
- Location: country, state, city.
- Status: isOnboarded, isVerified, isSuspended, isProfileViewNotificationEnabled, isMatchNotificationEnabled.
- Timestamp: createdAt.
- Associations: role (many-to-one), interests (many-to-many), languages (many-to-many).

**Section sources**
- [model.ts](file://src/modules/user/model.ts#L20-L85)

### Validation Rules Summary
- OnboardingDTO:
  - location: country required and trimmed.
  - profile: bio length 20–500, date of birth valid, occupation required, gender enum.
  - interests: non-empty array of strings, trimmed and lowercased.
- Upload Pictures:
  - profilePicture required, images required.
  - Face detection enforced for profile picture.
- Verification:
  - Single image required.
  - Eligibility checks and face detection performed.

**Section sources**
- [dto.ts](file://src/modules/user/dto.ts#L18-L70)
- [service.ts](file://src/modules/user/service.ts#L287-L366)

### Pagination Patterns
- Fixed page size: 10 records per page.
- Total pages computed from window function COUNT(*) OVER().
- hasNextPage/hasPrevPage flags derived from current page and total pages.
- Query parameters: page (default 1), plus category/name filters where applicable.

**Section sources**
- [service.ts](file://src/modules/user/service.ts#L47-L71)
- [service.ts](file://src/modules/user/service.ts#L408-L489)
- [repo.ts](file://src/modules/user/repo.ts#L14-L47)
- [repo.ts](file://src/modules/user/repo.ts#L644-L810)

### Internationalization Support
- Language detection via request headers.
- Localized success and error messages for multiple languages.
- Dynamic prompt question selection based on language code in queries.

**Section sources**
- [controller.ts](file://src/modules/user/controller.ts#L13-L13)
- [service.ts](file://src/modules/user/service.ts#L77-L94)
- [message.ts](file://src/modules/user/message.ts#L1-L38)
- [repo.ts](file://src/modules/user/repo.ts#L260-L267)
- [repo.ts](file://src/modules/user/repo.ts#L412-L419)