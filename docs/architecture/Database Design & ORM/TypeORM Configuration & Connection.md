# TypeORM Configuration & Connection

<cite>
**Referenced Files in This Document**
- [data-source.ts](../../../src/config/data-source.ts)
- [env.config.ts](../../../src/config/env.config.ts)
- [server.ts](../../../src/server.ts)
- [package.json](../../../package.json)
- [1768558636088-InsertDefaultRoles.ts](../../../migrations/1768558636088-InsertDefaultRoles.ts)
- [1768977983637-InsertInitialPrompts.ts](../../../migrations/1768977983637-InsertInitialPrompts.ts)
- [winston.config.ts](../../../src/config/winston.config.ts)
- [sentry.config.ts](../../../src/config/sentry.config.ts)
- [redis.config.ts](../../../src/config/redis.config.ts)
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

This document explains the TypeORM configuration and database connection management for the project. It covers the AppDataSource setup for PostgreSQL, environment-based configuration loading, connection string management, entity registration, automatic synchronization, production versus development differences, connection pooling, SSL settings, migration and subscriber configuration, and TypeORM CLI integration. It also provides troubleshooting guidance and best practices for reliable database connectivity across environments.

## Project Structure

The database configuration centers around a single TypeORM DataSource definition and supporting environment configuration. The server initializes the DataSource at startup and integrates logging and monitoring.

```mermaid
graph TB
subgraph "Server Startup"
S["src/server.ts"]
end
subgraph "ORM Config"
DS["src/config/data-source.ts"]
EC["src/config/env.config.ts"]
end
subgraph "Entities"
E1["User Model"]
E2["Role Model"]
E3["Match Model"]
E4["Conversation Model"]
E5["Message Model"]
E6["Notification Model"]
E7["Reaction Model"]
E8["UserProfile Model"]
E9["UserPhoto Model"]
E10["Prompt Model"]
E11["UserPrompt Model"]
E12["Interest Model"]
E13["Language Model"]
E14["DatingPreference Model"]
E15["LifestylePreference Model"]
E16["BlockedUser Model"]
E17["RemovedUser Model"]
E18["Announcement Model"]
E19["Report Model"]
E20["Subscription Model"]
E21["NotificationToken Model"]
end
subgraph "Logging & Monitoring"
WL["src/config/winston.config.ts"]
SE["src/config/sentry.config.ts"]
end
subgraph "Other Services"
RD["src/config/redis.config.ts"]
end
subgraph "Migrations"
MIG["migrations/*.ts"]
end
S --> DS
DS --> EC
DS --> E1
DS --> E2
DS --> E3
DS --> E4
DS --> E5
DS --> E6
DS --> E7
DS --> E8
DS --> E9
DS --> E10
DS --> E11
DS --> E12
DS --> E13
DS --> E14
DS --> E15
DS --> E16
DS --> E17
DS --> E18
DS --> E19
DS --> E20
DS --> E21
DS --> MIG
S --> WL
S --> SE
S --> RD
```

**Diagram sources**

