# User Management API

<cite>
**Referenced Files in This Document**
- [route.ts](../../../src/modules/user/route.ts)
- [controller.ts](../../../src/modules/user/controller.ts)
- [service.ts](../../../src/modules/user/service.ts)
- [dto.ts](../../../src/modules/user/dto.ts)
- [mapper.ts](../../../src/modules/user/mapper.ts)
- [model.ts](../../../src/modules/user/model.ts)
- [repo.ts](../../../src/modules/user/repo.ts)
- [route.ts](../../../src/modules/user-profile/route.ts)
- [controller.ts](../../../src/modules/user-profile/controller.ts)
- [service.ts](../../../src/modules/user-profile/service.ts)
- [dto.ts](../../../src/modules/user-profile/dto.ts)
- [model.ts](../../../src/modules/user-profile/model.ts)
- [repo.ts](../../../src/modules/user-profile/repo.ts)
- [route.ts](../../../src/modules/blocked-user/route.ts)
- [service.ts](../../../src/modules/blocked-user/service.ts)
- [block.cache.ts](../../../src/cache/block.cache.ts)
- [route.ts](../../../src/modules/dating-preference/route.ts)
- [route.ts](../../../src/modules/lifestyle-preference/route.ts)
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

This document provides comprehensive API documentation for the User Management module. It covers user profile operations, including onboarding, user details retrieval, user history, and similar faces discovery. It also documents personal details management via the user profile module and user preference integration endpoints. For each endpoint, we specify HTTP methods, URL patterns, request/response schemas, and authentication requirements. We detail the user profile structure, preference-based matching parameters, and the facial recognition matching workflow. Filtering options such as age range, height, and interests are documented, along with the user blocking system integration and privacy settings. Practical examples and integration patterns are included for user-facing applications.

## Project Structure

The User Management module is organized into routes, controllers, services, DTOs, repositories, and models. The user profile and preferences are handled by dedicated modules that integrate with the user module.

```mermaid
graph TB
subgraph "User Module"
U_R["user/route.ts"]
U_C["user/controller.ts"]
U_S["user/service.ts"]
U_DTO["user/dto.ts"]
U_M["user/model.ts"]
U_REPO["user/repo.ts"]
U_MAP["user/mapper.ts"]
end
subgraph "User Profile Module"
UP_R["user-profile/route.ts"]
UP_C["user-profile/controller.ts"]
UP_S["user-profile/service.ts"]
UP_DTO["user-profile/dto.ts"]
UP_M["user-profile/model.ts"]
UP_REPO["user-profile/repo.ts"]
end
subgraph "Preferences Modules"
DP_R["dating-preference/route.ts"]
LP_R["lifestyle-preference/route.ts"]
end
subgraph "Blocking System"
B_R["blocked-user/route.ts"]
B_S["blocked-user/service.ts"]
BC["cache/block.cache.ts"]
end
U_R --> U_C --> U_S
UP_R --> UP_C --> UP_S
DP_R --> UP_S
LP_R --> UP_S
U_S --> U_REPO
UP_S --> UP_REPO
U_S --> BC
B_S --> BC
```

**Diagram sources**

