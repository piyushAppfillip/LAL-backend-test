# User Management System

<cite>
**Referenced Files in This Document**
- [user/model.ts](../../../src/modules/user/model.ts)
- [user/service.ts](../../../src/modules/user/service.ts)
- [user/controller.ts](../../../src/modules/user/controller.ts)
- [user/repo.ts](../../../src/modules/user/repo.ts)
- [user/dto.ts](../../../src/modules/user/dto.ts)
- [user-photo/model.ts](../../../src/modules/user-photo/model.ts)
- [user-photo/service.ts](../../../src/modules/user-photo/service.ts)
- [user-photo/repo.ts](../../../src/modules/user-photo/repo.ts)
- [blocked-user/model.ts](../../../src/modules/blocked-user/model.ts)
- [blocked-user/service.ts](../../../src/modules/blocked-user/service.ts)
- [removed-user/model.ts](../../../src/modules/removed-user/model.ts)
- [removed-user/service.ts](../../../src/modules/removed-user/service.ts)
- [s3.util.ts](../../../src/utils/s3.util.ts)
- [rekognition.util.ts](../../../src/utils/rekognition.util.ts)
- [block.cache.ts](../../../src/cache/block.cache.ts)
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

This document describes the User Management System for the LAL platform. It covers the complete user lifecycle from registration and onboarding through profile management, verification workflows, and account maintenance. It documents the user profile system including personal information management, photo upload and moderation, and activity status tracking. It explains user model relationships, data validation rules, and business logic implementation. It also documents the photo management system with AWS S3 integration, image processing via AWS Rekognition, and quality assurance. Finally, it covers user preferences integration, blocked users functionality, and removal system, along with practical examples, API endpoints, and operational guidance.

## Project Structure

The user management system is organized around modular domain-driven design:

- User entity and relationships
- User operations (controller, service, repository)
- Photo management (entity, service, repository)
- Verification and matching integrations (AWS S3, AWS Rekognition)
- Blocking and removal subsystems (entities, services, caches)
- Utilities for S3 and Rekognition operations

```mermaid
graph TB
subgraph "User Domain"
UModel["User Model<br/>src/modules/user/model.ts"]
URepo["User Repo<br/>src/modules/user/repo.ts"]
UService["User Service<br/>src/modules/user/service.ts"]
UController["User Controller<br/>src/modules/user/controller.ts"]
UDtos["User DTOs<br/>src/modules/user/dto.ts"]
end
subgraph "Photo Domain"
PM["UserPhoto Model<br/>src/modules/user-photo/model.ts"]
PRepo["UserPhoto Repo<br/>src/modules/user-photo/repo.ts"]
PService["UserPhoto Service<br/>src/modules/user-photo/service.ts"]
end
subgraph "External Integrations"
S3["S3 Util<br/>src/utils/s3.util.ts"]
Rek["Rekognition Util<br/>src/utils/rekognition.util.ts"]
end
subgraph "Blocking & Removal"
BUModel["BlockedUser Model<br/>src/modules/blocked-user/model.ts"]
BUService["Block Service<br/>src/modules/blocked-user/service.ts"]
RMModel["RemovedUser Model<br/>src/modules/removed-user/model.ts"]
RMService["Remove Service<br/>src/modules/removed-user/service.ts"]
BC["Block Cache<br/>src/cache/block.cache.ts"]
end
UController --> UService
UService --> URepo
UService --> PService
PService --> PRepo
UService --> S3
UService --> Rek
BUService --> BUModel
RMService --> RMModel
BUService --> BC
```

**Diagram sources**

