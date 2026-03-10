# Photo Management System

<cite>
**Referenced Files in This Document**
- [model.ts](file://src/modules/user-photo/model.ts)
- [repo.ts](file://src/modules/user-photo/repo.ts)
- [service.ts](file://src/modules/user-photo/service.ts)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts)
- [env.config.ts](file://src/config/env.config.ts)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts)
- [multer.config.ts](file://src/config/multer.config.ts)
- [s3.util.ts](file://src/utils/s3.util.ts)
- [media.util.ts](file://src/utils/media.util.ts)
- [user.controller.ts](file://src/modules/user/controller.ts)
- [user.service.ts](file://src/modules/user/service.ts)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts)
- [constants.ts](file://src/constants.ts)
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

## Introduction
This document describes the photo management system for the Look-A-Like Match platform. It covers AWS S3 integration for photo storage, upload workflows, and media processing capabilities. It explains the photo service implementation, file validation, and security measures for image uploads. It also documents the media processing pipeline, thumbnail generation, and image optimization techniques, along with AWS S3 configuration, bucket policies, and access control mechanisms. Finally, it details the photo repository patterns, database integration, and metadata management, and provides examples of photo upload flows, error handling for large files, and best practices for media storage and retrieval.

## Project Structure
The photo management system spans several modules and utilities:
- AWS configuration for S3 and Rekognition
- Multer configuration for secure image uploads
- S3 utilities for upload and deletion operations
- Media utilities for chat media processing
- User module for profile picture upload and verification
- User-photo module for persistence and retrieval of photo records
- Rekognition utilities for face detection and comparison
- Constants for MIME type mapping and buffer conversion

```mermaid
graph TB
subgraph "Configuration"
ENV["env.config.ts"]
S3CFG["aws-s3.config.ts"]
RKGCFG["aws-rekognition.config.ts"]
MUL["multer.config.ts"]
end
subgraph "Upload Layer"
UC["user.controller.ts"]
US["user.service.ts"]
S3UTIL["s3.util.ts"]
MEDIA["media.util.ts"]
end
subgraph "Persistence"
UPM["user-photo/model.ts"]
UPR["user-photo/repo.ts"]
UPS["user-photo/service.ts"]
end
subgraph "AI/Rekognition"
RKG["rekognition.util.ts"]
end
UC --> US
US --> S3UTIL
US --> UPS
US --> RKG
S3UTIL --> S3CFG
S3CFG --> ENV
RKG --> RKGCFG
RKGCFG --> ENV
MUL --> S3CFG
MEDIA --> S3UTIL
```

**Diagram sources**
- [env.config.ts](file://src/config/env.config.ts#L130-L150)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [multer.config.ts](file://src/config/multer.config.ts#L1-L48)
- [user.controller.ts](file://src/modules/user/controller.ts#L125-L149)
- [user.service.ts](file://src/modules/user/service.ts#L194-L208)
- [s3.util.ts](file://src/utils/s3.util.ts#L99-L112)
- [media.util.ts](file://src/utils/media.util.ts#L1-L59)
- [user-photo/model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L1-L67)
- [user-photo/service.ts](file://src/modules/user-photo/service.ts#L1-L30)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L140-L162)

**Section sources**
- [env.config.ts](file://src/config/env.config.ts#L130-L150)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [multer.config.ts](file://src/config/multer.config.ts#L1-L48)
- [user.controller.ts](file://src/modules/user/controller.ts#L125-L149)
- [user.service.ts](file://src/modules/user/service.ts#L194-L208)
- [s3.util.ts](file://src/utils/s3.util.ts#L99-L112)
- [media.util.ts](file://src/utils/media.util.ts#L1-L59)
- [user-photo/model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L1-L67)
- [user-photo/service.ts](file://src/modules/user-photo/service.ts#L1-L30)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L140-L162)

## Core Components
- AWS S3 client configured via environment variables for secure access
- Multer with S3 storage for validated, size-limited image uploads
- S3 utilities for single, batch, and folder deletion operations
- Media utilities for chat media processing and parallel uploads
- User-photo domain with entity, repository, and service for persistence
- Rekognition utilities for face detection and identity verification
- Constants for MIME type mapping and buffer conversion

**Section sources**
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [multer.config.ts](file://src/config/multer.config.ts#L1-L48)
- [s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [media.util.ts](file://src/utils/media.util.ts#L1-L59)
- [user-photo/model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L1-L67)
- [user-photo/service.ts](file://src/modules/user-photo/service.ts#L1-L30)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [constants.ts](file://src/constants.ts#L72-L106)

## Architecture Overview
The photo management architecture integrates AWS S3 for durable storage, Multer for secure uploads, and Rekognition for face validation and verification. The user module orchestrates uploads and verification, while the user-photo module persists metadata. Media utilities support chat media uploads.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Controller as "UserController"
participant Service as "UserService"
participant Multer as "Multer+S3 Storage"
participant S3 as "S3Util"
participant Repo as "UserPhotoRepository"
participant DB as "Database"
Client->>Controller : "POST /user/profile-pictures"
Controller->>Service : "uploadProfilePictures(userId, files)"
Service->>Service : "validateUploadedFiles()"
Service->>Service : "validateProfilePictureHasFace()"
Service->>Multer : "store profile picture and images"
Multer-->>Service : "S3 keys"
Service->>Repo : "savePhotos(photos)"
Repo->>DB : "persist UserPhoto records"
DB-->>Repo : "saved records"
Repo-->>Service : "saved records"
Service-->>Controller : "saved records"
Controller-->>Client : "success response"
```

**Diagram sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L125-L149)
- [user.service.ts](file://src/modules/user/service.ts#L194-L208)
- [multer.config.ts](file://src/config/multer.config.ts#L10-L34)
- [s3.util.ts](file://src/utils/s3.util.ts#L99-L112)
- [user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L12-L23)
- [user-photo/model.ts](file://src/modules/user-photo/model.ts#L1-L22)

## Detailed Component Analysis

### AWS S3 Integration
- S3 client initialization uses environment-provided region and IAM credentials
- S3 utilities provide:
  - Single file deletion
  - Folder deletion with pagination
  - Batch deletion
  - Upload with randomized key generation and content type preservation
- Environment validation enforces presence of S3 bucket region and name

```mermaid
classDiagram
class S3Util {
+deleteFile(key) Promise~void~
+deleteFolder(prefix) Promise~void~
+deleteMultipleFiles(keys) Promise~void~
+uploadFile(folder, buffer, mimeType) Promise~string~
}
class EnvConfig {
+AWS.S3.REGION
+AWS.S3.BUCKET_NAME
+AWS.IAM.ACCESS_KEY_ID
+AWS.IAM.SECRET_ACCESS_KEY
}
S3Util --> EnvConfig : "reads configuration"
```

**Diagram sources**
- [s3.util.ts](file://src/utils/s3.util.ts#L11-L114)
- [env.config.ts](file://src/config/env.config.ts#L130-L150)

**Section sources**
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [env.config.ts](file://src/config/env.config.ts#L130-L150)

### File Validation and Security Measures
- Multer configuration restricts uploads to PNG, JPG, JPEG
- File size limit set to 5 MB per file; up to 10 files per request for profile pictures
- Memory-based multer for verification flow buffers images in memory
- Controllers and services validate presence of required files and enforce business rules

```mermaid
flowchart TD
Start(["Upload Request"]) --> Validate["Validate files present"]
Validate --> Allowed{"MIME type allowed?"}
Allowed --> |No| Reject["Reject with error"]
Allowed --> |Yes| SizeCheck["Check file size <= 5MB"]
SizeCheck --> SizeOK{"Within limit?"}
SizeOK --> |No| Reject
SizeOK --> Store["Store via Multer+S3"]
Store --> FaceDetect["Face validation (profile picture)"]
FaceDetect --> Save["Persist UserPhoto records"]
Save --> Done(["Success"])
```

**Diagram sources**
- [multer.config.ts](file://src/config/multer.config.ts#L8-L34)
- [user.service.ts](file://src/modules/user/service.ts#L287-L310)
- [user.service.ts](file://src/modules/user/service.ts#L342-L353)
- [user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L12-L23)

**Section sources**
- [multer.config.ts](file://src/config/multer.config.ts#L1-L48)
- [user.controller.ts](file://src/modules/user/controller.ts#L125-L149)
- [user.service.ts](file://src/modules/user/service.ts#L287-L310)
- [user.service.ts](file://src/modules/user/service.ts#L342-L353)

### Photo Service Implementation
- Saves multiple photos for a user, clearing previous entries for that user
- Supports saving verified photos within a transaction manager
- Retrieves profile and verified pictures and aggregates them

```mermaid
classDiagram
class UserPhoto {
+string id
+User user
+string s3Key
+boolean isPrimary
+boolean isVerified
}
class UserPhotoRepository {
+save(data) Promise~UserPhoto[]~
+saveVerifiedPhoto(data, manager) Promise~UserPhoto~
+findProfilePictureByUserId(userId) Promise~UserPhoto|null~
+findVerifiedPictureByUserId(userId) Promise~UserPhoto|null~
+findProfileAndVerifiedPicturesByUserId(userId) Promise~object~
}
class UserPhotoService {
+savePhotos(data) Promise~UserPhoto[]~
+saveVerifiedPicture(data, manager) Promise~UserPhoto~
+getProfilePictureByUserId(userId) Promise~UserPhoto|null~
+getVerifiedPictureByUserId(userId) Promise~UserPhoto|null~
+getProfileAndVerifiedPicturesByUserId(userId) Promise~object~
}
UserPhotoService --> UserPhotoRepository : "delegates"
UserPhotoRepository --> UserPhoto : "persists"
```

**Diagram sources**
- [user-photo/model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L5-L67)
- [user-photo/service.ts](file://src/modules/user-photo/service.ts#L5-L30)

**Section sources**
- [user-photo/model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L1-L67)
- [user-photo/service.ts](file://src/modules/user-photo/service.ts#L1-L30)

### Media Processing Pipeline
- Chat media processing converts files to buffers, infers MIME type, and uploads to S3 under a conversation-specific path
- Parallel uploads are supported for multiple media items
- MIME type mapping supports images, audio, and video

```mermaid
sequenceDiagram
participant Client as "Client"
participant Media as "MediaUtil.process"
participant S3 as "S3Util.uploadFile"
Client->>Media : "Send media payload"
Media->>Media : "convertToBuffer()"
Media->>Media : "getMimeType()"
Media->>S3 : "uploadFile(conversation/media/{id}, buffer, mime)"
S3-->>Media : "return key"
Media-->>Client : "ProcessedMedia {mediaKey, messageType}"
```

**Diagram sources**
- [media.util.ts](file://src/utils/media.util.ts#L8-L59)
- [constants.ts](file://src/constants.ts#L53-L70)
- [constants.ts](file://src/constants.ts#L72-L106)
- [s3.util.ts](file://src/utils/s3.util.ts#L99-L112)

**Section sources**
- [media.util.ts](file://src/utils/media.util.ts#L1-L59)
- [constants.ts](file://src/constants.ts#L53-L106)
- [s3.util.ts](file://src/utils/s3.util.ts#L99-L112)

### Image Optimization Techniques
- Automatic content type detection via Multer S3 storage
- MIME type inference for chat media uploads
- Buffer normalization for Rekognition operations

**Section sources**
- [multer.config.ts](file://src/config/multer.config.ts#L11-L14)
- [media.util.ts](file://src/utils/media.util.ts#L43-L49)
- [constants.ts](file://src/constants.ts#L53-L70)

### AWS S3 Configuration, Bucket Policies, and Access Control
- S3 client configured with region and IAM credentials from environment
- Bucket name and region enforced during environment validation
- Access control relies on IAM credentials and S3 bucket policies (configured externally)

**Section sources**
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [env.config.ts](file://src/config/env.config.ts#L130-L150)

### Photo Repository Patterns and Database Integration
- UserPhoto entity defines UUID primary key, foreign key to User, S3 key, and flags for primary/verified
- Repository pattern encapsulates CRUD operations and custom queries
- Service layer coordinates validation, persistence, and transactions

**Section sources**
- [user-photo/model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L1-L67)
- [user-photo/service.ts](file://src/modules/user-photo/service.ts#L1-L30)

### Metadata Management
- UserPhoto stores S3 key and flags for primary/verified
- Persistence ensures referential integrity with User and cascading deletes on user removal
- Retrieval helpers aggregate profile and verified pictures for downstream use

**Section sources**
- [user-photo/model.ts](file://src/modules/user-photo/model.ts#L1-L22)
- [user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L32-L63)

### Photo Upload Flows
- Profile picture upload flow validates presence and face detection, then persists records
- Verification flow validates eligibility, detects faces in uploaded image, compares with profile picture, uploads verification image, and marks user verified

```mermaid
sequenceDiagram
participant Client as "Client"
participant Controller as "UserController"
participant Service as "UserService"
participant S3 as "S3Util"
participant RKG as "RekognitionUtil"
participant Repo as "UserPhotoRepository"
participant DB as "Database"
Client->>Controller : "POST /user/verify"
Controller->>Service : "verifyUser(userId, file)"
Service->>Service : "validateVerificationFile()"
Service->>Service : "validateVerificationEligibility()"
Service->>RKG : "detectFace(buffer)"
RKG-->>Service : "face detected?"
Service->>S3 : "uploadFile(users/{userId}/verification, buffer, mime)"
S3-->>Service : "key"
Service->>Repo : "saveVerifiedPicture({key, isVerified=true})"
Repo->>DB : "persist"
DB-->>Repo : "saved"
Repo-->>Service : "saved"
Service-->>Controller : "similarity score"
Controller-->>Client : "success response"
```

**Diagram sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L151-L176)
- [user.service.ts](file://src/modules/user/service.ts#L210-L256)
- [s3.util.ts](file://src/utils/s3.util.ts#L99-L112)
- [user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L25-L30)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L140-L162)

**Section sources**
- [user.controller.ts](file://src/modules/user/controller.ts#L151-L176)
- [user.service.ts](file://src/modules/user/service.ts#L210-L256)
- [s3.util.ts](file://src/utils/s3.util.ts#L99-L112)
- [user-photo/repo.ts](file://src/modules/user-photo/repo.ts#L25-L30)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L140-L162)

## Dependency Analysis
The system exhibits clear separation of concerns:
- Configuration modules supply environment-driven clients
- Upload and processing utilities depend on configuration
- Domain services orchestrate persistence and AI operations
- Controllers mediate between HTTP requests and services

```mermaid
graph LR
ENV["env.config.ts"] --> S3CFG["aws-s3.config.ts"]
ENV --> RKGCFG["aws-rekognition.config.ts"]
S3CFG --> S3UTIL["s3.util.ts"]
RKGCFG --> RKG["rekognition.util.ts"]
MUL["multer.config.ts"] --> S3CFG
USVC["user.service.ts"] --> S3UTIL
USVC --> UPS["user-photo/service.ts"]
USVC --> RKG
UC["user.controller.ts"] --> USVC
MEDIA["media.util.ts"] --> S3UTIL
```

**Diagram sources**
- [env.config.ts](file://src/config/env.config.ts#L130-L150)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [multer.config.ts](file://src/config/multer.config.ts#L1-L48)
- [s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L140-L162)
- [user.service.ts](file://src/modules/user/service.ts#L1-L561)
- [user-photo/service.ts](file://src/modules/user-photo/service.ts#L1-L30)
- [user.controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [media.util.ts](file://src/utils/media.util.ts#L1-L59)

**Section sources**
- [env.config.ts](file://src/config/env.config.ts#L130-L150)
- [aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [multer.config.ts](file://src/config/multer.config.ts#L1-L48)
- [s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [rekognition.util.ts](file://src/utils/rekognition.util.ts#L140-L162)
- [user.service.ts](file://src/modules/user/service.ts#L1-L561)
- [user-photo/service.ts](file://src/modules/user-photo/service.ts#L1-L30)
- [user.controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [media.util.ts](file://src/utils/media.util.ts#L1-L59)

## Performance Considerations
- Parallel uploads for chat media reduce latency
- Memory-based uploads for verification minimize disk I/O
- Rekognition operations are invoked only when necessary (face validation and comparison)
- S3 batch deletion leverages pagination to handle large folders efficiently

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing environment variables for AWS configuration cause immediate startup failures
- InvalidParameterException during verification mapped to a user-facing error
- Large files exceeding 5 MB rejected by Multer configuration
- No face detected errors for profile and verification images trigger validation failures
- S3 deletion operations log success or errors; inspect logs for troubleshooting

**Section sources**
- [env.config.ts](file://src/config/env.config.ts#L44-L49)
- [user.controller.ts](file://src/modules/user/controller.ts#L164-L171)
- [multer.config.ts](file://src/config/multer.config.ts#L30-L34)
- [user.service.ts](file://src/modules/user/service.ts#L342-L353)
- [user.service.ts](file://src/modules/user/service.ts#L355-L366)
- [s3.util.ts](file://src/utils/s3.util.ts#L18-L31)
- [s3.util.ts](file://src/utils/s3.util.ts#L36-L73)

## Conclusion
The photo management system integrates AWS S3, Multer, and Rekognition to provide a secure, scalable, and validated pipeline for image uploads and verification. The modular design separates configuration, persistence, and processing concerns, enabling maintainable and extensible media handling. Adhering to the outlined best practices and troubleshooting steps ensures reliable operation in production environments.