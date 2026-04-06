# AWS S3 Integration

<cite>
**Referenced Files in This Document**
- [aws-s3.config.ts](../../../src/config/aws-s3.config.ts)
- [env.config.ts](../../../src/config/env.config.ts)
- [s3.util.ts](../../../src/utils/s3.util.ts)
- [media.util.ts](../../../src/utils/media.util.ts)
- [media.service.ts](../../../src/modules/media/service.ts)
- [user-photo.service.ts](../../../src/modules/user-photo/service.ts)
- [user-photo.repo.ts](../../../src/modules/user-photo/repo.ts)
- [multer.config.ts](../../../src/config/multer.config.ts)
- [constants.ts](../../../src/constants.ts)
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

This document describes the AWS S3 integration in the LAL platform. It covers client configuration, credential management, utility functions for uploads and deletions, presigned URL generation, and integration patterns with media services and user photos. It also outlines bucket configuration expectations, access control, CORS, multipart upload capabilities, versioning, lifecycle management, security considerations (signed URLs, encryption, access logging), and cost optimization strategies.

## Project Structure

The S3 integration spans configuration, utilities, and service modules:

- Configuration: S3 client initialization and environment validation
- Utilities: S3 operations (upload, delete, batch delete, folder delete, presigned URLs)
- Services: Media and user photo services orchestrate S3 usage
- Storage: Multer S3 integration for direct uploads

```mermaid
graph TB
subgraph "Config"
A["aws-s3.config.ts"]
B["env.config.ts"]
end
subgraph "Utils"
C["s3.util.ts"]
D["media.util.ts"]
E["constants.ts"]
end
subgraph "Services"
F["media.service.ts"]
G["user-photo.service.ts"]
H["user-photo.repo.ts"]
end
subgraph "Storage"
I["multer.config.ts"]
end
B --> A
A --> C
D --> C
F --> C
G --> H
I --> A
```

**Diagram sources**

