# Configuration & Deployment

<cite>
**Referenced Files in This Document**
- [ecosystem.config.json](file://ecosystem.config.json)
- [package.json](file://package.json)
- [.env](file://.env)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
- [build/server.js](file://build/server.js)
- [src/app.ts](file://src/app.ts)
- [src/config/env.config.ts](file://src/config/env.config.ts)
- [src/config/winston.config.ts](file://src/config/winston.config.ts)
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts)
- [src/config/redis.config.ts](file://src/config/redis.config.ts)
- [src/config/data-source.ts](file://src/config/data-source.ts)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts)
- [src/config/firebase.config.ts](file://src/config/firebase.config.ts)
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
This document provides comprehensive configuration and deployment guidance for the Look-A-Like Match platform. It covers environment configuration management, production deployment strategies, infrastructure setup, PM2 ecosystem configuration, process management, scaling considerations, logging with Winston, error tracking with Sentry, Redis caching, database connectivity, AWS service credentials, and third-party integrations. It also documents the deployment pipeline, environment variables, and security configurations, along with practical examples for production setup, monitoring, and troubleshooting.

## Project Structure
The project follows a modular TypeScript architecture with compiled artifacts under build/, runtime configuration under src/config/, and deployment assets such as PM2 ecosystem configuration and GitHub Actions workflow. Key areas include:
- Application bootstrap and server initialization
- Environment validation and configuration
- Logging and error tracking
- Caching and database connections
- AWS integrations (S3, Rekognition)
- Firebase configuration
- Deployment and CI/CD pipeline

```mermaid
graph TB
subgraph "Runtime"
A["Server Bootstrap<br/>build/server.js"]
B["Express App<br/>src/app.ts"]
C["Environment Config<br/>src/config/env.config.ts"]
end
subgraph "Observability"
D["Winston Logger<br/>src/config/winston.config.ts"]
E["Sentry SDK<br/>src/config/sentry.config.ts"]
end
subgraph "Caching & DB"
F["Redis Client<br/>src/config/redis.config.ts"]
G["TypeORM DataSource<br/>src/config/data-source.ts"]
end
subgraph "Cloud Integrations"
H["AWS S3 Client<br/>src/config/aws-s3.config.ts"]
I["AWS Rekognition Client<br/>src/config/aws-rekognition.config.ts"]
J["Firebase Admin<br/>src/config/firebase.config.ts"]
end
A --> B
A --> C
B --> D
B --> E
A --> F
A --> G
A --> H
A --> I
A --> J
```

**Diagram sources**
- [build/server.js](file://build/server.js#L1-L33)
- [src/app.ts](file://src/app.ts#L1-L68)
- [src/config/env.config.ts](file://src/config/env.config.ts#L1-L156)
- [src/config/winston.config.ts](file://src/config/winston.config.ts#L1-L32)
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts#L1-L73)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/config/data-source.ts](file://src/config/data-source.ts#L1-L70)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [src/config/firebase.config.ts](file://src/config/firebase.config.ts#L1-L9)

**Section sources**
- [build/server.js](file://build/server.js#L1-L33)
- [src/app.ts](file://src/app.ts#L1-L68)

## Core Components
- Environment configuration and validation: Centralized environment variables and runtime safety handlers.
- Logging: Winston-based daily rotation with console and file transports.
- Error tracking: Sentry initialization with sampling rates, privacy filtering, and profiling.
- Caching: Redis client with connection retry strategy and health checks.
- Database: PostgreSQL via TypeORM with connection pooling and migrations.
- Cloud integrations: AWS S3 and Rekognition clients configured from environment.
- Firebase: Admin SDK initialization with service account credentials.
- Deployment: PM2 ecosystem configuration and a commented GitHub Actions pipeline.

**Section sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L1-L156)
- [src/config/winston.config.ts](file://src/config/winston.config.ts#L1-L32)
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts#L1-L73)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/config/data-source.ts](file://src/config/data-source.ts#L1-L70)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [src/config/firebase.config.ts](file://src/config/firebase.config.ts#L1-L9)
- [ecosystem.config.json](file://ecosystem.config.json#L1-L18)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml#L1-L101)

## Architecture Overview
The runtime architecture initializes the Express application, connects to Redis and PostgreSQL, sets up Sentry and Winston, and starts background queue consumers. The server listens on the configured port and exposes a health endpoint.

```mermaid
sequenceDiagram
participant Proc as "PM2 Process"
participant Boot as "Server Bootstrap<br/>build/server.js"
participant App as "Express App<br/>src/app.ts"
participant DB as "PostgreSQL<br/>TypeORM"
participant RC as "Redis"
participant SQ as "Queue Consumers"
Proc->>Boot : Start process
Boot->>App : Initialize Express app
Boot->>DB : Initialize DataSource
DB-->>Boot : Ready
Boot->>RC : connectRedis()
RC-->>Boot : Ready
Boot->>App : Listen on PORT
Boot->>SQ : Start consumers
App-->>Proc : Health endpoint available
```

**Diagram sources**
- [build/server.js](file://build/server.js#L1-L33)
- [src/app.ts](file://src/app.ts#L1-L68)
- [src/config/data-source.ts](file://src/config/data-source.ts#L1-L70)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)

## Detailed Component Analysis

### Environment Configuration Management
- Required environment variables include application settings, database, JWT, Redis, SMTP, AWS S3, Rekognition, IAM, and Sentry DSN.
- Validation ensures all required keys are present; otherwise, the process exits early.
- Runtime signal handlers capture exit, SIGINT, SIGTERM, uncaught exceptions, and unhandled rejections to prevent silent failures.
- Centralized ENV object exposes typed accessors for all subsystems.

Best practices:
- Store secrets externally (e.g., secrets manager or CI/CD vaults) and inject via environment variables.
- Keep NODE_ENV and PORT explicit in both local and production environments.
- Validate environment readiness before starting the server.

**Section sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L10-L49)
- [src/config/env.config.ts](file://src/config/env.config.ts#L55-L77)
- [src/config/env.config.ts](file://src/config/env.config.ts#L83-L155)
- [.env](file://.env#L1-L52)

### PM2 Ecosystem Configuration and Process Management
- PM2 runs the compiled server script with cluster mode and multiple instances.
- Standard output and error logs are written to dedicated files with timestamps.
- Environment variables define production mode and port.

Scaling considerations:
- Increase instances based on CPU cores and memory capacity.
- Use cluster mode for multi-core utilization; monitor memory and restart policies.
- Configure PM2 log rotation and archival to manage disk usage.

**Section sources**
- [ecosystem.config.json](file://ecosystem.config.json#L1-L18)

### Logging with Winston
- Winston rotates logs daily, compresses archives, and retains logs for a defined period.
- Console transport includes colored formatting; file transport writes to logs directory.
- Timestamps are standardized for readability.

Operational tips:
- Monitor logs directory size and retention policies.
- Integrate log aggregation (e.g., ELK or cloud logging) for centralized viewing.
- Adjust log level based on environment (e.g., info in production, debug in development).

**Section sources**
- [src/config/winston.config.ts](file://src/config/winston.config.ts#L1-L32)

### Error Tracking with Sentry
- Sentry is initialized with environment-aware sampling rates and profiling enabled.
- Privacy-focused filtering removes sensitive headers and fields from events.
- Custom tags enrich transactions with runtime metadata.

Production guidance:
- Tune tracesSampleRate and profilesSampleRate for cost and observability balance.
- Review beforeSend and beforeSendTransaction hooks to align with data governance.
- Ensure DSN is set and environment matches deployment stage.

**Section sources**
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts#L5-L26)
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts#L29-L67)
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts#L70-L73)

### Redis Caching Setup
- Redis client is created from URL with retry strategy and connection error handling.
- A ping is performed during startup to validate connectivity.
- Host/port fallbacks are supported via ENV.

Operational tips:
- Monitor Redis latency and memory usage.
- Use connection pooling and appropriate timeouts.
- Consider Redis Sentinel or Cluster for high availability in production.

**Section sources**
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L4-L24)

### Database Connection Configuration
- TypeORM DataSource targets PostgreSQL with host, port, username, password, and database name.
- SSL is configured with certificate verification disabled for compatibility.
- Entities are registered and migrations are resolved based on environment.
- Pool sizing is set; additional pool tuning can be applied via extra options.

Security and reliability:
- Prefer DATABASE_URL for managed services; ensure credentials are rotated regularly.
- Enable SSL/TLS in production environments when supported by the database provider.
- Use migrations for schema changes and maintain rollback procedures.

**Section sources**
- [src/config/data-source.ts](file://src/config/data-source.ts#L27-L69)
- [src/config/env.config.ts](file://src/config/env.config.ts#L90-L104)

### AWS Service Credentials and Integrations
- AWS S3 and Rekognition clients are instantiated with region and IAM credentials from environment.
- CloudFront URL and S3 bucket configuration are exposed via ENV.
- IAM keys are required for AWS operations.

Security recommendations:
- Use least-privilege IAM roles and scoped policies.
- Store keys securely and avoid committing to version control.
- Rotate credentials periodically and audit access logs.

**Section sources**
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [src/config/env.config.ts](file://src/config/env.config.ts#L130-L149)

### Firebase Configuration
- Firebase Admin SDK is initialized with a service account certificate file.
- Ensure the certificate file is present and permissions are restricted.

**Section sources**
- [src/config/firebase.config.ts](file://src/config/firebase.config.ts#L1-L9)

### Deployment Pipeline and Production Setup
- PM2 manages the production process with clustering and logging.
- The repository includes a commented GitHub Actions workflow for deploying to EC2 via SSH.
- Scripts for building, migrating, and running the application are defined in package.json.
- NPM configuration disables prepare scripts during Docker builds to speed up containerization.

Production checklist:
- Confirm environment variables are present and valid.
- Verify database connectivity and Redis reachability.
- Ensure Sentry DSN and logging paths exist.
- Test health endpoint and queue consumers.
- Set up reverse proxy (e.g., Nginx) and load balancer if applicable.
- Configure monitoring and alerting for CPU, memory, disk, and error rates.

**Section sources**
- [ecosystem.config.json](file://ecosystem.config.json#L1-L18)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml#L1-L101)
- [package.json](file://package.json#L12-L24)
- [.npmrc](file://.npmrc#L1-L2)

## Dependency Analysis
The server depends on configuration modules that centralize environment-driven settings. These modules are consumed by the application bootstrap and runtime components.

```mermaid
graph LR
Env["env.config.ts"]
Win["winston.config.ts"]
Sen["sentry.config.ts"]
Red["redis.config.ts"]
DB["data-source.ts"]
S3["aws-s3.config.ts"]
RK["aws-rekognition.config.ts"]
FB["firebase.config.ts"]
App["app.ts"]
Srv["server.js"]
Srv --> Env
Srv --> DB
Srv --> Red
Srv --> S3
Srv --> RK
Srv --> FB
App --> Win
App --> Sen
```

**Diagram sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L1-L156)
- [src/config/winston.config.ts](file://src/config/winston.config.ts#L1-L32)
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts#L1-L73)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/config/data-source.ts](file://src/config/data-source.ts#L1-L70)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [src/config/firebase.config.ts](file://src/config/firebase.config.ts#L1-L9)
- [src/app.ts](file://src/app.ts#L1-L68)
- [build/server.js](file://build/server.js#L1-L33)

**Section sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L1-L156)
- [src/config/winston.config.ts](file://src/config/winston.config.ts#L1-L32)
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts#L1-L73)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/config/data-source.ts](file://src/config/data-source.ts#L1-L70)
- [src/config/aws-s3.config.ts](file://src/config/aws-s3.config.ts#L1-L11)
- [src/config/aws-rekognition.config.ts](file://src/config/aws-rekognition.config.ts#L1-L11)
- [src/config/firebase.config.ts](file://src/config/firebase.config.ts#L1-L9)
- [src/app.ts](file://src/app.ts#L1-L68)
- [build/server.js](file://build/server.js#L1-L33)

## Performance Considerations
- PM2 clustering: Scale instances to match CPU cores; monitor memory per instance and enable PM2 restart policies.
- Database pooling: Adjust pool size and timeouts according to workload; ensure migrations are idempotent.
- Redis: Use connection retry strategy and monitor latency; consider persistence and replication for HA.
- Logging: Daily rotation with compression reduces disk overhead; externalize logs for long-term retention.
- Sentry: Tune sampling rates to balance observability and cost; enable profiling only when needed.
- AWS SDK: Reuse clients and configure retry/backoff; limit regions and buckets to reduce latency.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing environment variables: The environment validator exits the process if any required key is missing. Ensure all keys from the environment file are present.
- Database connection failures: Verify host, port, username, password, and database name; confirm SSL settings and network access.
- Redis connectivity: Confirm URL, host, and port; check network ACLs and Redis server status.
- Sentry errors: Validate DSN and environment; review beforeSend filtering for sensitive data removal.
- Winston logs not rotating: Check logs directory permissions and disk space; verify rotation settings.
- Queue consumers not starting: Ensure Redis is reachable and queue infrastructure is provisioned.
- Health endpoint: Confirm CORS and middleware stack; test GET /health for environment reporting.

**Section sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L44-L49)
- [src/config/data-source.ts](file://src/config/data-source.ts#L63-L65)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L17-L18)
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts#L29-L57)
- [src/config/winston.config.ts](file://src/config/winston.config.ts#L11-L18)
- [build/server.js](file://build/server.js#L23-L30)

## Conclusion
The Look-A-Like Match platform is configured for production with robust environment validation, centralized logging, error tracking, caching, database connectivity, and cloud integrations. PM2 provides reliable process management and clustering, while the included GitHub Actions workflow outlines a path for automated deployments. By following the operational guidance and troubleshooting tips herein, teams can confidently deploy, monitor, and scale the platform in production.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Environment Variables Reference
- Application: PORT, NODE_ENV
- Database: DATABASE_URL, DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE
- JWT: JWT_SECRET, JWT_EXPIRES_IN
- Redis: REDIS_HOST, REDIS_PORT, REDIS_URL
- SMTP: SMTP_EMAIL_USER, SMTP_EMAIL_PASSWORD
- OTP: SIGNUP_OTP_EXPIRY_SECONDS, FORGOT_PASSWORD_OTP_EXPIRY_SECONDS
- OAuth: GOOGLE_OAUTH_API_URL
- AWS: AWS_S3_BUCKET_REGION, AWS_S3_BUCKET_NAME, AWS_REKOGNITION_REGION, AWS_REKOGNITION_COLLECTION_ID, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_CLOUDFRONT_URL
- Sentry: SENTRY_DSN

**Section sources**
- [.env](file://.env#L1-L52)
- [src/config/env.config.ts](file://src/config/env.config.ts#L10-L42)

### PM2 Configuration Highlights
- Script path: build/server.js
- Instances: 3
- Exec mode: cluster
- Logging: api-error.log, api-out.log with date formatting

**Section sources**
- [ecosystem.config.json](file://ecosystem.config.json#L4-L14)

### GitHub Actions Deployment Notes
- The workflow is currently commented out; uncomment and configure secrets for EC2 deployment.
- Steps include stopping PM2 app, cloning repository, installing dependencies, copying environment file, building, and starting PM2.

**Section sources**
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml#L1-L101)