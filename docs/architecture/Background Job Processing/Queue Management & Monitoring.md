# Queue Management & Monitoring

<cite>
**Referenced Files in This Document**
- [redis.config.ts](../../../src/config/redis.config.ts)
- [env.config.ts](../../../src/config/env.config.ts)
- [message.queue.ts](../../../src/queues/message/message.queue.ts)
- [message.consumer.ts](../../../src/queues/message/message.consumer.ts)
- [message.producer.ts](../../../src/queues/message/message.producer.ts)
- [notification.queue.ts](../../../src/queues/notification/notification.queue.ts)
- [notification.consumer.ts](../../../src/queues/notification/notification.consumer.ts)
- [notification.producer.ts](../../../src/queues/notification/notification.producer.ts)
- [factory.ts](../../../src/queues/notification/factory.ts)
- [notification.handlers.ts](../../../src/queues/notification/notification.handlers.ts)
- [announcement.queue.ts](../../../src/queues/announcement/announcement.queue.ts)
- [announcement.consumer.ts](../../../src/queues/announcement/announcement.consumer.ts)
- [logging.middleware.ts](../../../src/middlewares/logging.middleware.ts)
- [winston.config.ts](../../../src/config/winston.config.ts)
- [sentry.ts](../../../src/sentry.ts)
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

This document explains the queue management and monitoring capabilities implemented in the system. It covers Redis connection configuration, queue definitions and producers/consumers, worker pool management, rate limiting, and logging and error reporting integration. It also outlines strategies for monitoring queue length, processing latency, and failure rates, along with operational guidance for scaling, load balancing, maintenance, backups, and recovery.

## Project Structure

The queue subsystem is organized by domain (message, notification, announcement), each with its own producer, queue definition, and consumer. Shared configuration for Redis and environment variables centralizes connectivity and runtime behavior. Logging and error reporting are integrated via Winston and Sentry.

```mermaid
graph TB
subgraph "Config"
ENV["env.config.ts"]
RCFG["redis.config.ts"]
end
subgraph "Message Queue"
MQDEF["message.queue.ts"]
MP["message.producer.ts"]
MC["message.consumer.ts"]
end
subgraph "Notification Queue"
NQDEF["notification.queue.ts"]
NP["notification.producer.ts"]
NC["notification.consumer.ts"]
NHF["factory.ts"]
NHS["notification.handlers.ts"]
end
subgraph "Announcement Queue"
AQDEF["announcement.queue.ts"]
AC["announcement.consumer.ts"]
end
subgraph "Logging & Error Reporting"
LOGMW["logging.middleware.ts"]
WINST["winston.config.ts"]
SENTRY["sentry.ts"]
end
ENV --> RCFG
RCFG --> MQDEF
RCFG --> NQDEF
RCFG --> AQDEF
MP --> MQDEF
MC --> MQDEF
NP --> NQDEF
NC --> NQDEF
NC --> NHF
NHF --> NHS
AC --> AQDEF
LOGMW --> WINST
SENTRY --> WINST
```

**Diagram sources**

