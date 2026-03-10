# User Management System

<cite>
**Referenced Files in This Document**
- [src/modules/user/model.ts](file://src/modules/user/model.ts)
- [src/modules/user/service.ts](file://src/modules/user/service.ts)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts)
- [src/modules/user/route.ts](file://src/modules/user/route.ts)
- [src/modules/user/dto.ts](file://src/modules/user/dto.ts)
- [src/modules/user/mapper.ts](file://src/modules/user/mapper.ts)
- [src/modules/user/message.ts](file://src/modules/user/message.ts)
- [src/modules/user/enums.ts](file://src/modules/user/enums.ts)
- [src/modules/user/middleware.ts](file://src/modules/user/middleware.ts)
- [src/modules/user-profile/model.ts](file://src/modules/user-profile/model.ts)
- [src/modules/user-photo/model.ts](file://src/modules/user-photo/model.ts)
- [src/modules/interest/model.ts](file://src/modules/interest/model.ts)
- [src/modules/language/model.ts](file://src/modules/language/model.ts)
- [src/modules/dating-preference/model.ts](file://src/modules/dating-preference/model.ts)
- [src/config/multer.config.ts](file://src/config/multer.config.ts)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts)
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts)
- [src/exceptions/bad-request.exception.ts](file://src/exceptions/bad-request.exception.ts)
- [src/exceptions/not-found.exception.ts](file://src/exceptions/not-found.exception.ts)
- [src/exceptions/unauthorized.exception.ts](file://src/exceptions/unauthorized.exception.ts)
- [src/constants.ts](file://src/constants.ts)
- [src/config/data-source.ts](file://src/config/data-source.ts)
- [src/app.ts](file://src/app.ts)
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
This document describes the User Management System for the Look-A-Like Match platform. It covers user registration and profile management workflows, including data validation, photo upload, and profile completion processes. It documents the user entity structure, field definitions, and business rules, explains the user service implementation, repository patterns, and data access methods, and provides API specifications for user-related endpoints, request/response schemas, and authentication requirements. It also documents user preferences integration, location-based features, and profile visibility controls, along with examples of common user management operations and error handling strategies.

## Project Structure
The user management subsystem is organized around a layered architecture:
- Route handlers define endpoints and bind DTO validation
- Controllers orchestrate requests and delegate to services
- Services encapsulate business logic and coordinate repositories/utilities
- Repositories handle database queries and transactions
- Entities define the data model and relationships
- Utilities integrate external services (AWS S3, AWS Rekognition)
- DTOs and mappers enforce validation and normalize responses

```mermaid
graph TB
subgraph "HTTP Layer"
R["Routes<br/>src/modules/user/route.ts"]
C["Controller<br/>src/modules/user/controller.ts"]
end
subgraph "Service Layer"
S["UserService<br/>src/modules/user/service.ts"]
U["UserMapper<br/>src/modules/user/mapper.ts"]
end
subgraph "Repository Layer"
Repo["UserRepository<br/>src/modules/user/repo.ts"]
end
subgraph "Domain Models"
M_User["User<br/>src/modules/user/model.ts"]
M_Profile["UserProfile<br/>src/modules/user-profile/model.ts"]
M_Photo["UserPhoto<br/>src/modules/user-photo/model.ts"]
M_Interest["Interest<br/>src/modules/interest/model.ts"]
M_Language["Language<br/>src/modules/language/model.ts"]
M_Dating["DatingPreference<br/>src/modules/dating-preference/model.ts"]
end
subgraph "External Integrations"
S3["S3Util<br/>src/utils/s3.util.ts"]
Rek["RekognitionUtil<br/>src/utils/rekognition.util.ts"]
Cache["CacheUtil<br/>src/utils/cache.util.ts"]
end
R --> C --> S --> Repo
S --> U
Repo --> M_User
M_User --> M_Profile
M_User --> M_Photo
M_User --> M_Interest
M_User --> M_Language
M_User --> M_Dating
S --> S3
S --> Rek
S --> Cache
```

**Diagram sources**
- [src/modules/user/route.ts](file://src/modules/user/route.ts#L1-L35)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L561)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [src/modules/user/model.ts](file://src/modules/user/model.ts#L1-L86)
- [src/modules/user-profile/model.ts](file://src/modules/user-profile/model.ts#L1-L48)
- [src/modules/user-photo/model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [src/modules/interest/model.ts](file://src/modules/interest/model.ts#L1-L15)
- [src/modules/language/model.ts](file://src/modules/language/model.ts#L1-L15)
- [src/modules/dating-preference/model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts)
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts)

**Section sources**
- [src/modules/user/route.ts](file://src/modules/user/route.ts#L1-L35)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L561)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [src/modules/user/model.ts](file://src/modules/user/model.ts#L1-L86)

## Core Components
- User entity: central identity with role, location, verification flags, and notification preferences
- UserProfile: detailed personal attributes (bio, DOB, occupation, gender, physical attributes)
- UserPhoto: profile and gallery images with primary/verified flags
- Interest and Language: many-to-many associations for user interests and languages
- DatingPreference: age range and attraction preferences
- Service: orchestrates onboarding, photo upload, verification, and similar-face matching
- Repository: encapsulates complex SQL queries and paginated results
- Controller and Routes: expose REST endpoints with DTO validation and file uploads
- DTOs and Mapper: validate inputs and normalize outputs
- Middleware: S3 cleanup before new uploads
- Utilities: S3, Rekognition, Cache integrations

**Section sources**
- [src/modules/user/model.ts](file://src/modules/user/model.ts#L1-L86)
- [src/modules/user-profile/model.ts](file://src/modules/user-profile/model.ts#L1-L48)
- [src/modules/user-photo/model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [src/modules/interest/model.ts](file://src/modules/interest/model.ts#L1-L15)
- [src/modules/language/model.ts](file://src/modules/language/model.ts#L1-L15)
- [src/modules/dating-preference/model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L561)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [src/modules/user/route.ts](file://src/modules/user/route.ts#L1-L35)
- [src/modules/user/dto.ts](file://src/modules/user/dto.ts#L1-L79)
- [src/modules/user/mapper.ts](file://src/modules/user/mapper.ts#L1-L76)
- [src/modules/user/middleware.ts](file://src/modules/user/middleware.ts#L1-L21)

## Architecture Overview
The system follows a clean architecture with explicit separation of concerns:
- Routes define HTTP contracts and bind validation
- Controllers translate HTTP to domain operations
- Services encapsulate business rules and cross-cutting concerns
- Repositories abstract persistence and complex queries
- Entities and relations define the domain model
- Utilities integrate with cloud services

```mermaid
sequenceDiagram
participant Client as "Client"
participant Router as "Route<br/>user/route.ts"
participant Ctrl as "UserController<br/>user/controller.ts"
participant Svc as "UserService<br/>user/service.ts"
participant Repo as "UserRepository<br/>user/repo.ts"
participant DB as "PostgreSQL"
participant S3 as "AWS S3"
participant Rek as "AWS Rekognition"
Client->>Router : "POST /user/onboarding"
Router->>Ctrl : "validateDTO(OnboardingDTO)"
Ctrl->>Svc : "completeOnboarding(userId, data)"
Svc->>Repo : "updateLocationById(...)"
Svc->>Svc : "saveUserProfile(...)"
Svc->>Svc : "saveInterests(...)"
Svc-->>Ctrl : "{user, profile}"
Ctrl-->>Client : "200 OK {message, result}"
Client->>Router : "PUT /user/pictures/upload"
Router->>Ctrl : "upload.fields([...])"
Ctrl->>Svc : "uploadProfilePictures(userId, files)"
Svc->>Rek : "detectFace(profilePicture.key)"
Svc->>S3 : "uploadFile(s3Key)"
Svc->>Svc : "savePhotos([...])"
Svc-->>Ctrl : "result"
Ctrl-->>Client : "200 OK {message, result}"
Client->>Router : "POST /user/verify"
Router->>Ctrl : "uploadMemory.single('image')"
Ctrl->>Svc : "verifyUser(userId, file)"
Svc->>Svc : "getProfileAndVerifiedPicturesByUserId(userId)"
Svc->>Rek : "compareFace(source=profilePicture, target=verification)"
Svc->>S3 : "uploadFile(verification)"
Svc->>Repo : "updateIsVerifiedById(userId)"
Svc->>Repo : "updateIsOnboardedById(userId)"
Svc-->>Ctrl : "{similarity}"
Ctrl-->>Client : "200 OK {message, result}"
```

**Diagram sources**
- [src/modules/user/route.ts](file://src/modules/user/route.ts#L1-L35)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L107-L176)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L174-L256)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L522-L533)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts)

## Detailed Component Analysis

### User Entity and Domain Model
The User entity defines the core identity and state, with relationships to profiles, photos, interests, and languages. Business flags control verification, suspension, and onboarding status. Notification preferences control engagement signals.

```mermaid
erDiagram
USERS {
uuid id PK
varchar full_name
text email UK
text password_hash
varchar auth_type
text fcm_token
varchar country
varchar city
varchar state
boolean is_onboarded
boolean is_verified
boolean is_suspended
boolean is_profile_view_notification_enabled
boolean is_match_notification_enabled
timestamp created_at
uuid role_id FK
}
USER_PROFILES {
uuid id PK
uuid user_id FK
text bio
numeric height
varchar unit
date date_of_birth
varchar occupation
enum gender
enum body_type
enum relationship_status
enum children_preference
}
USER_PHOTOS {
uuid id PK
uuid user_id FK
text s3_key
boolean is_primary
boolean is_verified
}
INTERESTS {
uuid id PK
varchar name UK
}
LANGUAGES {
uuid id PK
varchar name UK
}
DATING_PREFERENCES {
uuid id PK
uuid user_id FK
integer min_age
integer max_age
enum interested_in
enum looking_for
}
USERS ||--o{ USER_PROFILES : "has_one"
USERS ||--o{ USER_PHOTOS : "has_many"
USERS }o--o{ INTERESTS : "interests"
USERS }o--o{ LANGUAGES : "languages"
USERS ||--o{ DATING_PREFERENCES : "has_one"
```

**Diagram sources**
- [src/modules/user/model.ts](file://src/modules/user/model.ts#L19-L84)
- [src/modules/user-profile/model.ts](file://src/modules/user-profile/model.ts#L6-L47)
- [src/modules/user-photo/model.ts](file://src/modules/user-photo/model.ts#L4-L21)
- [src/modules/interest/model.ts](file://src/modules/interest/model.ts#L4-L14)
- [src/modules/language/model.ts](file://src/modules/language/model.ts#L4-L14)
- [src/modules/dating-preference/model.ts](file://src/modules/dating-preference/model.ts#L17-L37)

**Section sources**
- [src/modules/user/model.ts](file://src/modules/user/model.ts#L1-L86)
- [src/modules/user-profile/model.ts](file://src/modules/user-profile/model.ts#L1-L48)
- [src/modules/user-photo/model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [src/modules/interest/model.ts](file://src/modules/interest/model.ts#L1-L15)
- [src/modules/language/model.ts](file://src/modules/language/model.ts#L1-L15)
- [src/modules/dating-preference/model.ts](file://src/modules/dating-preference/model.ts#L1-L38)

### User Service Implementation
The UserService coordinates user operations:
- Query operations: get user details, dashboard stats, similar users by face, history
- Onboarding: update location, create profile, persist interests
- Photo upload: validate presence and face detection, prepare photo records
- Verification: compare face with Rekognition, mark verified and onboarded
- Transactions: wrap multi-step updates in atomic blocks
- Formatting: normalize responses via mapper and helpers

```mermaid
classDiagram
class UserService {
+getUsers(filters)
+getDashboardStats(filter)
+getUserDetailsById(userId, lang, currentUser?)
+getUserByEmail(email)
+getActiveUserByEmail(email)
+getActiveUserByEmailAndRole(email, role)
+getUserAndProfilePictureById(userId)
+getUserAndVerifiedPictureById(userId)
+getUsersWithSimilarFaces(userId, lang, filters)
+getHistory(userId, filters)
+saveUser(userData)
+updateUserPassword(email, hash)
+completeOnboarding(userId, data)
+uploadProfilePictures(userId, files, lang)
+verifyUser(userId, file, lang)
-validateUserExists(user, lang)
-validateUserNotSuspended(user, lang)
-validateUserHasVerifiedPicture(user, lang)
-validateUploadedFiles(files, lang)
-validateVerificationFile(file, lang)
-validateVerificationEligibility(profilePic, verifiedPic, lang)
-validateProfilePictureHasFace(s3Key, lang)
-validateVerificationImageHasFace(buffer, lang)
-formatUserWithPicture(result, type)
-formatProfileResponse(profile)
-formatSimilarUsersResponse(users, ids, filters)
-formatUserHistoryResponse(data, filters)
-preparePhotoData(userId, profilePic, images)
+getFcmTokenByUserId(userId)
+updateFcmTokenByEmail(email, token)
-updateUserLocation(userId, data, manager)
-markUserAsVerifiedById(userId, manager)
-markUserAsOnboardedById(userId, manager)
-executeTransaction(callback)
}
```

**Diagram sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L40-L558)

**Section sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L561)

### User Repository Pattern
The UserRepository encapsulates complex SQL queries:
- Paginated user listings with counts
- Dashboard statistics aggregation
- Detailed user retrieval with joins to profiles, photos, interests, languages, lifestyle, dating preferences, prompts
- Similar users filtering by gender, age, and height
- History aggregation with counts and pagination

```mermaid
flowchart TD
Start(["findActiveUsersById(userId, userIds, filters, lang)"]) --> CheckEmpty{"userIds empty?"}
CheckEmpty --> |Yes| ReturnEmpty["return []"]
CheckEmpty --> |No| BuildQuery["Build SQL with joins and filters"]
BuildQuery --> Params["Bind parameters:<br/>cloudfrontUrl, currentUserId, userIds, lang,<br/>interestedIn, minAge, maxAge,<br/>minHeightCm, maxHeightCm, minHeightFt, maxHeightFt,<br/>limit, offset"]
Params --> Exec["Execute query via AppDataSource.query()"]
Exec --> Group["GROUP BY users and related entities"]
Group --> Order["ORDER BY array_position(userIds)"]
Order --> Limit["LIMIT and OFFSET"]
Limit --> Result["Return results"]
```

**Diagram sources**
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L341-L509)

**Section sources**
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L1-L866)

### API Specifications

#### Authentication and Authorization
- All user endpoints require authenticated access via middleware
- Requests include user context (userId, name) injected by auth middleware
- Some routes restrict access based on role (e.g., admin-specific routes elsewhere)

#### Endpoints

- GET /user/details
  - Description: Retrieve current user’s profile details
  - Auth: Required
  - Query params: None
  - Success response: { message, result: User details }
  - Error responses: Not found, account suspended

- GET /user/details/:id
  - Description: Retrieve another user’s profile details
  - Auth: Required
  - Path params: id (string)
  - Success response: { message, result: User details }
  - Error responses: Not found, account suspended

- GET /user/history
  - Description: Retrieve user history (matches, likes, liked-me)
  - Auth: Required
  - Query params: page, name, category (all, liked, like_me, matches)
  - Success response: { message, result: { data: { history, counts }, pagination } }

- GET /user/similar-faces
  - Description: Find users with similar faces using Rekognition
  - Auth: Required
  - Query params: page, interestedIn, minAge, maxAge, minHeight, maxHeight
  - Success response: { message, result: { data, pagination } }
  - Notes: Requires verified profile picture

- POST /user/onboarding
  - Description: Complete onboarding (location, profile, interests)
  - Auth: Required
  - Body: OnboardingDTO
  - Success response: { message, result: { user, profile } }

- PUT /user/pictures/upload
  - Description: Upload profile and gallery pictures
  - Auth: Required
  - Form-Data: profilePicture (1), images (up to 6)
  - Success response: { message, result: Photos }
  - Preprocessing: Delete old images folder

- POST /user/verify
  - Description: Verify user identity using live photo comparison
  - Auth: Required
  - Form-Data: image (single)
  - Success response: { message, result: { similarity } }

#### Request/Response Schemas

- OnboardingDTO
  - location: LocationDTO
    - country: string (required)
    - city: string
    - state: string
  - profile: ProfileDTO
    - bio: string (20–500 chars)
    - dateOfBirth: date string
    - occupation: string
    - gender: enum (validated against GenderEnum)
  - interests: string[] (non-empty, trimmed, lowercased)

- User Details Response (partial)
  - id, email, fullName, authType, fcmToken
  - isVerified, isOnboarded, isSuspended
  - isMatchNotificationEnabled, isProfileViewNotificationEnabled
  - profile: { bio, dateOfBirth, occupation, gender? }
  - personalDetail: { height, unit, bodyType?, relationshipStatus?, childrenPreference? }
  - interests, languages
  - lifestylePreference: { smoking, politicalViews, diet, workoutRoutine }
  - datingPreference: { minAge, maxAge, interestedIn, lookingFor }
  - prompts
  - photos
  - totalUnreadMessages, hasUnreadNotifications

- Similar Users Response
  - data: array of users with matchScore and paginated metadata

- Verification Response
  - similarity: number (confidence score)

**Section sources**
- [src/modules/user/route.ts](file://src/modules/user/route.ts#L1-L35)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [src/modules/user/dto.ts](file://src/modules/user/dto.ts#L1-L79)
- [src/modules/user/mapper.ts](file://src/modules/user/mapper.ts#L1-L76)
- [src/modules/user/message.ts](file://src/modules/user/message.ts#L1-L102)
- [src/config/multer.config.ts](file://src/config/multer.config.ts)

### Data Validation and Business Rules
- DTO validation ensures required fields, lengths, formats, and enumerations
- Business rules enforced in service:
  - Onboarding requires location, profile, and interests
  - Photo upload requires profile picture and at least one image
  - Face detection required for profile picture and verification image
  - Verification requires existing profile picture and eligibility checks
  - Suspended accounts cannot be accessed
  - Transactions ensure consistency across profile creation and interest persistence

**Section sources**
- [src/modules/user/dto.ts](file://src/modules/user/dto.ts#L1-L79)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L174-L256)
- [src/modules/user/middleware.ts](file://src/modules/user/middleware.ts#L1-L21)

### Photo Upload and Verification Workflows
- Upload workflow:
  - Validate files presence
  - Detect face in profile picture
  - Prepare photo records (primary vs. gallery)
  - Save to storage and database
- Verification workflow:
  - Validate uploaded verification image
  - Ensure profile picture exists and no prior verification
  - Detect face in verification image
  - Compare faces using Rekognition
  - Persist verification record and update flags
  - Invalidate caches

```mermaid
sequenceDiagram
participant Client as "Client"
participant Ctrl as "UserController"
participant Svc as "UserService"
participant Rek as "RekognitionUtil"
participant S3 as "S3Util"
participant Repo as "UserRepository"
Client->>Ctrl : "PUT /user/pictures/upload"
Ctrl->>Svc : "uploadProfilePictures(userId, files)"
Svc->>Svc : "validateUploadedFiles(files)"
Svc->>Rek : "detectFace(profilePicture.key)"
Svc->>S3 : "uploadFile(s3Key)"
Svc->>Svc : "preparePhotoData(userId, profilePicture, images)"
Svc->>Svc : "savePhotos(...)"
Svc-->>Ctrl : "result"
Ctrl-->>Client : "200 OK"
Client->>Ctrl : "POST /user/verify"
Ctrl->>Svc : "verifyUser(userId, file)"
Svc->>Svc : "getProfileAndVerifiedPicturesByUserId(userId)"
Svc->>Svc : "validateVerificationEligibility(...)"
Svc->>Rek : "detectFace(verification.buffer)"
Svc->>Rek : "compareFace(source=profilePicture, target=verification)"
Svc->>S3 : "uploadFile(verification)"
Svc->>Repo : "updateIsVerifiedById(userId)"
Svc->>Repo : "updateIsOnboardedById(userId)"
Svc->>Svc : "invalidate caches"
Svc-->>Ctrl : "{similarity}"
Ctrl-->>Client : "200 OK"
```

**Diagram sources**
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L125-L176)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L194-L256)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L527-L533)

**Section sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L194-L256)
- [src/modules/user/middleware.ts](file://src/modules/user/middleware.ts#L1-L21)

### Preferences Integration and Location-Based Features
- Dating preferences: min/max age, interested-in, looking-for
- Lifestyle preferences: smoking, political views, diet, workout routine
- Interests and languages: many-to-many associations
- Location: country, state, city stored on User
- Filtering: similar users supports interestedIn, min/max age, and height (both cm and ft)

**Section sources**
- [src/modules/dating-preference/model.ts](file://src/modules/dating-preference/model.ts#L1-L38)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L462-L486)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L132-L150)

### Profile Visibility Controls
- isProfileViewNotificationEnabled: toggles profile view notifications
- isMatchNotificationEnabled: toggles match notifications
- Notification service invoked when enabled and a profile is viewed

**Section sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L83-L91)

## Dependency Analysis
The user module depends on:
- TypeORM for ORM and Postgres
- AWS SDK for S3 and Rekognition
- Multer for file uploads
- Custom utilities for S3, Rekognition, JWT, caching, translation, and messaging
- Shared constants and enums

```mermaid
graph LR
UserSvc["UserService"] --> Repo["UserRepository"]
UserSvc --> S3["S3Util"]
UserSvc --> Rek["RekognitionUtil"]
UserSvc --> Cache["CacheUtil"]
UserSvc --> Mapper["UserMapper"]
UserSvc --> Exceptions["BadRequest/NotFound/Unauthorized"]
UserSvc --> DS["AppDataSource"]
Repo --> DS
Routes["Routes"] --> Controller["UserController"]
Controller --> UserSvc
```

**Diagram sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L16)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L1-L12)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L1-L7)
- [src/config/data-source.ts](file://src/config/data-source.ts)

**Section sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L16)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L1-L12)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L1-L7)

## Performance Considerations
- Pagination: All list endpoints use fixed page size and windowed queries to avoid large result sets
- Aggregation queries: Dashboard stats use CTEs and window functions; ensure appropriate indexing on user and profile tables
- Filtering: Similar users query applies filters for gender, age, and height; consider adding indexes on relevant columns
- Image processing: Face detection and comparison are offloaded to AWS Rekognition; batch operations where possible
- Caching: Cache invalidation after verification and onboarding reduces redundant computations

## Troubleshooting Guide
Common errors and resolutions:
- No files uploaded during photo upload
  - Cause: Missing form fields
  - Resolution: Ensure profilePicture and images are provided
- Profile picture required
  - Cause: Missing profile picture
  - Resolution: Upload a single profile picture
- At least one image required
  - Cause: No gallery images
  - Resolution: Upload at least one gallery image
- No face detected in profile image
  - Cause: Poor image quality or face not visible
  - Resolution: Use a clear frontal face photo
- No verification image uploaded
  - Cause: Missing verification image
  - Resolution: Upload a selfie with clear face
- No face detected
  - Cause: Verification image invalid
  - Resolution: Retake with proper lighting and alignment
- AWS Rekognition processing failure
  - Cause: Unsupported format or corrupted image
  - Resolution: Use PNG/JPG/JPEG with a clear face
- User not found
  - Cause: Invalid user ID or deleted/suspended account
  - Resolution: Confirm credentials and account status
- Account suspended
  - Cause: Suspension flag set
  - Resolution: Contact support for reinstatement

Operational tips:
- Use the deleteOldFilesFromS3 middleware to prevent storage bloat
- Monitor Rekognition API limits and retry policies
- Validate image sizes and aspect ratios before upload
- Keep CloudFront URL consistent for photo retrieval

**Section sources**
- [src/modules/user/message.ts](file://src/modules/user/message.ts#L40-L101)
- [src/modules/user/middleware.ts](file://src/modules/user/middleware.ts#L1-L21)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L287-L366)

## Conclusion
The User Management System provides a robust, scalable foundation for user registration, profile management, photo handling, and identity verification. Its layered architecture, strong validation, and integration with AWS services enable secure and efficient operations. The modular design supports future enhancements such as advanced matching algorithms, richer preference sets, and expanded media formats.

## Appendices

### API Endpoint Reference

- GET /user/details
  - Auth: Required
  - Response: { message, result: User details }

- GET /user/details/:id
  - Auth: Required
  - Response: { message, result: User details }

- GET /user/history
  - Auth: Required
  - Query: page, name, category
  - Response: { message, result: { data, pagination } }

- GET /user/similar-faces
  - Auth: Required
  - Query: page, interestedIn, minAge, maxAge, minHeight, maxHeight
  - Response: { message, result: { data, pagination } }

- POST /user/onboarding
  - Auth: Required
  - Body: OnboardingDTO
  - Response: { message, result: { user, profile } }

- PUT /user/pictures/upload
  - Auth: Required
  - Form-Data: profilePicture (1), images (1–6)
  - Response: { message, result: Photos }

- POST /user/verify
  - Auth: Required
  - Form-Data: image (1)
  - Response: { message, result: { similarity } }

**Section sources**
- [src/modules/user/route.ts](file://src/modules/user/route.ts#L1-L35)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L1-L180)