- [server.ts:1-39](../../../src/server.ts#L1-L39)
- [data-source.ts:1-80](../../../src/config/data-source.ts#L1-L80)
- [env.config.ts:1-198](../../../src/config/env.config.ts#L1-L198)
- [winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [redis.config.ts:1-29](../../../src/config/redis.config.ts#L1-L29)
- [1768558636088-InsertDefaultRoles.ts:1-20](../../../migrations/1768558636088-InsertDefaultRoles.ts#L1-L20)
- [1768977983637-InsertInitialPrompts.ts:1-43](../../../migrations/1768977983637-InsertInitialPrompts.ts#L1-L43)

**Section sources**

- [data-source.ts:1-80](../../../src/config/data-source.ts#L1-L80)
- [env.config.ts:1-198](../../../src/config/env.config.ts#L1-L198)
- [server.ts:1-39](../../../src/server.ts#L1-L39)

## Core Components

- AppDataSource: Defines PostgreSQL connection, entity list, pool size, SSL, migrations, and subscribers.
- Environment loader: Centralizes environment validation and parsing for database and other services.
- Server bootstrap: Initializes the DataSource, connects Redis, starts the HTTP server, and consumes queues.
- Migrations: Stored under migrations/ with TypeScript sources for development and compiled JS for production.

Key configuration highlights:

- PostgreSQL connection via separate host/port/username/password/database keys and a unified DATABASE_URL.
- Pool size set to 20; optional extra pool settings are present but commented.
- synchronize enabled for development convenience.
- SSL configured with rejectUnauthorized disabled.
- Migrations path differs by environment (compiled JS in production, TS in development).
- Subscribers array is empty.

**Section sources**

- [data-source.ts:27-69](../../../src/config/data-source.ts#L27-L69)
- [env.config.ts:90-98](../../../src/config/env.config.ts#L90-L98)
- [server.ts:24-36](../../../src/server.ts#L24-L36)
- [package.json:19-24](../../../package.json#L19-L24)

## Architecture Overview

The runtime connection lifecycle is initiated by the server, which initializes the DataSource and proceeds with Redis and HTTP server startup. Logging and monitoring are initialized early to capture connection and operational events.

```mermaid
sequenceDiagram
participant Boot as "src/server.ts"
participant DS as "AppDataSource (data-source.ts)"
participant PG as "PostgreSQL"
participant Redis as "Redis (redis.config.ts)"
participant HTTP as "HTTP Server"
Boot->>DS : initialize()
DS->>PG : Connect using host/port/db/user/pass
PG-->>DS : Connection OK
DS-->>Boot : Initialization success
Boot->>Redis : connectRedis()
Redis-->>Boot : Ready
Boot->>HTTP : listen(PORT)
HTTP-->>Boot : Running
```

**Diagram sources**

- [server.ts:24-36](../../../src/server.ts#L24-L36)
- [data-source.ts:27-69](../../../src/config/data-source.ts#L27-L69)
- [redis.config.ts:20-22](../../../src/config/redis.config.ts#L20-L22)

## Detailed Component Analysis

### AppDataSource Configuration

- Type: PostgreSQL
- Connection parameters: host, port, username, password, database
- Entities: Explicitly registered list covering all domain models
- Pool size: 20
- Optional extra pool settings: commented examples for max/min/idle/connection timeouts
- synchronize: true (development-friendly)
- SSL: rejectUnauthorized false
- Migrations: path depends on environment (JS in production, TS in development)
- Subscribers: none

Operational behavior:

- Initialization occurs at server boot.
- On failure, the server logs a DB Connection error and exits the process.

Environment overrides:

- DATABASE_URL is available for connection string usage.
- DB_HOST/DB_PORT/DB_USERNAME/DB_PASSWORD/DB_DATABASE are used for structured parameters.

Production vs development:

- Environment flag determines migrations path selection.
- Logging and monitoring sampling rates differ by environment.

**Section sources**

- [data-source.ts:27-69](../../../src/config/data-source.ts#L27-L69)
- [env.config.ts:90-98](../../../src/config/env.config.ts#L90-L98)
- [server.ts:24-36](../../../src/server.ts#L24-L36)

### Environment-Based Configuration Loading

- Required environment variables validated at startup.
- Database configuration supports two modes:
  - Structured keys: DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE
  - Single DATABASE_URL connection string
- Additional safety handlers for uncaught exceptions and rejections.

Best practices:

- Prefer DATABASE_URL for managed databases (e.g., cloud providers).
- Keep DB\_\* keys for local/dev setups or when DATABASE_URL is unavailable.

**Section sources**

- [env.config.ts:10-49](../../../src/config/env.config.ts#L10-L49)
- [env.config.ts:90-98](../../../src/config/env.config.ts#L90-L98)
- [env.config.ts:55-77](../../../src/config/env.config.ts#L55-L77)

### Connection String Management

- DATABASE_URL is exposed for use with AppDataSource.url.
- Current configuration uses structured DB\_\* parameters instead of url.
- The commented line indicates url usage is supported.

Recommendation:

- For cloud-hosted Postgres (e.g., RDS, Supabase), use DATABASE_URL to leverage provider-specific features and certs.

**Section sources**

- [data-source.ts](../../../src/config/data-source.ts#L29)
- [env.config.ts](../../../src/config/env.config.ts#L92)
- [env.config.ts:90-98](../../../src/config/env.config.ts#L90-L98)

### Entity Registration Patterns

- Entities are imported and listed explicitly in AppDataSource.entities.
- This pattern ensures TypeORM manages schema and queries for all domain entities.

**Section sources**

- [data-source.ts:35-53](../../../src/config/data-source.ts#L35-L53)

### Automatic Synchronization Settings

- synchronize: true is enabled.
- Implications:
  - Convenient for rapid iteration in development.
  - Not recommended for production due to potential data loss and lack of schema control.

Recommendation:

- Disable synchronize in production and rely on migrations for schema changes.

**Section sources**

- [data-source.ts](../../../src/config/data-source.ts#L62)

### Production vs Development Configurations

- Migrations path selection:
  - Production: migrations/\*.js (compiled)
  - Development: migrations/\*.ts (TypeScript)
- SSL behavior:
  - rejectUnauthorized: false is set; adjust to true and manage CA certificates in production.
- Logging and monitoring:
  - Winston rotates logs daily with compression and retention.
  - Sentry initialized with environment-aware sampling and filtering.

**Section sources**

- [data-source.ts:67-68](../../../src/config/data-source.ts#L67-L68)
- [data-source.ts:63-65](../../../src/config/data-source.ts#L63-L65)
- [winston.config.ts:10-18](../../../src/config/winston.config.ts#L10-L18)
- [sentry.config.ts:15-19](../../../src/config/sentry.config.ts#L15-L19)

### Connection Pooling Strategies

- Pool size: 20
- Optional extra pool settings are present as commented examples:
  - max/min pool sizes
  - idle timeout
  - connection acquisition timeout
- Recommendation:
  - Tune poolSize and extra settings based on workload and database limits.
  - Monitor connection usage and adjust timeouts to prevent deadlocks and slow queries.

**Section sources**

- [data-source.ts:54-60](../../../src/config/data-source.ts#L54-L60)

### Timeout Configurations

- No explicit query timeout is set in the DataSource.
- Consider adding queryTimeout and migrationTimeout for long-running operations.
- Connection-level timeouts can be configured via extra settings.

**Section sources**

- [data-source.ts:54-60](../../../src/config/data-source.ts#L54-L60)

### Error Handling Mechanisms

- DataSource initialization errors are caught and logged by the server.
- Environment module registers handlers for uncaught exceptions and unhandled rejections.
- Redis client emits connect/error events for visibility.

**Section sources**

- [server.ts](../../../src/server.ts#L36)
- [env.config.ts:69-77](../../../src/config/env.config.ts#L69-L77)
- [redis.config.ts:17-18](../../../src/config/redis.config.ts#L17-L18)

### Database Migration Setup

- Migrations are stored under migrations/.
- Two example migrations demonstrate inserts and index additions.
- CLI scripts in package.json integrate with TypeORM CLI:
  - migrate:generate
  - migrate:run
  - migrate:revert
- DataSource migrations path is environment-aware.

```mermaid
flowchart TD
Start(["Run Migration Script"]) --> DetectEnv["Detect Environment"]
DetectEnv --> Dev{"Development?"}
Dev --> |Yes| UseTS["Use migrations/*.ts"]
Dev --> |No| UseJS["Use migrations/*.js"]
UseTS --> CLI["typeorm-ts-node-commonjs migration:*"]
UseJS --> CLI
CLI --> Apply["Apply Migration(s)"]
Apply --> End(["Done"])
```

**Diagram sources**

- [data-source.ts](../../../src/config/data-source.ts#L67)
- [package.json:19-24](../../../package.json#L19-L24)
- [1768558636088-InsertDefaultRoles.ts:1-20](../../../migrations/1768558636088-InsertDefaultRoles.ts#L1-L20)

**Section sources**

- [data-source.ts](../../../src/config/data-source.ts#L67)
- [package.json:19-24](../../../package.json#L19-L24)
- [1768558636088-InsertDefaultRoles.ts:1-20](../../../migrations/1768558636088-InsertDefaultRoles.ts#L1-L20)
- [1768977983637-InsertInitialPrompts.ts:1-43](../../../migrations/1768977983637-InsertInitialPrompts.ts#L1-L43)

### Subscriber Configuration

- AppDataSource.subscribers is an empty array.
- Subscribers are used for ORM lifecycle events; leave as empty unless needed.

**Section sources**

- [data-source.ts](../../../src/config/data-source.ts#L68)

### TypeORM CLI Integration

- Scripts:
  - typeorm: "typeorm-ts-node-commonjs"
  - migrate:create
  - migrate:generate
  - migrate:run
  - migrate:revert
- These scripts enable generating and applying migrations using the configured DataSource.

**Section sources**

- [package.json:19-24](../../../package.json#L19-L24)
- [data-source.ts](../../../src/config/data-source.ts#L67)

## Dependency Analysis

- AppDataSource depends on:
  - Environment configuration for DB credentials
  - Entities for schema and query generation
  - Migrations for schema evolution
- Server depends on AppDataSource initialization before starting HTTP and queue consumers.
- Logging and monitoring are initialized alongside the server.

```mermaid
graph LR
EC["env.config.ts"] --> DS["data-source.ts"]
ENV[".env"] --> EC
DS --> ENT["Entity Models"]
DS --> MIG["migrations/*"]
SV["server.ts"] --> DS
SV --> LOG["winston.config.ts"]
SV --> MON["sentry.config.ts"]
SV --> RED["redis.config.ts"]
```

**Diagram sources**

- [env.config.ts:90-98](../../../src/config/env.config.ts#L90-L98)
- [data-source.ts:35-53](../../../src/config/data-source.ts#L35-L53)
- [data-source.ts](../../../src/config/data-source.ts#L67)
- [server.ts:24-36](../../../src/server.ts#L24-L36)
- [winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [redis.config.ts:1-29](../../../src/config/redis.config.ts#L1-L29)

**Section sources**

- [data-source.ts:27-69](../../../src/config/data-source.ts#L27-L69)
- [env.config.ts:90-98](../../../src/config/env.config.ts#L90-L98)
- [server.ts:24-36](../../../src/server.ts#L24-L36)

## Performance Considerations

- Pool sizing:
  - Start with poolSize 20; adjust based on concurrent workload and database capacity.
- SSL/TLS:
  - In production, set rejectUnauthorized to true and configure proper certificate validation.
- Synchronize:
  - Keep synchronize true only in development; disable in staging/production.
- Timeouts:
  - Add queryTimeout and migrationTimeout to avoid hanging operations.
- Monitoring:
  - Use Sentry for error tracking and Winston for structured logs; correlate DB errors with logs.

## Troubleshooting Guide

Common issues and resolutions:

- Connection refused or invalid credentials:
  - Verify DB_HOST/DB_PORT/DB_USERNAME/DB_PASSWORD/DB_DATABASE or DATABASE_URL.
  - Confirm network access and firewall rules to the database endpoint.
- SSL handshake failures:
  - In development, rejectUnauthorized false avoids cert issues; in production, fix CA chain or set rejectUnauthorized true.
- Synchronization conflicts:
  - Disable synchronize in production and rely on migrations.
- Migration errors:
  - Ensure migrations path matches environment (JS for production, TS for development).
  - Use migrate:generate and migrate:run scripts to apply changes.
- Initialization failures:
  - Check server logs for DB Connection error and review environment variables and connectivity.

**Section sources**

- [data-source.ts:63-65](../../../src/config/data-source.ts#L63-L65)
- [data-source.ts:67-68](../../../src/config/data-source.ts#L67-L68)
- [server.ts](../../../src/server.ts#L36)
- [env.config.ts:10-49](../../../src/config/env.config.ts#L10-L49)

## Conclusion

The project's TypeORM setup provides a clear, environment-driven PostgreSQL configuration with explicit entity registration, a production-aware migration path, and robust server initialization. For production readiness, disable synchronize, harden SSL, tune pool settings, and manage migrations exclusively via CLI scripts. Combine these practices with logging and monitoring for resilient database connectivity across environments.

## Appendices

### Appendix A: Environment Variables Reference

- Database:
  - DATABASE_URL (connection string)
  - DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE (structured parameters)
- Application:
  - PORT, NODE_ENV

**Section sources**

- [env.config.ts:15-42](../../../src/config/env.config.ts#L15-L42)
- [env.config.ts:90-98](../../../src/config/env.config.ts#L90-L98)

### Appendix B: DataSource Options Summary

- type: postgres
- host, port, username, password, database
- entities: list of domain models
- poolSize: 20
- synchronize: true
- ssl: rejectUnauthorized false
- migrations: environment-aware path
- subscribers: []

**Section sources**

- [data-source.ts:27-69](../../../src/config/data-source.ts#L27-L69)
