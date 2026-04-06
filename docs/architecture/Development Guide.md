# Development Guide

<cite>
**Referenced Files in This Document**
- [package.json](../../package.json)
- [tsconfig.json](../../tsconfig.json)
- [.eslintrc.json](../../.eslintrc.json)
- [.prettierrc](../../.prettierrc)
- [Dockerfile](../../Dockerfile)
- [docker-compose.yml](../../docker-compose.yml)
- [ecosystem.config.json](../../ecosystem.config.json)
- [src/config/env.config.ts](../../src/config/env.config.ts)
- [src/config/data-source.ts](../../src/config/data-source.ts)
- [src/config/redis.config.ts](../../src/config/redis.config.ts)
- [src/config/aws-s3.config.ts](../../src/config/aws-s3.config.ts)
- [src/config/email.config.ts](../../src/config/email.config.ts)
- [src/config/firebase.config.ts](../../src/config/firebase.config.ts)
- [src/sentry.ts](../../src/sentry.ts)
- [src/server.ts](../../src/server.ts)
- [src/app.ts](../../src/app.ts)
- [src/middlewares/global.middleware.ts](../../src/middlewares/global.middleware.ts)
- [src/modules/user/controller.ts](../../src/modules/user/controller.ts)
- [src/modules/user/service.ts](../../src/modules/user/service.ts)
- [src/modules/user/repo.ts](../../src/modules/user/repo.ts)
- [src/modules/chat/socket.ts](../../src/modules/chat/socket.ts)
- [src/queues/message/message.consumer.ts](../../src/queues/message/message.consumer.ts)
- [src/queues/notification/notification.consumer.ts](../../src/queues/notification/notification.consumer.ts)
- [src/queues/announcement/announcement.consumer.ts](../../src/queues/announcement/announcement.consumer.ts)
- [src/schedulers/subscription.scheduler.ts](../../src/schedulers/subscription.scheduler.ts)
- [migrations/1768558636088-InsertDefaultRoles.ts](../../migrations/1768558636088-InsertDefaultRoles.ts)
- [migrations/1768908760771-AddIndexesToUserRelations.ts](../../migrations/1768908760771-AddIndexesToUserRelations.ts)
- [migrations/1768977983637-InsertInitialPrompts.ts](../../migrations/1768977983637-InsertInitialPrompts.ts)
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

This Development Guide provides a comprehensive overview of the LAL platform’s development environment, architecture, code organization, testing strategy, code quality standards, contribution workflow, and operational tooling. It is designed for contributors who want to set up a local development environment, understand the system design, and extend the platform while maintaining high-quality, maintainable code.

## Project Structure

The LAL backend follows a modular, layered architecture:

- Layered structure: configuration, middlewares, modules, queues, schedulers, utilities, and core application bootstrap.
- Feature-based modules under src/modules organized by domain (e.g., user, chat, notification, subscription).
- Shared infrastructure under src/config, src/cache, src/utils, and src/exceptions.
- Build and runtime orchestration via scripts, Docker, and PM2 ecosystem configuration.

