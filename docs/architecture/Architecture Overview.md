# Architecture Overview

<cite>
**Referenced Files in This Document**
- [package.json](../../package.json)
- [app.ts](../../src/app.ts)
- [server.ts](../../src/server.ts)
- [env.config.ts](../../src/config/env.config.ts)
- [data-source.ts](../../src/config/data-source.ts)
- [redis.config.ts](../../src/config/redis.config.ts)
- [aws-s3.config.ts](../../src/config/aws-s3.config.ts)
- [aws-rekognition.config.ts](../../src/config/aws-rekognition.config.ts)
- [auth.middleware.ts](../../src/middlewares/auth.middleware.ts)
- [global.middleware.ts](../../src/middlewares/global.middleware.ts)
- [socket.ts](../../src/modules/chat/socket.ts)
- [user.controller.ts](../../src/modules/user/controller.ts)
- [user.service.ts](../../src/modules/user/service.ts)
- [user.repo.ts](../../src/modules/user/repo.ts)
- [message.consumer.ts](../../src/queues/message/message.consumer.ts)
- [notification.consumer.ts](../../src/queues/notification/notification.consumer.ts)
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

This document presents the architecture of the LAL Backend Platform, a scalable, real-time, and enterprise-grade dating platform. It describes the layered architecture with Domain-Driven Design (DDD) principles, system boundaries, and component interactions across controllers, services, repositories, and external integrations. It also documents the technology stack, infrastructure requirements, scalability considerations, deployment topology, and cross-cutting concerns such as security, monitoring, and error handling.

## Project Structure

The backend follows a modular, feature-based structure under src/modules, with clear separation of concerns:

- Application bootstrap and routing live in src/app.ts and src/server.ts
- Configuration for environment, database, Redis, AWS, and logging resides in src/config
- Feature modules encapsulate domain logic (e.g., user, chat, notification, subscription)
- Queues and schedulers manage background jobs and scheduled tasks
- Middlewares enforce authentication, authorization, and validation
- Utilities integrate AWS SDKs, caching, and messaging helpers

```mermaid
graph TB
subgraph "Application Layer"
A["Express App<br/>src/app.ts"]
S["HTTP Server<br/>src/server.ts"]
end
subgraph "Middlewares"
M1["Auth Middleware<br/>src/middlewares/auth.middleware.ts"]
M2["Global Error Handler<br/>src/middlewares/global.middleware.ts"]
end
subgraph "Feature Modules"
U["User Module<br/>controller/service/repo"]
C["Chat Module<br/>socket/events"]
NQ["Notification Queue<br/>consumer"]
MQ["Message Queue<br/>consumer"]
end
subgraph "Infrastructure"
DB["PostgreSQL via TypeORM<br/>src/config/data-source.ts"]
R["Redis (BullMQ)<br/>src/config/redis.config.ts"]
S3["AWS S3<br/>src/config/aws-s3.config.ts"]
REK["AWS Rekognition<br/>src/config/aws-rekognition.config.ts"]
end
S --> A
A --> M1
A --> M2
A --> U
A --> C
A --> NQ
A --> MQ
U --> DB
C --> R
NQ --> R
MQ --> R
U --> S3
U --> REK
```

**Diagram sources**

