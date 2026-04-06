# Monitoring & Logging

<cite>
**Referenced Files in This Document**
- [winston.config.ts](../../../src/config/winston.config.ts)
- [logging.middleware.ts](../../../src/middlewares/logging.middleware.ts)
- [sentry.config.ts](../../../src/config/sentry.config.ts)
- [sentry.ts](../../../src/sentry.ts)
- [global.middleware.ts](../../../src/middlewares/global.middleware.ts)
- [env.config.ts](../../../src/config/env.config.ts)
- [app.ts](../../../src/app.ts)
- [server.ts](../../../src/server.ts)
- [package.json](../../../package.json)
- [Monitoring & Logging.md](../../../docs/architecture/Configuration & Deployment/Monitoring & Logging.md)
- [Development.md](../../../docs/development/Development.md)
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

This document provides comprehensive monitoring and logging guidance for the LAL platform. It covers Winston logging configuration, log levels, transports, formatting, and rotation policies; structured logging practices; log aggregation and centralized logging solutions; Sentry error tracking integration including error reporting, performance monitoring, and alerting configuration; application metrics collection, health check endpoints, and system monitoring dashboards; practical examples of log configuration, error handling patterns, and monitoring setup; log retention policies, log analysis tools, and troubleshooting workflows; production monitoring best practices, alerting thresholds, and incident response procedures; and integration with cloud monitoring services and observability platforms.

## Project Structure

The monitoring and logging stack is implemented across configuration, middleware, and application bootstrap files:

- Winston logger configuration defines transports, formatting, and rotation.
- A logging middleware captures request/response details and writes structured logs.
- Sentry initialization configures error tracking, performance tracing, and filtering.
- Global error middleware integrates Sentry reporting and standardized error responses.
- Environment configuration exposes runtime settings for logging and monitoring.
- Application bootstrap initializes Sentry and starts the HTTP server.

```mermaid
graph TB
subgraph "Application"
A["Express App<br/>app.ts"]
M["Logging Middleware<br/>logging.middleware.ts"]
G["Global Error Handler<br/>global.middleware.ts"]
end
subgraph "Logging"
W["Winston Logger Config<br/>winston.config.ts"]
end
subgraph "Error Tracking & Perf"
S["Sentry Config<br/>sentry.config.ts"]
ST["Sentry Utility<br/>sentry.ts"]
end
subgraph "Runtime"
E["Environment Config<br/>env.config.ts"]
SVR["Server Bootstrap<br/>server.ts"]
end
A --> M
A --> G
M --> W
G --> ST
ST --> S
SVR --> S
SVR --> A
E --> S
E --> W
```

**Diagram sources**

