# Configuration & Deployment

<cite>
**Referenced Files in This Document**
- [package.json](../../../package.json)
- [Dockerfile](../../../Dockerfile)
- [docker-compose.yml](../../../docker-compose.yml)
- [ecosystem.config.json](../../../ecosystem.config.json)
- [tsconfig.json](../../../tsconfig.json)
- [src/config/env.config.ts](../../../src/config/env.config.ts)
- [src/config/winston.config.ts](../../../src/config/winston.config.ts)
- [src/config/sentry.config.ts](../../../src/config/sentry.config.ts)
- [src/config/data-source.ts](../../../src/config/data-source.ts)
- [src/app.ts](../../../src/app.ts)
- [src/server.ts](../../../src/server.ts)
- [openapi.yaml](../../../openapi.yaml)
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

This document provides comprehensive configuration and deployment guidance for the LAL platform backend. It covers environment configuration and validation, containerization with Docker multi-stage builds, local orchestration via docker-compose, production deployment with PM2, logging with Winston, monitoring and error tracking with Sentry, security considerations, and CI/CD integration strategies. Practical examples and configuration management approaches are included to support repeatable deployments across environments.

## Project Structure

The backend is a Node.js/Express application written in TypeScript, using TypeORM for PostgreSQL, Redis for caching/session storage, BullMQ for queues, Socket.IO for real-time communication, and Winston/Sentry for logging and error tracking. The deployment artifacts include a Dockerfile, docker-compose.yml, and a PM2 ecosystem configuration for production.

```mermaid
graph TB
subgraph "Local Dev"
A["Dockerfile<br/>Multi-stage build"]
B["docker-compose.yml<br/>Postgres + Redis"]
end
subgraph "Runtime"
C["PM2 Ecosystem<br/>cluster mode"]
D["Express App<br/>src/app.ts"]
E["HTTP Server<br/>src/server.ts"]
F["TypeORM DataSource<br/>src/config/data-source.ts"]
G["Winston Logger<br/>src/config/winston.config.ts"]
H["Sentry SDK<br/>src/config/sentry.config.ts"]
I["Environment Config<br/>src/config/env.config.ts"]
end
A --> C
B --> E
C --> E
E --> D
D --> F
D --> G
D --> H
E --> I
```

**Diagram sources**

