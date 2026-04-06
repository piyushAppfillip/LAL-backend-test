# Getting Started

<cite>
**Referenced Files in This Document**
- [package.json](../../package.json)
- [src/server.ts](../../src/server.ts)
- [src/app.ts](../../src/app.ts)
- [src/config/env.config.ts](../../src/config/env.config.ts)
- [src/config/data-source.ts](../../src/config/data-source.ts)
- [src/config/redis.config.ts](../../src/config/redis.config.ts)
- [src/config/aws-s3.config.ts](../../src/config/aws-s3.config.ts)
- [src/config/aws-rekognition.config.ts](../../src/config/aws-rekognition.config.ts)
- [src/config/firebase.config.ts](../../src/config/firebase.config.ts)
- [docker-compose.yml](../../docker-compose.yml)
- [Dockerfile](../../Dockerfile)
- [nodemon.json](../../nodemon.json)
- [ecosystem.config.json](../../ecosystem.config.json)
- [docs/architecture/Getting Started.md](../../docs/architecture/Getting Started.md)
- [src/modules/auth/controller.ts](../../src/modules/auth/controller.ts)
- [src/modules/user/controller.ts](../../src/modules/user/controller.ts)
- [openapi.yaml](../../openapi.yaml)
- [migrations/1768558636088-InsertDefaultRoles.ts](../../migrations/1768558636088-InsertDefaultRoles.ts)
</cite>

## Table of Contents

