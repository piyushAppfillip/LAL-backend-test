# Environment Setup & Configuration

<cite>
**Referenced Files in This Document**
- [.env](file://.env)
- [package.json](file://package.json)
- [src/config/env.config.ts](file://src/config/env.config.ts)
- [src/config/data-source.ts](file://src/config/data-source.ts)
- [src/config/redis.config.ts](file://src/config/redis.config.ts)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts)
- [src/config/email.config.ts](file://src/config/email.config.ts)
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts)
- [src/config/winston.config.ts](file://src/config/winston.config.ts)
- [src/config/multer.config.ts](file://src/config/multer.config.ts)
- [ecosystem.config.json](file://ecosystem.config.json)
- [DEVELOPMENT.md](file://DEVELOPMENT.md)
- [tsconfig.json](file://tsconfig.json)
- [.npmrc](file://.npmrc)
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
This document explains how the Look-A-Like Match platform manages environment variables, loads configuration, and applies development versus production settings. It documents required environment variables (database credentials, AWS service keys, Redis configuration, and third-party API tokens), the configuration hierarchy and defaults, validation rules, and provides step-by-step setup instructions for local development, staging, and production. It also outlines security best practices for managing credentials and secrets.

## Project Structure
The configuration system centers around a single environment loader that validates required variables and exposes a strongly typed configuration object consumed by all subsystems (database, Redis, AWS, email, monitoring, logging, and file upload).

```mermaid
graph TB
Env[".env<br/>Runtime environment variables"] --> Loader["src/config/env.config.ts<br/>Load + validate + export ENV"]
Loader --> DB["src/config/data-source.ts<br/>TypeORM DataSource"]
Loader --> RedisCfg["src/config/redis.config.ts<br/>Redis client"]
Loader --> S3["src/config/aws-s3.config.ts<br/>AWS S3 client"]
Loader --> Rek["src/config/aws-rekognition.config.ts<br/>AWS Rekognition client"]
Loader --> Email["src/config/email.config.ts<br/>Nodemailer transport"]
Loader --> Sentry["src/config/sentry.config.ts<br/>Sentry SDK"]
Loader --> Winston["src/config/winston.config.ts<br/>Winston logger"]
Loader --> Multer["src/config/multer.config.ts<br/>Multer + S3 storage"]
subgraph "Runtime Scripts"
Pkg["package.json<br/>Scripts"]
Ecosys["ecosystem.config.json<br/>PM2 cluster config"]
end
Pkg --> Loader
Ecosys --> Loader
```

**Diagram sources**
- [.env](file://.env#L1-L52)
- [src/config/env.config.ts](file://src/config/env.config.ts#L1-L156)
- [src/config/data-source.ts](file://src/config/data-source.ts#L1-L70)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [src/config/email.config.ts](file://src/config/email.config.ts#L1-L22)
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts#L1-L73)
- [src/config/winston.config.ts](file://src/config/winston.config.ts#L1-L32)
- [src/config/multer.config.ts](file://src/config/multer.config.ts#L1-L49)
- [package.json](file://package.json#L12-L25)
- [ecosystem.config.json](file://ecosystem.config.json#L1-L18)

**Section sources**
- [.env](file://.env#L1-L52)
- [src/config/env.config.ts](file://src/config/env.config.ts#L1-L156)
- [package.json](file://package.json#L12-L25)
- [ecosystem.config.json](file://ecosystem.config.json#L1-L18)

## Core Components
- Environment loader and validator: Loads variables from the environment, validates required keys, and exports a normalized configuration object.
- Database configuration: Uses either a dedicated connection string or individual host/port/credentials.
- Redis configuration: Creates a Redis client from URL with retry strategy and lifecycle hooks.
- AWS integrations: Initializes S3 and Rekognition clients using IAM credentials and region settings.
- Email configuration: Sets up Nodemailer transport with SMTP credentials.
- Monitoring and logging: Initializes Sentry with environment-aware sampling and Winston for file/console logging.
- File upload pipeline: Configures Multer with S3 storage and memory storage variants.

**Section sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L10-L49)
- [src/config/env.config.ts](file://src/config/env.config.ts#L83-L155)
- [src/config/data-source.ts](file://src/config/data-source.ts#L25-L69)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L4-L24)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [src/config/email.config.ts](file://src/config/email.config.ts#L4-L21)
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts#L5-L68)
- [src/config/winston.config.ts](file://src/config/winston.config.ts#L10-L29)
- [src/config/multer.config.ts](file://src/config/multer.config.ts#L10-L48)

## Architecture Overview
The configuration architecture enforces early failure on missing variables, centralizes defaults, and ensures all services consume a single source of truth.

```mermaid
sequenceDiagram
participant Proc as "Process"
participant Dotenv as "dotenv"
participant Env as "env.config.ts"
participant DB as "data-source.ts"
participant Redis as "redis.config.ts"
participant S3 as "aws-s3.config.ts"
participant Rek as "aws-rekognition.config.ts"
participant Email as "email.config.ts"
participant Mon as "sentry.config.ts"
Proc->>Dotenv : "dotenv.config()"
Dotenv-->>Env : ".env loaded into process.env"
Env->>Env : "Validate required keys"
Env-->>Proc : "Export ENV (validated)"
Proc->>DB : "Read ENV for DB config"
Proc->>Redis : "Read ENV for Redis config"
Proc->>S3 : "Read ENV for AWS S3"
Proc->>Rek : "Read ENV for AWS Rekognition"
Proc->>Email : "Read ENV for SMTP"
Proc->>Mon : "Initialize with ENV"
```

**Diagram sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L1-L49)
- [src/config/data-source.ts](file://src/config/data-source.ts#L1-L6)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L7)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L10)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L10)
- [src/config/email.config.ts](file://src/config/email.config.ts#L1-L13)
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts#L1-L6)

## Detailed Component Analysis

### Environment Variable Management and Validation
- Required variables are enumerated and validated at startup. Missing keys cause immediate termination.
- Defaults are applied for optional values (e.g., Redis host/port, DB port/username/password, JWT expiry, OTP expiry, OAuth base URL, CloudFront URL).
- The loader exports a frozen configuration object for safe consumption.

```mermaid
flowchart TD
Start(["Process start"]) --> LoadEnv[".env loaded via dotenv"]
LoadEnv --> Validate["Iterate required keys"]
Validate --> HasKey{"Key present?"}
HasKey --> |No| Fail["Log error and exit"]
HasKey --> |Yes| Next["Next key"]
Next --> Validate
Validate --> Done["All keys valid"]
Done --> Export["Export ENV object"]
```

**Diagram sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L10-L49)

**Section sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L10-L49)
- [src/config/env.config.ts](file://src/config/env.config.ts#L83-L155)

### Database Configuration
- Supports a single DATABASE_URL connection string or separate host/port/username/password/name.
- TypeORM DataSource is configured with entity lists and migrations path depending on environment.
- SSL is enabled with certificate verification disabled for convenience.

```mermaid
sequenceDiagram
participant Env as "ENV.DATABASE"
participant DS as "AppDataSource"
Env-->>DS : "URL or (HOST, PORT, USERNAME, PASSWORD, NAME)"
DS->>DS : "Configure entities and migrations"
DS-->>DS : "Enable SSL (rejectUnauthorized : false)"
```

**Diagram sources**
- [src/config/data-source.ts](file://src/config/data-source.ts#L25-L69)
- [src/config/env.config.ts](file://src/config/env.config.ts#L90-L98)

**Section sources**
- [src/config/data-source.ts](file://src/config/data-source.ts#L25-L69)
- [src/config/env.config.ts](file://src/config/env.config.ts#L90-L98)

### Redis Configuration
- Creates a Redis client from URL with a retry strategy and lifecycle logging.
- Exposes a connection helper to verify connectivity.

```mermaid
sequenceDiagram
participant Env as "ENV.REDIS"
participant RC as "REDIS_CONNECTION"
participant RClient as "Redis client"
Env-->>RC : "HOST, PORT"
Env-->>RClient : "URL"
RC->>RClient : "new Redis(URL, opts)"
RClient-->>RC : "connect/error events"
RC->>RClient : "ping() via connectRedis()"
```

**Diagram sources**
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L4-L24)
- [src/config/env.config.ts](file://src/config/env.config.ts#L106-L111)

**Section sources**
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L4-L24)
- [src/config/env.config.ts](file://src/config/env.config.ts#L106-L111)

### AWS Services Configuration
- S3 client uses region and IAM credentials from environment.
- Rekognition client uses region and IAM credentials from environment.
- Both clients are initialized early to fail fast on misconfiguration.

```mermaid
sequenceDiagram
participant Env as "ENV.AWS"
participant S3 as "S3Client"
participant Rek as "RekognitionClient"
Env-->>S3 : "REGION, IAM credentials"
Env-->>Rek : "REGION, IAM credentials"
S3-->>S3 : "Initialized"
Rek-->>Rek : "Initialized"
```

**Diagram sources**
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [src/config/env.config.ts](file://src/config/env.config.ts#L130-L149)

**Section sources**
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [src/config/env.config.ts](file://src/config/env.config.ts#L130-L149)

### Email Configuration
- Nodemailer transport is configured with Gmail service and SMTP credentials.
- Verification occurs at initialization to surface misconfiguration early.

```mermaid
sequenceDiagram
participant Env as "ENV.SMTP"
participant NT as "Nodemailer Transport"
Env-->>NT : "USER, PASSWORD"
NT->>NT : "verify() on startup"
NT-->>NT : "Ready or error"
```

**Diagram sources**
- [src/config/email.config.ts](file://src/config/email.config.ts#L4-L21)
- [src/config/env.config.ts](file://src/config/env.config.ts#L113-L117)

**Section sources**
- [src/config/email.config.ts](file://src/config/email.config.ts#L4-L21)
- [src/config/env.config.ts](file://src/config/env.config.ts#L113-L117)

### Monitoring and Logging
- Sentry is initialized with environment-aware sampling rates and filtering of sensitive data.
- Winston rotates logs daily and writes to console and files.

```mermaid
graph LR
Env["ENV.SENTRY.DSN"] --> Init["Sentry.init(...)"]
Init --> Filter["beforeSend / beforeSendTransaction"]
Init --> Traces["tracesSampleRate/profilesSampleRate"]
Winston["Winston Logger"] --> Files["DailyRotateFile"]
Winston --> Console["Console"]
```

**Diagram sources**
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts#L5-L68)
- [src/config/winston.config.ts](file://src/config/winston.config.ts#L10-L29)
- [src/config/env.config.ts](file://src/config/env.config.ts#L152-L154)

**Section sources**
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts#L5-L68)
- [src/config/winston.config.ts](file://src/config/winston.config.ts#L10-L29)
- [src/config/env.config.ts](file://src/config/env.config.ts#L152-L154)

### File Upload Pipeline
- Multer integrates with S3 for cloud storage and memory storage for in-memory processing.
- MIME type validation and size limits are enforced.

```mermaid
flowchart TD
Req["Incoming Upload Request"] --> Multer["Multer + Storage"]
Multer --> Validate["Validate MIME + Limits"]
Validate --> |Valid| S3Store["Upload to S3 Bucket"]
Validate --> |Invalid| Err["Throw Bad Request"]
S3Store --> Done["Return Key/URL"]
```

**Diagram sources**
- [src/config/multer.config.ts](file://src/config/multer.config.ts#L10-L48)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/env.config.ts](file://src/config/env.config.ts#L137-L140)

**Section sources**
- [src/config/multer.config.ts](file://src/config/multer.config.ts#L10-L48)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/env.config.ts](file://src/config/env.config.ts#L137-L140)

## Dependency Analysis
- dotenv loads .env into process.env before any module reads ENV.
- All configuration modules depend on env.config.ts for normalized values.
- Runtime scripts (dev/start/build) and deployment configs (PM2) rely on NODE_ENV and PORT.

```mermaid
graph TB
Dotenv["dotenv"] --> EnvConfig["env.config.ts"]
EnvConfig --> DB["data-source.ts"]
EnvConfig --> RedisCfg["redis.config.ts"]
EnvConfig --> S3["aws-s3.config.ts"]
EnvConfig --> Rek["aws-rekognition.config.ts"]
EnvConfig --> Email["email.config.ts"]
EnvConfig --> Sentry["sentry.config.ts"]
EnvConfig --> Winston["winston.config.ts"]
EnvConfig --> Multer["multer.config.ts"]
Pkg["package.json scripts"] --> EnvConfig
Ecosys["ecosystem.config.json"] --> EnvConfig
```

**Diagram sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L1-L6)
- [src/config/data-source.ts](file://src/config/data-source.ts#L1-L6)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L2)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L2)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L2)
- [src/config/email.config.ts](file://src/config/email.config.ts#L1-L2)
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts#L1-L3)
- [src/config/winston.config.ts](file://src/config/winston.config.ts#L1-L2)
- [src/config/multer.config.ts](file://src/config/multer.config.ts#L1-L4)
- [package.json](file://package.json#L12-L25)
- [ecosystem.config.json](file://ecosystem.config.json#L8-L11)

**Section sources**
- [package.json](file://package.json#L12-L25)
- [ecosystem.config.json](file://ecosystem.config.json#L8-L11)
- [src/config/env.config.ts](file://src/config/env.config.ts#L1-L6)

## Performance Considerations
- Environment validation occurs at process start; keep the number of required variables reasonable to minimize cold-start impact.
- Redis retry strategy avoids transient failures but may delay operations; tune retry count and backoff for your latency SLAs.
- Sentry sampling rates differ by environment to balance observability and overhead.
- Winston rotation archives logs; ensure disk IO does not interfere with application throughput.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Port already in use: Change PORT or kill the conflicting process.
- Database connection failed: Verify PostgreSQL is running and credentials are correct.
- Redis connection failed: Start Redis and test connectivity.
- Module alias not resolving: Ensure module-alias is registered and path mappings are correct.
- TypeScript compilation errors: Clear caches, reinstall dependencies, and rebuild.

**Section sources**
- [DEVELOPMENT.md](file://DEVELOPMENT.md#L577-L684)

## Conclusion
The platform’s configuration system centralizes environment management, enforces strict validation, and provides sensible defaults. By following the setup instructions and security best practices below, teams can reliably operate the platform across environments while maintaining strong security hygiene.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Required Environment Variables
- Application
  - PORT
  - NODE_ENV
- Database
  - DATABASE_URL (recommended) or DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE
- JWT
  - JWT_SECRET
  - JWT_EXPIRES_IN
- Redis
  - REDIS_URL (REDIS_HOST, REDIS_PORT are derived if needed)
- SMTP
  - SMTP_EMAIL_USER
  - SMTP_EMAIL_PASSWORD
- AWS
  - AWS_S3_BUCKET_REGION
  - AWS_S3_BUCKET_NAME
  - AWS_REKOGNITION_REGION
  - AWS_REKOGNITION_COLLECTION_ID
  - AWS_ACCESS_KEY_ID
  - AWS_SECRET_ACCESS_KEY
- Optional
  - AWS_CLOUDFRONT_URL
  - GOOGLE_OAUTH_API_URL
  - SIGNUP_OTP_EXPIRY_SECONDS
  - FORGOT_PASSWORD_OTP_EXPIRY_SECONDS
  - SENTRY_DSN

**Section sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L10-L42)
- [src/config/env.config.ts](file://src/config/env.config.ts#L83-L155)

### Configuration Loading Mechanism
- dotenv loads .env into process.env.
- env.config.ts validates required keys and exports ENV.
- Other modules import ENV to configure services.

**Section sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L1-L6)
- [src/config/env.config.ts](file://src/config/env.config.ts#L44-L49)

### Development vs Production Settings
- Development
  - NODE_ENV=development
  - Use .env.example as a template; keep .env out of version control.
  - Use npm run dev for hot reload and TypeScript support.
- Production
  - NODE_ENV=production
  - Build with npm run build, then start with npm start.
  - Use PM2 configuration for clustering and logging.

**Section sources**
- [DEVELOPMENT.md](file://DEVELOPMENT.md#L197-L198)
- [DEVELOPMENT.md](file://DEVELOPMENT.md#L341-L376)
- [DEVELOPMENT.md](file://DEVELOPMENT.md#L380-L413)
- [ecosystem.config.json](file://ecosystem.config.json#L8-L11)

### Step-by-Step Setup Instructions

- Local Development
  1. Copy the example environment file and configure it.
  2. Install dependencies.
  3. Start services (PostgreSQL, Redis).
  4. Run the development server.
  5. Confirm database and Redis connections.

- Staging
  1. Set NODE_ENV=staging in your runtime environment.
  2. Provide staging-specific credentials and URLs.
  3. Validate configuration with a dry-run or health check.

- Production
  1. Set NODE_ENV=production.
  2. Build the project and start the server.
  3. Configure PM2 with the provided ecosystem configuration.
  4. Monitor logs and Sentry events.

**Section sources**
- [DEVELOPMENT.md](file://DEVELOPMENT.md#L181-L187)
- [DEVELOPMENT.md](file://DEVELOPMENT.md#L341-L376)
- [DEVELOPMENT.md](file://DEVELOPMENT.md#L380-L413)
- [ecosystem.config.json](file://ecosystem.config.json#L1-L18)

### Security Best Practices
- Never commit .env to version control.
- Use separate credentials per environment.
- Rotate secrets regularly.
- Limit AWS credentials to least privilege.
- Review Sentry filtering to avoid shipping sensitive data.

**Section sources**
- [DEVELOPMENT.md](file://DEVELOPMENT.md#L328-L336)
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts#L28-L58)

### Example .env File Setup
- Copy the example file and fill in values for all required variables.
- Keep sensitive values scoped to the environment they belong to.

**Section sources**
- [DEVELOPMENT.md](file://DEVELOPMENT.md#L181-L187)

### TypeScript Configuration Options
- Path aliases:
  - Development: @ -> src
  - Production: @ -> build
- Ensure tsconfig.json includes path mappings for clean imports.

**Section sources**
- [DEVELOPMENT.md](file://DEVELOPMENT.md#L416-L522)
- [tsconfig.json](file://tsconfig.json#L19-L23)

### Package.json Scripts
- Development: npm run dev
- Production build: npm run build
- Production start: npm start
- Migration helpers: migrate:create, migrate:generate, migrate:run, migrate:revert
- Quality: lint, lint:fix, format

**Section sources**
- [package.json](file://package.json#L12-L25)

### Docker Build Considerations
- prepare scripts are disabled during builds to avoid unnecessary steps.

**Section sources**
- [.npmrc](file://.npmrc#L1-L2)