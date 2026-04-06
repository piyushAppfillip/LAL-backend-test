# Containerization & Docker

<cite>
**Referenced Files in This Document**
- [Dockerfile](../../../Dockerfile)
- [docker-compose.yml](../../../docker-compose.yml)
- [.dockerignore](../../../.dockerignore)
- [package.json](../../../package.json)
- [src/server.ts](../../../src/server.ts)
- [src/config/env.config.ts](../../../src/config/env.config.ts)
- [src/config/data-source.ts](../../../src/config/data-source.ts)
- [src/config/redis.config.ts](../../../src/config/redis.config.ts)
- [src/config/sentry.config.ts](../../../src/config/sentry.config.ts)
- [ecosystem.config.json](../../../ecosystem.config.json)
- [tsconfig.json](../../../tsconfig.json)
- [nodemon.json](../../../nodemon.json)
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

This document provides comprehensive containerization and Docker guidance for the LAL platform. It explains the multi-stage Docker build process, base image selection, dependency management, and security hardening. It also documents docker-compose orchestration, container networking, port mapping, inter-service communication, health checks, resource limits, scaling, and integration with Kubernetes, container registries, and automated deployment pipelines. Practical examples for local and production environments are included.

## Project Structure

The LAL backend uses a multi-stage Docker build to produce a minimal runtime image. The compose file defines three services: the backend application, PostgreSQL, and Redis. Environment variables are loaded via an env file, and persistent volumes are configured for databases.

```mermaid
graph TB
subgraph "Host"
Dev["Developer Machine"]
end
subgraph "Docker Compose"
App["Service: app<br/>Image: look-a-like-match:latest"]
Postgres["Service: postgres<br/>Image: postgres:16-alpine"]
Redis["Service: redis<br/>Image: redis:7-alpine"]
end
subgraph "Volumes"
PGVol["Volume: postgres_data"]
RVol["Volume: redis_data"]
end
Dev --> |"Build & Run"| Compose["docker-compose.yml"]
Compose --> App
Compose --> Postgres
Compose --> Redis
Postgres --> PGVol
Redis --> RVol
```

**Diagram sources**