1. [Introduction](#introduction)
2. [Prerequisites](#prerequisites)
3. [Installation](#installation)
4. [Environment Configuration](#environment-configuration)
5. [Project Structure Overview](#project-structure-overview)
6. [Development Workflow](#development-workflow)
7. [Database Setup](#database-setup)
8. [First-Time Running](#first-time-running)
9. [Common Tasks and Examples](#common-tasks-and-examples)
10. [Architecture Overview](#architecture-overview)
11. [Dependency Analysis](#dependency-analysis)
12. [Performance Considerations](#performance-considerations)
13. [Troubleshooting Guide](#troubleshooting-guide)
14. [Conclusion](#conclusion)

## Introduction

This guide helps you set up and run the Look-A-Like Match dating platform API locally. It covers prerequisites, environment setup, dependency installation, database configuration, and first-time execution. You will also learn the project structure, key configuration files, and how to perform common tasks like starting the development server, running migrations, and accessing API endpoints.

## Prerequisites

Ensure you have the following installed:

- Node.js v18.x or higher (LTS recommended)
- npm v9.x or higher
- PostgreSQL v14.x or higher
- Redis v7.x or higher
- Git (latest version)

Verify installations:

- node --version
- npm --version
- psql --version
- redis-cli --version

**Section sources**

- [docs/architecture/Getting Started.md:38-51](../../docs/architecture/Getting Started.md#L38-L51)

## Installation

Follow these steps to install and prepare the project:

1. Clone the repository
   - git clone https://github.com/LaunchBoxGlobal/LAL-backend.git
   - cd LAL-backend
2. Install dependencies
   - npm install
3. Optional: Set up Git hooks
   - npm run prepare

What you get:

- Runtime dependencies (express, typeorm, socket.io, etc.)
- Development dependencies (typescript, nodemon, eslint, etc.)

**Section sources**

- [docs/architecture/Getting Started.md:55-74](../../docs/architecture/Getting Started.md#L55-L74)
- [package.json:12-25](../../package.json#L12-L25)

## Environment Configuration

1. Create the environment file
   - cp .env.example .env
2. Configure environment variables in .env
   - Required keys include application settings, database, Redis, JWT, AWS, Firebase, SMTP, rate limiting, CORS, file upload limits, geolocation, Socket.IO, monitoring/logging, cron jobs, and feature flags.

Important notes:

- Never commit .env to version control.
- Use .env.example as a template.
- Rotate secrets regularly in production.
- Use different credentials per environment.

Required environment variables validated at startup:

- Application: PORT, NODE_ENV
- Database: DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE
- JWT: JWT_SECRET, JWT_EXPIRES_IN
- Redis: REDIS_URL, REDIS_HOST, REDIS_PORT, REDIS_PASSWORD
- SMTP: SMTP_EMAIL_USER, SMTP_EMAIL_PASSWORD
- OAuth: GOOGLE_OAUTH_API_URL, APPLE_PRIVATE_KEY, APPLE_TEAM_ID, APPLE_CLIENT_ID, APPLE_KEY_ID, APPLE_REDIRECT_URI
- Encryption: ENCRYPTION_KEY
- AWS: AWS_S3_BUCKET_REGION, AWS_S3_BUCKET_NAME, AWS_REKOGNITION_REGION, AWS_REKOGNITION_COLLECTION_ID, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_CLOUDFRONT_URL

**Section sources**

- [docs/architecture/Getting Started.md:76-91](../../docs/architecture/Getting Started.md#L76-L91)
- [src/config/env.config.ts:10-67](../../src/config/env.config.ts#L10-L67)

## Project Structure Overview

The project follows a modular architecture with feature-based organization under src/modules. Key areas:

- src/modules: Feature modules (e.g., auth, user, chat, notification)
- src/config: Application configuration (env, database, Redis, AWS, Firebase, logging)
- src/utils: Shared utilities
- src/middlewares: Express middleware
- src/exceptions: Custom error classes
- src/queues: Background job consumers
- build: Compiled production code
- logs: Application logs
- migrations: TypeORM migration files

Module pattern:

- route.ts defines Express routes
- controller.ts handles HTTP requests and validation
- service.ts orchestrates business logic
- repo.ts performs database operations via TypeORM

**Section sources**

- [docs/architecture/Getting Started.md:93-114](../../docs/architecture/Getting Started.md#L93-L114)
- [package.json:26-28](../../package.json#L26-L28)

## Development Workflow

Start the development server:

- npm run dev

What happens:

- TypeScript files are compiled on-the-fly using ts-node
- Module aliases (@/) resolve to src/
- Hot reload on file changes
- Verbose logging enabled

Build for production:

- npm run build

Start production server:

- npm start

Module aliases:

- Development: @/ resolves to src/
- Production: @/ resolves to build/

Code quality:

- Lint: npm run lint
- Lint and fix: npm run lint:fix
- Format: npm run format

Pre-commit hooks:

- Husky runs linting and formatting before commits

**Section sources**

- [docs/architecture/Getting Started.md:115-146](../../docs/architecture/Getting Started.md#L115-L146)
- [nodemon.json:1-9](../../nodemon.json#L1-L9)
- [ecosystem.config.json:1-18](../../ecosystem.config.json#L1-L18)
- [package.json:12-25](../../package.json#L12-L25)

## Database Setup

The application uses PostgreSQL via TypeORM. Configure the database connection in environment variables and initialize the data source.

Connection details:

- Host, port, username, password, and database name are loaded from environment variables
- Entities are registered in the data source
- Migrations path is configured for TypeScript or JavaScript depending on environment

Run migrations:

- Create a migration: npm run migrate:create -- <MigrationName>
- Generate a migration from schema changes: npm run migrate:generate -- -d src/config/data-source.ts
- Run migrations: npm run migrate:run -- -d src/config/data-source.ts
- Revert last migration: npm run migrate:revert -- -d src/config/data-source.ts

Example migration included:

- InsertDefaultRoles migration creates ADMIN and USER roles

**Section sources**

- [src/config/data-source.ts:27-79](../../src/config/data-source.ts#L27-L79)
- [migrations/1768558636088-InsertDefaultRoles.ts:1-20](../../migrations/1768558636088-InsertDefaultRoles.ts#L1-L20)
- [package.json:19-24](../../package.json#L19-L24)

## First-Time Running

1. Ensure PostgreSQL and Redis are running
2. Confirm environment variables are set in .env
3. Start the development server
   - npm run dev
4. Verify health endpoint
   - GET /health

Expected startup sequence:

- Database connected
- Redis connected
- Server running on configured port

**Section sources**

- [src/server.ts:24-38](../../src/server.ts#L24-L38)
- [src/app.ts:41-44](../../src/app.ts#L41-L44)

## Common Tasks and Examples

- Start development server: npm run dev
- Build for production: npm run build
- Start production server: npm start
- Run migrations: npm run migrate:run -- -d src/config/data-source.ts
- Generate migration: npm run migrate:generate -- -d src/config/data-source.ts
- Create migration: npm run migrate:create -- <MigrationName>
- Lint code: npm run lint
- Fix lint issues: npm run lint:fix
- Format code: npm run format

API endpoints overview (from OpenAPI):

- Authentication: /auth/signup, /auth/complete-signup, /auth/login, /auth/forgot-password, /auth/reset-password
- OTP: /otp/verify, /otp/resend
- Users: /user, /user-profile, /user-prompt
- Chat: /message, /conversation
- Preferences: /dating-preference, /lifestyle-preference
- Blocking: /block-user, unblock endpoint
- Notifications: /notification
- Subscriptions: /subscription
- Admin: /admin

Bearer token required for protected routes (as defined in OpenAPI security scheme).

Practical examples:

- User registration and authentication
  - POST /auth/signup with user details
  - POST /auth/complete-signup with OTP and profile data
  - POST /auth/login with credentials
- Basic API interactions
  - GET /health for server status
  - GET /user/me to fetch current user details
  - POST /user/upload-profile-pictures for media uploads

**Section sources**

- [openapi.yaml:1-200](../../openapi.yaml#L1-L200)
- [package.json:19-24](../../package.json#L19-L24)
- [src/modules/auth/controller.ts:6-103](../../src/modules/auth/controller.ts#L6-L103)
- [src/modules/user/controller.ts:9-200](../../src/modules/user/controller.ts#L9-L200)

## Architecture Overview

High-level runtime architecture:

- Express application initialized in server.ts
- Environment variables validated in env.config.ts
- Data source configured via TypeORM in data-source.ts
- Routes mounted in app.ts
- Socket.IO initialized for real-time chat
- Consumers started for message, notification, and announcement queues

```mermaid
graph TB
Server["Server<br/>src/server.ts"] --> App["Express App<br/>src/app.ts"]
Server --> DataSource["TypeORM Data Source<br/>src/config/data-source.ts"]
Server --> Redis["Redis Config<br/>src/config/redis.config.ts"]
Server --> SocketIO["Socket.IO Init<br/>src/modules/chat/socket.ts"]
Server --> Consumers["Queue Consumers<br/>src/queues/*"]
App --> Routes["Mounted Routes<br/>src/app.ts"]
App --> Middlewares["Logging & Auth Middlewares<br/>src/middlewares/*"]
App --> Controllers["Controllers<br/>src/modules/*/controller.ts"]
Controllers --> Services["Services<br/>src/modules/*/service.ts"]
Services --> Repositories["Repositories<br/>src/modules/*/repo.ts"]
Repositories --> DataSource
Env["Environment Config<br/>src/config/env.config.ts"] --> Server
Env --> App
Env --> DataSource
```

**Diagram sources**

- [src/server.ts:1-37](../../src/server.ts#L1-L37)
- [src/app.ts:1-76](../../src/app.ts#L1-L76)
- [src/config/env.config.ts:83-197](../../src/config/env.config.ts#L83-L197)
- [src/config/data-source.ts:27-79](../../src/config/data-source.ts#L27-L79)

## Dependency Analysis

Key runtime dependencies include:

- Express for HTTP routing
- TypeORM for PostgreSQL ORM
- Socket.IO for real-time chat
- BullMQ for background jobs
- AWS SDK for S3, Rekognition, Translate
- Firebase Admin for push notifications
- Winston for logging
- Sentry for error tracking

Development dependencies include TypeScript, ESLint, Prettier, and nodemon.

Module alias resolution:

- Development: @/ resolves to src/
- Production: @/ resolves to build/

**Section sources**

- [package.json:29-85](../../package.json#L29-L85)
- [package.json:26-28](../../package.json#L26-L28)
- [src/server.ts:1-1](../../src/server.ts#L1-L1)

## Performance Considerations

- Use production builds for optimized performance
- Monitor database connection pooling and query logging
- Tune Redis TTL and connection settings
- Enable appropriate logging levels for diagnostics
- Use rate limiting and CORS appropriately for your deployment

## Troubleshooting Guide

Common issues and solutions:

- Port already in use
  - Find process using port and kill it, or change PORT in .env
- Database connection failed
  - Ensure PostgreSQL is running and credentials are correct
- Redis connection failed
  - Start Redis server or service and test with redis-cli ping
- Module alias not resolving
  - Ensure tsconfig-paths is registered during development
  - Ensure module-alias is imported first in production server
- TypeScript compilation errors
  - Clear build artifacts and reinstall dependencies, then rebuild

Additional debugging tips:

- Check logs: tail -f logs/app.log
- Enable debug mode by setting LOG_LEVEL=debug in .env
- Review TypeORM queries by setting DB_LOGGING=true in .env
- Verify all required environment variables are present
- Confirm PostgreSQL and Redis are running

**Section sources**

- [docs/architecture/Getting Started.md:276-296](../../docs/architecture/Getting Started.md#L276-L296)

## Conclusion

You now have the essentials to set up, configure, and run the Look-A-Like Match API locally. Use the development server for rapid iteration, manage database migrations with TypeORM, and leverage the modular structure to explore features. Refer to the troubleshooting section if you encounter issues, and consult the OpenAPI specification for endpoint details.
