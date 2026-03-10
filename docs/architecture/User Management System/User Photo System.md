# User Photo System

<cite>
**Referenced Files in This Document**
- [model.ts](file://src/modules/user-photo/model.ts)
- [service.ts](file://src/modules/user-photo/service.ts)
- [repo.ts](file://src/modules/user-photo/repo.ts)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts)
- [s3.util.ts](file://src/utils/s3.util.ts)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts)
- [multer.config.ts](file://src/config/multer.config.ts)
- [user.controller.ts](file://src/modules/user/controller.ts)
- [user.service.ts](file://src/modules/user/service.ts)
- [user.route.ts](file://src/modules/user/route.ts)
- [user.repo.ts](file://src/modules/user/repo.ts)
- [cache.util.ts](file://src/utils/cache.util.ts)
- [media.util.ts](file://src/utils/media.util.ts)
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
This document describes the user photo management system, covering the photo upload workflow, AWS S3 integration, image processing pipeline, and photo validation processes. It explains the photo entity structure, storage patterns, and metadata management. It also details the integration with the facial recognition system for photo verification and similarity matching, including configuration requirements for AWS S3 and Rekognition, upload limits, supported formats, and security considerations. Additionally, it documents moderation workflows, quality checks, automatic processing, examples of upload operations, validation scenarios, error handling for upload failures, caching strategies for photo URLs, and performance optimization techniques.

## Project Structure
The user photo system spans several modules and utilities:
- Photo persistence: entity, repository, and service for user photos
- Upload pipeline: Multer configuration and S3 utilities
- Facial recognition: Rekognition client and cache utilities
- User module: controller, service, routes, and repository orchestrating uploads and verification
- Caching: Redis-backed cache utilities and Rekognition-specific cache wrapper

```mermaid
graph TB
subgraph "User Module"
UC["UserController"]
US["UserService"]
UR["UserRepository"]
end
subgraph "Photo Module"
PM["UserPhoto (Entity)"]
PS["UserPhotoService"]
PR["UserPhotoRepository"]
end
subgraph "AWS Integrations"
S3C["aws-s3.config.ts"]
REC["aws-rekognition.config.ts"]
S3U["S3Util"]
RCU["RekognitionUtil"]
ARC["AwsRekognitionCache"]
end
subgraph "Upload & Validation"
MC["multer.config.ts"]
MU["MediaUtil"]
end
UC --> US
US --> UR
US --> PS
PS --> PR
US --> S3U
US --> RCU
US --> ARC
MC --> UC
MU --> S3U
S3C --> S3U
REC --> RCU
```

**Diagram sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [user.service.ts](file://src/modules/user/service.ts#L1-L561)
- [user.repo.ts](file://src/modules/user/repo.ts#L1-L800)
- [model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [service.ts](file://src/modules/user-photo/service.ts#L1-L30)
- [repo.ts](file://src/modules/user-photo/repo.ts#L1-L67)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [multer.config.ts](file://src/config/multer.config.ts#L1-L49)
- [media.util.ts](file://src/utils/media.util.ts#L1-L59)

**Section sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [user.service.ts](file://src/modules/user/service.ts#L1-L561)
- [user.repo.ts](file://src/modules/user/repo.ts#L1-L800)
- [model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [service.ts](file://src/modules/user-photo/service.ts#L1-L30)
- [repo.ts](file://src/modules/user-photo/repo.ts#L1-L67)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [multer.config.ts](file://src/config/multer.config.ts#L1-L49)
- [media.util.ts](file://src/utils/media.util.ts#L1-L59)

## Core Components
- UserPhoto entity: represents a user’s uploaded image with S3 key, primary flag, and verification flag.
- UserPhotoService and UserPhotoRepository: manage saving, retrieving profile and verified pictures, and batch photo updates.
- S3Util: wraps AWS S3 operations for single/multiple/folder deletions and uploads.
- RekognitionUtil: integrates with AWS Rekognition for face detection, indexing, comparison, and similarity search.
- AwsRekognitionCache: caches similarity search results with TTL and invalidation helpers.
- Multer configuration: validates and streams images, enforces file size and MIME-type limits.
- UserController and UserService: orchestrate upload and verification flows, enforce validations, and coordinate transactions.
- MediaUtil: demonstrates parallel S3 uploads for chat media and can be adapted for photo processing.

**Section sources**
- [model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [service.ts](file://src/modules/user-photo/service.ts#L1-L30)
- [repo.ts](file://src/modules/user-photo/repo.ts#L1-L67)
- [s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [multer.config.ts](file://src/config/multer.config.ts#L1-L49)
- [user.controller.ts](file://src/modules/user/controller.ts#L125-L176)
- [user.service.ts](file://src/modules/user/service.ts#L194-L256)
- [media.util.ts](file://src/utils/media.util.ts#L1-L59)

## Architecture Overview
The system follows a layered architecture:
- Presentation: Express routes and controllers handle requests for upload and verification.
- Application: Services encapsulate business logic, including validations, transaction boundaries, and integrations.
- Persistence: Repositories and TypeORM manage user and photo records.
- Integrations: AWS SDK clients for S3 and Rekognition, with Redis-backed caching.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "UserRoute"
participant Ctrl as "UserController"
participant Svc as "UserService"
participant Repo as "UserPhotoRepository"
participant S3 as "S3Util"
participant Rec as "RekognitionUtil"
Client->>Route : "PUT /user/pictures/upload"
Route->>Ctrl : "uploadProfilePictures()"
Ctrl->>Svc : "uploadProfilePictures(userId, files)"
Svc->>Svc : "validateUploadedFiles()"
Svc->>Rec : "detectFace(profilePicture.key)"
Rec-->>Svc : "FaceDetails presence"
Svc->>Repo : "savePhotos(preparePhotoData)"
Repo-->>Svc : "Saved photos"
Svc-->>Ctrl : "Result"
Ctrl-->>Client : "Success response"
```

**Diagram sources**
- [user.route.ts](file://src/modules/user/route.ts#L20-L29)
- [user.controller.ts](file://src/modules/user/controller.ts#L125-L149)
- [user.service.ts](file://src/modules/user/service.ts#L194-L208)
- [user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L12-L23)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L63-L72)

## Detailed Component Analysis

### Photo Entity and Storage Model
The UserPhoto entity defines the persisted attributes for user images:
- id: UUID primary key
- user: many-to-one relationship to User with cascade delete
- s3Key: S3 object key for the stored image
- isPrimary: indicates profile picture
- isVerified: indicates verified identity image

```mermaid
classDiagram
class UserPhoto {
+string id
+User user
+string s3Key
+boolean isPrimary
+boolean isVerified
}
class User {
+string id
+string email
+string fullName
}
UserPhoto --> User : "belongs to"
```

**Diagram sources**
- [model.ts](file://src/modules/user-photo/model.ts#L4-L21)

**Section sources**
- [model.ts](file://src/modules/user-photo/model.ts#L1-L22)

### Photo Upload Workflow
The upload workflow supports:
- Validating multipart form fields for profile picture and additional images
- Ensuring at least one profile picture and multiple images are provided
- Verifying that the profile picture contains a detectable face
- Preparing photo records with isPrimary and isVerified flags
- Persisting photos via UserPhotoRepository

```mermaid
flowchart TD
Start(["Upload Request"]) --> Validate["Validate files presence"]
Validate --> PP["Profile picture provided?"]
PP --> |No| Err1["Throw validation error"]
PP --> |Yes| More["Images provided?"]
More --> |No| Err2["Throw validation error"]
More --> |Yes| Detect["Detect face in profile picture"]
Detect --> FaceDetected{"Face detected?"}
FaceDetected --> |No| Err3["Throw validation error"]
FaceDetected --> |Yes| Prepare["Prepare photo records"]
Prepare --> Save["Save photos via repository"]
Save --> Done(["Done"])
Err1 --> Done
Err2 --> Done
Err3 --> Done
```

**Diagram sources**
- [user.service.ts](file://src/modules/user/service.ts#L287-L310)
- [user.service.ts](file://src/modules/user/service.ts#L342-L353)
- [user.service.ts](file://src/modules/user/service.ts#L491-L507)
- [user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L12-L23)

**Section sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L125-L149)
- [user.service.ts](file://src/modules/user/service.ts#L194-L208)
- [user.service.ts](file://src/modules/user/service.ts#L287-L310)
- [user.service.ts](file://src/modules/user/service.ts#L342-L353)
- [user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L12-L23)

### AWS S3 Integration
S3Util provides:
- Single and multiple file deletion
- Folder deletion with pagination
- Upload with randomized key generation and content type preservation

Configuration is loaded from environment variables and injected into the S3 client.

```mermaid
sequenceDiagram
participant Svc as "UserService"
participant S3U as "S3Util"
participant S3 as "AWS S3"
Svc->>S3U : "uploadFile(folder, buffer, mimeType)"
S3U->>S3 : "PutObjectCommand(bucket, key, body, contentType)"
S3-->>S3U : "Success"
S3U-->>Svc : "Return key"
```

**Diagram sources**
- [s3.util.ts](file://src/utils/s3.util.ts#L99-L112)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L4-L10)

**Section sources**
- [s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)

### Image Processing Pipeline and Validation
Validation steps:
- File filtering by MIME type (PNG, JPEG, JPG)
- Size limits (5 MB per file, up to 10 files for bulk uploads)
- Face detection for profile picture and verification image
- Rejection if no faces are detected

Quality checks:
- Rekognition CompareFaces similarity threshold and quality filter
- IndexFaces for new verification images with HIGH quality filter

```mermaid
flowchart TD
A["Receive file(s)"] --> B["Filter by MIME type"]
B --> C{"Within size limits?"}
C --> |No| E["Reject upload"]
C --> |Yes| D["Detect face(s)"]
D --> F{"Face detected?"}
F --> |No| E
F --> |Yes| G["Proceed to processing"]
```

**Diagram sources**
- [multer.config.ts](file://src/config/multer.config.ts#L22-L33)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L63-L72)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L84-L102)

**Section sources**
- [multer.config.ts](file://src/config/multer.config.ts#L1-L49)
- [user.service.ts](file://src/modules/user/service.ts#L312-L366)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L63-L102)

### Photo Verification and Similarity Matching
Verification flow:
- Validate verification file presence and eligibility
- Ensure profile picture exists and is verified does not yet exist
- Detect face in verification image
- Compare face against profile picture using Rekognition
- Upload verification image to S3 under user-specific path
- Mark photo record as verified and user as verified/onboarded
- Invalidate caches

Similarity matching:
- Search for similar faces using Rekognition collection
- Cache results with TTL and invalidate on demand

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "UserRoute"
participant Ctrl as "UserController"
participant Svc as "UserService"
participant S3U as "S3Util"
participant RCU as "RekognitionUtil"
participant ARC as "AwsRekognitionCache"
Client->>Route : "POST /user/verify"
Route->>Ctrl : "verifyUser()"
Ctrl->>Svc : "verifyUser(userId, file)"
Svc->>Svc : "validateVerificationFile()"
Svc->>Svc : "validateVerificationEligibility()"
Svc->>RCU : "detectFace(buffer)"
RCU-->>Svc : "FaceDetails presence"
Svc->>RCU : "compareFace(profileKey, buffer)"
RCU-->>Svc : "Comparison result"
Svc->>S3U : "uploadFile(users/{userId}/verification, buffer)"
S3U-->>Svc : "key"
Svc->>Svc : "saveVerifiedPicture(), mark user verified/onboarded"
Svc->>ARC : "invalidateAll()"
Svc-->>Ctrl : "Result"
Ctrl-->>Client : "Success response"
```

**Diagram sources**
- [user.route.ts](file://src/modules/user/route.ts#L31-L32)
- [user.controller.ts](file://src/modules/user/controller.ts#L151-L176)
- [user.service.ts](file://src/modules/user/service.ts#L210-L256)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L74-L102)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L17-L38)

**Section sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L151-L176)
- [user.service.ts](file://src/modules/user/service.ts#L210-L256)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L59-L102)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)

### Photo Retrieval and Metadata Management
- Retrieve profile picture by user ID (isPrimary)
- Retrieve verified picture by user ID (isVerified)
- Retrieve both in a single call and return structured result
- Repository queries construct photo URLs using CloudFront base URL and S3 keys

**Section sources**
- [user-photo/service.ts](file://src/modules/user-photo/service.ts#L14-L26)
- [user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L32-L63)
- [user/repo.ts](file://src/modules/user/repo.ts#L326-L339)
- [user/repo.ts](file://src/modules/user/repo.ts#L511-L524)

### Moderation Workflows and Automatic Processing
- Face detection acts as a quality gate for profile and verification images
- Rekognition quality filters and similarity thresholds ensure robust comparisons
- Automatic indexing of verification images into the Rekognition collection
- Caching of similarity search results to reduce repeated Rekognition calls

**Section sources**
- [user.service.ts](file://src/modules/user/service.ts#L342-L366)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L140-L169)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L17-L20)

## Dependency Analysis
Key dependencies and relationships:
- Controllers depend on Services for business logic
- Services depend on Repositories, S3Util, and RekognitionUtil
- RekognitionUtil depends on S3Util for fetching objects and Rekognition client
- AWS clients are configured via environment variables
- Caching utilities wrap Redis for fast retrieval and invalidation

```mermaid
graph LR
UC["UserController"] --> US["UserService"]
US --> UR["UserRepository"]
US --> PS["UserPhotoService"]
PS --> PR["UserPhotoRepository"]
US --> S3U["S3Util"]
US --> RCU["RekognitionUtil"]
RCU --> S3U
RCU --> ARC["AwsRekognitionCache"]
S3U --> S3C["aws-s3.config.ts"]
RCU --> REC["aws-rekognition.config.ts"]
```

**Diagram sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [user.service.ts](file://src/modules/user/service.ts#L1-L561)
- [user.repo.ts](file://src/modules/user/repo.ts#L1-L800)
- [service.ts](file://src/modules/user-photo/service.ts#L1-L30)
- [repo.ts](file://src/modules/user-photo/repo.ts#L1-L67)
- [s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)

**Section sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [user.service.ts](file://src/modules/user/service.ts#L1-L561)
- [user.repo.ts](file://src/modules/user/repo.ts#L1-L800)
- [service.ts](file://src/modules/user-photo/service.ts#L1-L30)
- [repo.ts](file://src/modules/user-photo/repo.ts#L1-L67)
- [s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L1-L204)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)

## Performance Considerations
- Parallel uploads: MediaUtil demonstrates parallel uploads for chat media; apply similar patterns for bulk photo uploads to reduce latency.
- Caching: Rekognition similarity search results are cached with TTL to minimize repeated Rekognition calls.
- Pagination and batching: S3 folder deletion uses pagination; ensure similar patterns for large-scale cleanup.
- Transactional writes: UserService wraps verification and photo updates in a transaction to maintain consistency.
- CDN URLs: Photo URLs are constructed using a CDN base URL to leverage caching and global distribution.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Upload failures due to unsupported formats: Ensure only PNG, JPEG, and JPG are accepted; errors are thrown for invalid MIME types.
- File size exceeded: Limit enforced at 5 MB per file; adjust configuration if needed.
- No face detected: Both profile picture and verification images require detectable faces; Rekognition detects faces with quality filters.
- Verification eligibility errors: Cannot verify if already verified or if profile picture is missing.
- Rekognition errors: Catch InvalidParameterException and map to user-friendly messages; inspect logs for underlying causes.

**Section sources**
- [multer.config.ts](file://src/config/multer.config.ts#L22-L33)
- [user.controller.ts](file://src/modules/user/controller.ts#L164-L175)
- [user.service.ts](file://src/modules/user/service.ts#L312-L366)
- [user.service.ts](file://src/modules/user/service.ts#L210-L256)

## Conclusion
The user photo management system integrates AWS S3 and Rekognition to support secure, scalable photo uploads, verification, and similarity matching. Robust validation ensures quality and compliance, while caching and transactional updates optimize performance and reliability. The modular design enables straightforward extension and maintenance.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Configuration Requirements
- AWS S3
  - Region and credentials are loaded from environment variables and injected into the S3 client.
  - Bucket name is used by S3Util for all operations.
- AWS Rekognition
  - Region and credentials are loaded from environment variables and injected into the Rekognition client.
  - Collection ID is used for indexing and searching faces.
- Environment variables
  - AWS.S3.REGION, AWS.S3.BUCKET_NAME
  - AWS.IAM.ACCESS_KEY_ID, AWS.IAM.SECRET_ACCESS_KEY
  - AWS.REKOGNITION.REGION, AWS.REKOGNITION.COLLECTION_ID
  - AWS.CLOUDFRONT.URL (used to construct public photo URLs)

**Section sources**
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L4-L10)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L4-L10)
- [user/repo.ts](file://src/modules/user/repo.ts#L321-L321)

### Upload Limits and Supported Formats
- Supported formats: PNG, JPEG, JPG
- File size limit: 5 MB per file
- Bulk upload limits: Up to 10 files for bulk uploads; profile picture and images fields are validated accordingly

**Section sources**
- [multer.config.ts](file://src/config/multer.config.ts#L8-L34)

### Security Considerations
- Access control: Ensure IAM credentials have minimal required permissions for S3 and Rekognition.
- Content validation: Enforce MIME types and size limits at the gateway and application level.
- Data exposure: Construct URLs using CDN base URL to avoid exposing raw S3 endpoints.
- Caching: Invalidate caches after verification to prevent stale results.

**Section sources**
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L4-L10)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L4-L10)
- [user.service.ts](file://src/modules/user/service.ts#L250-L250)

### Examples

- Upload operation
  - Endpoint: PUT /user/pictures/upload
  - Fields: profilePicture (1 file), images (multiple files)
  - Validation: Presence of profile picture and images, face detection on profile picture
  - Persistence: Saves records with isPrimary for profile picture and clears previous photos for the user

- Verification operation
  - Endpoint: POST /user/verify
  - Field: image (single file)
  - Validation: Eligibility, face detection, Rekognition comparison
  - Persistence: Saves verified photo record, marks user as verified and onboarded, invalidates caches

- Similarity search
  - Endpoint: GET /user/similar-faces
  - Flow: Uses verified picture S3 key, searches Rekognition collection, caches results

**Section sources**
- [user.route.ts](file://src/modules/user/route.ts#L20-L32)
- [user.controller.ts](file://src/modules/user/controller.ts#L125-L176)
- [user.service.ts](file://src/modules/user/service.ts#L132-L150)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L17-L20)

### Caching Strategies for Photo URLs
- CDN-based URLs: Photo URLs are constructed using a CDN base URL concatenated with S3 keys, enabling efficient global delivery and caching.
- Cache invalidation: After verification, caches are invalidated to ensure immediate visibility of updated verification status.

**Section sources**
- [user/repo.ts](file://src/modules/user/repo.ts#L278-L278)
- [user/repo.ts](file://src/modules/user/repo.ts#L429-L429)
- [user.service.ts](file://src/modules/user/service.ts#L250-L250)