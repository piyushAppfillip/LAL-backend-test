# Media & Storage Management

<cite>
**Referenced Files in This Document**
- [aws-s3.config.ts](../../../src/config/aws-s3.config.ts)
- [aws-rekognition.config.ts](../../../src/config/aws-rekognition.config.ts)
- [env.config.ts](../../../src/config/env.config.ts)
- [multer.config.ts](../../../src/config/multer.config.ts)
- [s3.util.ts](../../../src/utils/s3.util.ts)
- [media.util.ts](../../../src/utils/media.util.ts)
- [rekognition.util.ts](../../../src/utils/rekognition.util.ts)
- [aws-rekognition.cache.ts](../../../src/cache/aws-rekognition.cache.ts)
- [constants.ts](../../../src/constants.ts)
- [media.controller.ts](../../../src/modules/media/controller.ts)
- [media.service.ts](../../../src/modules/media/service.ts)
- [media.dto.ts](../../../src/modules/media/dto.ts)
- [media.types.ts](../../../src/modules/media/types.ts)
- [user-photo.model.ts](../../../src/modules/user-photo/model.ts)
- [user-photo.service.ts](../../../src/modules/user-photo/service.ts)
- [user-photo.repo.ts](../../../src/modules/user-photo/repo.ts)
- [Photo Management System.md](../../../docs/architecture/Photo Management System.md)
- [User Photo System.md](../../../docs/architecture/User Management System/User Photo System.md)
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

This document explains the media and storage management system for the LAL platform, focusing on AWS S3 integration for photo storage, upload and processing pipelines, media utilities, user photo management, and AWS Rekognition-based face detection and quality assessment. It also covers security, moderation, and delivery strategies, with practical examples and diagrams mapped to the actual codebase.

## Project Structure

The media and storage subsystem spans configuration, utilities, domain services, and repositories:

- Configuration: AWS S3 and Rekognition clients, environment validation, and Multer setup
- Utilities: S3 operations, media processing helpers, and Rekognition integrations
- Domain modules: Media module for chat media pre-signed URLs and User Photo module for user profile and verification photos
- Caching: Rekognition similarity search caching

```mermaid
graph TB
subgraph "Configuration"
ENV["env.config.ts"]
S3CFG["aws-s3.config.ts"]
RKGCFG["aws-rekognition.config.ts"]
MUL["multer.config.ts"]
end
subgraph "Utilities"
S3UTIL["s3.util.ts"]
CONST["constants.ts"]
RKGUTIL["rekognition.util.ts"]
RKGCACHE["aws-rekognition.cache.ts"]
MEDIAUTIL["media.util.ts"]
end
subgraph "Domain Modules"
MEDCTRL["media.controller.ts"]
MEDSRV["media.service.ts"]
DTO["media.dto.ts"]
TYPES["media.types.ts"]
UPMODEL["user-photo.model.ts"]
UPSRV["user-photo.service.ts"]
UPREPO["user-photo.repo.ts"]
end
ENV --> S3CFG
ENV --> RKGCFG
S3CFG --> S3UTIL
RKGCFG --> RKGUTIL
MUL --> S3CFG
CONST --> MEDIAUTIL
CONST --> MEDSRV
S3UTIL --> MEDSRV
S3UTIL --> MEDIAUTIL
RKGUTIL --> UPSRV
RKGCACHE --> RKGUTIL
MEDCTRL --> MEDSRV
MEDSRV --> DTO
MEDSRV --> TYPES
UPSRV --> UPREPO
UPSRV --> UPMODEL
```

**Diagram sources**

