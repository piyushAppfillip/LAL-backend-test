# Architecture Overview

<cite>
**Referenced Files in This Document**
- [package.json](file://package.json)
- [src/server.ts](file://src/server.ts)
- [src/app.ts](file://src/app.ts)
- [src/config/env.config.ts](file://src/config/env.config.ts)
- [src/config/data-source.ts](file://src/config/data-source.ts)
- [src/config/redis.config.ts](file://src/config/redis.config.ts)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts)
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts)
- [src/middlewares/logging.middleware.ts](file://src/middlewares/logging.middleware.ts)
- [src/middlewares/global.middleware.ts](file://src/middlewares/global.middleware.ts)
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts)
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts)
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts)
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
This document presents the architecture of the Look-A-Like Match platform. It describes the high-level system design, layered architecture, modular structure, and component interactions. The platform is built with Express.js, TypeScript, and integrates TypeORM for persistence, Socket.IO for real-time communication, BullMQ for asynchronous job processing, and AWS services (S3 and Rekognition) for media storage and facial recognition. Cross-cutting concerns include authentication, authorization, caching, logging, error handling, and observability via Sentry.

## Project Structure
The backend follows a modular, feature-based structure under src/modules, with shared utilities, configuration, and infrastructure under src/config, src/utils, and src/queues. The application initializes HTTP server, Socket.IO, database, Redis, and background workers during startup.

```mermaid
graph TB
subgraph "Application"
A["Express App<br/>src/app.ts"]
B["Server Bootstrap<br/>src/server.ts"]
C["TypeORM DataSource<br/>src/config/data-source.ts"]
D["Redis Client<br/>src/config/redis.config.ts"]
E["AWS S3 Client<br/>src/config/aws-s3.config.ts"]
F["AWS Rekognition Client<br/>src/config/aws-rekognition.config.ts"]
end
subgraph "Modules"
M1["Auth Module"]
M2["Chat Module"]
M3["User Module"]
M4["Notification Module"]
M5["Admin Module"]
M6["Other Feature Modules"]
end
subgraph "Background Jobs"
Q1["Message Consumer<br/>src/queues/message/message.consumer.ts"]
Q2["Notification Consumer<br/>src/queues/notification/notification.consumer.ts"]
end
B --> A
B --> C
B --> D
B --> Q1
B --> Q2
A --> M1
A --> M2
A --> M3
A --> M4
A --> M5
A --> M6
M3 --> C
M2 --> D
M2 --> A
M4 --> D
M4 --> Q2
M3 --> E
M3 --> F
```

**Diagram sources**
- [src/server.ts](file://src/server.ts#L1-L37)
- [src/app.ts](file://src/app.ts#L1-L68)
- [src/config/data-source.ts](file://src/config/data-source.ts#L1-L70)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)

**Section sources**
- [src/server.ts](file://src/server.ts#L1-L37)
- [src/app.ts](file://src/app.ts#L1-L68)

## Core Components
- Express Application: Central HTTP server with CORS, JSON parsing, logging, health endpoint, authentication/authorization middleware, routes, and global error handler.
- Data Access Layer: TypeORM DataSource configured for PostgreSQL with entity registration and migrations.
- Caching Layer: Redis-backed CacheUtil with helpers for key generation, TTL, filtering-aware caching, and set operations.
- Real-Time Layer: Socket.IO initialized at server startup for chat and activity events.
- Background Processing: BullMQ Workers consuming “messages” and “notifications” queues.
- AWS Integrations: S3 client for uploads/deletes and Rekognition client for facial recognition collection operations.
- Middleware Stack: Authentication/authorization, global error handling, and structured request/response logging.

**Section sources**
- [src/app.ts](file://src/app.ts#L1-L68)
- [src/config/data-source.ts](file://src/config/data-source.ts#L1-L70)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [src/server.ts](file://src/server.ts#L1-L37)
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)

## Architecture Overview
The system employs a layered architecture:
- Presentation Layer: Express routes grouped per module, centralized in src/app.ts.
- Business Logic Layer: Controllers and Services within each module, with DTO validation and business rules.
- Data Access Layer: TypeORM repositories and entities, with migrations and connection pooling.
- Infrastructure Layer: Redis for caching and background jobs, PostgreSQL for persistence, AWS S3/Rekognition for media and facial recognition.

```mermaid
graph TB
subgraph "Presentation"
R["Routes<br/>src/app.ts"]
end
subgraph "Business Logic"
CTRL["Controllers<br/>modules/*/controller.ts"]
SVC["Services<br/>modules/*/service.ts"]
DTO["DTOs & Validation<br/>modules/*/dto.ts"]
end
subgraph "Data Access"
ORM["TypeORM Entities & Repositories<br/>src/config/data-source.ts"]
PG["PostgreSQL"]
end
subgraph "Infrastructure"
REDIS["Redis"]
S3["AWS S3"]
REK["AWS Rekognition"]
SQS["BullMQ Queues"]
end
R --> CTRL
CTRL --> SVC
SVC --> DTO
SVC --> ORM
ORM --> PG
SVC --> REDIS
SVC --> S3
SVC --> REK
SVC --> SQS
```

**Diagram sources**
- [src/app.ts](file://src/app.ts#L1-L68)
- [src/config/data-source.ts](file://src/config/data-source.ts#L1-L70)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)

## Detailed Component Analysis

### Authentication and Authorization
- Authentication middleware verifies bearer tokens against the configured JWT secret and attaches user claims to the request.
- Authorization middleware enforces role-based access control, allowing admin-only routes only for admin users and restricting general routes to regular users.
- Public routes bypass authentication checks.

```mermaid
sequenceDiagram
participant Client as "Client"
participant App as "Express App"
participant Auth as "Auth Middleware"
participant Authz as "Authorization Middleware"
Client->>App : HTTP Request
App->>Auth : authenticate()
Auth->>Auth : validate Authorization header
Auth->>Auth : verify JWT signature
Auth-->>App : attach user claims
App->>Authz : authorize()
Authz->>Authz : check role and route
Authz-->>App : pass or deny
App-->>Client : Response
```

**Diagram sources**
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [src/app.ts](file://src/app.ts#L42-L44)

**Section sources**
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [src/config/env.config.ts](file://src/config/env.config.ts#L1-L156)

### Request Logging and Error Handling
- Logging middleware captures request and response payloads and durations, writing structured logs.
- Global error middleware standardizes error responses, logs to Sentry, and returns consistent JSON error payloads.

```mermaid
flowchart TD
Start(["Incoming Request"]) --> LogReq["Log Request"]
LogReq --> Route["Route Handler"]
Route --> Resp["Response Generated"]
Resp --> LogResp["Log Response<br/>Duration & Status"]
LogResp --> End(["Exit"])
```

**Diagram sources**
- [src/middlewares/logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L1-L55)
- [src/middlewares/global.middleware.ts](file://src/middlewares/global.middleware.ts#L1-L58)

**Section sources**
- [src/middlewares/logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L1-L55)
- [src/middlewares/global.middleware.ts](file://src/middlewares/global.middleware.ts#L1-L58)

### Data Access with TypeORM
- DataSource configures PostgreSQL connection, registers entities, enables migrations, and sets synchronization mode.
- Entities are organized per module and registered centrally for discovery.

```mermaid
classDiagram
class AppDataSource {
+initialize()
+entities[]
+migrations[]
}
class User
class UserProfile
class Conversation
class Message
class Notification
AppDataSource --> User : "registers"
AppDataSource --> UserProfile : "registers"
AppDataSource --> Conversation : "registers"
AppDataSource --> Message : "registers"
AppDataSource --> Notification : "registers"
```

**Diagram sources**
- [src/config/data-source.ts](file://src/config/data-source.ts#L1-L70)

**Section sources**
- [src/config/data-source.ts](file://src/config/data-source.ts#L1-L70)

### Caching with Redis
- CacheUtil provides a unified interface for Redis operations: get/set/invalidate, filter-aware caching, set operations, and bulk invalidation by pattern or prefix.
- Designed to reduce load on downstream services and databases by caching computed or frequently accessed data.

```mermaid
flowchart TD
A["CacheUtil.getOrFetch(key, fetchFn, ttl)"] --> B{"Cache Hit?"}
B --> |Yes| C["Return Cached Data"]
B --> |No| D["fetchFn() -> Fresh Data"]
D --> E["Store with TTL"]
E --> F["Return Fresh Data"]
```

**Diagram sources**
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)

**Section sources**
- [src/utils/cache.util.ts](file://src/utils/cache.util.ts#L1-L347)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)

### Background Jobs with BullMQ
- MessageConsumer consumes a “messages” queue with concurrency and lock settings to persist chat messages reliably.
- NotificationConsumer consumes a “notifications” queue with rate limiting and delegates to a handler factory for delivery.

```mermaid
sequenceDiagram
participant Producer as "Producer"
participant Queue as "Redis Queue"
participant Worker as "BullMQ Worker"
participant Service as "Service"
Producer->>Queue : Enqueue Job
Worker->>Queue : Acquire Job
Worker->>Worker : Process Job
Worker->>Service : saveManyMessages(...)
Service-->>Worker : Ack
Worker-->>Queue : Mark Completed
```

**Diagram sources**
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)

**Section sources**
- [src/queues/message/message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)

### AWS Integrations
- S3Util encapsulates upload, delete single/multiple/folder operations using the S3 client configured with region and IAM credentials.
- Rekognition client is configured similarly for facial recognition operations.

```mermaid
graph LR
S3U["S3Util"] --> S3C["AWS S3 Client"]
REKU["Rekognition Client"] --> REKC["AWS Rekognition Client"]
S3U --> |"upload/delete"| S3C
REKU --> |"face ops"| REKC
```

**Diagram sources**
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)

**Section sources**
- [src/utils/s3.util.ts](file://src/utils/s3.util.ts#L1-L114)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)

### Real-Time Communication
- Socket.IO is initialized at server startup and integrated with chat modules for real-time messaging and user activity status updates.

```mermaid
sequenceDiagram
participant Server as "HTTP Server"
participant IO as "Socket.IO"
participant Chat as "Chat Module"
participant Client as "Client"
Server->>IO : initializeSocket(server)
Client->>IO : connect
IO->>Chat : handle events
Chat-->>Client : emit updates
```

**Diagram sources**
- [src/server.ts](file://src/server.ts#L1-L37)

**Section sources**
- [src/server.ts](file://src/server.ts#L1-L37)

## Dependency Analysis
External dependencies include Express, TypeORM, Socket.IO, BullMQ, ioredis, AWS SDK clients, Sentry, Winston, bcrypt, and others. The application script entry points and build pipeline are defined in package.json.

```mermaid
graph TB
P["package.json"]
E["Express"]
T["TypeORM"]
SIO["Socket.IO"]
BMQ["BullMQ"]
IR["ioredis"]
AWS["AWS SDK Clients"]
SEN["Sentry"]
WIN["Winston"]
P --> E
P --> T
P --> SIO
P --> BMQ
P --> IR
P --> AWS
P --> SEN
P --> WIN
```

**Diagram sources**
- [package.json](file://package.json#L1-L108)

**Section sources**
- [package.json](file://package.json#L1-L108)

## Performance Considerations
- Database Pooling: TypeORM DataSource sets a pool size suitable for concurrent requests.
- Redis Retries: ioredis client uses a retry strategy to handle transient failures.
- Queue Concurrency: BullMQ workers configure concurrency and lock durations to balance throughput and resource usage.
- Caching: CacheUtil supports TTL and filter-aware caching to minimize repeated work.
- Logging Overhead: Structured logging is enabled globally; ensure log levels and formats are tuned for production.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Environment Validation: The application validates required environment variables at startup and exits on missing keys.
- Uncaught Exceptions and Rejections: Process listeners log fatal conditions and exit safely.
- Global Error Handling: Standardized error responses and Sentry logging for unhandled exceptions.
- Redis Connectivity: ping on connect to confirm availability; errors logged on connection issues.
- AWS Credentials: Ensure IAM keys and regions are configured; S3 and Rekognition clients rely on these.

**Section sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L1-L156)
- [src/middlewares/global.middleware.ts](file://src/middlewares/global.middleware.ts#L1-L58)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)

## Conclusion
The Look-A-Like Match platform is architected as a modular, layered system with clear separation of concerns. Express.js provides the HTTP foundation, TypeORM manages persistence, Redis powers caching and background processing, and AWS services enable media and facial recognition capabilities. Cross-cutting concerns are handled through middleware, centralized logging, error handling, and Sentry. The design supports scalability via queue-based processing, caching, and horizontal deployment strategies.