- [user/model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)
- [user/repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [user/service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [user/controller.ts:1-373](../../../src/modules/user/controller.ts#L1-L373)
- [user/dto.ts:1-148](../../../src/modules/user/dto.ts#L1-L148)
- [user-photo/model.ts:1-22](../../../src/modules/user-photo/model.ts#L1-L22)
- [user-photo/repo.ts:1-89](../../../src/modules/user-photo/repo.ts#L1-L89)
- [user-photo/service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [s3.util.ts:1-132](../../../src/utils/s3.util.ts#L1-L132)
- [rekognition.util.ts:1-204](../../../src/utils/rekognition.util.ts#L1-L204)
- [blocked-user/model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [blocked-user/service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [removed-user/model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)
- [removed-user/service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)

**Section sources**

- [user/model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)
- [user/service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [user/controller.ts:1-373](../../../src/modules/user/controller.ts#L1-L373)
- [user/repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [user/dto.ts:1-148](../../../src/modules/user/dto.ts#L1-L148)
- [user-photo/model.ts:1-22](../../../src/modules/user-photo/model.ts#L1-L22)
- [user-photo/service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-photo/repo.ts:1-89](../../../src/modules/user-photo/repo.ts#L1-L89)
- [s3.util.ts:1-132](../../../src/utils/s3.util.ts#L1-L132)
- [rekognition.util.ts:1-204](../../../src/utils/rekognition.util.ts#L1-L204)
- [blocked-user/model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [blocked-user/service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [removed-user/model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)
- [removed-user/service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)

## Core Components

- User entity with role and many-to-many associations to interests and languages, plus verification and onboard status flags.
- User service orchestrates onboarding, profile updates, verification, photo uploads, password changes, notifications, and admin queries.
- User repository encapsulates complex SQL queries for dashboard stats, user details, and similar faces discovery.
- UserPhoto entity stores S3 keys, primary/verified flags, and links to users.
- Photo service/repo manage saving, updating, and deletion of photos with transactional safety.
- AWS S3 utility supports upload, deletion, and batch deletion operations.
- AWS Rekognition utility handles face detection, comparison, indexing, and similar faces search.
- BlockedUser and RemovedUser entities with caches for efficient block/unblock and removal operations.

**Section sources**

- [user/model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)
- [user/service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [user/repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [user-photo/model.ts:1-22](../../../src/modules/user-photo/model.ts#L1-L22)
- [user-photo/service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-photo/repo.ts:1-89](../../../src/modules/user-photo/repo.ts#L1-L89)
- [s3.util.ts:1-132](../../../src/utils/s3.util.ts#L1-L132)
- [rekognition.util.ts:1-204](../../../src/utils/rekognition.util.ts#L1-L204)
- [blocked-user/model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [removed-user/model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)

## Architecture Overview

The system follows layered architecture:

- Controllers handle HTTP requests and delegate to services.
- Services encapsulate business logic and coordinate repositories, external utilities, and caches.
- Repositories execute optimized SQL queries and maintain referential integrity.
- External integrations (S3, Rekognition) are abstracted behind utility classes.
- Caches (Redis) accelerate frequent checks like blocks and removals.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Controller as "UserController"
participant Service as "UserService"
participant PhotoSvc as "UserPhotoService"
participant S3 as "S3Util"
participant Rek as "RekognitionUtil"
Client->>Controller : Upload profile pictures
Controller->>Service : uploadProfilePictures(userId, files, lang)
Service->>Service : validateUploadedFiles()
Service->>Service : validateProfilePictureHasFace()
Service->>Rek : detectFace(s3Key)
Service->>Service : preparePhotoData()
Service->>PhotoSvc : savePhotos(photos)
PhotoSvc-->>Service : saved photos
Service-->>Controller : result
Controller-->>Client : success response
```

**Diagram sources**

- [user/controller.ts:129-155](../../../src/modules/user/controller.ts#L129-L155)
- [user/service.ts:232-246](../../../src/modules/user/service.ts#L232-L246)
- [user-photo/service.ts:6-8](../../../src/modules/user-photo/service.ts#L6-L8)
- [rekognition.util.ts:63-72](../../../src/utils/rekognition.util.ts#L63-L72)
- [s3.util.ts:100-113](../../../src/utils/s3.util.ts#L100-L113)

**Section sources**

- [user/controller.ts:1-373](../../../src/modules/user/controller.ts#L1-L373)
- [user/service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [user-photo/service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [s3.util.ts:1-132](../../../src/utils/s3.util.ts#L1-L132)
- [rekognition.util.ts:1-204](../../../src/utils/rekognition.util.ts#L1-L204)

## Detailed Component Analysis

### User Entity and Relationships

The User entity defines core attributes, verification flags, onboard status, and notification preferences. It has many-to-one relation to Role and many-to-many relations to Interests and Languages via join tables.

```mermaid
classDiagram
class User {
+string id
+string fullName
+string email
+string passwordHash
+string authType
+string appleSub
+string country
+string state
+string city
+boolean isOnboarded
+boolean isVerified
+boolean isSuspended
+boolean isProfileViewNotificationEnabled
+boolean isLikeNotificationEnabled
+boolean isMatchNotificationEnabled
+boolean isMessageNotificationEnabled
+boolean isSubscriptionNotificationEnabled
+Date createdAt
+Role role
+Interest[] interests
+Language[] languages
}
class Role {
+string id
+string name
}
class Interest {
+string id
+string name
+User[] users
}
class Language {
+string id
+string name
+User[] users
}
User --> Role : "belongs to"
User --> Interest : "many-to-many"
User --> Language : "many-to-many"
```

**Diagram sources**

- [user/model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)

**Section sources**

- [user/model.ts:1-94](../../../src/modules/user/model.ts#L1-L94)

### User Operations: Registration, Onboarding, and Profile Management

- Registration and onboarding: The service wraps onboarding steps in a transaction to update location, create profile, and persist interests atomically.
- Profile updates: Supports editing full name and email with OTP verification, changing password with validation, and updating notification settings.
- Photo management: Validates presence of profile picture and at least one additional image, ensures face detection passes, and persists photos with primary/verified flags.

```mermaid
flowchart TD
Start(["Onboarding Request"]) --> Validate["Validate DTOs"]
Validate --> UpdateLocation["Update location"]
UpdateLocation --> SaveProfile["Save user profile"]
SaveProfile --> SaveInterests["Persist interests"]
SaveInterests --> Success(["Return user + profile"])
Validate --> |Validation fails| Error(["Throw error"])
```

**Diagram sources**

- [user/service.ts:212-230](../../../src/modules/user/service.ts#L212-L230)
- [user/dto.ts:59-76](../../../src/modules/user/dto.ts#L59-L76)

**Section sources**

- [user/service.ts:200-230](../../../src/modules/user/service.ts#L200-L230)
- [user/dto.ts:59-76](../../../src/modules/user/dto.ts#L59-L76)

### Verification Workflow

The verification process validates uploaded verification image, compares faces against the stored profile picture, and marks the user as verified upon successful match. It also indexes the verification image into the Rekognition collection.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Controller as "UserController"
participant Service as "UserService"
participant PhotoSvc as "UserPhotoService"
participant S3 as "S3Util"
participant Rek as "RekognitionUtil"
Client->>Controller : POST /verify (verification image)
Controller->>Service : verifyUser(userId, file, lang)
Service->>Service : validateVerificationFile()
Service->>PhotoSvc : getProfileAndVerifiedPicturesByUserId(userId)
Service->>Service : validateVerificationEligibility()
Service->>Service : validateVerificationImageHasFace()
Service->>Rek : compareFace({sourceKey, targetBuffer})
Service->>S3 : uploadFile("users/{userId}/verification", mimetype)
Service->>Service : executeTransaction(saveVerified, markVerified)
Service-->>Controller : similarity score
Controller-->>Client : success response
```

**Diagram sources**

- [user/controller.ts:157-183](../../../src/modules/user/controller.ts#L157-L183)
- [user/service.ts:248-292](../../../src/modules/user/service.ts#L248-L292)
- [user-photo/service.ts:26-30](../../../src/modules/user-photo/service.ts#L26-L30)
- [s3.util.ts:100-113](../../../src/utils/s3.util.ts#L100-L113)
- [rekognition.util.ts:74-102](../../../src/utils/rekognition.util.ts#L74-L102)

**Section sources**

- [user/controller.ts:157-183](../../../src/modules/user/controller.ts#L157-L183)
- [user/service.ts:248-292](../../../src/modules/user/service.ts#L248-L292)
- [user-photo/service.ts:26-30](../../../src/modules/user-photo/service.ts#L26-L30)
- [s3.util.ts:100-113](../../../src/utils/s3.util.ts#L100-L113)
- [rekognition.util.ts:74-102](../../../src/utils/rekognition.util.ts#L74-L102)

### Photo Management System

- Storage: Photos are stored under user-specific S3 paths with UUID keys. Profile picture is marked primary; verified picture is marked verified.
- Processing: Face detection is enforced for profile and verification images. Rekognition is used for similarity search and indexing.
- Quality Assurance: Validation ensures at least one image is present and faces are detected. Verification requires a minimum similarity threshold.
- Deletion: Both S3 objects and DB records are removed consistently.

```mermaid
classDiagram
class UserPhoto {
+string id
+string s3Key
+boolean isPrimary
+boolean isVerified
+User user
}
class UserPhotoService {
+savePhotos(data[])
+addPhotos(data[])
+saveVerifiedPicture(data, manager)
+getProfilePictureByUserId(userId)
+getVerifiedPictureByUserId(userId)
+getProfileAndVerifiedPicturesByUserId(userId)
+updateProfilePicture(userId, s3Key, manager)
+deletePicture(userId, s3Key)
}
class UserPhotoRepository {
+save(data[])
+saveNewPhotos(data[])
+saveVerifiedPhoto(data, manager)
+findProfilePictureByUserId(userId)
+findVerifiedPictureByUserId(userId)
+findProfileAndVerifiedPicturesByUserId(userId)
+updateProfilePictureS3Key(userId, s3Key, manager)
+delete(userId, s3Key)
}
UserPhotoService --> UserPhotoRepository : "delegates"
UserPhoto --> User : "belongs to"
```

**Diagram sources**

- [user-photo/model.ts:1-22](../../../src/modules/user-photo/model.ts#L1-L22)
- [user-photo/service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-photo/repo.ts:1-89](../../../src/modules/user-photo/repo.ts#L1-L89)

**Section sources**

- [user-photo/model.ts:1-22](../../../src/modules/user-photo/model.ts#L1-L22)
- [user-photo/service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-photo/repo.ts:1-89](../../../src/modules/user-photo/repo.ts#L1-L89)
- [s3.util.ts:1-132](../../../src/utils/s3.util.ts#L1-L132)
- [rekognition.util.ts:63-102](../../../src/utils/rekognition.util.ts#L63-L102)

### Blocked Users and Removal System

- BlockedUser tracks who blocked whom with an active flag and timestamps. A unique partial index enforces a single active block per pair.
- RemovedUser tracks mutual removals with uniqueness constraints and ordering checks.
- Block cache maintains sets of blocked and blocked-by users for fast checks and invalidation.

```mermaid
erDiagram
USERS ||--o{ BLOCKED_USERS : "blocker_id"
USERS ||--o{ BLOCKED_USERS : "blocked_id"
USERS ||--o{ REMOVED_USERS : "remover_id"
USERS ||--o{ REMOVED_USERS : "removed_id"
```

**Diagram sources**

- [blocked-user/model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [removed-user/model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)

**Section sources**

- [blocked-user/model.ts:1-39](../../../src/modules/blocked-user/model.ts#L1-L39)
- [blocked-user/service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [removed-user/model.ts:1-30](../../../src/modules/removed-user/model.ts#L1-L30)
- [removed-user/service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)

### User Preferences Integration

- User profiles include gender, occupation, date of birth, height/unit, body type, relationship status, and children preference.
- Interests and languages are managed via many-to-many relationships and persisted during onboarding.
- Preferences are exposed in user details queries for matching and filtering.

**Section sources**

- [user/model.ts:78-92](../../../src/modules/user/model.ts#L78-L92)
- [user/service.ts:212-230](../../../src/modules/user/service.ts#L212-L230)
- [user/repo.ts:247-439](../../../src/modules/user/repo.ts#L247-L439)

### Data Validation Rules

- DTOs enforce field presence, types, lengths, and enumerations for onboarding, profile edits, password changes, and notification settings.
- Service validations check availability of resources (e.g., profile picture exists), eligibility for verification, and password constraints.

**Section sources**

- [user/dto.ts:1-148](../../../src/modules/user/dto.ts#L1-L148)
- [user/service.ts:464-594](../../../src/modules/user/service.ts#L464-L594)

## Dependency Analysis

- Controller depends on service for all user operations.
- Service depends on repository for persistence, photo service for media, S3 util for storage, Rekognition util for AI, and cache utilities for performance.
- Repositories depend on TypeORM DataSource and raw SQL for complex aggregations and joins.
- External dependencies: AWS SDK for S3 and Rekognition clients.

```mermaid
graph LR
Controller["UserController"] --> Service["UserService"]
Service --> Repo["UserRepository"]
Service --> PhotoService["UserPhotoService"]
PhotoService --> PhotoRepo["UserPhotoRepository"]
Service --> S3["S3Util"]
Service --> Rek["RekognitionUtil"]
Service --> Cache["BlockCache"]
Repo --> SQL["PostgreSQL"]
PhotoRepo --> SQL
```

**Diagram sources**

- [user/controller.ts:1-373](../../../src/modules/user/controller.ts#L1-L373)
- [user/service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [user/repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [user-photo/service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-photo/repo.ts:1-89](../../../src/modules/user-photo/repo.ts#L1-L89)
- [s3.util.ts:1-132](../../../src/utils/s3.util.ts#L1-L132)
- [rekognition.util.ts:1-204](../../../src/utils/rekognition.util.ts#L1-L204)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)

**Section sources**

- [user/controller.ts:1-373](../../../src/modules/user/controller.ts#L1-L373)
- [user/service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [user/repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [user-photo/service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-photo/repo.ts:1-89](../../../src/modules/user-photo/repo.ts#L1-L89)
- [s3.util.ts:1-132](../../../src/utils/s3.util.ts#L1-L132)
- [rekognition.util.ts:1-204](../../../src/utils/rekognition.util.ts#L1-L204)
- [block.cache.ts:1-153](../../../src/cache/block.cache.ts#L1-L153)

## Performance Considerations

- Use of cached lookups for blocked/removal checks reduces DB load.
- Rekognition similarity search is cached to avoid repeated expensive comparisons.
- Pagination and window functions in repository queries prevent large result sets.
- Batch deletions and transactional updates minimize write amplification.
- CloudFront URLs are constructed server-side to avoid client-side concatenation overhead.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- No files uploaded: Ensure multipart form includes profilePicture and images arrays.
- No face detected: Verify image quality and composition; Rekognition requires clear frontal faces.
- Verification failed: Images must meet similarity thresholds; retry with a recent selfie.
- Email already taken: Choose a unique email or cancel the pending OTP flow.
- Account suspended: Contact support; suspended accounts cannot perform most operations.
- S3 deletion failures: Confirm credentials and bucket permissions; use batch deletion utilities.

**Section sources**

- [user/service.ts:464-594](../../../src/modules/user/service.ts#L464-L594)
- [user/controller.ts:157-183](../../../src/modules/user/controller.ts#L157-L183)
- [s3.util.ts:19-32](../../../src/utils/s3.util.ts#L19-L32)

## Conclusion

The LAL User Management System integrates robust user lifecycle handling, secure photo workflows, and scalable verification via AWS Rekognition. It leverages caching, transactions, and optimized SQL to deliver reliable performance. The modular design enables clear separation of concerns and simplifies future enhancements.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Practical Examples and API Endpoints

- Onboarding: POST /onboarding with onboarding DTO payload.
- Upload profile pictures: POST /upload-profile-pictures with multipart files.
- Verify user: POST /verify with verification image.
- Edit user details: PUT /edit-user-details with optional profile picture.
- Update email: PUT /update-email with OTP.
- Change password: PUT /change-password.
- Edit pictures: POST /edit-picture with images.
- Delete picture: DELETE /delete-picture with image URL.
- Update notification settings: PUT /update-notification-settings.
- Delete profile: POST /delete-profile (OTP required).
- Confirm delete profile: POST /confirm-delete-profile with OTP.

**Section sources**

- [user/controller.ts:111-373](../../../src/modules/user/controller.ts#L111-L373)

### Privacy and Security Considerations

- Sensitive fields (password hash) are handled securely; never log raw passwords.
- OTP-based email changes and profile deletion mitigate unauthorized changes.
- Suspended accounts are excluded from most operations.
- Access to photos is controlled via S3 keys and CloudFront distribution.

**Section sources**

- [user/service.ts:326-394](../../../src/modules/user/service.ts#L326-L394)
- [user/repo.ts:427-430](../../../src/modules/user/repo.ts#L427-L430)