- [env.config.ts:108-198](../../../src/config/env.config.ts#L108-L198)
- [aws-s3.config.ts:1-12](../../../src/config/aws-s3.config.ts#L1-L12)
- [aws-rekognition.config.ts:1-11](../../../src/config/aws-rekognition.config.ts#L1-L11)
- [multer.config.ts:1-50](../../../src/config/multer.config.ts#L1-L50)
- [s3.util.ts:1-132](../../../src/utils/s3.util.ts#L1-L132)
- [constants.ts:55-108](../../../src/constants.ts#L55-L108)
- [rekognition.util.ts:1-204](../../../src/utils/rekognition.util.ts#L1-L204)
- [aws-rekognition.cache.ts:1-40](../../../src/cache/aws-rekognition.cache.ts#L1-L40)
- [media.util.ts:1-48](../../../src/utils/media.util.ts#L1-L48)
- [media.controller.ts:1-22](../../../src/modules/media/controller.ts#L1-L22)
- [media.service.ts:1-49](../../../src/modules/media/service.ts#L1-L49)
- [media.dto.ts:1-20](../../../src/modules/media/dto.ts#L1-L20)
- [media.types.ts:1-11](../../../src/modules/media/types.ts#L1-L11)
- [user-photo.model.ts:1-22](../../../src/modules/user-photo/model.ts#L1-L22)
- [user-photo.service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-photo.repo.ts:1-89](../../../src/modules/user-photo/repo.ts#L1-L89)

**Section sources**

- [env.config.ts:108-198](../../../src/config/env.config.ts#L108-L198)
- [aws-s3.config.ts:1-12](../../../src/config/aws-s3.config.ts#L1-L12)
- [aws-rekognition.config.ts:1-11](../../../src/config/aws-rekognition.config.ts#L1-L11)
- [multer.config.ts:1-50](../../../src/config/multer.config.ts#L1-L50)
- [s3.util.ts:1-132](../../../src/utils/s3.util.ts#L1-L132)
- [constants.ts:55-108](../../../src/constants.ts#L55-L108)
- [rekognition.util.ts:1-204](../../../src/utils/rekognition.util.ts#L1-L204)
- [aws-rekognition.cache.ts:1-40](../../../src/cache/aws-rekognition.cache.ts#L1-L40)
- [media.util.ts:1-48](../../../src/utils/media.util.ts#L1-L48)
- [media.controller.ts:1-22](../../../src/modules/media/controller.ts#L1-L22)
- [media.service.ts:1-49](../../../src/modules/media/service.ts#L1-L49)
- [media.dto.ts:1-20](../../../src/modules/media/dto.ts#L1-L20)
- [media.types.ts:1-11](../../../src/modules/media/types.ts#L1-L11)
- [user-photo.model.ts:1-22](../../../src/modules/user-photo/model.ts#L1-L22)
- [user-photo.service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-photo.repo.ts:1-89](../../../src/modules/user-photo/repo.ts#L1-L89)

## Core Components

- AWS S3 client configured with region and IAM credentials, enabling signed URL generation and direct uploads
- Media module for generating pre-signed URLs for chat media uploads
- Media utilities for content-type detection, buffer conversion, and S3 upload
- User photo module for storing profile and verification photos with database-backed metadata
- AWS Rekognition integration for face detection, comparison, and similarity search
- Multer configuration for secure, rate-limited, and MIME-type-filtered uploads

**Section sources**

- [aws-s3.config.ts:1-12](../../../src/config/aws-s3.config.ts#L1-L12)
- [media.controller.ts:1-22](../../../src/modules/media/controller.ts#L1-L22)
- [media.service.ts:1-49](../../../src/modules/media/service.ts#L1-L49)
- [media.util.ts:1-48](../../../src/utils/media.util.ts#L1-L48)
- [user-photo.service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [rekognition.util.ts:1-204](../../../src/utils/rekognition.util.ts#L1-L204)
- [multer.config.ts:1-50](../../../src/config/multer.config.ts#L1-L50)

## Architecture Overview

The system separates concerns across configuration, utilities, and domain services:

- Configuration loads environment variables and initializes AWS clients
- Utilities encapsulate S3 operations and Rekognition calls
- Services orchestrate domain logic, validation, and persistence
- Controllers expose HTTP endpoints for media pre-signed URL generation

```mermaid
graph TB
Client["Client"] --> Ctrl["MediaController"]
Ctrl --> Srv["MediaService"]
Srv --> ConvSvc["ConversationService (isUserParticipant)"]
Srv --> S3U["S3Util.getPresignedPutUrl"]
S3U --> S3["AWS S3"]
Srv --> Const["getMessageTypeFromMimeType"]
Srv --> Types["PresignedUrlEntry"]
```

**Diagram sources**

- [media.controller.ts:5-18](../../../src/modules/media/controller.ts#L5-L18)
- [media.service.ts:12-45](../../../src/modules/media/service.ts#L12-L45)
- [media.types.ts:3-10](../../../src/modules/media/types.ts#L3-L10)
- [constants.ts:74-108](../../../src/constants.ts#L74-L108)
- [s3.util.ts:118-130](../../../src/utils/s3.util.ts#L118-L130)

**Section sources**

- [media.controller.ts:1-22](../../../src/modules/media/controller.ts#L1-L22)
- [media.service.ts:1-49](../../../src/modules/media/service.ts#L1-L49)
- [media.types.ts:1-11](../../../src/modules/media/types.ts#L1-L11)
- [constants.ts:74-108](../../../src/constants.ts#L74-L108)
- [s3.util.ts:118-130](../../../src/utils/s3.util.ts#L118-L130)

## Detailed Component Analysis

### AWS S3 Integration

- Client initialization with region and IAM credentials
- Utility methods for single/multiple file deletion, folder deletion with pagination, and upload with randomized keys
- Pre-signed URL generation for controlled uploads

```mermaid
classDiagram
class S3Util {
+deleteFile(key) Promise~void~
+deleteFolder(prefix) Promise~void~
+deleteMultipleFiles(keys) Promise~void~
+uploadFile(folder, buffer, mimeType) Promise~string~
+getPresignedPutUrl(key, contentType, expiresIn) Promise~string~
}
```

**Diagram sources**

- [s3.util.ts:12-131](../../../src/utils/s3.util.ts#L12-L131)

**Section sources**

- [aws-s3.config.ts:1-12](../../../src/config/aws-s3.config.ts#L1-L12)
- [s3.util.ts:1-132](../../../src/utils/s3.util.ts#L1-L132)

### Media Upload and Processing Pipeline

- Multer S3 storage with automatic content type, strict MIME filtering, and size/file limits
- Memory-based Multer for buffering images before processing
- Media utilities for converting buffers, inferring MIME types, and uploading to S3
- Chat media pre-signed URL generation with participant validation

```mermaid
sequenceDiagram
participant Client as "Client"
participant MediaCtrl as "MediaController"
participant MediaSrv as "MediaService"
participant ConvSvc as "ConversationService"
participant S3U as "S3Util"
Client->>MediaCtrl : "POST /media/presigned-urls {files[]}"
MediaCtrl->>MediaSrv : "getPresignedUrls(userId, files, lang)"
MediaSrv->>ConvSvc : "isUserParticipant(userId, conversationId)"
ConvSvc-->>MediaSrv : "boolean"
MediaSrv->>S3U : "getPresignedPutUrl(mediaKey, mimeType, expiresIn)"
S3U-->>MediaSrv : "uploadUrl"
MediaSrv-->>MediaCtrl : "PresignedUrlEntry[]"
MediaCtrl-->>Client : "{success : true, data}"
```

**Diagram sources**

- [media.controller.ts:5-18](../../../src/modules/media/controller.ts#L5-L18)
- [media.service.ts:13-41](../../../src/modules/media/service.ts#L13-L41)
- [s3.util.ts:118-130](../../../src/utils/s3.util.ts#L118-L130)

**Section sources**

- [multer.config.ts:1-50](../../../src/config/multer.config.ts#L1-L50)
- [media.util.ts:1-48](../../../src/utils/media.util.ts#L1-L48)
- [media.service.ts:1-49](../../../src/modules/media/service.ts#L1-L49)
- [media.dto.ts:1-20](../../../src/modules/media/dto.ts#L1-L20)
- [media.types.ts:1-11](../../../src/modules/media/types.ts#L1-L11)

### Media Utility Functions

- Buffer normalization supporting base64 and array buffers
- MIME type detection and message type mapping for chat media
- S3 upload wrapper for chat media with conversation-scoped keys

```mermaid
flowchart TD
Start(["process(conversationId, media[])"]) --> CheckMedia{"Has media?"}
CheckMedia --> |No| ReturnText["Return TEXT messageType"]
CheckMedia --> |Yes| BuildKeys["Map media.keys"]
BuildKeys --> InferType["getMessageType(mime)"]
InferType --> ReturnMsg["Return {mediaKey, messageType}"]
```

**Diagram sources**

- [media.util.ts:8-26](../../../src/utils/media.util.ts#L8-L26)
- [constants.ts:55-72](../../../src/constants.ts#L55-L72)
- [constants.ts:74-108](../../../src/constants.ts#L74-L108)

**Section sources**

- [media.util.ts:1-48](../../../src/utils/media.util.ts#L1-L48)
- [constants.ts:55-108](../../../src/constants.ts#L55-L108)

### User Photo Management

- UserPhoto entity with foreign key to User, S3 key, primary/verified flags
- Service methods for saving, adding, updating profile picture S3 key, and retrieval
- Repository methods for bulk save, find profile/verified pictures, and update/delete

```mermaid
classDiagram
class UserPhoto {
+string id
+User user
+string s3Key
+boolean isPrimary
+boolean isVerified
}
class UserPhotoService {
+savePhotos(data[]) UserPhoto[]
+addPhotos(data[]) UserPhoto[]
+saveVerifiedPicture(data, manager) UserPhoto
+getProfilePictureByUserId(userId) UserPhoto|null
+getVerifiedPictureByUserId(userId) UserPhoto|null
+getProfileAndVerifiedPicturesByUserId(userId) Object
+updateProfilePicture(userId, s3key, manager) void
+deletePicture(userId, s3Key) void
}
class UserPhotoRepository {
+save(data[]) UserPhoto[]
+saveNewPhotos(data[]) UserPhoto[]
+saveVerifiedPhoto(data, manager) UserPhoto
+findProfilePictureByUserId(userId) UserPhoto|null
+findVerifiedPictureByUserId(userId) UserPhoto|null
+findProfileAndVerifiedPicturesByUserId(userId) Object
+updateProfilePictureS3Key(userId, s3key, manager) void
+delete(userId, s3Key) void
}
UserPhotoService --> UserPhotoRepository : "uses"
UserPhoto <.. UserPhotoRepository : "mapped by TypeORM"
```

**Diagram sources**

- [user-photo.model.ts:4-21](../../../src/modules/user-photo/model.ts#L4-L21)
- [user-photo.service.ts:5-38](../../../src/modules/user-photo/service.ts#L5-L38)
- [user-photo.repo.ts:5-85](../../../src/modules/user-photo/repo.ts#L5-L85)

**Section sources**

- [user-photo.model.ts:1-22](../../../src/modules/user-photo/model.ts#L1-L22)
- [user-photo.service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-photo.repo.ts:1-89](../../../src/modules/user-photo/repo.ts#L1-L89)

### AWS Rekognition Integration

- Face detection, comparison, and similarity search
- Indexing verification images into a Rekognition collection
- Caching of similarity search results with TTL and invalidation

```mermaid
sequenceDiagram
participant Client as "Client"
participant RKG as "RekognitionUtil"
participant S3 as "S3Util"
participant RKGClient as "RekognitionClient"
Client->>RKG : "compareFace(userId, sourceKey, targetBuffer)"
RKG->>S3 : "s3ObjectToBuffer(sourceKey)"
S3-->>RKG : "Buffer"
RKG->>RKGClient : "CompareFaces(source, target, threshold)"
RKGClient-->>RKG : "CompareFacesResponse"
alt No matches
RKG-->>Client : "BadRequestException"
else Matches found
RKG->>RKG : "indexFacesFromBuffer(userId, targetBuffer)"
RKG-->>Client : "CompareFacesResponse"
end
```

**Diagram sources**

- [rekognition.util.ts:74-102](../../../src/utils/rekognition.util.ts#L74-L102)
- [rekognition.util.ts:108-126](../../../src/utils/rekognition.util.ts#L108-L126)
- [rekognition.util.ts:140-169](../../../src/utils/rekognition.util.ts#L140-L169)
- [aws-rekognition.cache.ts:17-38](../../../src/cache/aws-rekognition.cache.ts#L17-L38)

**Section sources**

- [aws-rekognition.config.ts:1-11](../../../src/config/aws-rekognition.config.ts#L1-L11)
- [rekognition.util.ts:1-204](../../../src/utils/rekognition.util.ts#L1-L204)
- [aws-rekognition.cache.ts:1-40](../../../src/cache/aws-rekognition.cache.ts#L1-L40)

### Practical Examples

#### Upload Flow (Chat Media)

- Client requests pre-signed URLs for chat media
- Server validates participant status and generates signed URLs scoped to conversation/media
- Client uploads directly to S3 using the pre-signed URL

```mermaid
sequenceDiagram
participant Client as "Client"
participant MediaCtrl as "MediaController"
participant MediaSrv as "MediaService"
participant S3U as "S3Util"
Client->>MediaCtrl : "POST /media/presigned-urls"
MediaCtrl->>MediaSrv : "getPresignedUrls(userId, files, lang)"
MediaSrv->>S3U : "getPresignedPutUrl(mediaKey, mimeType, expiresIn)"
S3U-->>MediaSrv : "uploadUrl"
MediaSrv-->>MediaCtrl : "PresignedUrlEntry[]"
MediaCtrl-->>Client : "{success : true, data}"
```

**Diagram sources**

- [media.controller.ts:5-18](../../../src/modules/media/controller.ts#L5-L18)
- [media.service.ts:13-41](../../../src/modules/media/service.ts#L13-L41)
- [s3.util.ts:118-130](../../../src/utils/s3.util.ts#L118-L130)

#### Storage Operation (Upload)

- Buffer normalization and MIME detection
- Upload to S3 with randomized key under a conversation-specific path

```mermaid
sequenceDiagram
participant Client as "Client"
participant MediaUtil as "MediaUtil"
participant S3U as "S3Util"
Client->>MediaUtil : "process(conversationId, media[])"
MediaUtil->>MediaUtil : "convertToBuffer(dataURL/base64)"
MediaUtil->>MediaUtil : "getMimeType(fileName)"
MediaUtil->>S3U : "uploadFile(conversations/media/{id}, buffer, mime)"
S3U-->>MediaUtil : "key"
MediaUtil-->>Client : "ProcessedMedia {mediaKey, messageType}"
```

**Diagram sources**

- [media.util.ts:8-26](../../../src/utils/media.util.ts#L8-L26)
- [constants.ts:55-72](../../../src/constants.ts#L55-L72)
- [constants.ts:74-108](../../../src/constants.ts#L74-L108)
- [s3.util.ts:100-113](../../../src/utils/s3.util.ts#L100-L113)

#### Media Processing (User Photos)

- Multer filters and limits uploads
- Rekognition detects faces and enforces quality gates
- Verified images are indexed into the Rekognition collection

```mermaid
flowchart TD
A["Receive user photo(s)"] --> B["Multer filter by MIME type"]
B --> C{"Within size/file limits?"}
C --> |No| E["Reject upload"]
C --> |Yes| D["Detect face(s)"]
D --> F{"Face detected?"}
F --> |No| E
F --> |Yes| G["Index into Rekognition collection"]
G --> H["Store S3 key and metadata"]
```

**Diagram sources**

- [multer.config.ts:23-34](../../../src/config/multer.config.ts#L23-L34)
- [rekognition.util.ts:63-72](../../../src/utils/rekognition.util.ts#L63-L72)
- [rekognition.util.ts:140-169](../../../src/utils/rekognition.util.ts#L140-L169)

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
USVC["user-photo/service.ts"] --> S3UTIL
USVC --> RKG
UC["user-photo/repo.ts"] --> UPMODEL["user-photo/model.ts"]
MEDSRV["media/service.ts"] --> S3UTIL
MEDCTRL["media/controller.ts"] --> MEDSRV
CONST["constants.ts"] --> MEDSRV
CONST --> MEDIAUTIL["media.util.ts"]
RKGCACHE["aws-rekognition.cache.ts"] --> RKG
```

**Diagram sources**

- [env.config.ts:108-198](../../../src/config/env.config.ts#L108-L198)
- [aws-s3.config.ts:1-12](../../../src/config/aws-s3.config.ts#L1-L12)
- [aws-rekognition.config.ts:1-11](../../../src/config/aws-rekognition.config.ts#L1-L11)
- [multer.config.ts:1-50](../../../src/config/multer.config.ts#L1-L50)
- [s3.util.ts:1-132](../../../src/utils/s3.util.ts#L1-L132)
- [user-photo/service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-photo/repo.ts:1-89](../../../src/modules/user-photo/repo.ts#L1-L89)
- [user-photo/model.ts:1-22](../../../src/modules/user-photo/model.ts#L1-L22)
- [media.service.ts:1-49](../../../src/modules/media/service.ts#L1-L49)
- [media.controller.ts:1-22](../../../src/modules/media/controller.ts#L1-L22)
- [constants.ts:74-108](../../../src/constants.ts#L74-L108)
- [media.util.ts:1-48](../../../src/utils/media.util.ts#L1-L48)
- [aws-rekognition.cache.ts:1-40](../../../src/cache/aws-rekognition.cache.ts#L1-L40)

**Section sources**

- [env.config.ts:108-198](../../../src/config/env.config.ts#L108-L198)
- [aws-s3.config.ts:1-12](../../../src/config/aws-s3.config.ts#L1-L12)
- [aws-rekognition.config.ts:1-11](../../../src/config/aws-rekognition.config.ts#L1-L11)
- [multer.config.ts:1-50](../../../src/config/multer.config.ts#L1-L50)
- [s3.util.ts:1-132](../../../src/utils/s3.util.ts#L1-L132)
- [user-photo/service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-photo/repo.ts:1-89](../../../src/modules/user-photo/repo.ts#L1-L89)
- [user-photo/model.ts:1-22](../../../src/modules/user-photo/model.ts#L1-L22)
- [media.service.ts:1-49](../../../src/modules/media/service.ts#L1-L49)
- [media.controller.ts:1-22](../../../src/modules/media/controller.ts#L1-L22)
- [constants.ts:74-108](../../../src/constants.ts#L74-L108)
- [media.util.ts:1-48](../../../src/utils/media.util.ts#L1-L48)
- [aws-rekognition.cache.ts:1-40](../../../src/cache/aws-rekognition.cache.ts#L1-L40)

## Performance Considerations

- Pre-signed URL uploads bypass server bandwidth and reduce latency for large media
- Rekognition similarity search results are cached to minimize repeated calls and latency
- Pagination in folder deletion prevents API limit issues and reduces memory footprint
- MIME type detection and buffer normalization avoid redundant conversions and improve throughput

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Missing environment variables: Ensure all AWS and application environment variables are set during startup
- Upload rejections: Verify MIME type filtering and size/file limits; only PNG/JPEG/JPG up to 5 MB and 10 files for bulk uploads
- Rekognition errors: Confirm collection ID and IAM permissions; check similarity thresholds and quality filters
- S3 deletion failures: Validate bucket name and IAM credentials; handle pagination for large folders

**Section sources**

- [env.config.ts:10-74](../../../src/config/env.config.ts#L10-L74)
- [multer.config.ts:23-34](../../../src/config/multer.config.ts#L23-L34)
- [rekognition.util.ts:84-102](../../../src/utils/rekognition.util.ts#L84-L102)
- [s3.util.ts:37-73](../../../src/utils/s3.util.ts#L37-L73)

## Conclusion

The LAL platform’s media and storage system integrates AWS S3, Multer, and Rekognition to deliver a secure, scalable, and validated pipeline for chat and user photo uploads. Configuration-driven clients, utility layers, and domain services ensure clean separation of concerns. Pre-signed URLs, caching, and quality gates contribute to performance and reliability. The documented flows and diagrams map directly to the implementation, enabling maintainable operations and troubleshooting.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Security Considerations

- Access control relies on IAM credentials and S3 bucket policies configured externally
- Pre-signed URLs restrict upload scope and time-to-live to minimize exposure
- Content validation via MIME filtering and Rekognition quality gates mitigates malicious uploads

**Section sources**

- [aws-s3.config.ts:4-10](../../../src/config/aws-s3.config.ts#L4-L10)
- [s3.util.ts:118-130](../../../src/utils/s3.util.ts#L118-L130)
- [multer.config.ts:23-28](../../../src/config/multer.config.ts#L23-L28)
- [rekognition.util.ts:84-102](../../../src/utils/rekognition.util.ts#L84-L102)

### Storage Cost Optimization and Delivery

- Pre-signed uploads reduce server bandwidth and storage costs
- Use CloudFront distribution for global delivery and reduced S3 costs
- Store optimized images and thumbnails separately to minimize transfer sizes

[No sources needed since this section provides general guidance]