- [docker-compose.yml:1-36](../../../docker-compose.yml#L1-L36)

**Section sources**

- [Dockerfile:1-23](../../../Dockerfile#L1-L23)
- [docker-compose.yml:1-36](../../../docker-compose.yml#L1-L36)
- [.dockerignore:1-6](../../../.dockerignore#L1-L6)

## Core Components

- Multi-stage Docker build:
  - Builder stage installs dependencies and compiles TypeScript to JavaScript.
  - Runner stage copies compiled artifacts and installs only production dependencies.
- Runtime configuration:
  - Application listens on the port defined by the environment.
  - PostgreSQL and Redis connections are configured via environment variables.
- Orchestration:
  - Services declared with explicit dependencies and exposed ports.
  - Persistent volumes for database data.

Key implementation references:

- Build stages and commands: [Dockerfile:1-23](../../../Dockerfile#L1-L23)
- Startup and port binding: [src/server.ts:19-31](../../../src/server.ts#L19-L31)
- Environment validation and required variables: [src/config/env.config.ts:10-74](../../../src/config/env.config.ts#L10-L74)
- Database connection configuration: [src/config/data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)
- Redis client configuration: [src/config/redis.config.ts:4-28](../../../src/config/redis.config.ts#L4-L28)
- Compose service definitions and volumes: [docker-compose.yml:2-36](../../../docker-compose.yml#L2-L36)

**Section sources**

- [Dockerfile:1-23](../../../Dockerfile#L1-L23)
- [src/server.ts:19-31](../../../src/server.ts#L19-L31)
- [src/config/env.config.ts:10-74](../../../src/config/env.config.ts#L10-L74)
- [src/config/data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)
- [src/config/redis.config.ts:4-28](../../../src/config/redis.config.ts#L4-L28)
- [docker-compose.yml:2-36](../../../docker-compose.yml#L2-L36)

## Architecture Overview

The LAL backend runs as a single primary service with two managed dependencies: PostgreSQL and Redis. The application initializes database connectivity, sets up Redis, starts the HTTP server, and launches queue consumers. Networking is handled by Docker Compose default networks, exposing the application port to the host.

```mermaid
graph TB
App["Backend App<br/>src/server.ts"]
DB["PostgreSQL<br/>src/config/data-source.ts"]
Cache["Redis<br/>src/config/redis.config.ts"]
Env["Environment Variables<br/>src/config/env.config.ts"]
App --> DB
App --> Cache
App --> Env
```

**Diagram sources**

- [src/server.ts:25-38](../../../src/server.ts#L25-L38)
- [src/config/data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)
- [src/config/redis.config.ts:4-28](../../../src/config/redis.config.ts#L4-L28)
- [src/config/env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)

## Detailed Component Analysis

### Dockerfile: Multi-stage Build

- Base images: Uses Node.js Alpine for both stages to minimize footprint.
- Builder stage:
  - Copies package manifests and installs dependencies with CI flag for reproducible builds.
  - Builds TypeScript sources into the build directory.
- Runner stage:
  - Installs only production dependencies.
  - Copies compiled build artifacts and environment file.
  - Exposes the application port and defines the default command.

Optimization highlights:

- Separate build and runtime images reduce attack surface.
- Installing only production dependencies in the final stage.
- Using Alpine Linux for smaller base image.

Security hardening suggestions:

- Pin Node.js version and rebuild base images periodically.
- Add non-root user and read-only root filesystem in future iterations.
- Introduce SBOM and vulnerability scanning in CI.

**Section sources**

- [Dockerfile:1-23](../../../Dockerfile#L1-L23)
- [package.json:12-24](../../../package.json#L12-L24)

### docker-compose: Orchestration

- Services:
  - app: Builds from current directory, exposes port 3000, loads environment from .env, and declares dependencies on postgres and redis.
  - postgres: Runs postgres:16-alpine, binds port 5432, mounts a persistent volume for data.
  - redis: Runs redis:7-alpine, binds port 6379, enforces password via command, and mounts a persistent volume.
- Volumes:
  - postgres_data and redis_data persist database data across container recreation.

Networking:

- Default Compose networks enable service discovery by service name.
- Port mappings expose services to the host.

Inter-service communication:

- Backend connects to postgres and redis using service names as hostnames and configured credentials.

**Section sources**

- [docker-compose.yml:1-36](../../../docker-compose.yml#L1-L36)

### Environment Configuration and Required Variables

The application validates required environment variables at startup and defines runtime behavior for database, Redis, JWT, OAuth, AWS, SMTP, and Sentry.

Required variables include:

- App: PORT, NODE_ENV
- Database: DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE
- Redis: REDIS_URL, REDIS_HOST, REDIS_PORT, REDIS_PASSWORD
- SMTP: SMTP_EMAIL_USER, SMTP_EMAIL_PASSWORD
- OAuth: GOOGLE*OAUTH_API_URL, APPLE*\* keys and identifiers
- Encryption: ENCRYPTION_KEY
- AWS: AWS_S3_BUCKET_REGION, AWS_S3_BUCKET_NAME, AWS_REKOGNITION_REGION, AWS_REKOGNITION_COLLECTION_ID, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_CLOUDFRONT_URL
- Sentry: SENTRY_DSN (optional)

**Section sources**

- [src/config/env.config.ts:10-74](../../../src/config/env.config.ts#L10-L74)
- [src/config/env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)

### Database and Redis Connections

- Database:
  - TypeORM data source configured with host, port, username, password, and database name from environment.
  - SSL disabled in current configuration; adjust for production as needed.
  - Migrations path differs between development and production.
- Redis:
  - BullMQ and ioredis clients configured with host, port, and password.
  - Retry strategy and readiness checks are set.

**Section sources**

- [src/config/data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)
- [src/config/redis.config.ts:4-28](../../../src/config/redis.config.ts#L4-L28)

### Application Startup Flow

The server initializes:

- Module aliasing and reflection metadata.
- Dotenv loading.
- HTTP server creation.
- Socket initialization.
- Database initialization and connection.
- Redis connection.
- Queue consumers for messages, notifications, and announcements.
- Starts listening on the configured port.

**Section sources**

- [src/server.ts:1-39](../../../src/server.ts#L1-L39)

### Health Checks, Resource Limits, and Scaling

Current state:

- No explicit health checks are defined in the Dockerfile or compose file.
- No CPU/memory limits are set in the compose file.

Recommendations:

- Add a simple HTTP health endpoint returning 200 when ready.
- Define healthcheck in the compose file pointing to the health endpoint.
- Set deploy.resources for CPU and memory limits in production.
- Use replicas and load balancing behind a reverse proxy for horizontal scaling.

[No sources needed since this section provides general guidance]

### Security Hardening and Best Practices

- Secrets management:
  - Store secrets in environment files or secret managers; avoid committing secrets to version control.
  - Use compose’s env_file directive and restrict file permissions.
- Image hardening:
  - Use non-root user and read-only root filesystem in the Dockerfile.
  - Pin base image versions and rebuild regularly.
- Network security:
  - Limit exposed ports; only publish necessary ones.
  - Use internal networks and avoid host network mode.
- Runtime security:
  - Enable container runtime security features (e.g., seccomp, AppArmor/SELinux).
  - Scan images for vulnerabilities in CI.

[No sources needed since this section provides general guidance]

### Kubernetes and Registry Integration

- Container registries:
  - Push the built image to a registry (e.g., Docker Hub, AWS ECR, Azure ACR).
  - Tag images semantically (e.g., semantic versioning).
- Kubernetes:
  - Define Deployments with replica counts, resource requests/limits, and rolling updates.
  - Use Services for internal exposure and Ingress for external traffic.
  - Manage secrets via Kubernetes Secrets and ConfigMaps.
  - Add PodDisruptionBudgets for availability during maintenance.
- CI/CD:
  - Automate image build, push, and rollout steps.
  - Gate deployments with tests and security scans.

[No sources needed since this section provides general guidance]

## Dependency Analysis

The backend depends on PostgreSQL and Redis. Compose ensures these services are started before the application. The application initializes connections and starts queue consumers.

```mermaid
sequenceDiagram
participant Compose as "docker-compose"
participant App as "Backend App"
participant DB as "PostgreSQL"
participant Cache as "Redis"
Compose->>DB : Start service
Compose->>Cache : Start service
Compose->>App : Start service
App->>DB : Initialize TypeORM DataSource
App->>Cache : Connect Redis client
App->>App : Start HTTP server and queue consumers
```

**Diagram sources**

- [docker-compose.yml:10-12](../../../docker-compose.yml#L10-L12)
- [src/server.ts:25-38](../../../src/server.ts#L25-L38)
- [src/config/data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)
- [src/config/redis.config.ts:24-28](../../../src/config/redis.config.ts#L24-L28)

**Section sources**

- [docker-compose.yml:10-12](../../../docker-compose.yml#L10-L12)
- [src/server.ts:25-38](../../../src/server.ts#L25-L38)
- [src/config/data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)
- [src/config/redis.config.ts:24-28](../../../src/config/redis.config.ts#L24-L28)

## Performance Considerations

- Build performance:
  - Leverage Docker layer caching by ordering COPY instructions to maximize cache hits.
  - Use .dockerignore to exclude unnecessary files.
- Runtime performance:
  - Use production-ready Node.js flags and cluster mode where appropriate.
  - Tune database connection pool sizes and Redis retry/backoff strategies.
- Observability:
  - Enable Sentry for error tracking and profiling.
  - Add structured logging and metrics collection.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Missing environment variables:
  - The application exits early if required variables are missing. Ensure all variables defined in the environment validation are present.
- Database connectivity:
  - Verify DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, and DB_DATABASE match the Compose service configuration.
- Redis connectivity:
  - Confirm REDIS_URL or REDIS_HOST/PORT and REDIS_PASSWORD align with the Redis service definition.
- Port conflicts:
  - Change published ports in the compose file if 3000, 5432, or 6379 are already in use.
- Health checks:
  - Implement a health endpoint and configure healthcheck in the compose file for automated restarts.

**Section sources**

- [src/config/env.config.ts:10-74](../../../src/config/env.config.ts#L10-L74)
- [src/config/data-source.ts:31-79](../../../src/config/data-source.ts#L31-L79)
- [src/config/redis.config.ts:4-28](../../../src/config/redis.config.ts#L4-L28)
- [docker-compose.yml:6-7](../../../docker-compose.yml#L6-L7)

## Conclusion

The LAL backend employs a clean multi-stage Docker build and a straightforward Compose setup for local development. By adding health checks, resource limits, and security hardening, and by integrating with Kubernetes and registries, the platform can be reliably deployed and operated at scale. The environment-driven configuration and modular service dependencies support robust containerized operations.

## Appendices

### Building and Running Locally

- Build the image:
  - docker build -t look-a-like-match:latest .
- Run with Compose:
  - docker-compose up --build
- Access the API:
  - The server listens on the port defined by the environment variable and is mapped to the host per the compose file.

**Section sources**

- [Dockerfile:1-23](../../../Dockerfile#L1-L23)
- [docker-compose.yml:4-7](../../../docker-compose.yml#L4-L7)

### Production Checklist

- Image hardening: Non-root user, read-only root filesystem, minimal packages.
- Secrets: Externalized via secret managers or secure env files.
- Networking: Internal networks, least privilege ports, TLS termination at ingress.
- Observability: Logs, metrics, tracing, and alerting.
- Scaling: Horizontal pod autoscaling, readiness probes, and circuit breakers.
- Registries: Automated image tagging and promotion.
- CI/CD: Automated testing, security scanning, and blue/green deployments.

[No sources needed since this section provides general guidance]

### API Reference and Ports

- API server URL patterns are defined in the OpenAPI specification, including development and production URLs.
- The application listens on the port configured by the environment variable and is published to the host as defined in the compose file.

**Section sources**

- [openapi.yaml:6-10](../../../openapi.yaml#L6-L10)
- [docker-compose.yml:6-7](../../../docker-compose.yml#L6-L7)
- [src/server.ts:19](../../../src/server.ts#L19)
