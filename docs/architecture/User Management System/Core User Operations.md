# Core User Operations

<cite>
**Referenced Files in This Document**
- [controller.ts](../../../src/modules/user/controller.ts)
- [service.ts](../../../src/modules/user/service.ts)
- [model.ts](../../../src/modules/user/model.ts)
- [dto.ts](../../../src/modules/user/dto.ts)
- [route.ts](../../../src/modules/user/route.ts)
- [repo.ts](../../../src/modules/user/repo.ts)
- [mapper.ts](../../../src/modules/user/mapper.ts)
- [message.ts](../../../src/modules/user/message.ts)
- [enums.ts](../../../src/modules/user/enums.ts)
- [middleware.ts](../../../src/modules/user/middleware.ts)
- [user-photo/service.ts](../../../src/modules/user-photo/service.ts)
- [user-profile/service.ts](../../../src/modules/user-profile/service.ts)
- [interest/service.ts](../../../src/modules/interest/service.ts)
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

This document explains the core user operations in the LAL platform, covering user registration, authentication, profile management, and account lifecycle operations. It documents the user controller’s HTTP endpoints, the user service layer business logic, the user model and relationships, and practical examples of CRUD operations, API request/response patterns, error handling, privacy/security considerations, and performance optimization techniques.

## Project Structure

The user domain is organized by feature with clear separation of concerns:

- Controller: HTTP endpoints and request/response handling
- Service: Business logic, validations, transactions, and integrations
- Model: TypeORM entity definition and relationships
- DTO: Validation schemas for request bodies
- Repo: Database queries and aggregations
- Mapper: Response transformation
- Routes: Endpoint routing and middleware composition
- Enums: Domain enumerations
- Message: Localized success/error/notification texts
- Middleware: Pre-processing for uploads and deletions
- Supporting services: user-photo, user-profile, interest

```mermaid
graph TB
Client["Client"] --> Router["Express Router<br/>src/modules/user/route.ts"]
Router --> Controller["UserController<br/>src/modules/user/controller.ts"]
Controller --> Service["UserService<br/>src/modules/user/service.ts"]
Service --> Repo["UserRepository<br/>src/modules/user/repo.ts"]
Service --> PhotoSvc["UserPhotoService<br/>src/modules/user-photo/service.ts"]
Service --> ProfileSvc["UserProfileService<br/>src/modules/user-profile/service.ts"]
Service --> InterestSvc["InterestService<br/>src/modules/interest/service.ts"]
Service --> Utils["AWS S3 / Rekognition / OTP / JWT / Cache"]
Repo --> DB["PostgreSQL"]
PhotoSvc --> DB
ProfileSvc --> DB
InterestSvc --> DB
```

**Diagram sources**

