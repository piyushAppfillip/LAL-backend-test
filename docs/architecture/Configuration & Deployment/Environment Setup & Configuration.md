# Environment Setup & Configuration

<cite>
**Referenced Files in This Document**
- [env.config.ts](../../../src/config/env.config.ts)
- [data-source.ts](../../../src/config/data-source.ts)
- [redis.config.ts](../../../src/config/redis.config.ts)
- [email.config.ts](../../../src/config/email.config.ts)
- [aws-s3.config.ts](../../../src/config/aws-s3.config.ts)
- [aws-rekognition.config.ts](../../../src/config/aws-rekognition.config.ts)
- [sentry.config.ts](../../../src/config/sentry.config.ts)
- [firebase.config.ts](../../../src/config/firebase.config.ts)
- [server.ts](../../../src/server.ts)
- [app.ts](../../../src/app.ts)
- [docker-compose.yml](../../../docker-compose.yml)
- [Dockerfile](../../../Dockerfile)
- [package.json](../../../package.json)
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

This document explains how the LAL platform loads and validates environment configuration, how to set up environment variables for development, staging, and production, and how various subsystems (database, Redis, email, AWS, Sentry, Firebase) consume these settings. It also covers type safety, validation processes, security considerations, local development, environment isolation, and troubleshooting common configuration issues.

## Project Structure

The configuration system centers around a single validated environment object exported from the environment configuration module. Other modules import this object to configure database connections, Redis clients, email transporters, AWS SDK clients, and monitoring.

```mermaid
graph TB
subgraph "Runtime Startup"
S["server.ts<br/>Load .env, init AppDataSource, Redis, Socket.IO, Queues"]
A["app.ts<br/>Express app, routes, middleware"]
end
subgraph "Config Modules"
E["env.config.ts<br/>Validate + export ENV"]
DB["data-source.ts<br/>TypeORM DataSource"]
R["redis.config.ts<br/>Redis client + BullMQ"]
M["email.config.ts<br/>Nodemailer transporter"]
S3["aws-s3.config.ts<br/>S3Client"]
RK["aws-rekognition.config.ts<br/>RekognitionClient"]
SE["sentry.config.ts<br/>Sentry init"]
F["firebase.config.ts<br/>Firebase Admin"]
end
S --> E
S --> DB
S --> R
S --> SE
S --> A
A --> E
DB --> E
R --> E
M --> E
S3 --> E
RK --> E
SE --> E
F --> E
```

**Diagram sources**