- [env.config.ts:106-111](../../../src/config/env.config.ts#L106-L111)
- [redis.config.ts:4-7](../../../src/config/redis.config.ts#L4-L7)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts:1-132](../../../src/queues/announcement/announcement.consumer.ts#L1-L132)
- [logging.middleware.ts:1-55](../../../src/middlewares/logging.middleware.ts#L1-L55)
- [winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [sentry.ts:1-68](../../../src/sentry.ts#L1-L68)

**Section sources**

- [env.config.ts:106-111](../../../src/config/env.config.ts#L106-L111)
- [redis.config.ts:4-7](../../../src/config/redis.config.ts#L4-L7)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [logging.middleware.ts:1-55](../../../src/middlewares/logging.middleware.ts#L1-L55)
- [winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [sentry.ts:1-68](../../../src/sentry.ts#L1-L68)

## Core Components

- Redis connection configuration: centralized host/port or URL with retry strategy and lifecycle hooks.
- Queue definitions: BullMQ queues per domain with default job options (attempts, backoff, retention).
- Producers: batch-aware producers for message ingestion; notification producer emits typed payloads.
- Consumers: workers per queue with concurrency, locking, and optional rate limiting; event handlers for lifecycle and errors.
- Handlers and factory: notification channel resolution and execution pipeline.
- Logging and error reporting: request/response logging, Winston file rotation, and Sentry capture.

**Section sources**

- [redis.config.ts:9-24](../../../src/config/redis.config.ts#L9-L24)
- [message.queue.ts:4-12](../../../src/queues/message/message.queue.ts#L4-L12)
- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [announcement.queue.ts:4-12](../../../src/queues/announcement/announcement.queue.ts#L4-L12)
- [message.producer.ts:10-38](../../../src/queues/message/message.producer.ts#L10-L38)
- [notification.producer.ts:14-18](../../../src/queues/notification/notification.producer.ts#L14-L18)
- [message.consumer.ts:8-23](../../../src/queues/message/message.consumer.ts#L8-L23)
- [notification.consumer.ts:9-27](../../../src/queues/notification/notification.consumer.ts#L9-L27)
- [announcement.consumer.ts:12-29](../../../src/queues/announcement/announcement.consumer.ts#L12-L29)
- [factory.ts:9-28](../../../src/queues/notification/factory.ts#L9-L28)
- [notification.handlers.ts:10-46](../../../src/queues/notification/notification.handlers.ts#L10-L46)
- [logging.middleware.ts:9-52](../../../src/middlewares/logging.middleware.ts#L9-L52)
- [winston.config.ts:10-29](../../../src/config/winston.config.ts#L10-L29)
- [sentry.ts:55-65](../../../src/sentry.ts#L55-L65)

## Architecture Overview

The system uses BullMQ queues backed by Redis. Producers enqueue jobs; consumers process them with configurable concurrency and locks. Notifications are routed through a factory to channel-specific handlers. Logging and error reporting are integrated at middleware and error capture layers.

```mermaid
sequenceDiagram
participant Producer as "Producer"
participant Queue as "BullMQ Queue"
participant Redis as "Redis"
participant Worker as "Worker"
participant Handler as "Handlers/Facade"
Producer->>Queue : "add(jobName, payload)"
Queue->>Redis : "enqueue job"
Worker->>Redis : "fetch job (locking)"
Worker->>Worker : "processJob(job)"
Worker->>Handler : "execute handlers (if applicable)"
Handler-->>Worker : "completion"
Worker->>Redis : "acknowledge/remove"
Worker-->>Producer : "completed event"
```

**Diagram sources**

- [message.producer.ts:14-18](../../../src/queues/message/message.producer.ts#L14-L18)
- [message.queue.ts:4-12](../../../src/queues/message/message.queue.ts#L4-L12)
- [message.consumer.ts:25-28](../../../src/queues/message/message.consumer.ts#L25-L28)
- [notification.consumer.ts:29-31](../../../src/queues/notification/notification.consumer.ts#L29-L31)
- [factory.ts:24-27](../../../src/queues/notification/factory.ts#L24-L27)
- [redis.config.ts:4-7](../../../src/config/redis.config.ts#L4-L7)

## Detailed Component Analysis

### Redis Connection Configuration

- Connection parameters: host/port or URL derived from environment variables.
- Client initialization with retry strategy and error/connect hooks.
- Health check via ping before use.

Operational guidance:

- Ensure REDIS_URL or REDIS_HOST/REDIS_PORT are set consistently across environments.
- Monitor client logs for connection errors and reconnections.

**Section sources**

- [env.config.ts:106-111](../../../src/config/env.config.ts#L106-L111)
- [redis.config.ts:4-7](../../../src/config/redis.config.ts#L4-L7)
- [redis.config.ts:9-24](../../../src/config/redis.config.ts#L9-L24)

### Message Queue

- Queue definition with default job options: retry attempts, exponential backoff, retention policies.
- Producer batches incoming items and flushes after a short delay or threshold.
- Consumer runs with fixed concurrency and job locks; logs lifecycle events.

Monitoring focus:

- Track queue length and job backlog.
- Observe processing latency via producer-to-completion timing.
- Monitor failure rates and retry counts.

**Section sources**

- [message.queue.ts:4-12](../../../src/queues/message/message.queue.ts#L4-L12)
- [message.producer.ts:10-38](../../../src/queues/message/message.producer.ts#L10-L38)
- [message.consumer.ts:8-23](../../../src/queues/message/message.consumer.ts#L8-L23)
- [message.consumer.ts:35-47](../../../src/queues/message/message.consumer.ts#L35-L47)

### Notification Queue

- Queue definition mirrors message queue defaults.
- Producer emits typed payloads with recipient, type, channel, and content.
- Consumer resolves channel(s) via factory and executes handlers concurrently.
- Built-in limiter throttles job throughput.

Monitoring focus:

- Channel-specific success/failure rates.
- Per-type and per-channel throughput.
- Latency distribution for push/list operations.

**Section sources**

- [notification.queue.ts:4-13](../../../src/queues/notification/notification.queue.ts#L4-L13)
- [notification.producer.ts:14-18](../../../src/queues/notification/notification.producer.ts#L14-L18)
- [notification.consumer.ts:9-27](../../../src/queues/notification/notification.consumer.ts#L9-L27)
- [factory.ts:9-28](../../../src/queues/notification/factory.ts#L9-L28)
- [notification.handlers.ts:10-46](../../../src/queues/notification/notification.handlers.ts#L10-L46)

### Announcement Queue

- Single consumer worker orchestrates two job types: orchestration and dispatch.
- Orchestration job queries users in batches and enqueues per-user dispatch jobs.
- Dispatch job performs external delivery (placeholder for FCM logic).
- Built-in limiter controls batch dispatch cadence.

Monitoring focus:

- Batch sizes and offsets during orchestration.
- Dispatch throughput and per-user success/failure.
- End-to-end broadcast latency.

**Section sources**

- [announcement.queue.ts:4-12](../../../src/queues/announcement/announcement.queue.ts#L4-L12)
- [announcement.consumer.ts:12-29](../../../src/queues/announcement/announcement.consumer.ts#L12-L29)
- [announcement.consumer.ts:34-88](../../../src/queues/announcement/announcement.consumer.ts#L34-L88)
- [announcement.consumer.ts:90-95](../../../src/queues/announcement/announcement.consumer.ts#L90-L95)

### Logging and Error Reporting

- Request/response logging middleware captures method, URL, status, duration, and body.
- Winston rotates logs daily with compression and retention.
- Sentry attaches user context, tags, request context, and breadcrumbs for error capture.

Integration guidance:

- Use Winston transport for persistent logs.
- Route queue lifecycle events and errors to Winston/Sentry for observability.

**Section sources**

- [logging.middleware.ts:9-52](../../../src/middlewares/logging.middleware.ts#L9-L52)
- [winston.config.ts:10-29](../../../src/config/winston.config.ts#L10-L29)
- [sentry.ts:5-65](../../../src/sentry.ts#L5-L65)

## Dependency Analysis

Key dependencies and coupling:

- All queues depend on shared Redis configuration.
- Consumers depend on domain services and handlers.
- Producers depend on queue definitions.
- Logging and error reporting are orthogonal concerns integrated at middleware and error capture layers.

```mermaid
graph LR
R["redis.config.ts"] --> MQ["message.queue.ts"]
R --> NQ["notification.queue.ts"]
R --> AQ["announcement.queue.ts"]
MP["message.producer.ts"] --> MQ
NP["notification.producer.ts"] --> NQ
MC["message.consumer.ts"] --> MQ
NC["notification.consumer.ts"] --> NQ
AC["announcement.consumer.ts"] --> AQ
NC --> FAC["factory.ts"]
FAC --> HND["notification.handlers.ts"]
MW["logging.middleware.ts"] --> WIN["winston.config.ts"]
ERR["sentry.ts"] --> WIN
```

**Diagram sources**

- [redis.config.ts:4-7](../../../src/config/redis.config.ts#L4-L7)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [announcement.consumer.ts:1-132](../../../src/queues/announcement/announcement.consumer.ts#L1-L132)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)
- [logging.middleware.ts:1-55](../../../src/middlewares/logging.middleware.ts#L1-L55)
- [winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [sentry.ts:1-68](../../../src/sentry.ts#L1-L68)

**Section sources**

- [redis.config.ts:4-7](../../../src/config/redis.config.ts#L4-L7)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [notification.queue.ts:1-14](../../../src/queues/notification/notification.queue.ts#L1-L14)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [announcement.consumer.ts:1-132](../../../src/queues/announcement/announcement.consumer.ts#L1-L132)
- [factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)
- [logging.middleware.ts:1-55](../../../src/middlewares/logging.middleware.ts#L1-L55)
- [winston.config.ts:1-32](../../../src/config/winston.config.ts#L1-L32)
- [sentry.ts:1-68](../../../src/sentry.ts#L1-L68)

## Performance Considerations

- Concurrency tuning: adjust worker concurrency per queue to match CPU and I/O capacity.
- Locking: ensure lock duration and renew intervals exceed worst-case job processing time.
- Rate limiting: use built-in limiter options to smooth bursts and prevent downstream throttling.
- Backoff and retries: configure attempts and backoff to balance resilience and tail latency.
- Producer batching: tune batch size and flush delay to optimize throughput vs. latency.
- Redis performance: monitor connection retries, memory usage, and command latency.

## Troubleshooting Guide

Common issues and remedies:

- Redis connectivity failures: verify environment variables and network; inspect client error logs; confirm health check passes.
- Consumer stalls: review lock duration/renew settings; check for long-running jobs; monitor worker "ready" and "failed" events.
- High failure rates: inspect retry behavior and backoff; review handler logs; enable Sentry capture for deeper context.
- Logging gaps: ensure Winston transports are configured and rotated; confirm middleware is registered.

**Section sources**

- [redis.config.ts:17-18](../../../src/config/redis.config.ts#L17-L18)
- [redis.config.ts:20-22](../../../src/config/redis.config.ts#L20-L22)
- [message.consumer.ts:35-47](../../../src/queues/message/message.consumer.ts#L35-L47)
- [notification.consumer.ts:38-50](../../../src/queues/notification/notification.consumer.ts#L38-L50)
- [logging.middleware.ts:9-52](../../../src/middlewares/logging.middleware.ts#L9-L52)
- [winston.config.ts:10-29](../../../src/config/winston.config.ts#L10-L29)
- [sentry.ts:55-65](../../../src/sentry.ts#L55-L65)

## Conclusion

The queue subsystem leverages BullMQ and Redis to provide reliable asynchronous processing across messaging, notifications, and announcements. With structured producers/consumers, rate limiting, and robust logging/error reporting, the system supports scalable, observable operations. Monitoring queue length, latency, and failure rates, combined with proper scaling and maintenance practices, ensures resilient performance across multiple instances.

## Appendices

### Monitoring Examples and Metrics

- Queue length: poll queue stats to track length and stalled jobs.
- Processing latency: measure time from enqueue to completion; aggregate percentiles.
- Failure rates: compute failures per queue and per handler; track retry counts.
- Throughput: jobs processed per second by worker pools.

### Scaling Strategies and Load Balancing

- Horizontal scaling: run multiple worker processes behind a single Redis instance.
- Queue isolation: separate queues per workload to avoid cross-contamination.
- Rate-based pacing: use limiter options to align processing with downstream capacity.
- Instance affinity: consider sharding by tenant or region if appropriate.

### Maintenance, Backup, and Recovery

- Redis maintenance: monitor memory and persistence; perform regular backups.
- Queue hygiene: leverage retention options to cap completed/faulty job counts.
- Rollback strategy: redeploy previous worker image; drain queues before migration.