- [Dockerfile:1-23](../../../Dockerfile#L1-L23)
- [docker-compose.yml:1-36](../../../docker-compose.yml#L1-L36)
- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)
- [src/app.ts:1-76](../../../src/app.ts#L1-L76)
- [src/server.ts:1-39](../../../src/server.ts#L1-L39)
- [src/config/data-source.ts:1-80](../../../src/config/data-source.ts#L1-L80)
- [src/config/winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [src/config/sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [src/config/env.config.ts:1-198](../../../src/config/env.config.ts#L1-L198)

**Section sources**

- [Dockerfile:1-23](../../../Dockerfile#L1-L23)
- [docker-compose.yml:1-36](../../../docker-compose.yml#L1-L36)
- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)
- [src/app.ts:1-76](../../../src/app.ts#L1-L76)
- [src/server.ts:1-39](../../../src/server.ts#L1-L39)
- [src/config/data-source.ts:1-80](../../../src/config/data-source.ts#L1-L80)
- [src/config/winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [src/config/sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [src/config/env.config.ts:1-198](../../../src/config/env.config.ts#L1-L198)

## Core Components

- Environment configuration and validation: Centralized environment loading and strict validation for production readiness.
- Containerization: Multi-stage Docker build for optimized runtime images.
- Orchestration: docker-compose for local Postgres and Redis services.
- Production runtime: PM2 cluster mode with log file management.
- Logging: Winston with daily rotation and console output.
- Monitoring and error tracking: Sentry initialization with sampling and privacy controls.
- Database connectivity: TypeORM configured via environment variables.

**Section sources**

- [src/config/env.config.ts:10-74](../../../src/config/env.config.ts#L10-L74)
- [Dockerfile:1-23](../../../Dockerfile#L1-L23)
- [docker-compose.yml:1-36](../../../docker-compose.yml#L1-L36)
- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)
- [src/config/winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [src/config/sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [src/config/data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)

## Architecture Overview

The runtime architecture ties together environment configuration, application bootstrap, database initialization, queue consumers, and real-time sockets. Sentry and Winston are initialized early to capture telemetry and logs.

```mermaid
sequenceDiagram
participant Proc as "PM2 Process"
participant Server as "HTTP Server<br/>src/server.ts"
participant App as "Express App<br/>src/app.ts"
participant DB as "TypeORM<br/>src/config/data-source.ts"
participant Redis as "Redis Connect"
participant Sock as "Socket.IO"
participant Log as "Winston Logger"
participant Mon as "Sentry"
Proc->>Server : start script
Server->>Mon : init Sentry
Server->>Log : configure logger
Server->>DB : initialize()
DB-->>Server : connected
Server->>Redis : connect()
Server->>Sock : initialize()
Server->>App : listen(PORT)
App-->>Proc : ready
```

**Diagram sources**

- [src/server.ts:1-39](../../../src/server.ts#L1-L39)
- [src/app.ts:1-76](../../../src/app.ts#L1-L76)
- [src/config/data-source.ts:25-39](../../../src/config/data-source.ts#L25-L39)
- [src/config/winston.config.ts:20-29](../../../src/config/winston.config.ts#L20-L29)
- [src/config/sentry.config.ts:5-26](../../../src/config/sentry.config.ts#L5-L26)

## Detailed Component Analysis

### Environment Configuration and Validation

- Required environment variables include application port and environment, database credentials, JWT secrets, Redis connection details, SMTP credentials, OAuth providers (Google/Apple), encryption key, AWS S3/Rekognition/IAM configuration, CloudFront URL, and optional OTP expiry settings.
- The loader validates presence of required keys and exits the process if any are missing.
- It defines typed environment groups for app, database, JWT, Redis, SMTP, OTP, OAuth, AWS, encryption, and Sentry.

Practical usage

- Set environment variables in your shell or CI secrets.
- For local development, supply a .env file consumed by dotenv at startup and during migrations.
- For production, inject variables via your orchestrator or secrets manager.

Security note

- The environment loader exits on missing keys to prevent silent misconfiguration.

**Section sources**

- [src/config/env.config.ts:10-74](../../../src/config/env.config.ts#L10-L74)
- [src/config/env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)

### Containerization Strategy (Docker)

- Multi-stage build:
  - Builder stage installs dependencies with CI=true and compiles TypeScript.
  - Runner stage installs only production dependencies, copies compiled build, and exposes port 3000.
- Runtime command starts the Node.js application using npm start.

Operational tips

- Keep .env in the image for runtime consumption; ensure secrets are managed securely in production.
- Use external volumes for persistent data (see docker-compose volumes for Postgres and Redis).

**Section sources**

- [Dockerfile:1-23](../../../Dockerfile#L1-L23)

### Local Orchestration with docker-compose

- Services:
  - app: Built from current directory, maps port 3000, depends on postgres and redis, loads .env.
  - postgres: Versioned image, persists data to a named volume, binds port 5432.
  - redis: Versioned image, requires password via command, persists data to a named volume.

Usage

- Run docker-compose up to start the stack locally.
- Configure REDIS_PASSWORD in your environment prior to compose up.

**Section sources**

- [docker-compose.yml:1-36](../../../docker-compose.yml#L1-L36)

### Production Deployment with PM2

- PM2 configuration:
  - Cluster mode with a single instance definition.
  - Environment variables NODE_ENV and PORT set explicitly.
  - Log files for error and output streams with timestamps.
- Scaling: Increase instances in the app configuration for horizontal scaling behind a load balancer.

Deployment steps

- Build the project locally or in CI.
- Place .env in the target host.
- Start with pm2 start ecosystem.config.json.

**Section sources**

- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)

### Logging with Winston

- Winston configuration:
  - Console transport with colored formatting.
  - Daily rotate file transport with:
    - Filename pattern app-%DATE%.log
    - Rotation at 20MB
    - Retention of 14 days
    - gzip compression for archives
  - Timestamp formatting and structured log lines.

Operational guidance

- Monitor logs/api-error.log and logs/api-out.log.
- Rotate policy ensures manageable log sizes and retention.

**Section sources**

- [src/config/winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)

### Monitoring and Error Tracking with Sentry

- Initialization:
  - DSN loaded from environment.
  - Environment and release metadata.
  - Tracing and profiling sample rates differ by environment.
  - Integrations include HTTP request tracking and Express instrumentation.
- Privacy and filtering:
  - Removes sensitive headers (authorization, cookie, x-api-key).
  - Sanitizes request bodies by removing fields like password, token, creditCard.
- Profiling enabled via nodeProfilingIntegration.

Operational guidance

- Set SENTRY_DSN in production.
- Review beforeSend and beforeSendTransaction hooks for compliance.

**Section sources**

- [src/config/sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [src/config/env.config.ts:194-196](../../../src/config/env.config.ts#L194-L196)

### Database Connectivity (TypeORM)

- Data source configuration:
  - Host, port, username, password, database from environment.
  - Entities mapped from module models.
  - Connection pool size configured.
  - Migration path differs between development and production.
  - SSL settings configured for compatibility.

Operational guidance

- Ensure database is reachable and migrations are applied before startup.
- For production, confirm SSL settings align with your provider.

**Section sources**

- [src/config/data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)

### Application Bootstrap and Routing

- Bootstrap:
  - dotenv loaded at process start.
  - HTTP server creation and Socket.IO initialization.
  - Database and Redis initialization before listening.
- Routing:
  - CORS enabled broadly for development.
  - Health check endpoint exposed.
  - Authentication and authorization middleware applied globally.
  - Extensive routes registered under various modules.

Operational guidance

- Enable/disable logging middleware as needed.
- Adjust CORS origin in production.

**Section sources**

- [src/server.ts:1-39](../../../src/server.ts#L1-L39)
- [src/app.ts:1-76](../../../src/app.ts#L1-L76)

### API Reference and Environments

- The OpenAPI document defines development and production servers and security schemes, aiding deployment planning and client integration.

**Section sources**

- [openapi.yaml:1-12](../../../openapi.yaml#L1-L12)

## Dependency Analysis

The runtime depends on environment variables, database, Redis, and external services. The following diagram shows key dependencies:

```mermaid
graph LR
Env["ENV Loader<br/>src/config/env.config.ts"]
App["Express App<br/>src/app.ts"]
Srv["HTTP Server<br/>src/server.ts"]
DS["TypeORM<br/>src/config/data-source.ts"]
Win["Winston<br/>src/config/winston.config.ts"]
Sen["Sentry<br/>src/config/sentry.config.ts"]
Dock["Dockerfile"]
Compose["docker-compose.yml"]
PM2["PM2 Ecosystem<br/>ecosystem.config.json"]
Env --> Srv
Srv --> App
App --> DS
App --> Win
App --> Sen
Dock --> PM2
Compose --> Srv
```

**Diagram sources**

- [src/config/env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)
- [src/app.ts:1-76](../../../src/app.ts#L1-L76)
- [src/server.ts:1-39](../../../src/server.ts#L1-L39)
- [src/config/data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)
- [src/config/winston.config.ts:20-29](../../../src/config/winston.config.ts#L20-L29)
- [src/config/sentry.config.ts:5-26](../../../src/config/sentry.config.ts#L5-L26)
- [Dockerfile:1-23](../../../Dockerfile#L1-L23)
- [docker-compose.yml:1-36](../../../docker-compose.yml#L1-L36)
- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)

**Section sources**

- [src/config/env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)
- [src/app.ts:1-76](../../../src/app.ts#L1-L76)
- [src/server.ts:1-39](../../../src/server.ts#L1-L39)
- [src/config/data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)
- [src/config/winston.config.ts:20-29](../../../src/config/winston.config.ts#L20-L29)
- [src/config/sentry.config.ts:5-26](../../../src/config/sentry.config.ts#L5-L26)
- [Dockerfile:1-23](../../../Dockerfile#L1-L23)
- [docker-compose.yml:1-36](../../../docker-compose.yml#L1-L36)
- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)

## Performance Considerations

- PM2 clustering increases throughput; pair with a reverse proxy/load balancer for traffic distribution.
- Sentry tracing and profiling sample rates reduce overhead in production while preserving insights.
- Winston daily rotation prevents disk pressure; monitor retention and archive sizes.
- TypeORM pool sizing should align with workload; adjust based on observed concurrency.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions

- Missing environment variables:
  - The environment loader exits immediately if any required key is absent. Confirm all keys defined in the loader are present.
- Database connection failures:
  - Verify host, port, username, password, and database name. Ensure migrations are applied.
- Redis connectivity:
  - Confirm REDIS_URL or REDIS_HOST/PORT/PASSWORD match the running Redis instance and password.
- Sentry events not appearing:
  - Ensure SENTRY_DSN is set and filtering rules are not removing events unintentionally.
- Logs not rotating:
  - Confirm Winston transport configuration and filesystem permissions for the logs directory.

**Section sources**

- [src/config/env.config.ts:10-74](../../../src/config/env.config.ts#L10-L74)
- [src/config/data-source.ts:25-39](../../../src/config/data-source.ts#L25-L39)
- [src/config/sentry.config.ts:29-58](../../../src/config/sentry.config.ts#L29-L58)
- [src/config/winston.config.ts:11-18](../../../src/config/winston.config.ts#L11-L18)

## Conclusion

The LAL backend provides a robust foundation for secure, observable, and scalable deployments. By enforcing strict environment validation, containerizing with multi-stage builds, orchestrating supporting services locally, and operating with PM2 in cluster mode, teams can achieve reliable production deployments. Logging and Sentry offer comprehensive observability, while careful configuration of environment variables and infrastructure hardening ensures security and reliability.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Environment Variables Reference

- Application
  - PORT, NODE_ENV
- Database
  - DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE
- JWT
  - JWT_SECRET, JWT_EXPIRES_IN
- Redis
  - REDIS_URL, REDIS_HOST, REDIS_PORT, REDIS_PASSWORD
- SMTP
  - SMTP_EMAIL_USER, SMTP_EMAIL_PASSWORD
- OAuth
  - GOOGLE_OAUTH_API_URL
  - APPLE_PRIVATE_KEY, APPLE_TEAM_ID, APPLE_CLIENT_ID, APPLE_KEY_ID, APPLE_REDIRECT_URI
- Encryption
  - ENCRYPTION_KEY
- AWS
  - AWS_S3_BUCKET_REGION, AWS_S3_BUCKET_NAME
  - AWS_REKOGNITION_REGION, AWS_REKOGNITION_COLLECTION_ID
  - AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY
  - AWS_CLOUDFRONT_URL
- Sentry
  - SENTRY_DSN

Validation behavior

- The environment loader checks for all required keys and exits if any are missing.

**Section sources**

- [src/config/env.config.ts:10-74](../../../src/config/env.config.ts#L10-L74)
- [src/config/env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)

### PM2 Scaling and Load Balancing

- Scale horizontally by increasing instances in the PM2 configuration.
- Place a reverse proxy (e.g., Nginx, HAProxy, or cloud LB) in front of PM2 clusters to distribute requests across nodes.

[No sources needed since this section provides general guidance]

### SSL/TLS and Infrastructure Hardening

- Transport security:
  - Use HTTPS endpoints in production; configure TLS termination at your reverse proxy or platform.
  - Ensure certificates are current and ciphersuites are modern.
- Secrets management:
  - Store sensitive environment variables in a secrets manager or encrypted configuration store.
- Network controls:
  - Restrict inbound ports to necessary ones only (e.g., 443 for HTTPS).
  - Limit outbound connections to required services (Postgres, Redis, AWS, SMTP).
- Least privilege:
  - Run containers with non-root users where feasible.
  - Limit mounted volumes to essential paths.

[No sources needed since this section provides general guidance]

### CI/CD Pipeline Integration

- Build and test
  - Use a CI job to run linting, tests, and TypeScript compilation.
- Artifact packaging
  - Publish Docker images to a registry with semantic tags.
- Deploy
  - Apply database migrations via CI or pre-deploy hook.
  - Roll out with blue/green or rolling updates.
- Observability
  - Ship logs to centralized logging (e.g., ELK, Loki, Cloud Logging).
  - Forward Sentry events to your project.

[No sources needed since this section provides general guidance]
