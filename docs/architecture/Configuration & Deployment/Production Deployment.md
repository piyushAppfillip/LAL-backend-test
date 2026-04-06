# Production Deployment

<cite>
**Referenced Files in This Document**
- [ecosystem.config.json](../../../ecosystem.config.json)
- [Dockerfile](../../../Dockerfile)
- [docker-compose.yml](../../../docker-compose.yml)
- [package.json](../../../package.json)
- [.npmrc](../../../.npmrc)
- [src/server.ts](../../../src/server.ts)
- [src/app.ts](../../../src/app.ts)
- [src/config/env.config.ts](../../../src/config/env.config.ts)
- [src/config/data-source.ts](../../../src/config/data-source.ts)
- [src/config/redis.config.ts](../../../src/config/redis.config.ts)
- [src/config/winston.config.ts](../../../src/config/winston.config.ts)
- [src/config/sentry.config.ts](../../../src/config/sentry.config.ts)
- [src/middlewares/logging.middleware.ts](../../../src/middlewares/logging.middleware.ts)
- [docs/architecture/Configuration & Deployment/Production Deployment.md](../../../docs/architecture/Configuration & Deployment/Production Deployment.md)
- [docs/architecture/Configuration & Deployment/Monitoring & Logging.md](../../../docs/architecture/Configuration & Deployment/Monitoring & Logging.md)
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

This document provides a comprehensive production deployment guide for the LAL platform. It covers PM2 process manager configuration, cluster mode, process monitoring, and automatic restarts. It explains load balancing strategies, horizontal scaling, and blue-green deployment techniques. It details production server setup including Node.js optimization, memory management, and performance tuning. It also covers reverse proxy configuration, SSL/TLS termination, and security hardening measures. Practical examples of deployment scripts, rollback procedures, and zero-downtime deployments are included. CI/CD pipeline integration, automated testing, and deployment automation are addressed. Infrastructure requirements, capacity planning, and cost optimization strategies are explained, along with monitoring, performance profiling, and troubleshooting production issues.

## Project Structure

The LAL backend is a Node.js/Express application with TypeScript, Postgres, Redis, and real-time capabilities via Socket.IO. Production deployment artifacts include:

- PM2 ecosystem configuration for process management and clustering
- Dockerfile and docker-compose for containerization and orchestration
- Environment validation and configuration
- Winston-based logging and Sentry-based error tracking and profiling
- Application bootstrap wiring database, Redis, sockets, and queue consumers

```mermaid
graph TB
subgraph "Container Runtime"
A["PM2 (ecosystem.config.json)"]
B["Node.js App (src/server.ts)"]
C["Express App (src/app.ts)"]
end
subgraph "Infrastructure"
D["Postgres (docker-compose.yml)"]
E["Redis (docker-compose.yml)"]
end
subgraph "Observability"
F["Winston (src/config/winston.config.ts)"]
G["Sentry (src/config/sentry.config.ts)"]
end
A --> B
B --> C
B --> D
B --> E
C --> F
C --> G
```

**Diagram sources**

- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)
- [src/server.ts:1-39](../../../src/server.ts#L1-L39)
- [src/app.ts:1-76](../../../src/app.ts#L1-L76)
- [docker-compose.yml:1-36](../../../docker-compose.yml#L1-L36)
- [src/config/winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [src/config/sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)

**Section sources**

- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)
- [Dockerfile:1-23](../../../Dockerfile#L1-L23)
- [docker-compose.yml:1-36](../../../docker-compose.yml#L1-L36)
- [src/server.ts:1-39](../../../src/server.ts#L1-L39)
- [src/app.ts:1-76](../../../src/app.ts#L1-L76)

## Core Components

- PM2 process manager with cluster mode and multiple instances
- Docker-based containerization with multi-stage build
- Environment validation and configuration
- Winston logging with daily rotation and retention
- Sentry error tracking and performance profiling
- Express application with health endpoint and global error handling
- Postgres data source with connection pooling
- Redis client with retry strategy and connection verification

**Section sources**

- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)
- [Dockerfile:1-23](../../../Dockerfile#L1-L23)
- [src/config/env.config.ts:1-198](../../../src/config/env.config.ts#L1-L198)
- [src/config/winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [src/config/sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [src/app.ts:1-76](../../../src/app.ts#L1-L76)
- [src/config/data-source.ts:1-73](../../../src/config/data-source.ts#L1-L73)
- [src/config/redis.config.ts:1-29](../../../src/config/redis.config.ts#L1-L29)

## Architecture Overview

The production runtime integrates PM2-managed Node.js processes inside Docker containers. The application initializes database and Redis connections, starts the HTTP server, and launches queue consumers. Observability is handled by Winston for structured logs and Sentry for error tracking and profiling. The docker-compose stack provisions Postgres and Redis alongside the backend service.

```mermaid
sequenceDiagram
participant PM2 as "PM2"
participant Node as "Node.js App"
participant Express as "Express App"
participant DB as "Postgres"
participant RDS as "Redis"
participant Win as "Winston"
participant Sen as "Sentry"
PM2->>Node : "Start process"
Node->>Express : "Initialize app"
Node->>DB : "Initialize DataSource"
Node->>RDS : "Connect Redis"
Node->>Express : "Listen on PORT"
Node->>Win : "Log startup"
Node->>Sen : "Initialize Sentry"
Node->>Node : "Start queue consumers"
Express-->>Client : "Serve /health and routes"
```

**Diagram sources**

- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)
- [src/server.ts:1-39](../../../src/server.ts#L1-L39)
- [src/config/data-source.ts:1-73](../../../src/config/data-source.ts#L1-L73)
- [src/config/redis.config.ts:1-29](../../../src/config/redis.config.ts#L1-L29)
- [src/config/winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [src/config/sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)

## Detailed Component Analysis

### PM2 Process Manager Configuration

- Cluster mode: Multiple Node.js workers per container for multi-core utilization
- Instances: Configurable number of workers; default is single instance in current config
- Environment: NODE_ENV and PORT explicitly set for production
- Logging: Separate files for stdout/stderr with timestamps
- Restart policies: Enable PM2 restart on failure and memory threshold

```mermaid
flowchart TD
Start(["PM2 Start"]) --> Mode["Cluster Mode"]
Mode --> Workers["Spawn Worker Processes"]
Workers --> Env["Load Environment Variables"]
Env --> Logs["Configure Log Files"]
Logs --> Run["Run Application"]
Run --> Mon["Monitor Health"]
Mon --> Restart{"Crash/Restart?"}
Restart --> |Yes| RestartProc["Restart Worker"]
Restart --> |No| Mon
```

**Diagram sources**

- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)

**Section sources**

- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)

### Load Balancing and Horizontal Scaling

- PM2 cluster mode distributes requests across workers
- Scale horizontally by increasing container replicas behind a load balancer
- Use health checks (/health) to gate traffic during startup and maintenance
- For Kubernetes, deploy multiple pods behind a Service and Ingress

```mermaid
graph TB
LB["Load Balancer / Ingress"] --> P1["Pod/Container 1"]
LB --> P2["Pod/Container 2"]
LB --> Pn["Pod/Container N"]
P1 --> S1["PM2 Worker 1"]
P1 --> S2["PM2 Worker 2"]
P2 --> S3["PM2 Worker 3"]
Pn --> SN["PM2 Worker N"]
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

**Section sources**

- [src/app.ts:42-44](../../../src/app.ts#L42-L44)
- [docs/architecture/Configuration & Deployment/Production Deployment.md:202-227](../../../docs/architecture/Configuration & Deployment/Production Deployment.md#L202-L227)

### Blue-Green Deployment

- Maintain two identical environments (blue/green)
- Keep half of the fleet healthy and serving traffic
- Deploy new version to idle fleet, validate health
- Switch traffic to new fleet; roll back by switching back if needed

```mermaid
stateDiagram-v2
[*] --> Blue
Blue --> Green : "Switch"
Green --> Blue : "Rollback"
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

**Section sources**

- [docs/architecture/Configuration & Deployment/Production Deployment.md:219-223](../../../docs/architecture/Configuration & Deployment/Production Deployment.md#L219-L223)

### Reverse Proxy, SSL/TLS Termination, and Security Hardening

- Place a reverse proxy (e.g., Nginx, Traefik, or cloud ALB) in front of the service
- Terminate TLS at the proxy; forward to backend on localhost
- Enforce HTTPS-only headers and security headers
- Restrict inbound ports; allow only 443 and health checks
- Use secrets management for environment variables and certificates

[No sources needed since this section provides general guidance]

### Production Server Setup and Node.js Optimization

- Use Node.js LTS (as defined by Dockerfile) for stability
- Optimize heap size and GC via Node flags if needed
- Enable cluster mode for multi-core utilization
- Use PM2 max memory restart thresholds to prevent memory leaks
- Configure Postgres pool size and Redis connection retry strategy

**Section sources**

- [Dockerfile:1-23](../../../Dockerfile#L1-L23)
- [ecosystem.config.json:1-18](../../../ecosystem.config.json#L1-L18)
- [src/config/data-source.ts:61-61](../../../src/config/data-source.ts#L61-L61)
- [src/config/redis.config.ts:15-18](../../../src/config/redis.config.ts#L15-L18)

### Memory Management and Performance Tuning

- Monitor RSS and heap metrics per PM2 worker
- Tune Postgres pool size and statement timeouts
- Use Redis retry strategy and ping verification
- Apply Winston rotation and retention to control disk usage
- Enable Sentry profiling selectively in production

**Section sources**

- [src/config/data-source.ts:61-61](../../../src/config/data-source.ts#L61-L61)
- [src/config/redis.config.ts:15-18](../../../src/config/redis.config.ts#L15-L18)
- [src/config/winston.config.ts:11-18](../../../src/config/winston.config.ts#L11-L18)
- [src/config/sentry.config.ts:16-19](../../../src/config/sentry.config.ts#L16-L19)

### Reverse Proxy and SSL/TLS Termination

- Terminate TLS at the reverse proxy; forward to backend on 127.0.0.1
- Configure health checks against /health
- Enforce security headers and rate limiting at the proxy layer

**Section sources**

- [src/app.ts:42-44](../../../src/app.ts#L42-L44)

### Security Hardening Measures

- Validate all required environment variables at startup
- Remove sensitive data in Sentry beforeSend
- Restrict CORS origins in production
- Use secrets management for credentials
- Scan container images regularly

**Section sources**

- [src/config/env.config.ts:10-74](../../../src/config/env.config.ts#L10-L74)
- [src/config/sentry.config.ts:29-57](../../../src/config/sentry.config.ts#L29-L57)
- [src/app.ts:30-34](../../../src/app.ts#L30-L34)

### Zero-Downtime Deployment Procedures

- Rolling updates: gradually replace containers with new images
- Health checks: readiness and liveness probes
- Blue-green: switch traffic after validating new fleet
- Rollback: switch traffic back to previous fleet

**Section sources**

- [docs/architecture/Configuration & Deployment/Production Deployment.md:348-358](../../../docs/architecture/Configuration & Deployment/Production Deployment.md#L348-L358)

### CI/CD Pipeline Integration and Automation

- Build: multi-stage Docker build, install only production dependencies
- Test: run unit/integration tests in CI before packaging
- Deploy: push image to registry; deploy via orchestrator with health checks
- Rollback: tag images and redeploy on failure

**Section sources**

- [Dockerfile:1-23](../../../Dockerfile#L1-L23)
- [package.json:12-24](../../../package.json#L12-L24)
- [.npmrc:1-2](../../../.npmrc#L1-L2)

### Infrastructure Requirements and Capacity Planning

- CPU: allocate cores proportional to expected concurrency
- Memory: account for Node.js heap, Postgres pool, and Redis
- Storage: logs rotation and retention; persistent volumes for Postgres/Redis data
- Network: allow outbound to AWS services and SMTP providers

**Section sources**

- [src/config/data-source.ts:61-61](../../../src/config/data-source.ts#L61-L61)
- [src/config/winston.config.ts:11-18](../../../src/config/winston.config.ts#L11-L18)
- [docker-compose.yml:21-31](../../../docker-compose.yml#L21-L31)

### Cost Optimization Strategies

- Use spot/preemptible instances for non-critical workloads
- Right-size containers and databases
- Enable compression and rotation to reduce storage costs
- Use managed services (RDS, Elasticache) for operational simplicity

[No sources needed since this section provides general guidance]

### Monitoring, Performance Profiling, and Troubleshooting

- Winston daily rotation with compression and retention
- Sentry error tracking and profiling with sampling
- Health endpoint for uptime monitoring
- Global error handler for consistent error reporting

```mermaid
sequenceDiagram
participant Client as "Client"
participant App as "Express App"
participant MW as "Logging Middleware"
participant GH as "Global Error Handler"
participant W as "Winston"
participant S as "Sentry"
Client->>App : "HTTP Request"
App->>MW : "Invoke middleware"
MW->>W : "Log Request"
MW->>App : "Call next()"
App-->>MW : "Response"
MW->>W : "Log Response (duration)"
App-->>GH : "Error (if thrown)"
GH->>S : "Capture Exception"
GH-->>Client : "Standardized Error Response"
```

**Diagram sources**

- [src/middlewares/logging.middleware.ts:1-55](../../../src/middlewares/logging.middleware.ts#L1-L55)
- [src/config/winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [src/config/sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [src/app.ts:72-73](../../../src/app.ts#L72-L73)

**Section sources**

- [src/config/winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [src/config/sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [src/middlewares/logging.middleware.ts:1-55](../../../src/middlewares/logging.middleware.ts#L1-L55)
- [src/app.ts:42-44](../../../src/app.ts#L42-L44)
- [docs/architecture/Configuration & Deployment/Monitoring & Logging.md:104-131](../../../docs/architecture/Configuration & Deployment/Monitoring & Logging.md#L104-L131)

## Dependency Analysis

The application depends on environment configuration, database, Redis, logging, and error tracking. The server bootstraps these dependencies and starts queue consumers.

```mermaid
graph LR
Env["env.config.ts"] --> DS["data-source.ts"]
Env --> RC["redis.config.ts"]
Env --> SVR["server.ts"]
SVR --> APP["app.ts"]
APP --> LOG["winston.config.ts"]
APP --> SEN["sentry.config.ts"]
SVR --> DS
SVR --> RC
```

**Diagram sources**

- [src/config/env.config.ts:1-198](../../../src/config/env.config.ts#L1-L198)
- [src/config/data-source.ts:1-73](../../../src/config/data-source.ts#L1-L73)
- [src/config/redis.config.ts:1-29](../../../src/config/redis.config.ts#L1-L29)
- [src/server.ts:1-39](../../../src/server.ts#L1-L39)
- [src/app.ts:1-76](../../../src/app.ts#L1-L76)
- [src/config/winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [src/config/sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)

**Section sources**

- [src/config/env.config.ts:1-198](../../../src/config/env.config.ts#L1-L198)
- [src/config/data-source.ts:1-73](../../../src/config/data-source.ts#L1-L73)
- [src/config/redis.config.ts:1-29](../../../src/config/redis.config.ts#L1-L29)
- [src/server.ts:1-39](../../../src/server.ts#L1-L39)
- [src/app.ts:1-76](../../../src/app.ts#L1-L76)

## Performance Considerations

- PM2 clustering: scale instances to match CPU cores; monitor memory per instance and enable restart policies
- Database pooling: adjust pool size and timeouts according to workload; ensure migrations are idempotent
- Redis: use connection retry strategy and monitor latency; consider persistence and replication for high availability
- Logging: daily rotation with compression reduces disk overhead; externalize logs for long-term retention
- Sentry: tune sampling rates to balance observability and cost; enable profiling only when needed
- AWS SDK: reuse clients and configure retry/backoff; limit regions and buckets to reduce latency

**Section sources**

- [docs/architecture/Configuration & Deployment/Configuration & Deployment.md:323-331](../../../docs/architecture/Configuration & Deployment/Configuration & Deployment.md#L323-L331)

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

- [src/config/env.config.ts:10-74](../../../src/config/env.config.ts#L10-L74)
- [src/config/data-source.ts:63-68](../../../src/config/data-source.ts#L63-L68)
- [src/config/redis.config.ts:21-22](../../../src/config/redis.config.ts#L21-L22)
- [src/config/sentry.config.ts:29-57](../../../src/config/sentry.config.ts#L29-L57)
- [src/config/winston.config.ts:11-18](../../../src/config/winston.config.ts#L11-L18)
- [src/app.ts:42-44](../../../src/app.ts#L42-L44)

## Conclusion

The LAL platform is production-ready with PM2 clustering, Docker containerization, and robust observability via Winston and Sentry. By leveraging health checks, blue-green deployments, and a reverse proxy with TLS termination, teams can achieve zero-downtime releases. Proper environment validation, logging rotation, and Redis retry strategies ensure reliability. With careful capacity planning and cost optimization, the platform scales efficiently across containerized environments.

## Appendices

### Environment Variables Reference

- Required variables include application port and environment, database credentials, JWT secret and expiry, Redis URL/host/port/password, SMTP credentials, OAuth settings, encryption key, AWS S3 and Rekognition configuration, and CloudFront URL.

**Section sources**

- [src/config/env.config.ts:10-67](../../../src/config/env.config.ts#L10-L67)

### Health Endpoint

- The application exposes a GET /health endpoint returning environment status for uptime monitoring and load balancer health checks.

**Section sources**

- [src/app.ts:42-44](../../../src/app.ts#L42-L44)

### Logging Configuration

- Winston rotates logs daily, compresses archives, and retains logs for a defined period. Console transport includes colored formatting; file transport writes to logs directory.

**Section sources**

- [src/config/winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)

### Error Tracking and Profiling

- Sentry is initialized with automatic integrations, environment-aware sampling rates, and beforeSend filtering to redact sensitive data.

**Section sources**

- [src/config/sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)

### Container and Orchestration

- Multi-stage Docker build produces a minimal runtime image. docker-compose defines services for the backend, Postgres, and Redis with persistent volumes.

**Section sources**

- [Dockerfile:1-23](../../../Dockerfile#L1-L23)
- [docker-compose.yml:1-36](../../../docker-compose.yml#L1-L36)