- [route.ts:1-71](../../../src/modules/user/route.ts#L1-L71)
- [controller.ts:1-373](../../../src/modules/user/controller.ts#L1-L373)
- [service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [dto.ts:1-148](../../../src/modules/user/dto.ts#L1-L148)
- [model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)
- [repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [mapper.ts:1-84](../../../src/modules/user/mapper.ts#L1-L84)
- [route.ts:1-15](../../../src/modules/user-profile/route.ts#L1-L15)
- [controller.ts:1-27](../../../src/modules/user-profile/controller.ts#L1-L27)
- [service.ts:1-86](../../../src/modules/user-profile/service.ts#L1-L86)
- [dto.ts:1-41](../../../src/modules/user-profile/dto.ts#L1-L41)
- [model.ts:1-48](../../../src/modules/user-profile/model.ts#L1-L48)
- [repo.ts:1-74](../../../src/modules/user-profile/repo.ts#L1-L74)
- [route.ts:1-11](../../../src/modules/dating-preference/route.ts#L1-L11)
- [route.ts:1-15](../../../src/modules/lifestyle-preference/route.ts#L1-L15)
- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)

**Section sources**

- [route.ts:1-71](../../../src/modules/user/route.ts#L1-L71)
- [controller.ts:1-373](../../../src/modules/user/controller.ts#L1-L373)
- [service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [dto.ts:1-148](../../../src/modules/user/dto.ts#L1-L148)
- [mapper.ts:1-84](../../../src/modules/user/mapper.ts#L1-L84)
- [model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)
- [repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [route.ts:1-15](../../../src/modules/user-profile/route.ts#L1-L15)
- [controller.ts:1-27](../../../src/modules/user-profile/controller.ts#L1-L27)
- [service.ts:1-86](../../../src/modules/user-profile/service.ts#L1-L86)
- [dto.ts:1-41](../../../src/modules/user-profile/dto.ts#L1-L41)
- [model.ts:1-48](../../../src/modules/user-profile/model.ts#L1-L48)
- [repo.ts:1-74](../../../src/modules/user-profile/repo.ts#L1-L74)
- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)

## Core Components

- User Routes: Define endpoints for onboarding, user details retrieval, user history, similar faces discovery, profile picture uploads, user verification, settings updates, and profile deletion.
- User Controller: Orchestrates requests, extracts user context, applies DTO validation, and delegates to the service layer.
- User Service: Implements business logic for onboarding, profile picture upload and verification, similar faces discovery, user history retrieval, settings updates, and profile deletion. Integrates with AWS Rekognition for facial recognition and caches for blocking.
- User DTOs: Validate and transform request payloads for onboarding, user details editing, email updates, password changes, notification settings, and picture deletions.
- User Mapper: Transforms raw database results into standardized user response objects, including profile, personal details, interests, languages, lifestyle preferences, dating preferences, prompts, and photos.
- User Model and Repo: Define the User entity and encapsulate SQL queries for user retrieval, filtering, and pagination, including blocking and removal checks.
- User Profile Routes/Controller/Service/DTO/Model/Repo: Manage personal details updates, including height, unit, body type, relationship status, children preference, and languages. Integrate with language services and maintain transactional updates.
- Blocked User Routes/Service/Cache: Provide blocking/unblocking endpoints and manage in-memory sets for fast blocking checks.

**Section sources**

- [route.ts:1-71](../../../src/modules/user/route.ts#L1-L71)
- [controller.ts:1-373](../../../src/modules/user/controller.ts#L1-L373)
- [service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [dto.ts:1-148](../../../src/modules/user/dto.ts#L1-L148)
- [mapper.ts:1-84](../../../src/modules/user/mapper.ts#L1-L84)
- [model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)
- [repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [route.ts:1-15](../../../src/modules/user-profile/route.ts#L1-L15)
- [controller.ts:1-27](../../../src/modules/user-profile/controller.ts#L1-L27)
- [service.ts:1-86](../../../src/modules/user-profile/service.ts#L1-L86)
- [dto.ts:1-41](../../../src/modules/user-profile/dto.ts#L1-L41)
- [model.ts:1-48](../../../src/modules/user-profile/model.ts#L1-L48)
- [repo.ts:1-74](../../../src/modules/user-profile/repo.ts#L1-L74)
- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)

## Architecture Overview

The User Management API follows a layered architecture:

- Routes define HTTP endpoints and bind them to controllers.
- Controllers handle request parsing, validation, and response formatting.
- Services encapsulate business logic, orchestrate external integrations (e.g., AWS Rekognition), and coordinate repositories.
- Repositories execute SQL queries and map results to domain models.
- DTOs enforce input validation and normalization.
- Mappers standardize output structures for clients.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Router as "user/route.ts"
participant Ctrl as "user/controller.ts"
participant Svc as "user/service.ts"
participant Repo as "user/repo.ts"
Client->>Router : GET /user/details
Router->>Ctrl : getUserDetails()
Ctrl->>Svc : getUserDetailsById(userId, languageCode)
Svc->>Repo : findActiveUserById(userId, languageCode)
Repo-->>Svc : raw user data
Svc->>Svc : transform with mapper
Svc-->>Ctrl : transformed user
Ctrl-->>Client : 200 OK with result
```

**Diagram sources**

- [route.ts:18-22](../../../src/modules/user/route.ts#L18-L22)
- [controller.ts:10-26](../../../src/modules/user/controller.ts#L10-L26)
- [service.ts:100-120](../../../src/modules/user/service.ts#L100-L120)
- [repo.ts:247-439](../../../src/modules/user/repo.ts#L247-L439)
- [mapper.ts:4-84](../../../src/modules/user/mapper.ts#L4-L84)

## Detailed Component Analysis

### Endpoint: POST /user/onboarding

- Method: POST
- URL: /user/onboarding
- Authentication: Required (via auth middleware)
- Request Body (DTO: OnboardingDTO):
  - location: LocationDTO
    - country: string (required)
    - city: string (required)
    - state: string (required)
  - profile: ProfileDTO
    - bio: string (required, length constraints)
    - dateOfBirth: date string (required)
    - occupation: string (required)
    - gender: enum (required)
  - interests: string[] (required, non-empty)
- Response:
  - message: localized success message
  - result:
    - user: user object (without password hash)
    - profile: user profile object (includes bio, dateOfBirth, occupation, gender, plus height/unit/bodyType/relationshipStatus/childrenPreference if present)
- Notes:
  - Executes within a transaction to update location, save profile, and persist interests.
  - Uses user mapper for consistent response formatting.

**Section sources**

- [route.ts:24-25](../../../src/modules/user/route.ts#L24-L25)
- [controller.ts:111-127](../../../src/modules/user/controller.ts#L111-L127)
- [service.ts:212-230](../../../src/modules/user/service.ts#L212-L230)
- [dto.ts:59-76](../../../src/modules/user/dto.ts#L59-L76)
- [mapper.ts:4-84](../../../src/modules/user/mapper.ts#L4-L84)

### Endpoint: GET /user/details

- Method: GET
- URL: /user/details
- Authentication: Required
- Query Parameters: None
- Response:
  - message: localized success message
  - result: user object (includes profile, personalDetail, interests, languages, lifestylePreference, datingPreference, prompts, photos, subscription info)
- Notes:
  - Validates user existence and suspension status.
  - Triggers profile view notification if enabled.

**Section sources**

- [route.ts:18-21](../../../src/modules/user/route.ts#L18-L21)
- [controller.ts:9-26](../../../src/modules/user/controller.ts#L9-L26)
- [service.ts:100-120](../../../src/modules/user/service.ts#L100-L120)
- [repo.ts:247-439](../../../src/modules/user/repo.ts#L247-L439)
- [mapper.ts:4-84](../../../src/modules/user/mapper.ts#L4-L84)

### Endpoint: GET /user/details/{id}

- Method: GET
- URL: /user/details/{id}
- Authentication: Required
- Path Parameters:
  - id: string (UUID)
- Response:
  - message: localized success message
  - result: user object (same structure as above)
- Notes:
  - Passes current user context to evaluate privacy and notifications.

**Section sources**

- [route.ts:18-21](../../../src/modules/user/route.ts#L18-L21)
- [controller.ts:28-50](../../../src/modules/user/controller.ts#L28-L50)
- [service.ts:100-120](../../../src/modules/user/service.ts#L100-L120)
- [repo.ts:247-439](../../../src/modules/user/repo.ts#L247-L439)
- [mapper.ts:4-84](../../../src/modules/user/mapper.ts#L4-L84)

### Endpoint: GET /user/history

- Method: GET
- URL: /user/history
- Authentication: Required
- Query Parameters:
  - page: number (default: 1)
  - name: string (optional)
  - category: enum (optional)
- Response:
  - message: localized success message
  - result:
    - data: history items with user details and match metadata
    - counts: likedCount, likeMeCount, matchesCount
    - pagination: page, pageSize, total, totalPages, hasNextPage, hasPrevPage
- Notes:
  - Formats history entries and aggregates counts from the first record.

**Section sources**

- [route.ts:18-21](../../../src/modules/user/route.ts#L18-L21)
- [controller.ts:84-109](../../../src/modules/user/controller.ts#L84-L109)
- [service.ts:190-194](../../../src/modules/user/service.ts#L190-L194)
- [service.ts:668-717](../../../src/modules/user/service.ts#L668-L717)
- [repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)

### Endpoint: GET /user/similar-faces

- Method: GET
- URL: /user/similar-faces
- Authentication: Required
- Query Parameters:
  - page: number (default: 1)
  - interestedIn: string (optional)
  - minAge: number (optional)
  - maxAge: number (optional)
  - minHeight: number (optional) – interpreted as feet; internally converted to cm
  - maxHeight: number (optional) – interpreted as feet; internally converted to cm
- Response:
  - message: localized success message
  - result:
    - data: users with matchScore and profile fields
    - pagination: page, pageSize, total, totalPages, hasNextPage, hasPrevPage
- Notes:
  - Requires a verified profile picture; uses AWS Rekognition to find similar users.
  - Filters applied include gender, age, and height (converted from feet to cm).

```mermaid
sequenceDiagram
participant Client as "Client"
participant Router as "user/route.ts"
participant Ctrl as "user/controller.ts"
participant Svc as "user/service.ts"
participant Repo as "user/repo.ts"
participant Rek as "RekognitionUtil"
Client->>Router : GET /user/similar-faces?page=1&minAge=25&maxAge=35&minHeight=5.5&maxHeight=6
Router->>Ctrl : getUsersWithSimilarFaces()
Ctrl->>Svc : getUsersWithSimilarFaces(userId, languageCode, filters)
Svc->>Svc : getUserAndVerifiedPictureById(userId)
Svc->>Rek : searchUsersWithSimilarFaces(userId, s3Key)
Rek-->>Svc : similarUserIds
Svc->>Repo : findActiveUsersById(userId, ids, filters, languageCode)
Repo-->>Svc : users with profile, photos, preferences
Svc->>Svc : formatSimilarUsersResponse(users, similarUserIds, filters)
Svc-->>Ctrl : formatted result
Ctrl-->>Client : 200 OK with result
```

**Diagram sources**

- [route.ts:18-22](../../../src/modules/user/route.ts#L18-L22)
- [controller.ts:52-82](../../../src/modules/user/controller.ts#L52-L82)
- [service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)
- [service.ts:248-292](../../../src/modules/user/service.ts#L248-L292)
- [repo.ts:524-702](../../../src/modules/user/repo.ts#L524-L702)

**Section sources**

- [route.ts:18-22](../../../src/modules/user/route.ts#L18-L22)
- [controller.ts:52-82](../../../src/modules/user/controller.ts#L52-L82)
- [service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)
- [service.ts:248-292](../../../src/modules/user/service.ts#L248-L292)
- [repo.ts:524-702](../../../src/modules/user/repo.ts#L524-L702)

### Endpoint: PATCH /user-profile/personal-details

- Method: PATCH
- URL: /user-profile/personal-details
- Authentication: Required
- Request Body (DTO: PersonalDetailsDTO):
  - bodyType: enum (required)
  - relationshipStatus: enum (required)
  - childrenPreference: enum (required)
  - height: number (required)
  - unit: enum (required)
  - languages: string[] (required, non-empty)
- Response:
  - message: localized success message
  - result: profile object (includes updated personal details and languages)
- Notes:
  - Updates personal details and languages within a transaction.
  - Persists languages via language service.

**Section sources**

- [route.ts:8-12](../../../src/modules/user-profile/route.ts#L8-L12)
- [controller.ts:7-23](../../../src/modules/user-profile/controller.ts#L7-L23)
- [service.ts:32-64](../../../src/modules/user-profile/service.ts#L32-L64)
- [dto.ts:5-41](../../../src/modules/user-profile/dto.ts#L5-L41)
- [repo.ts:39-70](../../../src/modules/user-profile/repo.ts#L39-L70)

### Settings and Account Management Endpoints

- PUT /user/details
  - Uploads profile picture and updates full name/email.
  - Validation: EditUserDetailsDto.
  - Response includes isEmailChanged flag.
- PUT /user/email
  - Requires OTP verification before updating email.
  - Validation: EditEmailDto.
- PUT /user/password
  - Validates old password and prevents reuse of old password.
  - Validation: ChangePasswordDto.
- PUT /user/picture
  - Edits/adds profile pictures; validates presence of uploaded files.
- PUT /user/notification-settings
  - Updates notification preferences.
  - Validation: NotificationSettingsDto.
- DELETE /user/picture
  - Deletes a specific picture by URL.
- DELETE /user/profile
  - Sends OTP for profile deletion.
- DELETE /user/profile/confirm
  - Confirms deletion with OTP.
  - Validation: DeleteProfileDto.
- DELETE /user/v2/profile
  - Immediate account deletion without OTP.

**Section sources**

- [route.ts:27-68](../../../src/modules/user/route.ts#L27-L68)
- [controller.ts:185-373](../../../src/modules/user/controller.ts#L185-L373)
- [service.ts:298-399](../../../src/modules/user/service.ts#L298-L399)
- [dto.ts:78-148](../../../src/modules/user/dto.ts#L78-L148)

### Facial Recognition Matching Workflow

- Onboarding and Verification:
  - Onboarding saves user profile and interests.
  - Profile picture upload validates face detection before saving.
  - Verification compares a captured image against the profile picture using AWS Rekognition and marks the user as verified upon successful comparison.
- Similar Faces Discovery:
  - Retrieves a verified profile picture and uses Rekognition to find similar users.
  - Applies filters (interestedIn, min/max age, min/max height in cm/ft) and excludes blocked/removal records.

```mermaid
flowchart TD
Start(["Upload Profile Picture"]) --> Detect["Detect Face in Image"]
Detect --> HasFace{"Face Detected?"}
HasFace --> |No| Error["Throw Validation Error"]
HasFace --> |Yes| Save["Save Photos"]
Save --> Verify["Verify User"]
Verify --> Compare["Compare with Profile Picture"]
Compare --> Verified{"Match Threshold Met?"}
Verified --> |No| Retry["Prompt Re-upload or Manual Review"]
Verified --> |Yes| Mark["Mark User as Verified"]
Mark --> Done(["Ready for Similar Faces"])
```

**Diagram sources**

- [service.ts:232-246](../../../src/modules/user/service.ts#L232-L246)
- [service.ts:248-292](../../../src/modules/user/service.ts#L248-L292)
- [service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)

**Section sources**

- [service.ts:232-246](../../../src/modules/user/service.ts#L232-L246)
- [service.ts:248-292](../../../src/modules/user/service.ts#L248-L292)
- [service.ts:166-184](../../../src/modules/user/service.ts#L166-L184)

### User Blocking System Integration

- Blocking:
  - POST /blocked-user/ blocks a user; validated to prevent self-block and duplicates.
  - Stores block in cache and database.
- Unblocking:
  - PATCH /blocked-user/unblock; validated to prevent self-unblock and redundant unblocks.
- Retrieval:
  - GET /blocked-user/list retrieves blocked users with pagination.
- Privacy Impact:
  - Blocked users are excluded from similar faces and user details queries.

**Section sources**

- [route.ts:8-10](../../../src/modules/blocked-user/route.ts#L8-L10)
- [service.ts:9-46](../../../src/modules/blocked-user/service.ts#L9-L46)
- [block.cache.ts:22-95](../../../src/cache/block.cache.ts#L22-L95)
- [repo.ts:637-645](../../../src/modules/user/repo.ts#L637-L645)

### User Profile Structure

The user response includes:

- Core: id, email, fullName, authType, isVerified, isOnboarded, isSuspended, notification preferences.
- Profile: bio, dateOfBirth, occupation, gender.
- Personal Detail: height, unit, bodyType, relationshipStatus, childrenPreference.
- Interests and Languages: arrays of interest/language names.
- Lifestyle Preference: smoking, politicalViews, diet, workoutRoutine.
- Dating Preference: minAge, maxAge, interestedIn, lookingFor.
- Prompts: array of prompt-question-answer pairs.
- Photos: array of photo objects with primary flag.
- Subscription and Messaging: unread counts, free trial flags, subscription status.

**Section sources**

- [mapper.ts:4-84](../../../src/modules/user/mapper.ts#L4-L84)
- [model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)
- [model.ts:1-48](../../../src/modules/user-profile/model.ts#L1-L48)
- [repo.ts:247-439](../../../src/modules/user/repo.ts#L247-L439)

### Preference-Based Matching Parameters

- Filtering Options:
  - interestedIn: gender filter (including “everyone”).
  - minAge/maxAge: numeric age range.
  - minHeight/maxHeight: numeric height range; supports feet (converted to cm) and cm units.
- Exclusions:
  - Blocked users (active blocks).
  - Removed users (mutual removal check).
  - Suspended or non-verified users.

**Section sources**

- [service.ts:30-39](../../../src/modules/user/service.ts#L30-L39)
- [repo.ts:524-702](../../../src/modules/user/repo.ts#L524-L702)

### Privacy Settings

- Profile View Notifications: Controlled per user; triggers a notification when viewed.
- Email Updates: Require OTP verification.
- Password Changes: Enforce old password validation and prevent reuse.
- Subscription and Notification Preferences: Updateable via dedicated endpoints.

**Section sources**

- [service.ts:106-117](../../../src/modules/user/service.ts#L106-L117)
- [dto.ts:90-101](../../../src/modules/user/dto.ts#L90-L101)
- [dto.ts:103-111](../../../src/modules/user/dto.ts#L103-L111)
- [dto.ts:113-133](../../../src/modules/user/dto.ts#L113-L133)

### Practical Examples

- Onboarding a New User:
  - POST /user/onboarding with location, profile, and interests.
  - Expect user and profile objects in response.
- Retrieving User Details:
  - GET /user/details to fetch own profile.
  - GET /user/details/{id} to fetch another user’s profile (subject to privacy and blocking).
- Discovering Similar Faces:
  - GET /user/similar-faces?page=1&minAge=25&maxAge=35&minHeight=5.5&maxHeight=6
  - Receive paginated results with matchScore and user profiles.
- Updating Personal Details:
  - PATCH /user-profile/personal-details with bodyType, relationshipStatus, childrenPreference, height, unit, and languages.
- Blocking a User:
  - POST /blocked-user/ with blockedId.
  - Subsequent queries exclude the blocked user.

[No sources needed since this section provides practical examples without analyzing specific files]

## Dependency Analysis

- Controllers depend on services for business logic.
- Services depend on repositories for data access and on external utilities for facial recognition and caching.
- DTOs validate inputs; mappers standardize outputs.
- Blocking cache and repository coordinate to enforce privacy and exclusions.

```mermaid
graph LR
Ctrl["user/controller.ts"] --> Svc["user/service.ts"]
Svc --> Repo["user/repo.ts"]
Svc --> Rek["RekognitionUtil"]
Svc --> Cache["CacheUtil"]
Svc --> Mapper["user/mapper.ts"]
UP_Ctrl["user-profile/controller.ts"] --> UP_Svc["user-profile/service.ts"]
UP_Svc --> UP_Repo["user-profile/repo.ts"]
UP_Svc --> LangSvc["language service"]
B_Ctrl["blocked-user/controller.ts"] --> B_Svc["blocked-user/service.ts"]
B_Svc --> B_Repo["blocked-user/repo.ts"]
B_Svc --> B_Cache["cache/block.cache.ts"]
```

**Diagram sources**

- [controller.ts:1-373](../../../src/modules/user/controller.ts#L1-L373)
- [service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [mapper.ts:1-84](../../../src/modules/user/mapper.ts#L1-L84)
- [controller.ts:1-27](../../../src/modules/user-profile/controller.ts#L1-L27)
- [service.ts:1-86](../../../src/modules/user-profile/service.ts#L1-L86)
- [repo.ts:1-74](../../../src/modules/user-profile/repo.ts#L1-L74)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)

**Section sources**

- [controller.ts:1-373](../../../src/modules/user/controller.ts#L1-L373)
- [service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [mapper.ts:1-84](../../../src/modules/user/mapper.ts#L1-L84)
- [controller.ts:1-27](../../../src/modules/user-profile/controller.ts#L1-L27)
- [service.ts:1-86](../../../src/modules/user-profile/service.ts#L1-L86)
- [repo.ts:1-74](../../../src/modules/user-profile/repo.ts#L1-L74)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)

## Performance Considerations

- Pagination: Most endpoints use fixed page sizes (e.g., 10) to control payload size.
- Caching: Blocking lists are cached in Redis sets for fast membership checks.
- Database Queries: Complex joins and aggregations are encapsulated in optimized SQL within repositories.
- Facial Recognition: Rekognition calls are scoped to verified images and filtered results to reduce downstream processing.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Validation Errors:
  - DTO validation errors return descriptive messages for missing or invalid fields.
- Authentication and Authorization:
  - Ensure proper auth middleware is applied; blocked or removed users are excluded from queries.
- Facial Recognition Failures:
  - Verify profile picture contains a detectable face; ensure verification image has a face.
- OTP-Dependent Endpoints:
  - Confirm OTP delivery and verification before email/password changes.

**Section sources**

- [dto.ts:1-148](../../../src/modules/user/dto.ts#L1-L148)
- [service.ts:464-581](../../../src/modules/user/service.ts#L464-L581)
- [service.ts:326-337](../../../src/modules/user/service.ts#L326-L337)
- [service.ts:257-292](../../../src/modules/user/service.ts#L257-L292)

## Conclusion

The User Management API provides a robust set of endpoints for onboarding, profile management, preference integration, and discovery. It integrates facial recognition for matching, enforces privacy via blocking and removal checks, and offers comprehensive filtering for user discovery. The layered architecture ensures maintainability, while DTOs, mappers, and repositories standardize input/output and data access.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Definitions

- POST /user/onboarding
  - Auth: Required
  - Request: OnboardingDTO
  - Response: { message, result: { user, profile } }

- GET /user/details
  - Auth: Required
  - Response: { message, result: user }

- GET /user/details/{id}
  - Auth: Required
  - Response: { message, result: user }

- GET /user/history
  - Auth: Required
  - Query: page, name, category
  - Response: { message, result: { data, counts, pagination } }

- GET /user/similar-faces
  - Auth: Required
  - Query: page, interestedIn, minAge, maxAge, minHeight, maxHeight
  - Response: { message, result: { data, pagination } }

- PATCH /user-profile/personal-details
  - Auth: Required
  - Request: PersonalDetailsDTO
  - Response: { message, result: { profile } }

- PUT /user/details
  - Auth: Required
  - Request: EditUserDetailsDto
  - Response: { message, result: { isEmailChanged } }

- PUT /user/email
  - Auth: Required
  - Request: EditEmailDto
  - Response: { message }

- PUT /user/password
  - Auth: Required
  - Request: ChangePasswordDto
  - Response: { message }

- PUT /user/picture
  - Auth: Required
  - Request: multipart/form-data (images[])
  - Response: { message, result: photos }

- PUT /user/notification-settings
  - Auth: Required
  - Request: NotificationSettingsDto
  - Response: { message }

- DELETE /user/picture
  - Auth: Required
  - Request: { imageUrl }
  - Response: { message }

- DELETE /user/profile
  - Auth: Required
  - Response: { message, result }

- DELETE /user/profile/confirm
  - Auth: Required
  - Request: DeleteProfileDto
  - Response: { message, result }

- DELETE /user/v2/profile
  - Auth: Required
  - Response: { message, result }

**Section sources**

- [route.ts:18-68](../../../src/modules/user/route.ts#L18-L68)
- [route.ts:8-12](../../../src/modules/user-profile/route.ts#L8-L12)
- [controller.ts:9-373](../../../src/modules/user/controller.ts#L9-L373)
- [controller.ts:7-23](../../../src/modules/user-profile/controller.ts#L7-L23)
- [dto.ts:78-148](../../../src/modules/user/dto.ts#L78-L148)
- [dto.ts:5-41](../../../src/modules/user-profile/dto.ts#L5-L41)