```mermaid
graph TB
subgraph "Runtime"
Srv["Server Bootstrap<br/>src/server.ts"]
App["Express App<br/>src/app.ts"]
MW["Global Middleware<br/>src/middlewares/global.middleware.ts"]
end
subgraph "Domain Modules"
ModUser["User Module<br/>src/modules/user/*"]
ModChat["Chat Module<br/>src/modules/chat/*"]
ModNotif["Notification Module<br/>src/modules/notification/*"]
ModSub["Subscription Module<br/>src/modules/subscription/*"]
end
subgraph "Infra"
DS["TypeORM DataSource<br/>src/config/data-source.ts"]
Redis["Redis/ioredis<br/>src/config/redis.config.ts"]
S3["AWS S3 Client<br/>src/config/aws-s3.config.ts"]
Email["Nodemailer Transport<br/>src/config/email.config.ts"]
Firebase["Firebase Admin<br/>src/config/firebase.config.ts"]
Env["Environment Config<br/>src/config/env.config.ts"]
end
subgraph "Background"
QMsg["Message Consumer<br/>src/queues/message/message.consumer.ts"]
QNotif["Notification Consumer<br/>src/queues/notification/notification.consumer.ts"]
QAnn["Announcement Consumer<br/>src/queues/announcement/announcement.consumer.ts"]
SchSub["Subscription Scheduler<br/>src/schedulers/subscription.scheduler.ts"]
end
Srv --> App
App --> MW
App --> ModUser
App --> ModChat
App --> ModNotif
App --> ModSub
ModUser --> DS
ModChat --> DS
ModNotif --> DS
ModSub --> DS
ModUser --> Redis
ModChat --> Redis
ModNotif --> Redis
ModSub --> Redis
ModUser --> S3
ModUser --> Email
ModUser --> Firebase
Srv --> DS
Srv --> Redis
Srv --> QMsg
Srv --> QNotif
Srv --> QAnn
Srv --> SchSub
Srv --> Env
```

**Diagram sources**

