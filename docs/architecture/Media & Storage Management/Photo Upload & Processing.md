# Photo Upload & Processing

<cite>
**Referenced Files in This Document**
- [multer.config.ts](../../../src/config/multer.config.ts)
- [aws-s3.config.ts](../../../src/config/aws-s3.config.ts)
- [s3.util.ts](../../../src/utils/s3.util.ts)
- [media.util.ts](../../../src/utils/media.util.ts)
- [constants.ts](../../../src/constants.ts)
- [media.controller.ts](../../../src/modules/media/controller.ts)
- [media.service.ts](../../../src/modules/media/service.ts)
- [media.dto.ts](../../../src/modules/media/dto.ts)
- [media.route.ts](../../../src/modules/media/route.ts)
- [user.controller.ts](../../../src/modules/user/controller.ts)
- [user.service.ts](../../../src/modules/user/service.ts)
- [user-photo.service.ts](../../../src/modules/user-photo/service.ts)
- [rekognition.util.ts](../../../src/utils/rekognition.util.ts)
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

This document explains the photo upload and processing pipeline in the LAL platform. It covers how multipart form data is handled, file validation and limits, temporary memory buffering, and permanent storage on AWS S3. It also documents the media utility functions for type inference and conversion, the upload workflows for user profile pictures and chat media, and the integration with AWS Rekognition for verification. Practical examples, error scenarios, and performance considerations are included to help developers implement and troubleshoot uploads effectively.

## Project Structure

The photo upload pipeline spans configuration, controllers, services, utilities, and AWS integrations:

- Multer configuration defines storage, file filtering, and size limits
- AWS S3 utilities encapsulate upload, deletion, and pre-signed URL generation
- Media utilities handle type inference and buffer normalization
- Controllers orchestrate request handling and error cleanup
- Services coordinate business logic and persistence
- Rekognition utilities integrate face detection and indexing for verification

```mermaid
graph TB
subgraph "Upload Entry Points"
UC["UserController<br/>uploadProfilePictures()"]
MC["MediaController<br/>getPresignedUrls()"]
end
subgraph "Multer Config"
MCFG["multer.config.ts<br/>upload/uploadMemory"]
end
subgraph "AWS S3"
S3C["aws-s3.config.ts<br/>S3Client"]
S3U["s3.util.ts<br/>uploadFile/deleteFile/getPresignedPutUrl"]
end
subgraph "Media Utilities"
MU["media.util.ts<br/>process()"]
CT["constants.ts<br/>convertToBuffer(), getMessageTypeFromMimeType()"]
end
UC --> MCFG
MC --> S3U
MCFG --> S3C
S3C --> S3U
MU --> S3U
MU --> CT
```

**Diagram sources**