- [server.ts:1-39](../../../src/server.ts#L1-L39)
- [app.ts:1-76](../../../src/app.ts#L1-L76)
- [env.config.ts:1-198](../../../src/config/env.config.ts#L1-L198)
- [data-source.ts:1-80](../../../src/config/data-source.ts#L1-L80)
- [redis.config.ts:1-29](../../../src/config/redis.config.ts#L1-L29)
- [email.config.ts:1-22](../../../src/config/email.config.ts#L1-L22)
- [aws-s3.config.ts:1-12](../../../src/config/aws-s3.config.ts#L1-L12)
- [aws-rekognition.config.ts:1-11](../../../src/config/aws-rekognition.config.ts#L1-L11)
- [sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [firebase.config.ts:1-9](../../../src/config/firebase.config.ts#L1-L9)

**Section sources**

- [server.ts:1-39](../../../src/server.ts#L1-L39)
- [env.config.ts:1-198](../../../src/config/env.config.ts#L1-L198)

## Core Components

- Environment validation and export: The environment loader validates required variables early and exports a strongly typed object for the rest of the app to consume.
- Database configuration: TypeORM DataSource reads connection parameters from the environment object.
- Redis configuration: Redis client and BullMQ connection are configured via environment variables.
- Email configuration: Nodemailer transporter is configured using SMTP credentials from the environment.
- AWS configuration: S3 and Rekognition clients are initialized with region and IAM credentials from the environment.
- Monitoring: Sentry is initialized with environment-aware sampling and filtering.
- Firebase: Admin SDK is initialized with a service account certificate.

**Section sources**

- [env.config.ts:10-74](../../../src/config/env.config.ts#L10-L74)
- [env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)
- [data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)
- [redis.config.ts:4-28](../../../src/config/redis.config.ts#L4-L28)
- [email.config.ts:4-21](../../../src/config/email.config.ts#L4-L21)
- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)
- [aws-rekognition.config.ts:4-10](../../../src/config/aws-rekognition.config.ts#L4-L10)
- [sentry.config.ts:5-68](../../../src/config/sentry.config.ts#L5-L68)
- [firebase.config.ts:4-8](../../../src/config/firebase.config.ts#L4-L8)

## Architecture Overview

The runtime loads environment variables from .env, validates them, and exposes a single ENV object. Subsystems initialize using values from ENV, ensuring centralized configuration and strong typing.

```mermaid
sequenceDiagram
participant Proc as "Process"
participant Dotenv as ".env loader"
participant Env as "env.config.ts"
participant DB as "data-source.ts"
participant Redis as "redis.config.ts"
participant Mail as "email.config.ts"
participant S3 as "aws-s3.config.ts"
participant RK as "aws-rekognition.config.ts"
participant Sentry as "sentry.config.ts"
participant App as "server.ts"
Proc->>Dotenv : Load .env
Dotenv-->>Env : process.env available
Env->>Env : Validate required keys
Env-->>App : Export ENV
App->>DB : Initialize DataSource with ENV
App->>Redis : Connect Redis with ENV
App->>Mail : Create transporter with ENV
App->>S3 : Create S3Client with ENV
App->>RK : Create RekognitionClient with ENV
App->>Sentry : Init with ENV
App-->>Proc : Server ready
```

**Diagram sources**

- [server.ts:4-39](../../../src/server.ts#L4-L39)
- [env.config.ts:1-198](../../../src/config/env.config.ts#L1-L198)
- [data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)
- [redis.config.ts:4-28](../../../src/config/redis.config.ts#L4-L28)
- [email.config.ts:4-21](../../../src/config/email.config.ts#L4-L21)
- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)
- [aws-rekognition.config.ts:4-10](../../../src/config/aws-rekognition.config.ts#L4-L10)
- [sentry.config.ts:5-68](../../../src/config/sentry.config.ts#L5-L68)

## Detailed Component Analysis

### Environment Validation and Type Safety

- Required variables are enumerated and checked at startup; missing variables cause immediate termination.
- The exported ENV object is frozen and typed to enforce compile-time safety for consumers.
- Numeric and boolean conversions are explicit where needed (e.g., port parsing).
- Optional values fall back to safe defaults (e.g., Redis host/port defaults).

```mermaid
flowchart TD
Start(["Startup"]) --> LoadEnv[".env loaded"]
LoadEnv --> Validate["Validate required keys"]
Validate --> Valid{"All present?"}
Valid --> |No| Fail["Exit process with error"]
Valid --> |Yes| BuildEnv["Build ENV object<br/>with types"]
BuildEnv --> Export["Export ENV"]
Export --> Ready(["Runtime Ready"])
```

**Diagram sources**

- [env.config.ts:10-74](../../../src/config/env.config.ts#L10-L74)
- [env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)

**Section sources**

- [env.config.ts:10-74](../../../src/config/env.config.ts#L10-L74)
- [env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)

### Database Connection Configuration

- DataSource is created with host, port, username, password, and database name from ENV.
- SSL settings are configured; migrations and subscribers are set according to environment mode.
- Pool sizing and synchronization are configured for development and production.

```mermaid
classDiagram
class DataSource {
+type : "postgres"
+host : string
+port : number
+username : string
+password : string
+database : string
+entities : Model[]
+poolSize : number
+ssl : object
+extra : object
+migrations : string[]
+subscribers : []
}
class ENV {
+DATABASE : object
}
DataSource --> ENV : "reads DATABASE.*"
```

**Diagram sources**

- [data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)
- [env.config.ts:115-122](../../../src/config/env.config.ts#L115-L122)

**Section sources**

- [data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)
- [env.config.ts:115-122](../../../src/config/env.config.ts#L115-L122)

### Redis Cache Setup

- Two Redis clients are configured:
  - A generic Redis client using URL and retry strategy.
  - A BullMQ-compatible connection using host/port/password.
- Redis connectivity is verified during initialization.

```mermaid
sequenceDiagram
participant App as "server.ts"
participant RedisCfg as "redis.config.ts"
participant Redis as "Redis Client"
App->>RedisCfg : createBullMQConnection()
App->>RedisCfg : connectRedis()
RedisCfg->>Redis : new Redis(URL)
RedisCfg->>Redis : ping()
Redis-->>RedisCfg : OK
RedisCfg-->>App : connected
```

**Diagram sources**

- [server.ts:29](../../../src/server.ts#L29)
- [redis.config.ts:4-28](../../../src/config/redis.config.ts#L4-L28)

**Section sources**

- [redis.config.ts:4-28](../../../src/config/redis.config.ts#L4-L28)
- [env.config.ts:130-136](../../../src/config/env.config.ts#L130-L136)

### Email Service Configuration

- Nodemailer transporter is configured with SMTP credentials from ENV.
- Verification logs indicate readiness or configuration errors.

```mermaid
flowchart TD
Init["Initialize transporter"] --> SetCreds["Set auth.user/pass from ENV"]
SetCreds --> Verify["Verify transporter"]
Verify --> Ok{"Success?"}
Ok --> |Yes| LogOK["Log ready"]
Ok --> |No| LogErr["Log error"]
```

**Diagram sources**

- [email.config.ts:4-21](../../../src/config/email.config.ts#L4-L21)
- [env.config.ts:138-143](../../../src/config/env.config.ts#L138-L143)

**Section sources**

- [email.config.ts:4-21](../../../src/config/email.config.ts#L4-L21)
- [env.config.ts:138-143](../../../src/config/env.config.ts#L138-L143)

### AWS Service Credentials

- S3Client is initialized with region and IAM credentials from ENV.
- RekognitionClient is similarly initialized with region and IAM credentials.
- These clients are used across media and facial recognition features.

```mermaid
classDiagram
class S3Client {
+region : string
+credentials : object
}
class RekognitionClient {
+region : string
+credentials : object
}
class ENV {
+AWS : object
}
S3Client --> ENV : "reads AWS.S3.REGION, IAM.*"
RekognitionClient --> ENV : "reads AWS.REKOGNITION.REGION, IAM.*"
```

**Diagram sources**

- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)
- [aws-rekognition.config.ts:4-10](../../../src/config/aws-rekognition.config.ts#L4-L10)
- [env.config.ts:168-188](../../../src/config/env.config.ts#L168-L188)

**Section sources**

- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)
- [aws-rekognition.config.ts:4-10](../../../src/config/aws-rekognition.config.ts#L4-L10)
- [env.config.ts:168-188](../../../src/config/env.config.ts#L168-L188)

### Sentry Monitoring Configuration

- Sentry is initialized with DSN, environment, release, and environment-aware sampling rates.
- Request headers and sensitive fields are filtered before sending events.

```mermaid
flowchart TD
Init["Init Sentry"] --> SetDSN["Set DSN from ENV"]
SetDSN --> SetEnv["Set environment from ENV"]
SetEnv --> SetRates["Set traces/profiles sample rates"]
SetRates --> Integrations["Enable integrations"]
Integrations --> Filter["Filter sensitive data"]
Filter --> Ready["Sentry ready"]
```

**Diagram sources**

- [sentry.config.ts:5-68](../../../src/config/sentry.config.ts#L5-L68)
- [env.config.ts:194-196](../../../src/config/env.config.ts#L194-L196)

**Section sources**

- [sentry.config.ts:5-68](../../../src/config/sentry.config.ts#L5-L68)
- [env.config.ts:194-196](../../../src/config/env.config.ts#L194-L196)

### Firebase Admin Initialization

- Firebase Admin SDK is initialized with a service account certificate file.

```mermaid
sequenceDiagram
participant FCfg as "firebase.config.ts"
participant FA as "Firebase Admin"
FCfg->>FA : initializeApp({ credential })
FA-->>FCfg : ready
```

**Diagram sources**

- [firebase.config.ts:4-8](../../../src/config/firebase.config.ts#L4-L8)

**Section sources**

- [firebase.config.ts:4-8](../../../src/config/firebase.config.ts#L4-L8)

## Dependency Analysis

- Centralized dependency: All configuration modules depend on the validated ENV object.
- Startup dependency: server.ts orchestrates initialization order and depends on ENV for port and environment checks.
- Containerization: Docker Compose injects .env into containers and starts Postgres and Redis with environment-driven settings.

```mermaid
graph LR
ENV["env.config.ts"] --> DS["data-source.ts"]
ENV --> RC["redis.config.ts"]
ENV --> EC["email.config.ts"]
ENV --> S3C["aws-s3.config.ts"]
ENV --> RKC["aws-rekognition.config.ts"]
ENV --> SEC["sentry.config.ts"]
ENV --> FC["firebase.config.ts"]
SVR["server.ts"] --> ENV
SVR --> DS
SVR --> RC
SVR --> SEC
DC["docker-compose.yml"] --> ENV
DF["Dockerfile"] --> ENV
```

**Diagram sources**

- [env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)
- [data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)
- [redis.config.ts:4-28](../../../src/config/redis.config.ts#L4-L28)
- [email.config.ts:4-21](../../../src/config/email.config.ts#L4-L21)
- [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)
- [aws-rekognition.config.ts:4-10](../../../src/config/aws-rekognition.config.ts#L4-L10)
- [sentry.config.ts:5-68](../../../src/config/sentry.config.ts#L5-L68)
- [firebase.config.ts:4-8](../../../src/config/firebase.config.ts#L4-L8)
- [server.ts:19](../../../src/server.ts#L19)
- [docker-compose.yml:8-29](../../../docker-compose.yml#L8-L29)
- [Dockerfile:19](../../../Dockerfile#L19)

**Section sources**

- [server.ts:19](../../../src/server.ts#L19)
- [docker-compose.yml:8-29](../../../docker-compose.yml#L8-L29)
- [Dockerfile:19](../../../Dockerfile#L19)

## Performance Considerations

- Keep environment validation early to fail fast and avoid wasted initialization work.
- Use environment-aware sampling rates for monitoring to reduce overhead in production.
- Configure Redis retry strategy and BullMQ connection settings to handle transient failures gracefully.
- Ensure database SSL and connection pooling are tuned per environment to balance latency and throughput.

## Troubleshooting Guide

Common configuration issues and resolutions:

- Missing required environment variables
  - Symptom: Process exits immediately with a “missing required” error.
  - Resolution: Populate all keys listed in the environment validation section before starting the server.
  - Section sources
    - [env.config.ts:10-74](../../../src/config/env.config.ts#L10-L74)
- Redis connectivity errors
  - Symptom: Redis client emits “error” events or ping fails.
  - Resolution: Verify REDIS_URL, REDIS_HOST, REDIS_PORT, and REDIS_PASSWORD; confirm Redis service availability and password requirement.
  - Section sources
    - [redis.config.ts:21-26](../../../src/config/redis.config.ts#L21-L26)
    - [env.config.ts:130-136](../../../src/config/env.config.ts#L130-L136)
- Database connection failures
  - Symptom: TypeORM initialization fails or logs “DB Connection error”.
  - Resolution: Confirm DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE; ensure Postgres is reachable and SSL settings match target environment.
  - Section sources
    - [data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)
    - [env.config.ts:115-122](../../../src/config/env.config.ts#L115-L122)
- Email configuration verification failure
  - Symptom: Nodemailer logs a configuration error.
  - Resolution: Validate SMTP credentials and service compatibility; ensure environment variables are correctly loaded.
  - Section sources
    - [email.config.ts:15-21](../../../src/config/email.config.ts#L15-L21)
    - [env.config.ts:138-143](../../../src/config/env.config.ts#L138-L143)
- AWS client initialization errors
  - Symptom: S3 or Rekognition client throws errors.
  - Resolution: Confirm AWS regions and IAM credentials; verify network access and permissions.
  - Section sources
    - [aws-s3.config.ts:4-11](../../../src/config/aws-s3.config.ts#L4-L11)
    - [aws-rekognition.config.ts:4-10](../../../src/config/aws-rekognition.config.ts#L4-L10)
    - [env.config.ts:168-188](../../../src/config/env.config.ts#L168-L188)
- Sentry not reporting
  - Symptom: No events captured or sampling too low.
  - Resolution: Adjust environment-aware sampling rates and ensure DSN is set appropriately per environment.
  - Section sources
    - [sentry.config.ts:16-19](../../../src/config/sentry.config.ts#L16-L19)
    - [env.config.ts:194-196](../../../src/config/env.config.ts#L194-L196)
- Local development not starting
  - Symptom: Server does not start or exits quickly.
  - Resolution: Ensure .env is present and loaded by the process; confirm PORT and NODE_ENV are set; verify container dependencies if using Docker.
  - Section sources
    - [server.ts:4-5](../../../src/server.ts#L4-L5)
    - [env.config.ts:110-113](../../../src/config/env.config.ts#L110-L113)
    - [docker-compose.yml:8](../../../docker-compose.yml#L8)
    - [Dockerfile:19](../../../Dockerfile#L19)

## Conclusion

The LAL platform centralizes configuration through a validated ENV object, enabling type-safe, environment-aware setup for databases, Redis, email, AWS, monitoring, and Firebase. By adhering to the environment variable schema and following the best practices outlined here, teams can maintain consistent behavior across development, staging, and production while keeping secrets secure.

## Appendices

### Environment Variables Reference

Required and commonly used environment variables consumed by the platform:

- Application
  - PORT
  - NODE_ENV
- Database
  - DB_HOST
  - DB_PORT
  - DB_USERNAME
  - DB_PASSWORD
  - DB_DATABASE
- JWT
  - JWT_SECRET
  - JWT_EXPIRES_IN
- Redis
  - REDIS_URL
  - REDIS_HOST
  - REDIS_PORT
  - REDIS_PASSWORD
- SMTP
  - SMTP_EMAIL_USER
  - SMTP_EMAIL_PASSWORD
- OAuth
  - GOOGLE_OAUTH_API_URL
  - APPLE_PRIVATE_KEY
  - APPLE_TEAM_ID
  - APPLE_CLIENT_ID
  - APPLE_KEY_ID
  - APPLE_REDIRECT_URI
- Encryption
  - ENCRYPTION_KEY
- AWS
  - AWS_S3_BUCKET_REGION
  - AWS_S3_BUCKET_NAME
  - AWS_REKOGNITION_REGION
  - AWS_REKOGNITION_COLLECTION_ID
  - AWS_ACCESS_KEY_ID
  - AWS_SECRET_ACCESS_KEY
  - AWS_CLOUDFRONT_URL
- Monitoring
  - SENTRY_DSN
- OTP expiry (optional numeric overrides)
  - SIGNUP_OTP_EXPIRY_SECONDS
  - FORGOT_PASSWORD_OTP_EXPIRY_SECONDS
  - EDIT_EMAIL_OTP_EXPIRY_SECONDS
  - DELETE_PROFILE_OTP_EXPIRY_SECONDS

**Section sources**

- [env.config.ts:10-67](../../../src/config/env.config.ts#L10-L67)
- [env.config.ts:146-151](../../../src/config/env.config.ts#L146-L151)

### Environment File (.env) Structure and Examples

- Location: .env file is loaded at startup and injected into containers.
- Example entries (do not paste secrets):
  - PORT=3000
  - NODE_ENV=development
  - DB_HOST=localhost
  - DB_PORT=5432
  - DB_USERNAME=your_db_user
  - DB_PASSWORD=your_db_password
  - DB_DATABASE=lal_dev
  - JWT_SECRET=your_jwt_secret
  - JWT_EXPIRES_IN=24h
  - REDIS_URL=redis://localhost:6379
  - REDIS_HOST=localhost
  - REDIS_PORT=6379
  - REDIS_PASSWORD=your_redis_password
  - SMTP_EMAIL_USER=your_email@gmail.com
  - SMTP_EMAIL_PASSWORD=your_app_password
  - GOOGLE_OAUTH_API_URL=https://www.googleapis.com
  - APPLE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----
  - APPLE_TEAM_ID=YourTeamID
  - APPLE_CLIENT_ID=com.example.client
  - APPLE_KEY_ID=APPLE_KEY_ID
  - APPLE_REDIRECT_URI=https://example.com/callback
  - ENCRYPTION_KEY=your_32_byte_encryption_key
  - AWS_S3_BUCKET_REGION=us-east-1
  - AWS_S3_BUCKET_NAME=your-bucket-name
  - AWS_REKOGNITION_REGION=us-east-1
  - AWS_REKOGNITION_COLLECTION_ID=your-collection-id
  - AWS_ACCESS_KEY_ID=AKIAXXXXXXXXXXXXXXXX
  - AWS_SECRET_ACCESS_KEY=your-secret-access-key
  - AWS_CLOUDFRONT_URL=https://your-distribution.cloudfront.net
  - SENTRY_DSN=https://your-dsn@sentry.io/project
  - SIGNUP_OTP_EXPIRY_SECONDS=300
  - FORGOT_PASSWORD_OTP_EXPIRY_SECONDS=3600
  - EDIT_EMAIL_OTP_EXPIRY_SECONDS=300
  - DELETE_PROFILE_OTP_EXPIRY_SECONDS=300

Notes:

- Use distinct secrets per environment.
- Store .env outside version control; use CI/CD secrets for deployments.
- Validate all variables before starting the server.

**Section sources**

- [server.ts:4-5](../../../src/server.ts#L4-L5)
- [docker-compose.yml:8](../../../docker-compose.yml#L8)
- [Dockerfile:19](../../../Dockerfile#L19)
- [env.config.ts:10-67](../../../src/config/env.config.ts#L10-L67)

### Configuration Loading Mechanism

- .env is loaded at process startup.
- Environment validation runs immediately after loading.
- The ENV object is exported and imported by all configuration modules.
- server.ts orchestrates initialization order and uses ENV for port selection.

```mermaid
sequenceDiagram
participant Proc as "Process"
participant Dotenv as "dotenv"
participant Env as "env.config.ts"
participant Srv as "server.ts"
Proc->>Dotenv : config()
Dotenv-->>Env : populate process.env
Env->>Env : validate required keys
Env-->>Srv : export ENV
Srv->>Srv : listen(PORT from ENV)
```

**Diagram sources**

- [server.ts:4-5](../../../src/server.ts#L4-L5)
- [env.config.ts:1-74](../../../src/config/env.config.ts#L1-L74)
- [env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)

**Section sources**

- [server.ts:4-5](../../../src/server.ts#L4-L5)
- [env.config.ts:1-74](../../../src/config/env.config.ts#L1-L74)
- [env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)

### Environment-Specific Settings and Best Practices

- Development
  - NODE_ENV=development
  - Lower sampling rates for Sentry; verbose logging; relaxed SSL settings acceptable.
  - Use local Redis and Postgres; lightweight pool sizes.
- Staging
  - NODE_ENV=staging
  - Moderate sampling rates; stricter input validation; SSL enabled.
- Production
  - NODE_ENV=production
  - Reduced sampling and profiling rates; strict header/body filtering; hardened SSL and pool limits.
- Secrets Management
  - Never commit .env; use CI/CD secret stores and container secrets.
  - Rotate keys regularly; limit IAM credentials to least privilege.
- Environment Isolation
  - Separate databases, buckets, and collections per environment.
  - Use distinct Redis instances or namespaces.
- Validation and Type Safety
  - Keep validation exhaustive; treat missing keys as fatal.
  - Prefer explicit numeric conversions and defaults for optional values.

**Section sources**

- [sentry.config.ts:16-19](../../../src/config/sentry.config.ts#L16-L19)
- [data-source.ts:69-79](../../../src/config/data-source.ts#L69-L79)
- [env.config.ts:110-113](../../../src/config/env.config.ts#L110-L113)
- [env.config.ts:130-136](../../../src/config/env.config.ts#L130-L136)
- [env.config.ts:168-188](../../../src/config/env.config.ts#L168-L188)

### Local Development Setup

- Install dependencies and build the project.
- Ensure .env exists with required variables.
- Start dependent services (Postgres, Redis) locally or via Docker Compose.
- Run the server in development mode.

```mermaid
flowchart TD
Prep["Install deps"] --> Build["Build project"]
Build --> Compose["Start Postgres/Redis (optional)"]
Compose --> Run["Start server"]
Run --> Verify["Health check /health"]
```

**Diagram sources**

- [package.json:12-24](../../../package.json#L12-L24)
- [docker-compose.yml:14-31](../../../docker-compose.yml#L14-L31)
- [server.ts:41-44](../../../src/server.ts#L41-L44)

**Section sources**

- [package.json:12-24](../../../package.json#L12-L24)
- [docker-compose.yml:14-31](../../../docker-compose.yml#L14-L31)
- [server.ts:41-44](../../../src/server.ts#L41-L44)