- [app.ts:1-76](../../src/app.ts#L1-L76)
- [server.ts:1-39](../../src/server.ts#L1-L39)
- [auth.middleware.ts:1-226](../../src/middlewares/auth.middleware.ts#L1-L226)
- [global.middleware.ts:1-58](../../src/middlewares/global.middleware.ts#L1-L58)
- [data-source.ts:1-80](../../src/config/data-source.ts#L1-L80)
- [redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)
- [aws-s3.config.ts:1-12](../../src/config/aws-s3.config.ts#L1-L12)
- [aws-rekognition.config.ts:1-11](../../src/config/aws-rekognition.config.ts#L1-L11)
- [user.controller.ts:1-373](../../src/modules/user/controller.ts#L1-L373)
- [user.service.ts:1-793](../../src/modules/user/service.ts#L1-L793)
- [user.repo.ts:1-800](../../src/modules/user/repo.ts#L1-L800)
- [socket.ts:1-111](../../src/modules/chat/socket.ts#L1-L111)
- [message.consumer.ts:1-49](../../src/queues/message/message.consumer.ts#L1-L49)
- [notification.consumer.ts:1-58](../../src/queues/notification/notification.consumer.ts#L1-L58)

**Section sources**

- [app.ts:1-76](../../src/app.ts#L1-L76)
- [server.ts:1-39](../../src/server.ts#L1-L39)

## Core Components

- Express application and routing: Centralized in src/app.ts with route registration per module and global error handling.
- HTTP server initialization: src/server.ts initializes database, Redis, Socket.IO, and starts queue consumers.
- Environment configuration: src/config/env.config.ts validates and exposes environment variables for app, database, Redis, JWT, SMTP, OAuth, AWS, and encryption.
- Data access: TypeORM DataSource (PostgreSQL) configured in src/config/data-source.ts with entity mappings and migrations.
- Real-time communication: Socket.IO server configured in src/modules/chat/socket.ts with middleware and connection lifecycle.
- Background processing: BullMQ workers consume jobs from Redis for notifications and messages.
- Authentication and authorization: JWT-based middleware validates tokens, checks suspension status, and enforces role-based access.
- Cross-cutting concerns: Sentry logging and Winston-based logging are wired for observability and structured logs.

**Section sources**

- [app.ts:1-76](../../src/app.ts#L1-L76)
- [server.ts:1-39](../../src/server.ts#L1-L39)
- [env.config.ts:1-198](../../src/config/env.config.ts#L1-L198)
- [data-source.ts:1-80](../../src/config/data-source.ts#L1-L80)
- [redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)
- [aws-s3.config.ts:1-12](../../src/config/aws-s3.config.ts#L1-L12)
- [aws-rekognition.config.ts:1-11](../../src/config/aws-rekognition.config.ts#L1-L11)
- [auth.middleware.ts:1-226](../../src/middlewares/auth.middleware.ts#L1-L226)
- [global.middleware.ts:1-58](../../src/middlewares/global.middleware.ts#L1-L58)

## Architecture Overview

The system employs a layered architecture with DDD-style modules:

- Presentation layer: Express routes and controllers orchestrate requests and responses.
- Application layer: Services encapsulate use-case logic and coordinate repositories and external systems.
- Domain layer: Repositories abstract persistence and encapsulate complex queries.
- Infrastructure layer: Database, Redis, AWS SDKs, and logging form the supporting infrastructure.

System boundaries:

- Internal boundaries: Each module (user, chat, notification, etc.) encapsulates its own controller, service, repository, DTOs, and routes.
- External boundaries: Integrations with PostgreSQL, Redis, AWS S3, AWS Rekognition, Firebase, and Sentry.

```mermaid
graph TB
Client["Client Apps / Web"]
API["REST API Gateway<br/>Express App"]
Auth["Auth Middleware"]
Ctrl["Controllers"]
Svc["Services"]
Repo["Repositories"]
DB["PostgreSQL"]
WS["Socket.IO Server"]
Q["BullMQ Workers"]
RDS["Redis"]
S3["AWS S3"]
REK["AWS Rekognition"]
Client --> API
API --> Auth
API --> Ctrl
Ctrl --> Svc
Svc --> Repo
Repo --> DB
API --> WS
API --> Q
Q --> RDS
Svc --> S3
Svc --> REK
```

**Diagram sources**

- [app.ts:1-76](../../src/app.ts#L1-L76)
- [auth.middleware.ts:1-226](../../src/middlewares/auth.middleware.ts#L1-L226)
- [user.controller.ts:1-373](../../src/modules/user/controller.ts#L1-L373)
- [user.service.ts:1-793](../../src/modules/user/service.ts#L1-L793)
- [user.repo.ts:1-800](../../src/modules/user/repo.ts#L1-L800)
- [data-source.ts:1-80](../../src/config/data-source.ts#L1-L80)
- [socket.ts:1-111](../../src/modules/chat/socket.ts#L1-L111)
- [message.consumer.ts:1-49](../../src/queues/message/message.consumer.ts#L1-L49)
- [notification.consumer.ts:1-58](../../src/queues/notification/notification.consumer.ts#L1-L58)
- [redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)
- [aws-s3.config.ts:1-12](../../src/config/aws-s3.config.ts#L1-L12)
- [aws-rekognition.config.ts:1-11](../../src/config/aws-rekognition.config.ts#L1-L11)

## Detailed Component Analysis

### Layered Architecture and DDD Modules

- Controllers: Thin orchestration layers that parse requests, delegate to services, and format responses.
- Services: Business logic orchestrators that coordinate repositories, external systems, and produce outcomes.
- Repositories: Persistence abstractions implementing complex queries and transactions.
- Entities and DTOs: Defined within each module to keep domain concepts cohesive.

```mermaid
classDiagram
class UserController {
+getUserDetails(req,res)
+getUsersWithSimilarFaces(req,res)
+uploadProfilePictures(req,res)
+verifyUser(req,res)
}
class UserService {
+getUserDetailsById(userId,lang,currentUser?)
+getUsersWithSimilarFaces(userId,lang,filters)
+uploadProfilePictures(userId,files,lang)
+verifyUser(userId,file,lang)
+executeTransaction(cb)
}
class UserRepository {
+findActiveUserById(id,lang)
+findUserAndVerifiedPictureById(id)
+findActiveUsersById(ids,userId,lang,filters)
+findByEmail(email)
}
UserController --> UserService : "delegates"
UserService --> UserRepository : "uses"
UserRepository --> DataSource : "TypeORM Repository"
```

**Diagram sources**

- [user.controller.ts:1-373](../../src/modules/user/controller.ts#L1-L373)
- [user.service.ts:1-793](../../src/modules/user/service.ts#L1-L793)
- [user.repo.ts:1-800](../../src/modules/user/repo.ts#L1-L800)
- [data-source.ts:1-80](../../src/config/data-source.ts#L1-L80)

**Section sources**

- [user.controller.ts:1-373](../../src/modules/user/controller.ts#L1-L373)
- [user.service.ts:1-793](../../src/modules/user/service.ts#L1-L793)
- [user.repo.ts:1-800](../../src/modules/user/repo.ts#L1-L800)

### Real-Time Communication System

Socket.IO provides real-time bidirectional communication for chat and user activity status. The SocketManager initializes the server, applies middleware, and registers handlers for connection, disconnect, and errors.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Server as "HTTP Server<br/>src/server.ts"
participant IO as "SocketManager<br/>src/modules/chat/socket.ts"
participant AuthMW as "Auth Middleware"
participant Events as "Event Handlers"
Client->>Server : "HTTP request to initialize Socket.IO"
Server->>IO : "initializeSocket(server)"
IO->>IO : "apply middleware (Auth, Payload Size)"
IO->>AuthMW : "authenticate socket"
AuthMW-->>IO : "attach user context"
IO->>Events : "registerHandlers(socket)"
IO->>IO : "setup disconnect/error handlers"
Client-->>Events : "emit events (messages, activity)"
Events-->>Client : "broadcast updates"
```

**Diagram sources**

- [server.ts:1-39](../../src/server.ts#L1-L39)
- [socket.ts:1-111](../../src/modules/chat/socket.ts#L1-L111)
- [auth.middleware.ts:1-226](../../src/middlewares/auth.middleware.ts#L1-L226)

**Section sources**

- [socket.ts:1-111](../../src/modules/chat/socket.ts#L1-L111)
- [auth.middleware.ts:1-226](../../src/middlewares/auth.middleware.ts#L1-L226)

### Background Job Processing (Queues)

BullMQ workers consume jobs from Redis for notifications and messages. The workers are configured with concurrency and lock settings to ensure reliable processing.

```mermaid
sequenceDiagram
participant Producer as "Producers"
participant Redis as "Redis"
participant Worker as "BullMQ Worker<br/>NotificationConsumer"
participant Handler as "Handler Factory"
participant External as "External Services"
Producer->>Redis : "Enqueue job (notifications)"
Worker->>Redis : "Dequeue job"
Worker->>Handler : "execute(job.data)"
Handler->>External : "Send push/email/SMS"
Handler-->>Worker : "acknowledge"
Worker-->>Redis : "mark completed"
```

**Diagram sources**

- [notification.consumer.ts:1-58](../../src/queues/notification/notification.consumer.ts#L1-L58)
- [redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)

**Section sources**

- [notification.consumer.ts:1-58](../../src/queues/notification/notification.consumer.ts#L1-L58)
- [message.consumer.ts:1-49](../../src/queues/message/message.consumer.ts#L1-L49)
- [redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)

### Authentication and Authorization Flow

Requests pass through authentication and authorization middlewares that validate JWT, check suspension status, and enforce role-based access.

```mermaid
flowchart TD
Start(["Incoming Request"]) --> CheckPublic["Is Public Route?"]
CheckPublic --> |Yes| Next1["Proceed to Route"]
CheckPublic --> |No| GetToken["Extract Bearer Token"]
GetToken --> HasSecret{"JWT Secret Configured?"}
HasSecret --> |No| Err500["Return 500"]
HasSecret --> |Yes| Verify["Verify JWT"]
Verify --> Valid{"Valid & Not Expired?"}
Valid --> |No| Err401["Return 401 Unauthorized"]
Valid --> |Yes| Attach["Attach User Context"]
Attach --> SuspCheck["Check Suspension Status"]
SuspCheck --> Susp{"Suspended & Not Exempt?"}
Susp --> |Yes| Err403["Return 403"]
Susp --> |No| RoleCheck["Authorize Role"]
RoleCheck --> RoleOK{"Authorized?"}
RoleOK --> |No| Err403b["Return 403"]
RoleOK --> |Yes| Next2["Proceed to Controller"]
```

**Diagram sources**

- [auth.middleware.ts:1-226](../../src/middlewares/auth.middleware.ts#L1-L226)

**Section sources**

- [auth.middleware.ts:1-226](../../src/middlewares/auth.middleware.ts#L1-L226)

### External Integrations

- AWS S3: Upload/download media and verification images.
- AWS Rekognition: Face detection and similarity matching for identity verification and discovery.
- Firebase: Used for push notifications and possibly authentication/sign-in.
- Sentry: Error reporting and profiling.
- Winston: Structured logging with daily rotation.

**Section sources**

- [aws-s3.config.ts:1-12](../../src/config/aws-s3.config.ts#L1-L12)
- [aws-rekognition.config.ts:1-11](../../src/config/aws-rekognition.config.ts#L1-L11)
- [env.config.ts:1-198](../../src/config/env.config.ts#L1-L198)
- [global.middleware.ts:1-58](../../src/middlewares/global.middleware.ts#L1-L58)

## Dependency Analysis

The system exhibits low coupling and high cohesion within modules, with explicit dependencies to infrastructure services.

```mermaid
graph LR
App["src/app.ts"] --> Routes["Module Routes"]
Routes --> Ctrl["Controllers"]
Ctrl --> Svc["Services"]
Svc --> Repo["Repositories"]
Repo --> DS["TypeORM DataSource"]
Svc --> AWS["AWS SDK Clients"]
Svc --> Redis["Redis (BullMQ)"]
App --> MWAuth["Auth Middleware"]
App --> MWGlobal["Global Error Handler"]
Server["src/server.ts"] --> DS
Server --> Redis
Server --> IO["Socket.IO"]
Server --> Consumers["Queue Consumers"]
```

**Diagram sources**

- [app.ts:1-76](../../src/app.ts#L1-L76)
- [server.ts:1-39](../../src/server.ts#L1-L39)
- [data-source.ts:1-80](../../src/config/data-source.ts#L1-L80)
- [redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)
- [aws-s3.config.ts:1-12](../../src/config/aws-s3.config.ts#L1-L12)
- [aws-rekognition.config.ts:1-11](../../src/config/aws-rekognition.config.ts#L1-L11)
- [auth.middleware.ts:1-226](../../src/middlewares/auth.middleware.ts#L1-L226)
- [global.middleware.ts:1-58](../../src/middlewares/global.middleware.ts#L1-L58)

**Section sources**

- [app.ts:1-76](../../src/app.ts#L1-L76)
- [server.ts:1-39](../../src/server.ts#L1-L39)
- [data-source.ts:1-80](../../src/config/data-source.ts#L1-L80)
- [redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)
- [aws-s3.config.ts:1-12](../../src/config/aws-s3.config.ts#L1-L12)
- [aws-rekognition.config.ts:1-11](../../src/config/aws-rekognition.config.ts#L1-L11)
- [auth.middleware.ts:1-226](../../src/middlewares/auth.middleware.ts#L1-L226)
- [global.middleware.ts:1-58](../../src/middlewares/global.middleware.ts#L1-L58)

## Performance Considerations

- Database pooling and migrations: TypeORM DataSource configures pool size and migrations for production vs development.
- Redis-backed queues: BullMQ workers are tuned with concurrency and lock durations to balance throughput and reliability.
- Socket.IO transport: Locked to WebSocket with tuned timeouts and buffer sizes to reduce transport churn.
- Query optimization: Repositories use raw SQL with window functions and aggregations to minimize round-trips and compute in DB.
- Caching: Redis is used for OTP, blocking, removal, and user activity status; AWS CloudFront serves media assets.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Environment validation: Missing required environment variables cause immediate process exit during startup.
- Uncaught exceptions and unhandled rejections: Process exits with error code to prevent inconsistent state.
- Global error handler: Standardized error responses with Sentry logging for diagnostics.
- Queue failures: Workers log completion and failure events; inspect Redis for stalled jobs and adjust concurrency.

**Section sources**

- [env.config.ts:1-198](../../src/config/env.config.ts#L1-L198)
- [global.middleware.ts:1-58](../../src/middlewares/global.middleware.ts#L1-L58)
- [notification.consumer.ts:1-58](../../src/queues/notification/notification.consumer.ts#L1-L58)
- [message.consumer.ts:1-49](../../src/queues/message/message.consumer.ts#L1-L49)

## Conclusion

The LAL Backend Platform is designed around a clean layered architecture with DDD modules, robust middleware for security, and resilient background processing via Redis and BullMQ. Its integration with AWS services enables scalable media and facial recognition capabilities, while Socket.IO delivers real-time engagement. The configuration and environment validation ensure secure and predictable deployments across environments.

## Appendices

### Technology Stack and Compatibility

- Runtime and framework: Node.js, Express 5.x, TypeScript
- Database: PostgreSQL via TypeORM 0.3.x
- Caching and queues: Redis (ioredis), BullMQ
- Real-time: Socket.IO
- Cloud: AWS S3, Rekognition, Translate, CloudFront
- Observability: Winston, Sentry
- DevOps: Docker, PM2 ecosystem, Nodemon, ESLint/Prettier

**Section sources**

- [package.json:1-108](../../package.json#L1-L108)

### Infrastructure Requirements and Deployment Topology

- Database: Managed PostgreSQL with migrations support
- Cache/Queue: Managed Redis or self-hosted Redis with persistence
- CDN: AWS CloudFront for media delivery
- IAM: AWS credentials for S3 and Rekognition
- Containerization: Dockerfile and docker-compose for local and CI environments
- Process manager: PM2 ecosystem configuration for production deployments

**Section sources**

- [env.config.ts:1-198](../../src/config/env.config.ts#L1-L198)
- [data-source.ts:1-80](../../src/config/data-source.ts#L1-L80)
- [redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)
- [aws-s3.config.ts:1-12](../../src/config/aws-s3.config.ts#L1-L12)
- [aws-rekognition.config.ts:1-11](../../src/config/aws-rekognition.config.ts#L1-L11)