- [aws-s3.config.ts:1-11](../../../src/config/aws-s3.config.ts#L1-L11)
- [env.config.ts:168-188](../../../src/config/env.config.ts#L168-L188)
- [s3.util.ts:1-131](../../../src/utils/s3.util.ts#L1-L131)
- [media.util.ts:1-48](../../../src/utils/media.util.ts#L1-L48)
- [media.service.ts:1-49](../../../src/modules/media/service.ts#L1-L49)
- [user-photo.service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-photo.repo.ts:1-88](../../../src/modules/user-photo/repo.ts#L1-L88)
- [multer.config.ts:1-50](../../../src/config/multer.config.ts#L1-L50)

**Section sources**

- [aws-s3.config.ts:1-11](../../../src/config/aws-s3.config.ts#L1-L11)
- [env.config.ts:51-74](../../../src/config/env.config.ts#L51-L74)
- [s3.util.ts:1-131](../../../src/utils/s3.util.ts#L1-L131)
- [media.util.ts:1-48](../../../src/utils/media.util.ts#L1-L48)
- [media.service.ts:1-49](../../../src/modules/media/service.ts#L1-L49)
- [user-photo.service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-photo.repo.ts:1-88](../../../src/modules/user-photo/repo.ts#L1-L88)
- [multer.config.ts:1-50](../../../src/config/multer.config.ts#L1-L50)

## Core Components

- S3 client configuration: Initializes the S3 client with region and IAM credentials, and enables checksum calculation when required.
- Environment validation: Enforces presence of AWS S3 region and bucket name, and IAM credentials.
- S3 utility functions: Provides upload, delete, batch delete, folder delete, and presigned URL generation.
- Media pipeline: Converts media to buffers, infers MIME types, and uploads to S3 with generated keys.
- Multer S3 integration: Direct uploads to S3 with automatic content type detection and per-request key generation.

**Section sources**

- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)
- [env.config.ts:51-74](../../../src/config/env.config.ts#L51-L74)
- [s3.util.ts:100-130](../../../src/utils/s3.util.ts#L100-L130)
- [media.util.ts:28-46](../../../src/utils/media.util.ts#L28-L46)
- [constants.ts:55-108](../../../src/constants.ts#L55-L108)
- [multer.config.ts:10-35](../../../src/config/multer.config.ts#L10-L35)

## Architecture Overview

The S3 integration supports two primary flows:

- Direct uploads via Multer S3 for user images
- Application-driven uploads via S3Util for chat media and user photos

```mermaid
sequenceDiagram
participant Client as "Client"
participant MediaSvc as "MediaService"
participant S3Util as "S3Util"
participant S3 as "AWS S3"
Client->>MediaSvc : "Request presigned URL(s)"
MediaSvc->>MediaSvc : "Validate participation"
MediaSvc->>S3Util : "getPresignedPutUrl(mediaKey, contentType, expiresIn)"
S3Util->>S3 : "Generate presigned PUT URL"
S3-->>S3Util : "Presigned URL"
S3Util-->>MediaSvc : "Presigned URL"
MediaSvc-->>Client : "Presigned URL(s)"
Note over Client,S3 : "Client uploads file directly to S3 using the URL"
```

**Diagram sources**

- [media.service.ts:13-41](../../../src/modules/media/service.ts#L13-L41)
- [s3.util.ts:118-130](../../../src/utils/s3.util.ts#L118-L130)

```mermaid
sequenceDiagram
participant Client as "Client"
participant MediaUtil as "MediaUtil"
participant S3Util as "S3Util"
participant S3 as "AWS S3"
Client->>MediaUtil : "Send media payload"
MediaUtil->>MediaUtil : "convertToBuffer(), getMimeType()"
MediaUtil->>S3Util : "uploadFile(folder, buffer, mimeType)"
S3Util->>S3 : "PutObjectCommand"
S3-->>S3Util : "Success"
S3Util-->>MediaUtil : "Return key"
MediaUtil-->>Client : "ProcessedMedia {mediaKey, messageType}"
```

**Diagram sources**

- [media.util.ts:8-46](../../../src/utils/media.util.ts#L8-L46)
- [s3.util.ts:100-113](../../../src/utils/s3.util.ts#L100-L113)

## Detailed Component Analysis

### S3 Client Configuration

- Region and credentials are loaded from environment variables and injected into the S3 client.
- Checksum calculation is enabled conditionally to optimize performance when required.

```mermaid
classDiagram
class S3ClientConfig {
+region
+credentials.accessKeyId
+credentials.secretAccessKey
+requestChecksumCalculation
}
```

**Diagram sources**

- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)

**Section sources**

- [aws-s3.config.ts:1-11](../../../src/config/aws-s3.config.ts#L1-L11)
- [env.config.ts:168-188](../../../src/config/env.config.ts#L168-L188)

### Environment Validation and Bucket Configuration

- Required environment variables include S3 region, bucket name, and IAM credentials.
- Bucket name and region are exposed via the environment object for use across modules.

```mermaid
flowchart TD
Start(["Load Env"]) --> Check["Check required AWS env vars"]
Check --> |Missing| Fail["Exit process with error"]
Check --> |Present| BuildEnv["Build ENV object"]
BuildEnv --> Expose["Expose AWS.S3 and AWS.IAM"]
Expose --> End(["Ready"])
```

**Diagram sources**

- [env.config.ts:51-74](../../../src/config/env.config.ts#L51-L74)
- [env.config.ts:168-188](../../../src/config/env.config.ts#L168-L188)

**Section sources**

- [env.config.ts:51-74](../../../src/config/env.config.ts#L51-L74)
- [env.config.ts:168-188](../../../src/config/env.config.ts#L168-L188)

### S3 Utility Functions

- Upload file: Generates a UUID-based key under a specified folder and uploads the buffer with the provided MIME type.
- Delete file: Removes a single object by key.
- Delete multiple files: Deletes a batch of objects by keys.
- Delete folder: Lists objects by prefix, deletes them, and recurses if results are truncated.
- Presigned PUT URL: Generates a short-lived URL for direct uploads to S3.

```mermaid
classDiagram
class S3Util {
-s3Client
-bucketName
+deleteFile(key)
+deleteMultipleFiles(keys[])
+deleteFolder(prefix)
+uploadFile(folder, buffer, mimeType) string
+getPresignedPutUrl(key, contentType, expiresIn) string
}
```

**Diagram sources**

- [s3.util.ts:12-131](../../../src/utils/s3.util.ts#L12-L131)

**Section sources**

- [s3.util.ts:19-32](../../../src/utils/s3.util.ts#L19-L32)
- [s3.util.ts:79-98](../../../src/utils/s3.util.ts#L79-L98)
- [s3.util.ts:37-74](../../../src/utils/s3.util.ts#L37-L74)
- [s3.util.ts:100-113](../../../src/utils/s3.util.ts#L100-L113)
- [s3.util.ts:118-130](../../../src/utils/s3.util.ts#L118-L130)

### Media Pipeline and Key Generation

- MediaUtil converts incoming data to buffers, infers MIME types, and uploads to S3 under a conversation-specific folder.
- Constants define buffer conversion and MIME-type-to-message-type mapping.

```mermaid
flowchart TD
A["Receive media payload"] --> B["convertToBuffer()"]
B --> C["getMimeType()"]
C --> D["uploadFile(conversations/media/{id}, buffer, mime)"]
D --> E["Return S3 key"]
```

**Diagram sources**

- [media.util.ts:28-46](../../../src/utils/media.util.ts#L28-L46)
- [constants.ts:55-108](../../../src/constants.ts#L55-L108)
- [s3.util.ts:100-113](../../../src/utils/s3.util.ts#L100-L113)

**Section sources**

- [media.util.ts:8-46](../../../src/utils/media.util.ts#L8-L46)
- [constants.ts:55-108](../../../src/constants.ts#L55-L108)
- [s3.util.ts:100-113](../../../src/utils/s3.util.ts#L100-L113)

### Presigned URL Workflow

- MediaService validates conversation participation, determines MIME type and message type, generates a unique key, and requests a presigned URL from S3Util.
- The client uploads directly to S3 using the returned URL.

```mermaid
sequenceDiagram
participant Client as "Client"
participant MediaSvc as "MediaService"
participant S3Util as "S3Util"
participant S3 as "AWS S3"
Client->>MediaSvc : "Get presigned URLs"
MediaSvc->>MediaSvc : "Validate participant"
MediaSvc->>MediaSvc : "Compute mimeType and messageType"
MediaSvc->>S3Util : "getPresignedPutUrl(key, contentType, expiresIn)"
S3Util->>S3 : "Create presigned URL"
S3-->>S3Util : "URL"
S3Util-->>MediaSvc : "URL"
MediaSvc-->>Client : "Presigned URL(s)"
```

**Diagram sources**

- [media.service.ts:13-41](../../../src/modules/media/service.ts#L13-L41)
- [s3.util.ts:118-130](../../../src/utils/s3.util.ts#L118-L130)

**Section sources**

- [media.service.ts:13-41](../../../src/modules/media/service.ts#L13-L41)
- [s3.util.ts:118-130](../../../src/utils/s3.util.ts#L118-L130)

### Multer S3 Integration

- Multer S3 stores uploaded images directly to S3 with automatic content type detection.
- Keys are structured under user folders with randomized suffixes.
- File filters restrict uploads to specific image MIME types and enforce size and count limits.

```mermaid
flowchart TD
Req["Incoming upload request"] --> Filter["Validate MIME type and limits"]
Filter --> |Pass| Store["Store via multer-s3 to S3"]
Filter --> |Fail| Err["Throw error"]
Store --> Key["Generated S3 key"]
Key --> Done["Response"]
```

**Diagram sources**

- [multer.config.ts:10-35](../../../src/config/multer.config.ts#L10-L35)

**Section sources**

- [multer.config.ts:10-35](../../../src/config/multer.config.ts#L10-L35)

### User Photo Service and Repository

- UserPhotoService orchestrates saving, verifying, and updating profile pictures.
- Repository operations update S3 keys for profile picture records.

```mermaid
classDiagram
class UserPhotoService {
+savePhotos(data[])
+addPhotos(data[])
+saveVerifiedPicture(data, manager)
+getProfilePictureByUserId(userId)
+getVerifiedPictureByUserId(userId)
+getProfileAndVerifiedPicturesByUserId(userId)
+updateProfilePicture(userId, s3key, manager)
+deletePicture(userId, s3Key)
}
class UserPhotoRepository {
+save(data)
+saveNewPhotos(data[])
+saveVerifiedPhoto(data, manager)
+findProfilePictureByUserId(userId)
+findVerifiedPictureByUserId(userId)
+findProfileAndVerifiedPicturesByUserId(userId)
+updateProfilePictureS3Key(userId, s3key, manager)
+delete(userId, s3Key)
}
UserPhotoService --> UserPhotoRepository : "uses"
```

**Diagram sources**

- [user-photo.service.ts:5-38](../../../src/modules/user-photo/service.ts#L5-L38)
- [user-photo.repo.ts:5-88](../../../src/modules/user-photo/repo.ts#L5-L88)

**Section sources**

- [user-photo.service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-photo.repo.ts:1-88](../../../src/modules/user-photo/repo.ts#L1-L88)

## Dependency Analysis

- S3 client depends on environment configuration for region and credentials.
- S3 utility depends on the shared S3 client and environment bucket name.
- Media pipeline depends on S3 utility and constants for buffer conversion and MIME type mapping.
- Media service depends on S3 utility and conversation service for participant validation.
- Multer S3 depends on the shared S3 client and environment bucket name.

```mermaid
graph LR
ENV["env.config.ts"] --> CFG["aws-s3.config.ts"]
CFG --> S3U["s3.util.ts"]
CONST["constants.ts"] --> MU["media.util.ts"]
S3U --> MU
S3U --> MS["media.service.ts"]
ENV --> MC["multer.config.ts"]
CFG --> MC
UPS["user-photo.service.ts"] --> UPR["user-photo.repo.ts"]
```

**Diagram sources**

- [env.config.ts:168-188](../../../src/config/env.config.ts#L168-L188)
- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)
- [s3.util.ts:1-131](../../../src/utils/s3.util.ts#L1-L131)
- [constants.ts:55-108](../../../src/constants.ts#L55-L108)
- [media.util.ts:1-48](../../../src/utils/media.util.ts#L1-L48)
- [media.service.ts:1-49](../../../src/modules/media/service.ts#L1-L49)
- [multer.config.ts:1-50](../../../src/config/multer.config.ts#L1-L50)
- [user-photo.service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-photo.repo.ts:1-88](../../../src/modules/user-photo/repo.ts#L1-L88)

**Section sources**

- [env.config.ts:168-188](../../../src/config/env.config.ts#L168-L188)
- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)
- [s3.util.ts:1-131](../../../src/utils/s3.util.ts#L1-L131)
- [media.util.ts:1-48](../../../src/utils/media.util.ts#L1-L48)
- [media.service.ts:1-49](../../../src/modules/media/service.ts#L1-L49)
- [multer.config.ts:1-50](../../../src/config/multer.config.ts#L1-L50)
- [user-photo.service.ts:1-42](../../../src/modules/user-photo/service.ts#L1-L42)
- [user-photo.repo.ts:1-88](../../../src/modules/user-photo/repo.ts#L1-L88)

## Performance Considerations

- Prefer presigned URLs for large or concurrent uploads to reduce server bandwidth and latency.
- Use batch delete operations for cleanup tasks to minimize round trips.
- Apply pagination-aware folder deletion to handle large prefixes efficiently.
- Cache frequently accessed metadata and leverage CDN URLs for global distribution.
- Use memory storage for small images and stream large files when possible.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Missing environment variables: Ensure AWS S3 region, bucket name, and IAM credentials are set; the application exits on missing required variables.
- Permission errors: Verify IAM credentials and S3 bucket policies allow the required actions (putObject, deleteObject, listBucket).
- CORS failures: Configure CORS on the S3 bucket to allow the origin requesting presigned URLs.
- Large uploads: Use presigned URLs with appropriate expiration and consider multipart uploads outside this module if needed.
- Folder cleanup inconsistencies: Use the folder delete method which handles pagination; avoid manual loops that miss truncated results.

**Section sources**

- [env.config.ts:51-74](../../../src/config/env.config.ts#L51-L74)
- [s3.util.ts:37-74](../../../src/utils/s3.util.ts#L37-L74)

## Conclusion

The LAL platform integrates AWS S3 through a centralized client configuration, robust environment validation, and a focused set of utility functions. The media pipeline leverages both direct uploads via Multer S3 and application-driven uploads via S3Util, while presigned URLs enable secure, client-side uploads. The design emphasizes clarity, scalability, and operational safety through explicit error logging and pagination-aware operations.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Practical Examples

- Upload a chat media file
  - Convert payload to buffer and infer MIME type
  - Call S3Util.uploadFile with a conversation-scoped folder
  - Return the generated S3 key to the caller

- Request presigned URLs for chat uploads
  - Validate user participation in the conversation
  - Determine MIME type and message type
  - Generate a unique key and call S3Util.getPresignedPutUrl
  - Return the URL and metadata to the client

- Delete user photos
  - Use S3Util.deleteMultipleFiles with the list of S3 keys
  - Remove associated records via the user photo repository

- Bulk cleanup of conversation media
  - Use S3Util.deleteFolder with the conversation media prefix
  - The operation handles pagination automatically

**Section sources**

- [media.util.ts:28-46](../../../src/utils/media.util.ts#L28-L46)
- [media.service.ts:13-41](../../../src/modules/media/service.ts#L13-L41)
- [s3.util.ts:79-113](../../../src/utils/s3.util.ts#L79-L113)
- [user-photo.repo.ts:80-85](../../../src/modules/user-photo/repo.ts#L80-L85)

### Security Considerations

- Signed URLs: Use S3Util.getPresignedPutUrl with short expiration windows to minimize exposure.
- Encryption at rest: Configure S3 bucket encryption (SSE-S3 or SSE-KMS) via bucket policies and default settings.
- Access logging: Enable S3 access logs to monitor and audit access patterns.
- IAM permissions: Restrict IAM credentials to least privilege (e.g., putObject, deleteObject, listBucket) and scope to specific buckets/prefixes.
- CORS: Configure bucket CORS to allow only trusted origins for pre-signed URL usage.

[No sources needed since this section provides general guidance]

### Cost Optimization Strategies

- Use S3 Intelligent-Tiering or Lifecycle policies to move infrequent data to cheaper storage classes.
- Enable versioning and lifecycle transitions to manage long-term retention costs.
- Compress images and videos before upload to reduce storage and transfer costs.
- Monitor and limit presigned URL expiration to reduce long-lived write access.
- Use CloudFront with S3 as origin to reduce data transfer costs and improve delivery performance.

[No sources needed since this section provides general guidance]