- [multer.config.ts:10-35](../../../src/config/multer.config.ts#L10-L35)
- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)
- [s3.util.ts:100-130](../../../src/utils/s3.util.ts#L100-L130)
- [media.util.ts:8-46](../../../src/utils/media.util.ts#L8-L46)
- [constants.ts:55-108](../../../src/constants.ts#L55-L108)
- [user.controller.ts:129-155](../../../src/modules/user/controller.ts#L129-L155)
- [media.controller.ts:6-18](../../../src/modules/media/controller.ts#L6-L18)

**Section sources**

- [multer.config.ts:10-35](../../../src/config/multer.config.ts#L10-L35)
- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)
- [s3.util.ts:100-130](../../../src/utils/s3.util.ts#L100-L130)
- [media.util.ts:8-46](../../../src/utils/media.util.ts#L8-L46)
- [constants.ts:55-108](../../../src/constants.ts#L55-L108)
- [user.controller.ts:129-155](../../../src/modules/user/controller.ts#L129-L155)
- [media.controller.ts:6-18](../../../src/modules/media/controller.ts#L6-L18)

## Core Components

- Multer configuration
  - Storage: AWS S3 via multer-s3 with automatic content type
  - Allowed types: PNG, JPEG, JPG
  - Size limits: 5 MB per file; up to 10 files for bulk uploads
  - Memory-based multer for verification flow buffers images in memory
- AWS S3 utilities
  - Upload with randomized key generation and content type preservation
  - Delete single file, folder (with pagination), and batch delete
  - Pre-signed PUT URLs for direct uploads
- Media utilities
  - Process chat media: buffer normalization, MIME type inference, and S3 upload
  - Message type mapping from MIME type
- Controllers and services
  - User profile picture upload with cleanup on failure
  - Media presigned URL generation for chat attachments
  - Persistence of photo records and verification workflows

**Section sources**

- [multer.config.ts:8-35](../../../src/config/multer.config.ts#L8-L35)
- [s3.util.ts:100-130](../../../src/utils/s3.util.ts#L100-L130)
- [media.util.ts:8-46](../../../src/utils/media.util.ts#L8-L46)
- [constants.ts:55-108](../../../src/constants.ts#L55-L108)
- [user.controller.ts:129-155](../../../src/modules/user/controller.ts#L129-L155)
- [media.service.ts:13-41](../../../src/modules/media/service.ts#L13-L41)

## Architecture Overview

The pipeline supports two primary flows:

- User profile picture upload: Multer streams directly to S3; on failure, the controller cleans up the user’s image folder
- Chat media upload: Client requests pre-signed URLs; client uploads directly to S3; server later processes and persists metadata

```mermaid
sequenceDiagram
participant Client as "Client"
participant UC as "UserController"
participant US as "UserService"
participant S3C as "S3Client"
participant S3U as "S3Util"
Client->>UC : "POST /user/profile-pictures"
UC->>US : "uploadProfilePictures(userId, files)"
US->>S3C : "Store via multer-s3 (auto content type)"
S3C-->>US : "Stored keys"
US-->>UC : "Saved photo records"
UC-->>Client : "Success response"
Note over UC,S3U : On error, UC deletes user's image folder
```

**Diagram sources**

- [user.controller.ts:129-155](../../../src/modules/user/controller.ts#L129-L155)
- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)
- [s3.util.ts:19-32](../../../src/utils/s3.util.ts#L19-L32)

**Section sources**

- [user.controller.ts:129-155](../../../src/modules/user/controller.ts#L129-L155)
- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)
- [s3.util.ts:19-32](../../../src/utils/s3.util.ts#L19-L32)

## Detailed Component Analysis

### Multer Configuration and Validation

- Allowed image MIME types: PNG, JPEG, JPG
- File size limit: 5 MB per file; bulk uploads allow up to 10 files
- Storage:
  - Direct S3 streaming with auto content type
  - Random UUID key under users/{userId}/{folder}/
- Memory-based multer for verification flow buffers images in memory with the same MIME restrictions

```mermaid
flowchart TD
Start(["Incoming multipart/form-data"]) --> Filter["Apply fileFilter<br/>Allowed MIME types"]
Filter --> Allowed{"Allowed?"}
Allowed --> |No| Reject["Reject with error"]
Allowed --> |Yes| Limits["Check fileSize and files limits"]
Limits --> LimitsOK{"Within limits?"}
LimitsOK --> |No| Reject
LimitsOK --> |Yes| Store["Store via multer-s3<br/>Auto content type"]
Store --> Key["Generate random UUID key<br/>users/{userId}/{folder}/"]
Key --> Done(["Done"])
```

**Diagram sources**

- [multer.config.ts:23-35](../../../src/config/multer.config.ts#L23-L35)

**Section sources**

- [multer.config.ts:8-35](../../../src/config/multer.config.ts#L8-L35)

### AWS S3 Integration and Utilities

- S3 client initialized with region and IAM credentials
- Utility methods:
  - Upload file with randomized key and preserved content type
  - Delete single file, folder (recursive pagination), and batch delete
  - Generate pre-signed PUT URLs for direct client uploads

```mermaid
classDiagram
class S3Util {
+deleteFile(key) Promise~void~
+deleteFolder(prefix) Promise~void~
+deleteMultipleFiles(keys) Promise~void~
+uploadFile(folder, buffer, mimeType) Promise~string~
+getPresignedPutUrl(key, contentType, expiresIn) Promise~string~
}
class S3Client {
+send(command) Promise
}
S3Util --> S3Client : "uses"
```

**Diagram sources**

- [s3.util.ts:12-131](../../../src/utils/s3.util.ts#L12-L131)
- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)

**Section sources**

- [s3.util.ts:12-131](../../../src/utils/s3.util.ts#L12-L131)
- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)

### Media Utilities: Type Inference and Conversion

- Process chat media:
  - Normalize input to Buffer
  - Infer MIME type from filename
  - Map MIME type to message type
  - Upload to S3 and return media key
- Constants support:
  - Buffer normalization from data URLs/base64
  - MIME type to message type mapping

```mermaid
sequenceDiagram
participant Client as "Client"
participant Media as "MediaUtil.process"
participant Const as "constants.ts"
participant S3U as "S3Util"
Client->>Media : "media payload"
Media->>Const : "convertToBuffer(data)"
Media->>Media : "getMimeType(fileName)"
Media->>Media : "getMessageType(mime)"
Media->>S3U : "uploadFile(conversation/media/{id}, buffer, mime)"
S3U-->>Media : "key"
Media-->>Client : "ProcessedMedia {mediaKey, messageType}"
```

**Diagram sources**

- [media.util.ts:8-46](../../../src/utils/media.util.ts#L8-L46)
- [constants.ts:55-108](../../../src/constants.ts#L55-L108)
- [s3.util.ts:100-113](../../../src/utils/s3.util.ts#L100-L113)

**Section sources**

- [media.util.ts:8-46](../../../src/utils/media.util.ts#L8-L46)
- [constants.ts:55-108](../../../src/constants.ts#L55-L108)
- [s3.util.ts:100-113](../../../src/utils/s3.util.ts#L100-L113)

### User Profile Picture Upload Workflow

- Endpoint: Controller method handles multipart uploads
- Business rules:
  - Validates presence of profile picture and at least one additional image
  - Persists photo records and constructs CloudFront URLs
- Cleanup:
  - On upload failure, deletes the user’s image folder to avoid partial uploads

```mermaid
sequenceDiagram
participant Client as "Client"
participant UC as "UserController"
participant US as "UserService"
participant UPS as "UserPhotoService"
participant S3U as "S3Util"
Client->>UC : "POST /user/profile-pictures"
UC->>US : "uploadProfilePictures(userId, files)"
US->>US : "validateUploadedFiles()"
US->>UPS : "savePhotos([...])"
UPS-->>US : "saved records"
US-->>UC : "results"
alt Failure
UC->>S3U : "deleteFolder(users/{userId}/images)"
end
UC-->>Client : "Success/Failure"
```

**Diagram sources**

- [user.controller.ts:129-155](../../../src/modules/user/controller.ts#L129-L155)
- [user.service.ts:464-487](../../../src/modules/user/service.ts#L464-L487)
- [user-photo.service.ts:6-12](../../../src/modules/user-photo/service.ts#L6-L12)
- [s3.util.ts:37-74](../../../src/utils/s3.util.ts#L37-L74)

**Section sources**

- [user.controller.ts:129-155](../../../src/modules/user/controller.ts#L129-L155)
- [user.service.ts:464-487](../../../src/modules/user/service.ts#L464-L487)
- [user-photo.service.ts:6-12](../../../src/modules/user-photo/service.ts#L6-L12)
- [s3.util.ts:37-74](../../../src/utils/s3.util.ts#L37-L74)

### Chat Media Presigned URL Workflow

- Endpoint: Generates pre-signed PUT URLs for direct client-to-S3 uploads
- Validation:
  - Ensures user participation in the conversation
  - Infers MIME type and maps to message type
- Returns:
  - Unique key, upload URL, media key, MIME type, message type, and expiry

```mermaid
sequenceDiagram
participant Client as "Client"
participant MC as "MediaController"
participant MS as "MediaService"
participant S3U as "S3Util"
Client->>MC : "POST /media/presigned-urls"
MC->>MS : "getPresignedUrls(userId, files, lang)"
MS->>MS : "validate participant"
MS->>MS : "buildPresignedEntry(file)"
MS->>S3U : "getPresignedPutUrl(mediaKey, mimeType, expiresIn)"
S3U-->>MS : "uploadUrl"
MS-->>MC : "PresignedUrlEntry[]"
MC-->>Client : "URLs and keys"
```

**Diagram sources**

- [media.controller.ts:6-18](../../../src/modules/media/controller.ts#L6-L18)
- [media.service.ts:13-41](../../../src/modules/media/service.ts#L13-L41)
- [media.dto.ts:12-19](../../../src/modules/media/dto.ts#L12-L19)
- [media.route.ts](../../../src/modules/media/route.ts#L8)
- [s3.util.ts:118-130](../../../src/utils/s3.util.ts#L118-L130)

**Section sources**

- [media.controller.ts:6-18](../../../src/modules/media/controller.ts#L6-L18)
- [media.service.ts:13-41](../../../src/modules/media/service.ts#L13-L41)
- [media.dto.ts:12-19](../../../src/modules/media/dto.ts#L12-L19)
- [media.route.ts](../../../src/modules/media/route.ts#L8)
- [s3.util.ts:118-130](../../../src/utils/s3.util.ts#L118-L130)

### Verification and Rekognition Integration

- Rekognition utilities:
  - Index faces with quality filter
  - Detect faces and compare against collection
  - Normalize S3 objects or Buffers for processing
- Quality and assessment:
  - Uses HIGH quality filter for indexing
  - Throws descriptive errors for no face detected or invalid inputs

```mermaid
flowchart TD
Start(["Verification Request"]) --> Normalize["Normalize image to Buffer"]
Normalize --> Index["IndexFacesCommand<br/>Quality: HIGH"]
Index --> FacesDetected{"Face detected?"}
FacesDetected --> |No| Error["Throw no-face-detected error"]
FacesDetected --> |Yes| Store["Persist verified photo record"]
Store --> Done(["Done"])
```

**Diagram sources**

- [rekognition.util.ts:128-162](../../../src/utils/rekognition.util.ts#L128-L162)

**Section sources**

- [rekognition.util.ts:128-162](../../../src/utils/rekognition.util.ts#L128-L162)

### Practical Examples and Error Scenarios

- Upload handlers
  - Profile picture upload: [user.controller.ts:129-155](../../../src/modules/user/controller.ts#L129-L155)
  - Presigned URL generation: [media.controller.ts:6-18](../../../src/modules/media/controller.ts#L6-L18)
- Validation rules
  - Allowed types and size limits: [multer.config.ts:8-35](../../../src/config/multer.config.ts#L8-L35)
  - DTO constraints for media requests: [media.dto.ts:12-19](../../../src/modules/media/dto.ts#L12-L19)
- Error scenarios
  - Unsupported file type: [multer.config.ts:23-29](../../../src/config/multer.config.ts#L23-L29)
  - No files uploaded: [user.service.ts:464-487](../../../src/modules/user/service.ts#L464-L487)
  - Verification failures: [user.controller.ts:171-182](../../../src/modules/user/controller.ts#L171-L182)

**Section sources**

- [user.controller.ts:129-155](../../../src/modules/user/controller.ts#L129-L155)
- [media.controller.ts:6-18](../../../src/modules/media/controller.ts#L6-L18)
- [multer.config.ts:8-35](../../../src/config/multer.config.ts#L8-L35)
- [media.dto.ts:12-19](../../../src/modules/media/dto.ts#L12-L19)
- [user.service.ts:464-487](../../../src/modules/user/service.ts#L464-L487)

## Dependency Analysis

- Controllers depend on services for business logic
- Services depend on repositories and utilities for persistence and processing
- Utilities depend on AWS SDK clients and environment configuration
- Multer depends on S3 client and environment for storage

```mermaid
graph LR
UC["UserController"] --> US["UserService"]
MC["MediaController"] --> MS["MediaService"]
US --> UPS["UserPhotoService"]
MS --> S3U["S3Util"]
MU["MediaUtil"] --> S3U
MCFG["Multer Config"] --> S3C["S3Client"]
S3U --> S3C
```

**Diagram sources**

- [user.controller.ts:1-22](../../../src/modules/user/controller.ts#L1-L22)
- [media.controller.ts:1-22](../../../src/modules/media/controller.ts#L1-L22)
- [user.service.ts:1-46](../../../src/modules/user/service.ts#L1-L46)
- [media.service.ts:1-12](../../../src/modules/media/service.ts#L1-L12)
- [user-photo.service.ts:1-12](../../../src/modules/user-photo/service.ts#L1-L12)
- [s3.util.ts:12-14](../../../src/utils/s3.util.ts#L12-L14)
- [multer.config.ts:10-21](../../../src/config/multer.config.ts#L10-L21)
- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)

**Section sources**

- [user.controller.ts:1-22](../../../src/modules/user/controller.ts#L1-L22)
- [media.controller.ts:1-22](../../../src/modules/media/controller.ts#L1-L22)
- [user.service.ts:1-46](../../../src/modules/user/service.ts#L1-L46)
- [media.service.ts:1-12](../../../src/modules/media/service.ts#L1-L12)
- [user-photo.service.ts:1-12](../../../src/modules/user-photo/service.ts#L1-L12)
- [s3.util.ts:12-14](../../../src/utils/s3.util.ts#L12-L14)
- [multer.config.ts:10-21](../../../src/config/multer.config.ts#L10-L21)
- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)

## Performance Considerations

- Memory management
  - Use memory-based multer only for small images or short-lived verification flows
  - Avoid loading large images into memory unnecessarily
- Concurrency
  - Multer S3 streaming avoids buffering entire files in memory
  - Pre-signed URLs enable parallel client uploads
- Cleanup
  - On upload failure, clean up partial folders to prevent orphaned objects
- AWS SDK
  - Configure checksum calculation appropriately for your workload
  - Use pre-signed URLs to reduce server bandwidth and latency

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Environment validation
  - Ensure AWS region, bucket name, and IAM credentials are present
- Upload failures
  - Verify allowed MIME types and size limits
  - Confirm S3 bucket policies permit uploads and pre-signed URLs
- Cleanup on error
  - Controller deletes user image folder on profile picture upload failure
- Rekognition errors
  - Inspect quality filter and face detection results
  - Validate S3 object bodies are supported types

**Section sources**

- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)
- [s3.util.ts:19-32](../../../src/utils/s3.util.ts#L19-L32)
- [user.controller.ts:152-154](../../../src/modules/user/controller.ts#L152-L154)
- [rekognition.util.ts:140-162](../../../src/utils/rekognition.util.ts#L140-L162)

## Conclusion

The LAL platform implements a robust, secure, and scalable photo upload pipeline. Multer handles validation and streaming to S3, while S3 utilities manage uploads, deletions, and pre-signed URLs. Media utilities provide type inference and conversion for chat media. Controllers and services enforce business rules and ensure cleanup on failure. Integration with Rekognition enables verification workflows with quality assessment. Following the guidelines and examples in this document will help maintain reliability and performance in production.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

- Configuration requirements
  - AWS S3 region and credentials injected into the S3 client
  - Bucket name used by S3 utilities
- Upload limits and supported formats
  - Supported formats: PNG, JPEG, JPG
  - File size limit: 5 MB per file
  - Bulk upload limits: up to 10 files for bulk uploads
- Security considerations
  - Enforce MIME types and size limits at the gateway and application level
  - Use pre-signed URLs to avoid exposing raw S3 endpoints
  - Minimize IAM permissions and invalidate caches after verification

**Section sources**

- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)
- [User Photo System.md:451-481](../../../docs/architecture/User Management System/User Photo System.md#L451-L481)
- [Photo Management System.md:161-187](../../../docs/architecture/Photo Management System.md#L161-L187)