- [src/server.ts:1-39](../../src/server.ts#L1-L39)
- [src/app.ts](../../src/app.ts)
- [src/middlewares/global.middleware.ts](../../src/middlewares/global.middleware.ts)
- [src/config/data-source.ts:1-80](../../src/config/data-source.ts#L1-L80)
- [src/config/redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)
- [src/config/aws-s3.config.ts:1-12](../../src/config/aws-s3.config.ts#L1-L12)
- [src/config/email.config.ts:1-22](../../src/config/email.config.ts#L1-L22)
- [src/config/firebase.config.ts:1-9](../../src/config/firebase.config.ts#L1-L9)
- [src/queues/message/message.consumer.ts](../../src/queues/message/message.consumer.ts)
- [src/queues/notification/notification.consumer.ts](../../src/queues/notification/notification.consumer.ts)
- [src/queues/announcement/announcement.consumer.ts](../../src/queues/announcement/announcement.consumer.ts)
- [src/schedulers/subscription.scheduler.ts](../../src/schedulers/subscription.scheduler.ts)

**Section sources**

- [src/server.ts:1-39](../../src/server.ts#L1-L39)
- [src/app.ts](../../src/app.ts)
- [src/config/data-source.ts:1-80](../../src/config/data-source.ts#L1-L80)
- [src/config/redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)
- [src/config/aws-s3.config.ts:1-12](../../src/config/aws-s3.config.ts#L1-L12)
- [src/config/email.config.ts:1-22](../../src/config/email.config.ts#L1-L22)
- [src/config/firebase.config.ts:1-9](../../src/config/firebase.config.ts#L1-L9)

## Core Components

- Application bootstrap initializes environment, connects to Postgres via TypeORM, starts Redis, boots Socket.IO, and registers queue consumers and schedulers.
- Environment configuration enforces strict validation of required environment variables and exposes typed configuration for all subsystems.
- Infrastructure clients encapsulate external integrations (Postgres, Redis, AWS S3, Nodemailer, Firebase).
- Domain modules follow a consistent pattern: controller → service → repository → model, with DTOs and routes per module.

Key responsibilities:

- src/server.ts: orchestrates startup, initialization, and lifecycle hooks.
- src/config/env.config.ts: validates and exposes environment variables.
- src/config/data-source.ts: configures TypeORM with entities and migrations.
- src/config/redis.config.ts: creates Redis connections for BullMQ and general client usage.
- src/config/aws-s3.config.ts, src/config/email.config.ts, src/config/firebase.config.ts: configure third-party SDKs.
- src/sentry.ts: attaches request context and logs errors to Sentry.

**Section sources**

- [src/server.ts:1-39](../../src/server.ts#L1-L39)
- [src/config/env.config.ts:1-198](../../src/config/env.config.ts#L1-L198)
- [src/config/data-source.ts:1-80](../../src/config/data-source.ts#L1-L80)
- [src/config/redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)
- [src/config/aws-s3.config.ts:1-12](../../src/config/aws-s3.config.ts#L1-L12)
- [src/config/email.config.ts:1-22](../../src/config/email.config.ts#L1-L22)
- [src/config/firebase.config.ts:1-9](../../src/config/firebase.config.ts#L1-L9)
- [src/sentry.ts:1-68](../../src/sentry.ts#L1-L68)

## Architecture Overview

The platform is a Node.js/Express application with:

- Real-time communication via Socket.IO.
- Asynchronous job processing via BullMQ queues.
- Persistent storage via PostgreSQL with TypeORM.
- Caching and background jobs via Redis.
- Media storage via AWS S3.
- Email delivery via Nodemailer/Gmail.
- Device push tokens via Firebase Admin.
- Monitoring via Sentry.

```mermaid
graph TB
Client["Client Apps<br/>Web/Mobile"] --> API["HTTP API<br/>Express"]
API --> AuthMW["Auth Middleware<br/>src/middlewares/auth.middleware.ts"]
API --> CtrlUser["User Controller<br/>src/modules/user/controller.ts"]
API --> CtrlChat["Chat Controller<br/>src/modules/chat/conversation/controller.ts"]
API --> CtrlNotif["Notification Controller<br/>src/modules/notification/controller.ts"]
API --> CtrlSub["Subscription Controller<br/>src/modules/subscription/controller.ts"]
CtrlUser --> SvcUser["User Service<br/>src/modules/user/service.ts"]
CtrlChat --> SvcChat["Chat Service<br/>src/modules/chat/conversation/service.ts"]
CtrlNotif --> SvcNotif["Notification Service<br/>src/modules/notification/service.ts"]
CtrlSub --> SvcSub["Subscription Service<br/>src/modules/subscription/service.ts"]
SvcUser --> RepoUser["User Repo<br/>src/modules/user/repo.ts"]
SvcChat --> RepoChat["Chat Repo<br/>src/modules/chat/conversation/repo.ts"]
SvcNotif --> RepoNotif["Notification Repo<br/>src/modules/notification/repo.ts"]
SvcSub --> RepoSub["Subscription Repo<br/>src/modules/subscription/repo.ts"]
RepoUser --> DS["Postgres via TypeORM"]
RepoChat --> DS
RepoNotif --> DS
RepoSub --> DS
SvcUser --> Redis["Redis"]
SvcChat --> Redis
SvcNotif --> Redis
SvcSub --> Redis
SvcUser --> S3["AWS S3"]
SvcUser --> Email["Nodemailer"]
SvcUser --> Firebase["Firebase Admin"]
API --> Socket["Socket.IO"]
Socket --> Redis
API --> MQ["BullMQ Queues"]
MQ --> Redis
```

**Diagram sources**

- [src/modules/user/controller.ts](../../src/modules/user/controller.ts)
- [src/modules/user/service.ts](../../src/modules/user/service.ts)
- [src/modules/user/repo.ts](../../src/modules/user/repo.ts)
- [src/modules/chat/conversation/controller.ts](../../src/modules/chat/conversation/controller.ts)
- [src/modules/notification/controller.ts](../../src/modules/notification/controller.ts)
- [src/modules/subscription/controller.ts](../../src/modules/subscription/controller.ts)
- [src/config/data-source.ts:1-80](../../src/config/data-source.ts#L1-L80)
- [src/config/redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)
- [src/config/aws-s3.config.ts:1-12](../../src/config/aws-s3.config.ts#L1-L12)
- [src/config/email.config.ts:1-22](../../src/config/email.config.ts#L1-L22)
- [src/config/firebase.config.ts:1-9](../../src/config/firebase.config.ts#L1-L9)
- [src/modules/chat/socket.ts](../../src/modules/chat/socket.ts)
- [src/queues/message/message.consumer.ts](../../src/queues/message/message.consumer.ts)
- [src/queues/notification/notification.consumer.ts](../../src/queues/notification/notification.consumer.ts)

## Detailed Component Analysis

### Environment and Configuration

- Required environment variables are validated at startup; missing keys cause immediate termination.
- Typed configuration groups cover app, database, JWT, Redis, SMTP, OAuth providers, encryption, AWS, and Sentry.
- DataSource uses production-aware migrations and SSL settings.
- Redis client includes readiness checks and exponential backoff strategy.
- AWS S3 client is configured with IAM credentials and region from environment.
- Nodemailer transport is initialized with Gmail and verification callback.
- Firebase Admin is initialized with a service account key.

```mermaid
flowchart TD
Start(["Process Start"]) --> LoadEnv["Load .env<br/>dotenv"]
LoadEnv --> Validate["Validate Required Env Vars"]
Validate --> Valid{"All Present?"}
Valid --> |No| Fail["Exit Process with Error"]
Valid --> |Yes| InitDS["Initialize TypeORM DataSource"]
InitDS --> InitRedis["Connect Redis Client"]
InitRedis --> BootAPI["Start HTTP Server"]
BootAPI --> InitSockets["Initialize Socket.IO"]
InitSockets --> StartQueues["Start Queue Consumers"]
StartQueues --> Done(["Ready"])
```

**Diagram sources**

- [src/config/env.config.ts:1-198](../../src/config/env.config.ts#L1-L198)
- [src/config/data-source.ts:1-80](../../src/config/data-source.ts#L1-L80)
- [src/config/redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)
- [src/server.ts:1-39](../../src/server.ts#L1-L39)

**Section sources**

- [src/config/env.config.ts:1-198](../../src/config/env.config.ts#L1-L198)
- [src/config/data-source.ts:1-80](../../src/config/data-source.ts#L1-L80)
- [src/config/redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)
- [src/config/aws-s3.config.ts:1-12](../../src/config/aws-s3.config.ts#L1-L12)
- [src/config/email.config.ts:1-22](../../src/config/email.config.ts#L1-L22)
- [src/config/firebase.config.ts:1-9](../../src/config/firebase.config.ts#L1-L9)
- [src/server.ts:1-39](../../src/server.ts#L1-L39)

### Real-Time Communication (Socket.IO)

- Socket.IO is initialized with the HTTP server and integrated with Redis adapter for horizontal scaling.
- Event-driven modules emit and handle conversation, message, and user activity events.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Server as "HTTP Server<br/>src/server.ts"
participant Socket as "Socket.IO<br/>src/modules/chat/socket.ts"
participant Redis as "Redis Adapter"
Client->>Server : "HTTP Upgrade Request"
Server->>Socket : "initializeSocket(server)"
Socket->>Redis : "Connect with Redis URL"
Redis-->>Socket : "Connected"
Socket-->>Client : "Upgrade to WebSocket"
Client->>Socket : "Join Room / Send Events"
Socket-->>Client : "Broadcast / Acknowledge"
```

**Diagram sources**

- [src/server.ts:1-39](../../src/server.ts#L1-L39)
- [src/modules/chat/socket.ts](../../src/modules/chat/socket.ts)
- [src/config/redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)

**Section sources**

- [src/server.ts:1-39](../../src/server.ts#L1-L39)
- [src/modules/chat/socket.ts](../../src/modules/chat/socket.ts)
- [src/config/redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)

### Background Jobs and Scheduling

- Message, Notification, and Announcement consumers subscribe to their respective BullMQ queues and process jobs asynchronously.
- Subscription scheduler is present for recurring tasks (currently commented out in server bootstrap).

```mermaid
sequenceDiagram
participant Producer as "Job Producer"
participant Queue as "BullMQ Queue"
participant Worker as "Queue Consumer<br/>src/queues/*/consumer.ts"
participant Handler as "Handler Function"
Producer->>Queue : "add(jobData)"
Worker->>Queue : "getNextJob()"
Queue-->>Worker : "Job Payload"
Worker->>Handler : "process(payload)"
Handler-->>Worker : "Result / Error"
Worker->>Queue : "ack/nack"
```

**Diagram sources**

- [src/queues/message/message.consumer.ts](../../src/queues/message/message.consumer.ts)
- [src/queues/notification/notification.consumer.ts](../../src/queues/notification/notification.consumer.ts)
- [src/queues/announcement/announcement.consumer.ts](../../src/queues/announcement/announcement.consumer.ts)
- [src/schedulers/subscription.scheduler.ts](../../src/schedulers/subscription.scheduler.ts)

**Section sources**

- [src/queues/message/message.consumer.ts](../../src/queues/message/message.consumer.ts)
- [src/queues/notification/notification.consumer.ts](../../src/queues/notification/notification.consumer.ts)
- [src/queues/announcement/announcement.consumer.ts](../../src/queues/announcement/announcement.consumer.ts)
- [src/schedulers/subscription.scheduler.ts](../../src/schedulers/subscription.scheduler.ts)

### Module Pattern (User Module Example)

Each domain module follows a consistent structure:

- controller.ts: request handlers, DTO validation, and response formatting.
- service.ts: business logic, orchestrating repositories and external clients.
- repo.ts: data access via TypeORM repositories and queries.
- model.ts: entity definitions and relations.
- route.ts: route definitions and middleware bindings.
- dto.ts: request/response DTOs with validation decorators.
- enums.ts, types.ts, message.ts: shared types and constants.

```mermaid
classDiagram
class UserController {
+create(request, response)
+getById(request, response)
+updateProfile(request, response)
}
class UserService {
+create(userData)
+findUserById(id)
+updateProfile(userId, data)
}
class UserRepository {
+save(entity)
+findOneBy(options)
+createQueryBuilder()
}
class UserModel {
+id
+email
+createdAt
}
UserController --> UserService : "calls"
UserService --> UserRepository : "uses"
UserRepository --> UserModel : "manipulates"
```

**Diagram sources**

- [src/modules/user/controller.ts](../../src/modules/user/controller.ts)
- [src/modules/user/service.ts](../../src/modules/user/service.ts)
- [src/modules/user/repo.ts](../../src/modules/user/repo.ts)
- [src/modules/user/model.ts](../../src/modules/user/model.ts)

**Section sources**

- [src/modules/user/controller.ts](../../src/modules/user/controller.ts)
- [src/modules/user/service.ts](../../src/modules/user/service.ts)
- [src/modules/user/repo.ts](../../src/modules/user/repo.ts)

## Dependency Analysis

- Runtime dependencies include Express, TypeORM, Socket.IO, BullMQ, ioredis, AWS SDKs, bcrypt, jsonwebtoken, winston, cors, rate limiting, and others.
- Development dependencies include TypeScript, ESLint with TypeScript plugin, Prettier, Husky, ts-node, and nodemon.
- Scripts define dev, build, lint, format, TypeORM CLI commands, and migration helpers.
- Path aliases and baseUrl in tsconfig.json enable clean imports with @/ prefixes.

```mermaid
graph LR
Pkg["package.json Scripts"] --> Dev["Dev Server<br/>nodemon"]
Pkg --> Build["Build<br/>tsc"]
Pkg --> Lint["Lint<br/>eslint .ts"]
Pkg --> Format["Format<br/>prettier"]
Pkg --> Migs["Migrations<br/>typeorm-ts-node-commonjs"]
TS["tsconfig.json"] --> Aliases["@/* -> src/*"]
TS --> Strict["Strict Mode"]
TS --> Decorators["Decorator Metadata"]
ESL["ESLint Config"] --> Extends["Airbnb + TS Base + Prettier"]
ESL --> Rules["Rules: no-console, no-unused-vars, prefer-default-export off"]
Prettier[".prettierrc"] --> Style["Semi, Trailing Comma, Single Quote, Print Width, Tabs"]
Docker["Dockerfile"] --> Node22["node:22-alpine"]
Docker --> Install["Install deps (CI)"]
Docker --> BuildImg["Build artifacts"]
DockerCompose["docker-compose.yml"] --> App["App Service"]
DockerCompose --> Postgres["Postgres 16"]
DockerCompose --> Redis["Redis 7"]
```

**Diagram sources**

- [package.json:12-25](../../package.json#L12-L25)
- [tsconfig.json:1-28](../../tsconfig.json#L1-L28)
- [.eslintrc.json:1-30](../../.eslintrc.json#L1-L30)
- [.prettierrc:1-9](../../.prettierrc#L1-L9)
- [Dockerfile:1-23](../../Dockerfile#L1-L23)
- [docker-compose.yml:1-36](../../docker-compose.yml#L1-L36)

**Section sources**

- [package.json:12-25](../../package.json#L12-L25)
- [tsconfig.json:1-28](../../tsconfig.json#L1-L28)
- [.eslintrc.json:1-30](../../.eslintrc.json#L1-L30)
- [.prettierrc:1-9](../../.prettierrc#L1-L9)
- [Dockerfile:1-23](../../Dockerfile#L1-L23)
- [docker-compose.yml:1-36](../../docker-compose.yml#L1-L36)

## Performance Considerations

- Use Redis for caching hot data and rate limiting; configure connection retry strategy and readiness checks.
- Tune TypeORM pool size and connection timeouts for Postgres.
- Enable source maps during development for accurate stack traces; disable in production.
- Monitor long-running queue jobs and worker backpressure; consider job prioritization and DLQ handling.
- Use AWS S3 transfer acceleration and signed URLs for efficient media delivery.
- Apply request throttling and input validation to reduce load on endpoints.
- Profile CPU/memory using Node.js built-in profiler and integrate with monitoring tools.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Missing environment variables: The environment loader exits immediately if any required key is missing. Verify .env and required keys.
- Database connection failures: Confirm Postgres availability, credentials, and SSL settings; check migrations path resolution.
- Redis connectivity: Ensure Redis is reachable and password/command are correct; inspect ping and error callbacks.
- Queue workers not consuming: Verify Redis connectivity, queue names, and consumer registration order.
- Socket.IO handshake failures: Check CORS, origin policies, and Redis adapter configuration.
- Sentry context not attached: Ensure Sentry is initialized before routes and that user context is available on requests.

**Section sources**

- [src/config/env.config.ts:1-198](../../src/config/env.config.ts#L1-L198)
- [src/config/data-source.ts:1-80](../../src/config/data-source.ts#L1-L80)
- [src/config/redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)
- [src/sentry.ts:1-68](../../src/sentry.ts#L1-L68)

## Conclusion

This guide outlined the LAL platform’s development setup, architecture, and operational practices. By following the environment configuration, module conventions, and quality gates (linting, formatting, and pre-commit hooks), contributors can reliably develop, test, and deploy features while maintaining system stability and scalability.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### A. Development Environment Setup

- Node.js: Use the Node.js version specified in the Dockerfile base image for consistency.
- Package manager: npm is used across scripts and Docker images.
- IDE recommendations:
  - VS Code with TypeScript and ESLint extensions.
  - Enable “Format on Save” with Prettier and set ESLint as default formatter.
  - Configure path aliases to resolve @/\* imports.
- Local run:
  - Start Postgres and Redis using docker-compose.
  - Set required environment variables.
  - Run dev script to start the server with hot reload.
- Production build and deployment:
  - Build TypeScript artifacts.
  - Use PM2 ecosystem configuration for cluster mode.

**Section sources**

- [Dockerfile:1-23](../../Dockerfile#L1-L23)
- [docker-compose.yml:1-36](../../docker-compose.yml#L1-L36)
- [ecosystem.config.json:1-18](../../ecosystem.config.json#L1-L18)
- [package.json:12-25](../../package.json#L12-L25)

### B. Code Quality Standards

- ESLint:
  - Extends Airbnb JS/TS base, TypeScript recommended rules, and Prettier integration.
  - Enforces no-console, ignores unused args prefixed with underscore, and disables default export preference.
- Prettier:
  - Semicolons, trailing commas, single quotes, print width 100, tabs width 2, arrow parens always.
- Pre-commit:
  - Husky prepares installation except in production/CI environments.
- Formatting and linting:
  - Use npm scripts to format and lint TypeScript files.

**Section sources**

- [.eslintrc.json:1-30](../../.eslintrc.json#L1-L30)
- [.prettierrc:1-9](../../.prettierrc#L1-L9)
- [package.json:24](../../package.json#L24)

### C. Testing Strategy

- Unit tests: Place near the code under src/modules/<module>/ using a testing framework (e.g., Jest). Keep tests focused on pure functions and services.
- Integration tests: Validate controller → service → repository flows with a test database instance.
- End-to-end tests: Use a headless browser or HTTP client against a test environment with mocked external services.
- Test data: Seed initial roles and prompts via migrations to ensure consistent test state.

**Section sources**

- [migrations/1768558636088-InsertDefaultRoles.ts](../../migrations/1768558636088-InsertDefaultRoles.ts)
- [migrations/1768908760771-AddIndexesToUserRelations.ts](../../migrations/1768908760771-AddIndexesToUserRelations.ts)
- [migrations/1768977983637-InsertInitialPrompts.ts](../../migrations/1768977983637-InsertInitialPrompts.ts)

### D. Contribution Guidelines

- Branching:
  - Use feature branches prefixed with feature/, fix/, chore/.
  - Sync with upstream/main before opening PRs.
- Pull Requests:
  - Include a summary, motivation, and test coverage.
  - Ensure linting and formatting pass locally.
  - Request reviews from maintainers.
- Commit hygiene:
  - Keep commits small and focused.
  - Reference issues in commit messages.

[No sources needed since this section provides general guidance]

### E. Common Development Tasks

- Add a new domain module:
  - Create controller, service, repo, model, route, dto, enums, and message files under src/modules/<new-module>.
  - Register routes in app.ts and ensure middleware is applied.
  - Add entity to TypeORM DataSource entities array.
  - Add Redis cache keys and queue producers/consumers if needed.
- Introduce a new queue job:
  - Define producer in the appropriate service.
  - Create consumer and register it in server bootstrap.
  - Add handler logic and error handling.
- Extend environment variables:
  - Add to required list in env.config.ts validation.
  - Export typed value in ENV object.
  - Update .env.example and docker-compose env_file entries.

**Section sources**

- [src/config/env.config.ts:1-198](../../src/config/env.config.ts#L1-L198)
- [src/config/data-source.ts:1-80](../../src/config/data-source.ts#L1-L80)
- [src/server.ts:1-39](../../src/server.ts#L1-L39)

### F. Debugging and Profiling

- Debugging:
  - Use Node.js inspector with your IDE to attach breakpoints.
  - Log request context and user info via Sentry integration.
  - Inspect Redis keys and queue contents using CLI tools.
- Profiling:
  - Use Node.js built-in profiler and CPU/heap snapshots.
  - Monitor slow SQL queries via TypeORM logging and Postgres logs.
  - Track latency in Socket.IO rooms and queue processing throughput.

**Section sources**

- [src/sentry.ts:1-68](../../src/sentry.ts#L1-L68)
- [src/config/redis.config.ts:1-29](../../src/config/redis.config.ts#L1-L29)
