# User Management System

<cite>
**Referenced Files in This Document**
- [src/modules/user/service.ts](file://src/modules/user/service.ts)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts)
- [src/modules/user/model.ts](file://src/modules/user/model.ts)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts)
- [src/modules/user/dto.ts](file://src/modules/user/dto.ts)
- [src/modules/user/mapper.ts](file://src/modules/user/mapper.ts)
- [src/modules/user/enums.ts](file://src/modules/user/enums.ts)
- [src/modules/user/route.ts](file://src/modules/user/route.ts)
- [src/modules/user/message.ts](file://src/modules/user/message.ts)
- [src/modules/user/middleware.ts](file://src/modules/user/middleware.ts)
- [src/modules/user-profile/service.ts](file://src/modules/user-profile/service.ts)
- [src/modules/user-profile/repo.ts](file://src/modules/user-profile/repo.ts)
- [src/modules/user-profile/model.ts](file://src/modules/user-profile/model.ts)
- [src/modules/user-profile/dto.ts](file://src/modules/user-profile/dto.ts)
- [src/modules/user-photo/service.ts](file://src/modules/user-photo/service.ts)
- [src/modules/user-photo/repo.ts](file://src/modules/user-photo/repo.ts)
- [src/modules/user-photo/model.ts](file://src/modules/user-photo/model.ts)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts)
- [src/modules/admin/service.ts](file://src/modules/admin/service.ts)
</cite>

## Update Summary
**Changes Made**
- Enhanced user profile management with improved personal details handling and preference integration
- Strengthened photo management system with better validation and verification workflows
- Improved user data update operations with enhanced edge case handling
- Expanded preference integration across user profiles, lifestyle preferences, and dating preferences
- Enhanced error handling and validation for user data operations

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Enhanced Profile Management](#enhanced-profile-management)
7. [Improved Photo Management](#improved-photo-management)
8. [Advanced Preference Integration](#advanced-preference-integration)
9. [Edge Case Handling](#edge-case-handling)
10. [Dependency Analysis](#dependency-analysis)
11. [Performance Considerations](#performance-considerations)
12. [Troubleshooting Guide](#troubleshooting-guide)
13. [Conclusion](#conclusion)

## Introduction
This document provides comprehensive documentation for the User Management System, covering the architecture, components, data flows, and operational procedures. The system manages user profiles, onboarding, photo uploads, facial verification, similarity matching, and user history tracking. It integrates with external services for image processing and cloud storage, and exposes REST endpoints for client consumption.

**Updated** Enhanced with improved profile handling, photo management workflows, preference integration, and better edge case handling for user data updates.

## Project Structure
The User Management System is organized into modular components under the `src/modules/user` directory, with supporting services for user profiles, photos, and utilities for AWS Rekognition and S3. Routes are defined in a dedicated router module and wired into the main application.

```mermaid
graph TB
subgraph "User Module"
Controller["UserController<br/>src/modules/user/controller.ts"]
Service["UserService<br/>src/modules/user/service.ts"]
Model["User Model<br/>src/modules/user/model.ts"]
Repo["UserRepository<br/>src/modules/user/repo.ts"]
DTO["Onboarding DTO<br/>src/modules/user/dto.ts"]
Mapper["User Mapper<br/>src/modules/user/mapper.ts"]
Enums["Category Enum<br/>src/modules/user/enums.ts"]
Routes["User Routes<br/>src/modules/user/route.ts"]
Messages["User Messages<br/>src/modules/user/message.ts"]
Middleware["Delete Old Photos Middleware<br/>src/modules/user/middleware.ts"]
end
subgraph "Enhanced Profile Management"
UserProfileSvc["UserProfile Service<br/>src/modules/user-profile/service.ts"]
UserProfileRepo["UserProfile Repository<br/>src/modules/user-profile/repo.ts"]
UserProfileModel["UserProfile Model<br/>src/modules/user-profile/model.ts"]
UserProfileDTO["Personal Details DTO<br/>src/modules/user-profile/dto.ts"]
end
subgraph "Enhanced Photo Management"
UserPhotoSvc["UserPhoto Service<br/>src/modules/user-photo/service.ts"]
UserPhotoRepo["UserPhoto Repository<br/>src/modules/user-photo/repo.ts"]
UserPhotoModel["UserPhoto Model<br/>src/modules/user-photo/model.ts"]
end
subgraph "Supporting Modules"
AdminSvc["Admin Service<br/>src/modules/admin/service.ts"]
end
subgraph "Utilities"
Rekognition["Rekognition Util<br/>src/utils/rekognition.util.ts"]
S3Util["S3 Util<br/>src/utils/s3.util.ts"]
end
Routes --> Controller
Controller --> Service
Service --> Repo
Service --> UserProfileSvc
Service --> UserPhotoSvc
Service --> Rekognition
Service --> S3Util
Service --> Mapper
Service --> DTO
Service --> Enums
Service --> Messages
Controller --> Middleware
AdminSvc --> Service
```

**Diagram sources**
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L1-L200)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L597)
- [src/modules/user/model.ts](file://src/modules/user/model.ts#L1-L86)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L1-L930)
- [src/modules/user/dto.ts](file://src/modules/user/dto.ts#L1-L89)
- [src/modules/user/mapper.ts](file://src/modules/user/mapper.ts#L1-L80)
- [src/modules/user/enums.ts](file://src/modules/user/enums.ts#L1-L6)
- [src/modules/user/route.ts](file://src/modules/user/route.ts#L1-L38)
- [src/modules/user/message.ts](file://src/modules/user/message.ts#L1-L108)
- [src/modules/user/middleware.ts](file://src/modules/user/middleware.ts#L1-L21)
- [src/modules/user-profile/service.ts](file://src/modules/user-profile/service.ts#L1-L86)
- [src/modules/user-profile/repo.ts](file://src/modules/user-profile/repo.ts#L1-L74)
- [src/modules/user-profile/model.ts](file://src/modules/user-profile/model.ts#L1-L48)
- [src/modules/user-profile/dto.ts](file://src/modules/user-profile/dto.ts#L1-L41)
- [src/modules/user-photo/service.ts](file://src/modules/user-photo/service.ts#L1-L34)
- [src/modules/user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L1-L50)
- [src/modules/user-photo/model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [src/modules/admin/service.ts](file://src/modules/admin/service.ts#L1-L54)

**Section sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L597)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L1-L200)
- [src/modules/user/model.ts](file://src/modules/user/model.ts#L1-L86)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L1-L930)
- [src/modules/user/dto.ts](file://src/modules/user/dto.ts#L1-L89)
- [src/modules/user/mapper.ts](file://src/modules/user/mapper.ts#L1-L80)
- [src/modules/user/enums.ts](file://src/modules/user/enums.ts#L1-L6)
- [src/modules/user/route.ts](file://src/modules/user/route.ts#L1-L38)
- [src/modules/user/message.ts](file://src/modules/user/message.ts#L1-L108)
- [src/modules/user/middleware.ts](file://src/modules/user/middleware.ts#L1-L21)
- [src/modules/user-profile/service.ts](file://src/modules/user-profile/service.ts#L1-L86)
- [src/modules/user-profile/repo.ts](file://src/modules/user-profile/repo.ts#L1-L74)
- [src/modules/user-profile/model.ts](file://src/modules/user-profile/model.ts#L1-L48)
- [src/modules/user-profile/dto.ts](file://src/modules/user-profile/dto.ts#L1-L41)
- [src/modules/user-photo/service.ts](file://src/modules/user-photo/service.ts#L1-L34)
- [src/modules/user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L1-L50)
- [src/modules/user-photo/model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [src/modules/admin/service.ts](file://src/modules/admin/service.ts#L1-L54)

## Core Components
- User Model: Defines the database schema for users, including identity, authentication type, location, verification flags, and relationships to roles, interests, and languages.
- User Repository: Implements SQL queries for user retrieval, dashboard statistics, filtering, and history aggregation with joins to related entities.
- User Service: Orchestrates business logic including onboarding, photo upload/validation, facial verification, similarity search, and response formatting.
- User Controller: Exposes REST endpoints for user operations, handles request parsing, and delegates to the service layer.
- Enhanced Profile Management: UserProfile service and repository handle comprehensive personal details, preferences, and profile updates with transactional integrity.
- Enhanced Photo Management: UserPhoto service and repository manage photo persistence, verification workflows, and profile/verified picture associations.
- Utilities: RekognitionUtil integrates with AWS Rekognition for face detection, comparison, and collection indexing; S3Util manages cloud storage operations.
- Routing and Middleware: Routes define endpoint mappings; middleware handles pre-upload cleanup of old photos.

**Updated** Enhanced with improved profile management capabilities, stronger photo validation workflows, and better preference integration.

**Section sources**
- [src/modules/user/model.ts](file://src/modules/user/model.ts#L1-L86)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L1-L930)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L597)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L1-L200)
- [src/modules/user-profile/service.ts](file://src/modules/user-profile/service.ts#L1-L86)
- [src/modules/user-profile/repo.ts](file://src/modules/user-profile/repo.ts#L1-L74)
- [src/modules/user-profile/model.ts](file://src/modules/user-profile/model.ts#L1-L48)
- [src/modules/user-profile/dto.ts](file://src/modules/user-profile/dto.ts#L1-L41)
- [src/modules/user-photo/service.ts](file://src/modules/user-photo/service.ts#L1-L34)
- [src/modules/user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L1-L50)
- [src/modules/user-photo/model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [src/modules/user/route.ts](file://src/modules/user/route.ts#L1-L38)
- [src/modules/user/middleware.ts](file://src/modules/user/middleware.ts#L1-L21)

## Architecture Overview
The system follows a layered architecture:
- Presentation Layer: Express routes and controllers handle HTTP requests and responses.
- Application Layer: Services encapsulate business logic and coordinate between repositories, utilities, and external services.
- Data Access Layer: Repositories execute optimized SQL queries with joins and aggregations.
- External Integrations: AWS Rekognition for facial analysis and AWS S3 for media storage.

```mermaid
graph TB
Client["Client Application"] --> Routes["Express Routes<br/>src/modules/user/route.ts"]
Routes --> Controller["UserController<br/>src/modules/user/controller.ts"]
Controller --> Service["UserService<br/>src/modules/user/service.ts"]
Service --> Repo["UserRepository<br/>src/modules/user/repo.ts"]
Service --> UserProfileSvc["UserProfileService<br/>src/modules/user-profile/service.ts"]
Service --> UserPhotoSvc["UserPhotoService<br/>src/modules/user-photo/service.ts"]
Service --> Rekognition["RekognitionUtil<br/>src/utils/rekognition.util.ts"]
Service --> S3["S3Util<br/>src/utils/s3.util.ts"]
Service --> Mapper["UserMapper<br/>src/modules/user/mapper.ts"]
Admin["AdminService<br/>src/modules/admin/service.ts"] --> Service
```

**Diagram sources**
- [src/modules/user/route.ts](file://src/modules/user/route.ts#L1-L38)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L1-L200)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L597)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L1-L930)
- [src/modules/user-profile/service.ts](file://src/modules/user-profile/service.ts#L1-L86)
- [src/modules/user-photo/service.ts](file://src/modules/user-photo/service.ts#L1-L34)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [src/modules/user/mapper.ts](file://src/modules/user/mapper.ts#L1-L80)
- [src/modules/admin/service.ts](file://src/modules/admin/service.ts#L1-L54)

## Detailed Component Analysis

### User Service
The User Service is the central orchestrator for user-related operations:
- Query Methods: Retrieve paginated users, dashboard statistics, user details by ID, and user history with counts and pagination.
- Onboarding: Completes user onboarding by updating location, saving profile, and persisting interests within a transaction.
- Photo Operations: Validates uploaded files, ensures face presence in profile pictures, prepares photo data, and saves photos via the photo service.
- Verification: Validates verification file eligibility, checks face presence, compares faces using Rekognition, updates verified photo, marks user as verified, and invalidates caches.
- Similar Users: Uses Rekognition to find users with similar faces, retrieves active users with filters, and formats results with pagination.
- Utility Methods: Formats user responses, profile responses, similar users, and history with counts and pagination.

```mermaid
classDiagram
class UserService {
+getUsers(filters) Promise~Object~
+getDashboardStats(filter) Promise~Object~
+getUserDetailsById(userId, lang, currentUser) Promise~Object~
+getUsersWithSimilarFaces(userId, lang, filters) Promise~Object~
+getHistory(userId, filters) Promise~Object~
+completeOnboarding(userId, data) Promise~Object~
+uploadProfilePictures(userId, files, lang) Promise~Object~
+verifyUser(userId, file, lang) Promise~Object~
+editUserDetails(user, data) Promise~Object~
+deletePicture(userId, s3Key) Promise~Object~
+deleteUserProfileById(userId) Promise~Object~
-saveUser(userData) Promise~User~
-updateUserPassword(email, hashedPassword) Promise~Object~
-getFcmTokenByUserId(userId) Promise~string|null~
-updateFcmTokenByEmail(email, fcmToken) Promise~Object~
-getUsersWithFcmToken(batchSize, offset) Promise~Array~
-executeTransaction(callback) Promise~T~
-formatUserWithPicture(result, type) Object
-formatProfileResponse(profile) Object
-formatSimilarUsersResponse(users, ids, filters) Object
-formatUserHistoryResponse(data, filters) Object
}
class UserRepository {
+findUsers(filters) Promise~Array~
+findDashboardStats(filter) Promise~Object~
+findActiveUserById(id, lang) Promise~Object~
+findActiveUsersById(userId, ids, filters, lang) Promise~Array~
+findUserHistory(userId, filters) Promise~Array~
+findByEmail(email) Promise~User|null~
+findActiveUserByEmail(email) Promise~User|null~
+findActiveUserByEmailAndRole(email, role) Promise~Object~
+findUserAndProfilePictureById(userId) Promise~Object~
+findUserAndVerifiedPictureById(userId) Promise~Object~
+findFcmTokenByUserId(userId) Promise~string|null~
+findUsersWithFcmToken(batchSize, offset) Promise~Array~
+save(userData) Promise~User~
+updatePasswordByEmail(email, hashedPassword) Promise~Object~
+updateLocationById(userId, data, manager) Promise~User~
+updateUserDetailsById(userId, userDetails) Promise~Object~
+updateIsVerifiedById(userId, manager) Promise~Object~
+updateIsOnboardedById(userId, manager) Promise~Object~
+updateFcmTokenByEmail(email, fcmToken) Promise~Object~
+deleteUserById(userId) Promise~boolean~
}
class UserProfileService {
+saveUserProfile(data, manager) Promise~UserProfile~
+updatePersonalDetails(userId, data) Promise~Object~
}
class UserPhotoService {
+savePhotos(data) Promise~UserPhoto[]~
+saveVerifiedPicture(data, manager) Promise~UserPhoto~
+getProfilePictureByUserId(userId) Promise~UserPhoto|null~
+getVerifiedPictureByUserId(userId) Promise~UserPhoto|null~
+getProfileAndVerifiedPicturesByUserId(userId) Promise~Object~
+deletePicture(userId, s3Key) Promise~void~
}
class RekognitionUtil {
+detectFace(image) Promise~Object~
+compareFace(args, lang) Promise~Object~
+searchUsersWithSimilarFaces(userId, key) Promise~Array~
+getAllOtherRemainingUsersInCollection(userId, excludeUserIds) Promise~Array~
}
class S3Util {
+deleteFile(key) Promise~void~
+deleteFolder(prefix) Promise~void~
+deleteMultipleFiles(keys) Promise~void~
+uploadFile(folder, buffer, mime) Promise~string~
}
UserService --> UserRepository : "uses"
UserService --> UserProfileService : "uses"
UserService --> UserPhotoService : "uses"
UserService --> RekognitionUtil : "uses"
UserService --> S3Util : "uses"
```

**Diagram sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L597)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L1-L930)
- [src/modules/user-profile/service.ts](file://src/modules/user-profile/service.ts#L1-L86)
- [src/modules/user-photo/service.ts](file://src/modules/user-photo/service.ts#L1-L34)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts#L1-L114)

**Section sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L597)

### User Controller
The User Controller handles HTTP requests and responses:
- Endpoints: GET /details, GET /details/:id, GET /history, GET /similar-faces, POST /onboarding, PUT /pictures/upload, POST /verify, DELETE /profile.
- Request Processing: Parses query parameters, validates DTOs, extracts language code, and delegates to the service layer.
- Response Handling: Returns localized success messages and formatted results.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Router as "Express Router<br/>src/modules/user/route.ts"
participant Controller as "UserController<br/>src/modules/user/controller.ts"
participant Service as "UserService<br/>src/modules/user/service.ts"
Client->>Router : HTTP Request
Router->>Controller : Route to handler
Controller->>Controller : Parse params/query/body
Controller->>Service : Call business method
Service-->>Controller : Return result
Controller-->>Client : JSON response with localized message
```

**Diagram sources**
- [src/modules/user/route.ts](file://src/modules/user/route.ts#L1-L38)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L1-L200)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L597)

**Section sources**
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L1-L200)
- [src/modules/user/route.ts](file://src/modules/user/route.ts#L1-L38)

### User Repository
The User Repository executes complex SQL queries:
- findUsers: Paginates users with optional verification and suspension filters.
- findDashboardStats: Aggregates statistics for countries, occupations, age/gender distribution, and summary counts.
- findActiveUserById: Joins users with profiles, interests, languages, lifestyle preferences, dating preferences, prompts, and photos; includes unread counts and subscription status.
- findActiveUsersById: Retrieves similar users with filters for interested-in, age, and height; excludes blocked users and those who reacted.
- findUserHistory: Aggregates user reaction history with counts and category filtering.
- Other Finders: Email-based lookups, FCM token retrieval, and profile/verified picture retrieval.

```mermaid
flowchart TD
Start(["Repository Method Entry"]) --> QueryBuild["Build SQL Query with Joins"]
QueryBuild --> Filters{"Apply Filters"}
Filters --> |Users| UsersQuery["SELECT users with counts"]
Filters --> |Dashboard Stats| StatsQuery["CTE-based Aggregation"]
Filters --> |User Details| DetailsQuery["JOIN Profiles/Languages/Photos"]
Filters --> |Similar Users| SimilarQuery["Filter by Gender/Age/Height"]
Filters --> |History| HistoryQuery["Aggregate Reactions and Counts"]
Filters --> |FCM Tokens| FCMQuery["Select users with tokens"]
UsersQuery --> Exec["Execute QueryRunner"]
StatsQuery --> Exec
DetailsQuery --> Exec
SimilarQuery --> Exec
HistoryQuery --> Exec
FCMQuery --> Exec
Exec --> Return["Return Formatted Results"]
```

**Diagram sources**
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L1-L930)

**Section sources**
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L1-L930)

### Enhanced Onboarding and Photo Workflows
- Onboarding: The service updates user location, saves profile via UserProfileService, persists interests, and returns transformed user and profile data.
- Photo Upload: Validates files, ensures face presence in profile picture, prepares photo records, and saves via UserPhotoService.
- Verification: Validates verification file, checks eligibility, detects faces, compares faces using Rekognition, uploads verification image to S3, marks user as verified, and invalidates caches.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Controller as "UserController"
participant Service as "UserService"
participant ProfileSvc as "UserProfileService"
participant PhotoSvc as "UserPhotoService"
participant Rekognition as "RekognitionUtil"
participant S3 as "S3Util"
Client->>Controller : POST /onboarding
Controller->>Service : completeOnboarding(userId, data)
Service->>Service : updateUserLocation()
Service->>ProfileSvc : saveUserProfile()
ProfileSvc-->>Service : saved profile
Service->>Service : saveInterests()
Service-->>Controller : {user, profile}
Client->>Controller : PUT /pictures/upload
Controller->>Service : uploadProfilePictures(userId, files)
Service->>Service : validateUploadedFiles()
Service->>Service : validateProfilePictureHasFace()
Service->>PhotoSvc : savePhotos()
PhotoSvc-->>Service : saved photos
Service-->>Controller : saved photos
Client->>Controller : POST /verify
Controller->>Service : verifyUser(userId, file)
Service->>Service : validateVerificationFile()
Service->>Service : validateVerificationEligibility()
Service->>Service : validateVerificationImageHasFace()
Service->>Rekognition : compareFace()
Rekognition-->>Service : similarity score
Service->>S3 : uploadFile()
Service->>PhotoSvc : saveVerifiedPicture()
Service->>Service : markUserAsVerifiedById()
Service->>Service : invalidate caches()
Service-->>Controller : {similarity}
```

**Diagram sources**
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L107-L196)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L182-L263)
- [src/modules/user-profile/service.ts](file://src/modules/user-profile/service.ts#L10-L30)
- [src/modules/user-photo/service.ts](file://src/modules/user-photo/service.ts#L6-L12)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L74-L102)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts#L99-L112)

**Section sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L182-L263)
- [src/modules/user-profile/service.ts](file://src/modules/user-profile/service.ts#L1-L86)
- [src/modules/user-photo/service.ts](file://src/modules/user-photo/service.ts#L1-L34)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts#L1-L114)

### Similar Users and History
- Similar Users: Retrieves verified picture, validates existence, searches similar faces via Rekognition, filters active users, and formats results with pagination.
- History: Aggregates liked, liked-me, and match activities with counts and pagination; supports filtering by category and name.

```mermaid
flowchart TD
A["getUsersWithSimilarFaces(userId, lang, filters)"] --> B["getUserAndVerifiedPictureById(userId)"]
B --> C{"Has Verified Picture?"}
C --> |No| E["Throw Validation Error"]
C --> |Yes| D["RekognitionUtil.searchUsersWithSimilarFaces(userId, s3Key)"]
D --> F["userRepository.findActiveUsersById(userId, ids, filters, lang)"]
F --> G["formatSimilarUsersResponse()"]
H["getHistory(userId, filters)"] --> I["userRepository.findUserHistory(userId, filters)"]
I --> J["formatUserHistoryResponse()"]
```

**Diagram sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L140-L164)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L683-L849)

**Section sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L140-L164)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L683-L849)

## Enhanced Profile Management
The profile management system has been significantly enhanced with improved personal details handling and preference integration:

### Comprehensive Personal Details Management
- **Personal Details Update**: The UserProfileService now supports comprehensive personal detail updates including height, unit, body type, relationship status, and children preference within transactional boundaries.
- **Language Integration**: Enhanced personal details DTO includes language preferences with validation and transformation.
- **Preference Orchestration**: Seamless integration with lifestyle preferences, dating preferences, and interest management during profile updates.

### Enhanced Profile Persistence
- **Transactional Integrity**: Profile updates occur within database transactions to ensure data consistency.
- **Selective Updates**: Repository supports selective field updates for personal details, avoiding unnecessary data modifications.
- **Validation Pipeline**: Comprehensive validation through DTOs and service layer ensures data integrity.

```mermaid
flowchart TD
A["updatePersonalDetails(userId, data)"] --> B["Start Transaction"]
B --> C["Save Languages"]
C --> D["Update Personal Details"]
D --> E["Commit Transaction"]
E --> F["Format Response"]
G["saveUserProfile(data, manager)"] --> H["Upsert Profile"]
H --> I["Return Saved Profile"]
```

**Diagram sources**
- [src/modules/user-profile/service.ts](file://src/modules/user-profile/service.ts#L32-L64)
- [src/modules/user-profile/repo.ts](file://src/modules/user-profile/repo.ts#L39-L70)

**Section sources**
- [src/modules/user-profile/service.ts](file://src/modules/user-profile/service.ts#L1-L86)
- [src/modules/user-profile/repo.ts](file://src/modules/user-profile/repo.ts#L1-L74)
- [src/modules/user-profile/dto.ts](file://src/modules/user-profile/dto.ts#L1-L41)

## Improved Photo Management
Photo management has been enhanced with better validation workflows and verification processes:

### Advanced Photo Validation
- **Multi-Face Detection**: Enhanced face detection validation ensures profile pictures contain clear, detectable faces.
- **Verification Eligibility**: Comprehensive validation of verification eligibility including profile picture requirements and existing verification status.
- **Quality Assurance**: Improved image quality checks using Rekognition for both profile and verification photos.

### Enhanced Photo Operations
- **Batch Processing**: Efficient batch processing of photo uploads with automatic cleanup of previous photos.
- **Verification Workflow**: Streamlined verification process with face comparison and collection indexing.
- **Storage Management**: Optimized S3 storage operations with proper error handling and cleanup procedures.

```mermaid
sequenceDiagram
participant Service as "UserService"
participant PhotoSvc as "UserPhotoService"
participant Rekognition as "RekognitionUtil"
participant S3 as "S3Util"
Service->>Service : validateUploadedFiles()
Service->>Service : validateProfilePictureHasFace()
Service->>PhotoSvc : savePhotos()
PhotoSvc-->>Service : saved photos
Service->>Service : validateVerificationFile()
Service->>Service : validateVerificationEligibility()
Service->>Service : validateVerificationImageHasFace()
Service->>Rekognition : compareFace()
Rekognition-->>Service : similarity score
Service->>S3 : uploadFile()
Service->>PhotoSvc : saveVerifiedPicture()
Service->>Service : markUserAsVerifiedById()
```

**Diagram sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L202-L263)
- [src/modules/user-photo/service.ts](file://src/modules/user-photo/service.ts#L1-L34)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L74-L102)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts#L99-L112)

**Section sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L202-L263)
- [src/modules/user-photo/service.ts](file://src/modules/user-photo/service.ts#L1-L34)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts#L1-L114)

## Advanced Preference Integration
The system now provides comprehensive preference integration across multiple domains:

### Preference Orchestration
- **Lifestyle Preferences**: Integrated with smoking, political views, diet, and workout routine preferences.
- **Dating Preferences**: Comprehensive age range, interested-in, and looking-for preferences.
- **Interest Management**: Seamless integration with user interests during profile updates.
- **Prompt Integration**: Dynamic prompt answers with localization support.

### Enhanced Preference Validation
- **Cross-Preference Validation**: Ensures compatibility between different preference types.
- **Range Validation**: Age and height ranges validated across different units (cm/ft).
- **Enum Safety**: Strict enum validation prevents invalid preference values.

```mermaid
classDiagram
class PreferenceIntegration {
+validatePreferences(data) Promise~boolean~
+integrateLifestylePrefs(userId, prefs) Promise~Object~
+integrateDatingPrefs(userId, prefs) Promise~Object~
+integrateInterests(userId, interests) Promise~Object~
+validateCompatibility(prefs1, prefs2) Promise~Object~
}
class PreferenceServices {
+lifestylePreferenceService
+datingPreferenceService
+interestService
+languageService
}
PreferenceIntegration --> PreferenceServices : "coordinates"
```

**Diagram sources**
- [src/modules/user-profile/service.ts](file://src/modules/user-profile/service.ts#L32-L64)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L207-L363)

**Section sources**
- [src/modules/user-profile/service.ts](file://src/modules/user-profile/service.ts#L1-L86)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L207-L363)

## Edge Case Handling
Enhanced error handling and validation for improved system reliability:

### Comprehensive Validation
- **User Existence Validation**: Enhanced validation for user existence and suspension status.
- **Email Uniqueness**: Improved email uniqueness validation during user details updates.
- **File Validation**: Comprehensive file validation with specific error messages for different failure scenarios.
- **Preference Validation**: Robust validation for preference combinations and ranges.

### Improved Error Handling
- **Localized Error Messages**: Enhanced error message localization with context-specific feedback.
- **Graceful Degradation**: System continues operation even when individual validations fail.
- **Transaction Rollback**: Automatic rollback of database transactions on validation failures.

### Enhanced User Data Updates
- **Selective Updates**: Only updated fields are modified, preserving existing data integrity.
- **Email Change Validation**: Proper validation when users attempt to change their email addresses.
- **Location Updates**: Comprehensive location validation including country, state, and city requirements.

```mermaid
flowchart TD
A["User Data Update"] --> B{"Validate Input"}
B --> |Valid| C["Process Update"]
B --> |Invalid| D["Return Validation Error"]
C --> E{"Check Dependencies"}
E --> |Dependencies| F["Update Related Data"]
E --> |No Dependencies| G["Complete Update"]
F --> H["Commit Transaction"]
G --> H
H --> I["Return Success"]
D --> J["Log Error"]
J --> K["Return Error Response"]
```

**Diagram sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L265-L280)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L307-L329)

**Section sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L265-L280)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L307-L329)

## Dependency Analysis
The User Service depends on multiple modules and utilities:
- Internal Dependencies: UserRepository, UserProfileService, UserPhotoService, RekognitionUtil, S3Util, UserMapper, DTOs, Enums, Messages.
- External Dependencies: AWS Rekognition SDK, AWS S3 SDK, TypeORM for database operations.
- Coupling and Cohesion: High cohesion within the User Service; moderate coupling to supporting services and utilities.

```mermaid
graph LR
UserService["UserService"] --> UserRepository["UserRepository"]
UserService --> UserProfileService["UserProfileService"]
UserService --> UserPhotoService["UserPhotoService"]
UserService --> RekognitionUtil["RekognitionUtil"]
UserService --> S3Util["S3Util"]
UserService --> UserMapper["UserMapper"]
UserService --> OnboardingDTO["OnboardingDTO"]
UserService --> EditUserDetailsDto["EditUserDetailsDto"]
UserService --> CategoryEnum["Category Enum"]
UserService --> UserMessages["User Messages"]
```

**Diagram sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L597)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L1-L930)
- [src/modules/user-profile/service.ts](file://src/modules/user-profile/service.ts#L1-L86)
- [src/modules/user-photo/service.ts](file://src/modules/user-photo/service.ts#L1-L34)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [src/modules/user/mapper.ts](file://src/modules/user/mapper.ts#L1-L80)
- [src/modules/user/dto.ts](file://src/modules/user/dto.ts#L1-L89)
- [src/modules/user/enums.ts](file://src/modules/user/enums.ts#L1-L6)
- [src/modules/user/message.ts](file://src/modules/user/message.ts#L1-L108)

**Section sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L597)

## Performance Considerations
- Pagination: All list endpoints use fixed page sizes to prevent large result sets.
- Database Queries: Complex queries leverage window functions and CTEs for efficient aggregation; appropriate indexing recommended for filters.
- External Calls: Rekognition operations are cached via AwsRekognitionCache to reduce repeated comparisons.
- Media Handling: S3 operations batch deletions and uploads; ensure proper error handling and retries.
- Transactions: Critical sequences (onboarding, verification) use transactions to maintain consistency.
- **Updated** Enhanced caching strategies for profile data and preference combinations to improve response times.

## Troubleshooting Guide
Common issues and resolutions:
- User Not Found: Validation throws errors when user does not exist or is suspended; ensure correct user ID and active status.
- File Upload Errors: Validate that profile picture and at least one additional image are provided; verify face detection passes.
- Verification Failures: Ensure verification image contains a clear face and matches the profile picture above a similarity threshold.
- Rekognition Errors: Handle InvalidParameterException and log detailed errors for image processing failures.
- Storage Cleanup: Middleware deletes old images before upload; confirm S3 permissions and prefixes.
- **Updated** Profile Update Failures: Validate that all required personal details are provided and preferences are compatible.
- **Updated** Photo Validation Issues: Ensure images meet quality requirements and contain detectable faces.
- **Updated** Preference Conflicts: Verify that preference combinations are valid and within acceptable ranges.

**Section sources**
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L356-L410)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L151-L176)
- [src/modules/user/middleware.ts](file://src/modules/user/middleware.ts#L6-L20)
- [src/utils/rekognition.util.ts](file://src/utils/rekognition.util.ts#L93-L102)

## Conclusion
The User Management System provides a robust foundation for user lifecycle operations, integrating facial verification, photo management, and social discovery features. Its modular design, transactional integrity, and external integrations enable scalable and maintainable user experiences. Recent enhancements include improved profile handling with comprehensive personal details management, strengthened photo validation workflows, advanced preference integration across multiple domains, and better edge case handling for user data updates. Future enhancements could focus on advanced matching algorithms, improved caching strategies, expanded moderation capabilities, and enhanced analytics for user engagement patterns.