- [app.ts:1-68](../../../src/app.ts#L1-L68)
- [logging.middleware.ts:1-55](../../../src/middlewares/logging.middleware.ts#L1-L55)
- [global.middleware.ts:1-58](../../../src/middlewares/global.middleware.ts#L1-L58)
- [winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [sentry.ts:1-68](../../../src/sentry.ts#L1-L68)
- [env.config.ts:1-156](../../../src/config/env.config.ts#L1-L156)
- [server.ts:1-37](../../../src/server.ts#L1-L37)

**Section sources**

- [app.ts:1-68](../../../src/app.ts#L1-L68)
- [env.config.ts:1-156](../../../src/config/env.config.ts#L1-L156)
- [server.ts:1-37](../../../src/server.ts#L1-L37)

## Core Components

- Winston logger: Creates a logger with console and daily-rotate file transports, timestamp formatting, and a concise log format. It rotates logs daily, compresses archives, limits file size, and retains logs for a defined period.
- Logging middleware: Intercepts incoming requests and outgoing responses, computes duration, and logs structured request/response bodies with clear dividers.
- Sentry configuration: Initializes Sentry with automatic integrations, sampling rates, privacy controls, and beforeSend filtering to redact sensitive data.
- Sentry utility: Attaches user context, tags, breadcrumbs, and request/device/error contexts to Sentry scope before capturing exceptions.
- Global error handler: Standardizes error responses, logs to Sentry, and ensures consistent client feedback.
- Environment configuration: Defines environment variables for logging and monitoring, including Sentry DSN and environment name.

**Section sources**

- [winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [logging.middleware.ts:1-55](../../../src/middlewares/logging.middleware.ts#L1-L55)
- [sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [sentry.ts:1-68](../../../src/sentry.ts#L1-L68)
- [global.middleware.ts:1-58](../../../src/middlewares/global.middleware.ts#L1-L58)
- [env.config.ts:1-156](../../../src/config/env.config.ts#L1-L156)

## Architecture Overview

The monitoring pipeline integrates Winston for local logging and Sentry for centralized error tracking and performance profiling. The logging middleware wraps request/response cycles, while the global error handler ensures all unhandled errors are captured and reported.

```mermaid
sequenceDiagram
participant Client as "Client"
participant App as "Express App"
participant MW as "Logging Middleware"
participant GW as "Global Error Handler"
participant W as "Winston Logger"
participant S as "Sentry"
Client->>App : "HTTP Request"
App->>MW : "Invoke middleware"
MW->>W : "Log Request"
MW->>App : "Call next()"
App-->>MW : "Response via overridden res.send"
MW->>W : "Log Response (duration)"
App-->>GW : "Error (if thrown)"
GW->>S : "Capture Exception"
GW-->>Client : "Standardized Error Response"
```

**Diagram sources**

- [logging.middleware.ts:1-55](../../../src/middlewares/logging.middleware.ts#L1-L55)
- [global.middleware.ts:1-58](../../../src/middlewares/global.middleware.ts#L1-L58)
- [winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [sentry.ts:1-68](../../../src/sentry.ts#L1-L68)

## Detailed Component Analysis

### Winston Logging Configuration

- Transport configuration:
  - Console transport with colored formatting for local development.
  - Daily rotate file transport writing to the logs directory with date-patterned filenames.
- Formatting:
  - Timestamp formatting and a concise log format combining timestamp and level.
- Rotation and retention:
  - Rotates logs daily.
  - Compresses archived logs.
  - Limits individual file size and retains logs for a defined period.

```mermaid
flowchart TD
Start(["Logger Initialization"]) --> TConsole["Console Transport"]
Start --> TFile["Daily Rotate File Transport"]
TConsole --> Fmt["Timestamp + Log Format"]
TFile --> Fmt
Fmt --> Rotate["Daily Rotation<br/>Compression Archive<br/>Size Limit<br/>Retention Period"]
Rotate --> Output["Write Logs"]
```

**Diagram sources**

- [winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)

**Section sources**

- [winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)

### Logging Middleware Implementation

- Captures request metadata (method, URL, headers, body).
- Overrides response.send to intercept response body, compute duration, and log response details.
- Uses structured JSON formatting and clear section dividers for readability.

```mermaid
sequenceDiagram
participant Req as "Incoming Request"
participant MW as "Logging Middleware"
participant Res as "Response"
participant W as "Winston Logger"
Req->>MW : "Headers + Body"
MW->>W : "Log Request"
MW->>Res : "Override send()"
Res-->>MW : "Finalize with body/status"
MW->>W : "Log Response (duration, body)"
```

**Diagram sources**

- [logging.middleware.ts:1-55](../../../src/middlewares/logging.middleware.ts#L1-L55)

**Section sources**

- [logging.middleware.ts:1-55](../../../src/middlewares/logging.middleware.ts#L1-L55)

### Sentry Error Tracking Setup

- Initialization:
  - DSN, environment, release, and privacy settings.
  - Sampling rates for transactions and profiling differ by environment.
  - Integrations include HTTP request tracking and Express instrumentation.
- Filtering:
  - Removes sensitive headers and fields from request payloads.
- Context and tagging:
  - Attaches user ID, device info, request context, and custom tags.
  - Adds breadcrumbs for error categorization.

```mermaid
flowchart TD
Init["Sentry.init"] --> Int["Integrations<br/>HTTP + Express"]
Init --> Sample["Traces & Profiles Sample Rate"]
Init --> Filter["beforeSend<br/>Remove Sensitive Data"]
Capture["logToSentry(err, req)"] --> Scope["Attach User/Tags/Breadcrumbs/Context"]
Scope --> Send["captureException"]
```

**Diagram sources**

- [sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [sentry.ts:1-68](../../../src/sentry.ts#L1-L68)

**Section sources**

- [sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [sentry.ts:1-68](../../../src/sentry.ts#L1-L68)

### Global Error Handler and Audit Logging

- Standardizes error responses with success flag, status, and error message.
- Invokes Sentry logging with request context and tags.
- Ensures consistent error reporting and audit trail via Sentry events.

```mermaid
flowchart TD
EH["Global Error Handler"] --> Sentry["logToSentry(err, req)"]
Sentry --> Scope["Attach Context & Tags"]
Scope --> Report["captureException"]
EH --> Resp["JSON Error Response"]
```

**Diagram sources**

- [global.middleware.ts:1-58](../../../src/middlewares/global.middleware.ts#L1-L58)
- [sentry.ts:1-68](../../../src/sentry.ts#L1-L68)

**Section sources**

- [global.middleware.ts:1-58](../../../src/middlewares/global.middleware.ts#L1-L58)

### Environment Configuration and Runtime

- Validates required environment variables and sets up process lifecycle hooks.
- Exposes environment-specific settings for logging and monitoring, including Sentry DSN and environment name.

**Section sources**

- [env.config.ts:1-156](../../../src/config/env.config.ts#L1-L156)

## Dependency Analysis

- Winston depends on winston and winston-daily-rotate-file for transport and rotation.
- Sentry depends on @sentry/node and @sentry/profiling-node for error tracking and profiling.
- Application bootstrap initializes Sentry and starts the HTTP server.

```mermaid
graph LR
Pkg["package.json"] --> Winston["@sentry/node"]
Pkg --> Profiling["@sentry/profiling-node"]
Pkg --> WinstonDep["winston"]
Pkg --> Rotate["winston-daily-rotate-file"]
SConf["sentry.config.ts"] --> Winston
SConf --> Profiling
WConf["winston.config.ts"] --> WinstonDep
WConf --> Rotate
```

**Diagram sources**

- [package.json:29-61](../../../package.json#L29-L61)
- [sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)

**Section sources**

- [package.json:29-61](../../../package.json#L29-L61)

## Performance Considerations

- Sampling rates:
  - Transactions and profiling sampling are environment-aware, reducing overhead in production while enabling insights in development.
- Filtering:
  - beforeSend removes sensitive data to minimize risk and payload size.
- Logging overhead:
  - Structured logging with JSON formatting is efficient; avoid excessive logging in hot paths.
- Transport selection:
  - Console transport is suitable for local development; daily rotate file transport is appropriate for production durability and rotation.

## Troubleshooting Guide

- Verify environment variables:
  - Ensure required variables are present and correct, including Sentry DSN and environment.
- Sentry events:
  - Confirm initialization logs and check that beforeSend filters are applied.
- Winston logs:
  - Confirm logs directory exists and permissions allow file creation; verify rotation and retention settings.
- Error handling:
  - Validate global error handler is registered to capture unhandled exceptions and rejections.

**Section sources**

- [env.config.ts:1-156](../../../src/config/env.config.ts#L1-L156)
- [sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [global.middleware.ts:1-58](../../../src/middlewares/global.middleware.ts#L1-L58)

## Conclusion

The LAL platform employs a robust monitoring and logging stack. Winston provides reliable, rotated file logging with structured formatting, while Sentry centralizes error tracking, performance profiling, and contextual enrichment. The logging middleware and global error handler ensure comprehensive observability and consistent error reporting. Proper environment configuration and filtering help maintain compliance and reduce risk.

## Appendices

### Log Levels and Structured Logging Practices

- Winston level: configured to a practical default for production.
- Structured logging: request/response logs include method, URL, headers, body, status, and duration.
- Audit logging: request/response pairs are separated by clear dividers and formatted for readability.

**Section sources**

- [winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [logging.middleware.ts:1-55](../../../src/middlewares/logging.middleware.ts#L1-L55)

### Sentry Sampling and Alerting

- Sampling rates:
  - Transactions and profiling sampling are environment-aware.
- Alerting:
  - Configure Sentry alerts for error volume, latency, and availability thresholds.

**Section sources**

- [sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)
- [Development.md:302-326](../../../docs/development/Development.md#L302-L326)

### Log Rotation, Storage, and Retention

- Rotation:
  - Daily rotation with date-patterned filenames.
- Compression:
  - Archived logs are compressed.
- Size limit:
  - Individual file size capped to control disk usage.
- Retention:
  - Logs retained for a defined period.

**Section sources**

- [winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)

### Log Aggregation Pipelines

- Local aggregation:
  - Centralize logs from multiple instances to a shared filesystem or log collector.
- Cloud aggregation:
  - Forward logs to cloud logging services for indexing and querying.
- Correlation:
  - Use request IDs and trace IDs to correlate logs across services.

### Examples and Patterns

- Custom log formats:
  - Use Winston’s formatting combinators to adapt timestamps and levels.
- Error reporting patterns:
  - Attach user context, tags, breadcrumbs, and request/device/error contexts before capturing exceptions.
- Monitoring dashboards:
  - Build dashboards for error rates, latency, throughput, and resource utilization using Sentry and log analytics.

**Section sources**

- [sentry.ts:1-68](../../../src/sentry.ts#L1-L68)
- [sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)

### Request Tracing and Audit Logging

- Request tracing:
  - Sentry integrates with Express to auto-trace requests and attach spans.
- Audit logging:
  - Logging middleware records request/response pairs with timing for audit trails.

**Section sources**

- [logging.middleware.ts:1-55](../../../src/middlewares/logging.middleware.ts#L1-L55)
- [sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)

### Log Analysis and System Health Monitoring

- Log analysis:
  - Parse structured logs to extract metrics such as error rates and response times.
- System health:
  - Monitor application health endpoints and integrate with uptime monitoring services.

**Section sources**

- [app.ts:37-40](../../../src/app.ts#L37-L40)

### Compliance and Security Considerations

- Data minimization:
  - Filter sensitive fields and headers before sending events to Sentry.
- Privacy:
  - Review and adjust PII settings according to policy.
- Access control:
  - Restrict access to logs and Sentry credentials; enforce least privilege.

**Section sources**

- [sentry.config.ts:1-73](../../../src/config/sentry.config.ts#L1-L73)

### Practical Configuration References

- Winston configuration file path: [winston.config.ts](../../../src/config/winston.config.ts)
- Logging middleware file path: [logging.middleware.ts](../../../src/middlewares/logging.middleware.ts)
- Sentry configuration file path: [sentry.config.ts](../../../src/config/sentry.config.ts)
- Sentry utility file path: [sentry.ts](../../../src/sentry.ts)
- Global error handler file path: [global.middleware.ts](../../../src/middlewares/global.middleware.ts)
- Environment configuration file path: [env.config.ts](../../../src/config/env.config.ts)
- Application bootstrap file path: [server.ts](../../../src/server.ts)
- Package dependencies file path: [package.json](../../../package.json)