- [route.ts:1-71](../../../src/modules/user/route.ts#L1-L71)
- [controller.ts:1-373](../../../src/modules/user/controller.ts#L1-L373)
- [service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [user-photo/service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-profile/service.ts:1-86](../../../src/modules/user-profile/service.ts#L1-L86)
- [interest/service.ts:1-17](../../../src/modules/interest/service.ts#L1-L17)

**Section sources**

- [route.ts:1-71](../../../src/modules/user/route.ts#L1-L71)
- [controller.ts:1-373](../../../src/modules/user/controller.ts#L1-L373)
- [service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [mapper.ts:1-84](../../../src/modules/user/mapper.ts#L1-L84)
- [dto.ts:1-148](../../../src/modules/user/dto.ts#L1-L148)
- [enums.ts:1-6](../../../src/modules/user/enums.ts#L1-L6)
- [message.ts:1-173](../../../src/modules/user/message.ts#L1-L173)
- [middleware.ts:1-21](../../../src/modules/user/middleware.ts#L1-L21)

## Core Components

- User entity with fields for identity, authentication, location, verification, onboard status, and notification preferences; many-to-many relationships with interests and languages.
- DTOs define strict validation rules for onboarding, profile editing, email updates, password changes, and notification settings.
- Controller exposes endpoints for user details retrieval, onboarding completion, profile picture upload/verification, email/password updates, picture edits/deletions, notification settings, and profile/account deletion.
- Service orchestrates validations, transactions, external integrations (S3, Rekognition), and cross-service calls (user-photo, user-profile, interest).
- Repo encapsulates complex SQL queries and aggregations for user data, photos, and dashboard statistics.
- Mapper transforms database results into normalized response shapes.
- Routes bind endpoints to controller methods with appropriate middleware and DTO validation.

**Section sources**

- [model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)
- [dto.ts:1-148](../../../src/modules/user/dto.ts#L1-L148)
- [controller.ts:1-373](../../../src/modules/user/controller.ts#L1-L373)
- [service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [mapper.ts:1-84](../../../src/modules/user/mapper.ts#L1-L84)
- [route.ts:1-71](../../../src/modules/user/route.ts#L1-L71)
- [enums.ts:1-6](../../../src/modules/user/enums.ts#L1-L6)
- [message.ts:1-173](../../../src/modules/user/message.ts#L1-L173)
- [middleware.ts:1-21](../../../src/modules/user/middleware.ts#L1-L21)

## Architecture Overview

The user module follows layered architecture:

- Presentation: Express routes and controller handle HTTP requests/responses
- Application: Service coordinates business rules, validations, transactions, and external services
- Persistence: Repository executes SQL queries and maintains normalized data
- Integrations: S3 for storage, AWS Rekognition for face detection/comparison, OTP/email for verification, JWT for auth, Redis cache for performance

```mermaid
sequenceDiagram
participant C as "Client"
participant R as "Router<br/>route.ts"
participant Uc as "UserController<br/>controller.ts"
participant Us as "UserService<br/>service.ts"
participant Up as "UserPhotoService<br/>user-photo/service.ts"
participant Ur as "UserRepository<br/>repo.ts"
participant Db as "DB"
C->>R : "PUT /user/pictures/upload"
R->>Uc : "uploadProfilePictures(req,res)"
Uc->>Us : "uploadProfilePictures(userId, files, lang)"
Us->>Us : "validateUploadedFiles()"
Us->>Us : "validateProfilePictureHasFace()"
Us->>Up : "savePhotos(photos)"
Up->>Db : "INSERT user_photos"
Us-->>Uc : "result"
Uc-->>C : "{ message, result }"
```

**Diagram sources**

- [route.ts:28-37](../../../src/modules/user/route.ts#L28-L37)
- [controller.ts:129-155](../../../src/modules/user/controller.ts#L129-L155)
- [service.ts:232-246](../../../src/modules/user/service.ts#L232-L246)
- [user-photo/service.ts:6-8](../../../src/modules/user-photo/service.ts#L6-L8)
- [repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)

## Detailed Component Analysis

### User Controller Endpoints

Key endpoints and responsibilities:

- GET /user/details: Retrieve current user details with localized messaging
- GET /user/details/:id: Retrieve another user’s details with optional profile-view notification
- GET /user/similar-faces: Find users with similar faces using Rekognition and filters
- GET /user/history: Paginated user activity history with counts
- POST /user/onboarding: Complete onboarding (location, profile, interests) in a transaction
- PUT /user/pictures/upload: Upload profile and gallery images with S3 cleanup middleware
- POST /user/verify: Verify user identity via face comparison with Rekognition
- PUT /user/details: Update profile and optionally change email (with OTP)
- PUT /user/email: Confirm email change via OTP
- PUT /user/picture: Add more pictures
- PUT /user/password: Change password after validating old/new passwords
- PUT /user/notification-settings: Toggle notification preferences
- DELETE /user/picture: Remove a specific picture by URL
- DELETE /user/profile: Send OTP to delete profile
- DELETE /user/profile/confirm: Confirm deletion via OTP
- DELETE /user/v2/profile: Hard delete account

```mermaid
flowchart TD
Start(["Request Received"]) --> Parse["Parse Path & Method"]
Parse --> RouteMap{"Route Mapped?"}
RouteMap --> |Yes| Validate["Validate DTO (if any)"]
RouteMap --> |No| NotFound["404 Not Found"]
Validate --> CallCtrl["Call Controller Handler"]
CallCtrl --> TryExec["Try/Catch Block"]
TryExec --> Success["2xx Response"]
TryExec --> CatchErr["Throw Exception"]
CatchErr --> HandleErr["Global/Error Middleware"]
HandleErr --> Respond["JSON Response"]
Success --> Respond
```

**Diagram sources**

- [route.ts:1-71](../../../src/modules/user/route.ts#L1-L71)
- [controller.ts:1-373](../../../src/modules/user/controller.ts#L1-L373)

**Section sources**

- [controller.ts:10-373](../../../src/modules/user/controller.ts#L10-L373)
- [route.ts:18-71](../../../src/modules/user/route.ts#L18-L71)

### User Service Layer

Responsibilities:

- Query user details by ID, email, Apple subscription
- Onboarding: Save location, user profile, and interests in a single transaction
- Image operations: Validate files, detect faces, upload to S3, persist metadata
- Verification: Compare face images via Rekognition, mark user verified, invalidate caches
- Settings: Update profile, email (with OTP), password (with validation), notification settings
- History: Aggregate paginated history with counts
- Deletion: OTP-based profile deletion and hard account removal

Validation and error handling:

- Throws localized errors for missing files, verification failures, invalid credentials, and duplicate emails
- Uses OTP utilities for sensitive operations (email change, profile deletion)
- Uses password utilities for hashing and comparison

Transactions:

- Wraps multi-step operations (onboarding, verification) in TypeORM transactions to maintain consistency

External integrations:

- S3: Upload/delete files and folders
- Rekognition: Detect faces and compare faces
- Notifications: Producer for profile-view events

```mermaid
classDiagram
class UserService {
+getUserDetailsById(userId, lang, currentUser?)
+completeOnboarding(userId, data)
+uploadProfilePictures(userId, files, lang)
+verifyUser(userId, file, lang)
+editUserDetails(user, data, profilePicture, lang)
+updateEmail(userId, data, lang)
+editPicture(userId, images, lang)
+changePassword(userId, data, lang)
+deletePicture(userId, s3Key)
+updateNotificationSettings(userId, data)
+deleteUserProfile(userId, lang)
+confirmDeleteProfile(user, otp, lang)
+deleteAccount(userId)
-executeTransaction(cb)
}
class UserPhotoService {
+savePhotos(data[])
+addPhotos(data[])
+saveVerifiedPicture(data, manager)
+getProfileAndVerifiedPicturesByUserId(userId)
+updateProfilePicture(userId, s3key, manager)
+deletePicture(userId, s3Key)
}
class UserProfileService {
+saveUserProfile(data, manager)
+updatePersonalDetails(userId, data)
}
class InterestService {
+saveInterests(data, manager)
}
UserService --> UserPhotoService : "uses"
UserService --> UserProfileService : "uses"
UserService --> InterestService : "uses"
```

**Diagram sources**

- [service.ts:46-793](../../../src/modules/user/service.ts#L46-L793)
- [user-photo/service.ts:5-42](../../../src/modules/user-photo/service.ts#L5-L42)
- [user-profile/service.ts:9-86](../../../src/modules/user-profile/service.ts#L9-L86)
- [interest/service.ts:4-17](../../../src/modules/interest/service.ts#L4-L17)

**Section sources**

- [service.ts:100-399](../../../src/modules/user/service.ts#L100-L399)
- [message.ts:82-161](../../../src/modules/user/message.ts#L82-L161)

### User Model and Relationships

The User entity defines:

- Identity: UUID primary key, full name, unique email, optional Apple subscription
- Authentication: auth type, optional password hash
- Location: country, state, city
- Lifecycle: isOnboarded, isVerified, isSuspended
- Preferences: per-notification toggles
- Associations: Role (many-to-one), Interests and Languages (many-to-many)
- Metadata: creation timestamp

```mermaid
erDiagram
USERS {
uuid id PK
varchar full_name
text email UK
text password_hash
varchar auth_type
varchar apple_sub UK
varchar country
varchar state
varchar city
boolean is_onboarded
boolean is_verified
boolean is_suspended
boolean is_profile_view_notification_enabled
boolean is_like_notification_enabled
boolean is_match_notification_enabled
boolean is_message_notification_enabled
boolean is_subscription_notification_enabled
timestamp created_at
}
ROLES {
uuid id PK
}
INTERESTS {
uuid id PK
varchar name
}
LANGUAGES {
uuid id PK
varchar name
}
USERS ||--|| ROLES : "has role"
USERS ||--o{ USER_INTERESTS : "has"
USER_INTERESTS }o--|| INTERESTS : "interest"
USERS ||--o{ USER_LANGUAGES : "has"
USER_LANGUAGES }o--|| LANGUAGES : "language"
```

**Diagram sources**

- [model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)

**Section sources**

- [model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)

### DTOs and Validation Rules

- OnboardingDTO: nested LocationDTO and ProfileDTO, array of interests
- EditUserDetailsDto: optional full name, required email
- EditEmailDto: email and 6-digit OTP
- ChangePasswordDto: old/new passwords
- NotificationSettingsDto: booleans for notification toggles
- DeletePictureDto: image URL string
- DeleteProfileDto: 6-digit OTP

Validation ensures:

- Required fields, proper types, lengths, formats
- Enum constraints for gender
- Unique constraints enforced at service level (e.g., email uniqueness)

**Section sources**

- [dto.ts:24-148](../../../src/modules/user/dto.ts#L24-L148)

### API Endpoints and Examples

- Get user details
  - Method: GET
  - Path: /user/details
  - Auth: Required
  - Response: localized success message + user data

- Get user details by ID
  - Method: GET
  - Path: /user/details/:id
  - Auth: Required
  - Response: localized success message + user data

- Get similar users by face
  - Method: GET
  - Path: /user/similar-faces?interestedIn&minAge&maxAge&minHeight&maxHeight&page
  - Auth: Required
  - Response: localized success message + paginated results

- Get user history
  - Method: GET
  - Path: /user/history?page&name&category
  - Auth: Required
  - Response: localized success message + history counts + paginated items

- Onboarding
  - Method: POST
  - Path: /user/onboarding
  - Auth: Required
  - Body: OnboardingDTO
  - Response: localized success message + { user, profile }

- Upload profile pictures
  - Method: PUT
  - Path: /user/pictures/upload
  - Auth: Required
  - Body: multipart/form-data with profilePicture and images
  - Response: localized success message + saved photos

- Verify user
  - Method: POST
  - Path: /user/verify
  - Auth: Required
  - Body: single image file
  - Response: similarity score

- Edit user details
  - Method: PUT
  - Path: /user/details
  - Auth: Required
  - Body: optional profilePicture + EditUserDetailsDto
  - Response: localized success message + { isEmailChanged }

- Update email
  - Method: PUT
  - Path: /user/email
  - Auth: Required
  - Body: EditEmailDto
  - Response: localized success message

- Edit pictures
  - Method: PUT
  - Path: /user/picture
  - Auth: Required
  - Body: array of images
  - Response: localized success message + URLs

- Change password
  - Method: PUT
  - Path: /user/password
  - Auth: Required
  - Body: ChangePasswordDto
  - Response: localized success message

- Update notification settings
  - Method: PUT
  - Path: /user/notification-settings
  - Auth: Required
  - Body: NotificationSettingsDto
  - Response: localized success message

- Delete picture
  - Method: DELETE
  - Path: /user/picture
  - Auth: Required
  - Body: DeletePictureDto
  - Response: localized success message

- Delete profile (initiate)
  - Method: DELETE
  - Path: /user/profile
  - Auth: Required
  - Response: localized success message + OTP

- Confirm delete profile
  - Method: DELETE
  - Path: /user/profile/confirm
  - Auth: Required
  - Body: DeleteProfileDto
  - Response: localized success message

- Delete account (hard)
  - Method: DELETE
  - Path: /user/v2/profile
  - Auth: Required
  - Response: localized success message

**Section sources**

- [route.ts:18-71](../../../src/modules/user/route.ts#L18-L71)
- [controller.ts:10-373](../../../src/modules/user/controller.ts#L10-L373)
- [dto.ts:24-148](../../../src/modules/user/dto.ts#L24-L148)
- [message.ts:1-173](../../../src/modules/user/message.ts#L1-L173)

### Error Handling Strategies

- Localized messages via message catalog
- Validation errors thrown as bad requests
- Verification failures mapped to specific error codes/messages
- OTP verification failures handled centrally
- Global error middleware converts exceptions to JSON responses

**Section sources**

- [controller.ts:171-182](../../../src/modules/user/controller.ts#L171-L182)
- [service.ts:440-594](../../../src/modules/user/service.ts#L440-L594)
- [message.ts:82-161](../../../src/modules/user/message.ts#L82-L161)

### Data Privacy and Security Considerations

- Password hashing and secure comparison
- OTP-based sensitive operations (email change, profile deletion)
- Controlled exposure of fields in response mappers
- Suspended account checks and user existence validations
- File deletion safeguards during failures (S3 cleanup)
- JWT-based auth middleware integration (referenced in controller usage)

**Section sources**

- [service.ts:359-368](../../../src/modules/user/service.ts#L359-L368)
- [service.ts:326-337](../../../src/modules/user/service.ts#L326-L337)
- [service.ts:384-394](../../../src/modules/user/service.ts#L384-L394)
- [mapper.ts:4-83](../../../src/modules/user/mapper.ts#L4-L83)

## Dependency Analysis

The user service depends on:

- Repositories and services for related aggregates (user photos, profiles, interests)
- External utilities for S3, Rekognition, OTP, JWT, caching, and messaging
- DTOs for validation and request shaping

```mermaid
graph LR
Controller["UserController"] --> Service["UserService"]
Service --> Repo["UserRepository"]
Service --> PhotoSvc["UserPhotoService"]
Service --> ProfileSvc["UserProfileService"]
Service --> InterestSvc["InterestService"]
Service --> Utils["S3/Rekognition/OTP/Cache/Message"]
Repo --> DB["PostgreSQL"]
PhotoSvc --> DB
ProfileSvc --> DB
InterestSvc --> DB
```

**Diagram sources**

- [controller.ts:1-373](../../../src/modules/user/controller.ts#L1-L373)
- [service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [user-photo/service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-profile/service.ts:1-86](../../../src/modules/user-profile/service.ts#L1-L86)
- [interest/service.ts:1-17](../../../src/modules/interest/service.ts#L1-L17)

**Section sources**

- [service.ts:1-22](../../../src/modules/user/service.ts#L1-L22)
- [controller.ts:1-8](../../../src/modules/user/controller.ts#L1-L8)

## Performance Considerations

- Pagination: All list-like queries use fixed page sizes and computed totals
- Aggregation queries: Complex SQL queries in repository minimize round-trips and shape data close to the DB
- Caching: Cache invalidation after verification and profile updates
- Transactions: Batch related writes to reduce partial states and retries
- S3 operations: Parallel deletes and uploads; cleanup on failure
- Index hints: Comments indicate indexes for optimized lookups

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Missing or invalid files during upload/verification: ensure multipart form fields and valid images with detectable faces
- Verification failures: verify image quality and Rekognition availability; check localized error messages
- Invalid credentials: confirm password hashing and comparison logic
- Duplicate email: ensure uniqueness validation passes before update
- OTP failures: verify OTP delivery and expiration

**Section sources**

- [service.ts:464-543](../../../src/modules/user/service.ts#L464-L543)
- [service.ts:545-581](../../../src/modules/user/service.ts#L545-L581)
- [message.ts:125-161](../../../src/modules/user/message.ts#L125-L161)

## Conclusion

The user module implements robust, secure, and scalable user operations with clear separation of concerns. Controllers expose intuitive endpoints, services enforce strong validations and manage transactions, repositories optimize data access, and integrations with S3 and Rekognition enable modern features like face matching and verification. Adhering to the documented patterns ensures consistent behavior, strong security, and maintainable extensions.

## Appendices

### API Request/Response Patterns

- Onboarding
  - Request: OnboardingDTO
  - Response: { message, result: { user, profile } }
- Upload Pictures
  - Request: multipart/form-data (profilePicture, images)
  - Response: { message, result: [photos] }
- Verify User
  - Request: single image file
  - Response: { message, result: { similarity } }
- Email Update
  - Request: EditEmailDto (email, otp)
  - Response: { message }
- Password Change
  - Request: ChangePasswordDto (oldPassword, newPassword)
  - Response: { message }
- Profile Deletion Initiation
  - Response: { message, result: { otpSent: true } }
- Confirm Profile Deletion
  - Request: DeleteProfileDto (otp)
  - Response: { message, result: { deleted: true } }

**Section sources**

- [route.ts:24-68](../../../src/modules/user/route.ts#L24-L68)
- [dto.ts:59-148](../../../src/modules/user/dto.ts#L59-L148)
- [message.ts:1-173](../../../src/modules/user/message.ts#L1-L173)
