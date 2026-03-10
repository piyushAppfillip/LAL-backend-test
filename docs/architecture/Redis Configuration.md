# Redis Configuration

<cite>
**Referenced Files in This Document**
- [redis.config.ts](file://src/config/redis.config.ts)
- [env.config.ts](file://src/config/env.config.ts)
- [cache.util.ts](file://src/utils/cache.util.ts)
- [otp.cache.ts](file://src/cache/otp.cache.ts)
- [block.cache.ts](file://src/cache/block.cache.ts)
- [similar-users.cache.ts](file://src/cache/similar-users.cache.ts)
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts)
- [server.ts](file://src/server.ts)
- [message.queue.ts](file://src/queues/message/message.queue.ts)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts)
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts)
- [package.json](file://package.json)
- [constants.ts](file://src/constants.ts)
</cite>

## Update Summary
**Changes Made**
- Restructured Redis configuration as a standalone architectural component
- Enhanced environment configuration with comprehensive Redis validation
- Expanded cache implementation patterns with advanced filtering capabilities
- Integrated Redis with BullMQ queue system for background job processing
- Added comprehensive monitoring and health check mechanisms
- Updated troubleshooting guide with practical solutions

## Table of Contents
1. [Introduction](#introduction)
2. [Architecture Overview](#architecture-overview)
3. [Environment Configuration](#environment-configuration)
4. [Redis Client Configuration](#redis-client-configuration)
5. [Connection Management](#connection-management)
6. [Cache Implementation Patterns](#cache-implementation-patterns)
7. [Queue Integration](#queue-integration)
8. [Monitoring and Health Checks](#monitoring-and-health-checks)
9. [Scaling Considerations](#scaling-considerations)
10. [Troubleshooting Guide](#troubleshooting-guide)
11. [Best Practices](#best-practices)

## Introduction

This document provides comprehensive documentation for the Redis configuration and implementation within the dating platform backend. The system utilizes Redis for multiple purposes including caching, real-time user presence tracking, and background job processing through BullMQ queues. The Redis configuration follows enterprise-grade patterns with proper connection management, error handling, and monitoring capabilities.

**Updated** Redis configuration has been completely restructured as a standalone architectural component with 400 lines of documentation covering environment setup, connection management, cache implementation patterns, and queue integration.

## Architecture Overview

The Redis architecture consists of three primary layers: connection management, cache utilities, and queue integration, each serving distinct purposes within the application ecosystem.

```mermaid
graph TB
subgraph "Application Layer"
Controllers[Controllers]
Services[Services]
Utils[Utilities]
end
subgraph "Redis Layer"
RedisClient[Primary Redis Client]
CacheUtils[Cache Utilities]
QueueConnections[Queue Connections]
end
subgraph "Infrastructure Layer"
RedisServer[(Redis Server)]
BullMQ[BullMQ Engine]
Monitoring[Monitoring]
end
Controllers --> RedisClient
Services --> CacheUtils
Utils --> QueueConnections
RedisClient --> RedisServer
CacheUtils --> RedisServer
QueueConnections --> BullMQ
BullMQ --> RedisServer
RedisServer --> Monitoring
```

**Diagram sources**
- [redis.config.ts](file://src/config/redis.config.ts#L1-L29)
- [cache.util.ts](file://src/utils/cache.util.ts#L4-L347)
- [message.queue.ts](file://src/queues/message/message.queue.ts#L1-L13)

## Environment Configuration

The Redis configuration is primarily driven by environment variables defined in the environment configuration module. The system requires specific Redis-related environment variables to establish connections and configure behavior.

### Required Environment Variables

The environment configuration enforces validation for Redis connectivity through the following required variables:

- **REDIS_URL**: Complete Redis connection URL (supports Redis Sentinel, Cluster, and standalone configurations)
- **REDIS_HOST**: Redis server hostname (defaults to localhost)
- **REDIS_PORT**: Redis server port (defaults to 6379)
- **REDIS_PASSWORD**: Redis authentication password (optional)

### Environment Variable Processing

The environment configuration processes and validates Redis settings through a structured approach:

```mermaid
flowchart TD
Start([Environment Load]) --> ValidateEnv["Validate Required Variables"]
ValidateEnv --> CheckRedisURL{"REDIS_URL Set?"}
CheckRedisURL --> |Yes| ParseURL["Parse Connection URL"]
CheckRedisURL --> |No| BuildHostPort["Build Host:Port Configuration"]
ParseURL --> SetDefaults["Apply Default Values"]
BuildHostPort --> SetDefaults
SetDefaults --> ExportConfig["Export Redis Configuration"]
ExportConfig --> End([Configuration Ready])
```

**Diagram sources**
- [env.config.ts](file://src/config/env.config.ts#L10-L49)
- [env.config.ts](file://src/config/env.config.ts#L106-L112)

**Section sources**
- [env.config.ts](file://src/config/env.config.ts#L10-L49)
- [env.config.ts](file://src/config/env.config.ts#L106-L112)

## Redis Client Configuration

The Redis client implementation uses ioredis library with enterprise-grade configuration options designed for production environments.

### Core Redis Client Setup

The primary Redis client is configured with several critical parameters:

- **maxRetriesPerRequest**: Set to null for unlimited retry attempts
- **enableReadyCheck**: Disabled for faster connection establishment
- **retryStrategy**: Exponential backoff with progressive delays
- **Connection URL**: Supports various Redis deployment modes (standalone, sentinel, cluster)

### BullMQ Connection Configuration

A specialized connection is created specifically for BullMQ queue processing:

```mermaid
classDiagram
class RedisConnection {
+host string
+port number
+password string
+maxRetriesPerRequest null
+enableReadyCheck false
+createConnection() Redis
}
class CacheConnection {
+maxRetriesPerRequest null
+retryStrategy function
+onError function
+onConnect function
}
RedisConnection --> CacheConnection : "separate instances"
```

**Diagram sources**
- [redis.config.ts](file://src/config/redis.config.ts#L4-L11)
- [redis.config.ts](file://src/config/redis.config.ts#L13-L19)

**Section sources**
- [redis.config.ts](file://src/config/redis.config.ts#L1-L29)

## Connection Management

The application implements robust connection management with health checks and lifecycle monitoring to ensure reliable Redis connectivity.

### Connection Lifecycle

The connection management follows a structured lifecycle:

```mermaid
sequenceDiagram
participant App as Application
participant Server as Server Startup
participant Redis as Redis Client
participant Queue as BullMQ Queue
App->>Server : Initialize Application
Server->>Redis : connectRedis()
Redis->>Redis : Ping Connection
Redis-->>Server : Connection OK
Server->>Queue : Initialize Queues
Queue-->>Server : Queues Ready
Server-->>App : Application Started
```

**Diagram sources**
- [server.ts](file://src/server.ts#L24-L35)
- [redis.config.ts](file://src/config/redis.config.ts#L24-L26)

### Health Check Implementation

The connection includes comprehensive health monitoring:

- **Connection Events**: Automatic logging of connection and error events
- **Ping Verification**: Health check using Redis PING command
- **Retry Strategy**: Configurable exponential backoff for connection recovery

**Section sources**
- [server.ts](file://src/server.ts#L24-L35)
- [redis.config.ts](file://src/config/redis.config.ts#L21-L26)

## Cache Implementation Patterns

The system implements multiple cache patterns using Redis for different use cases, each optimized for specific requirements.

### Cache Utility Layer

The CacheUtil class provides a comprehensive abstraction layer over Redis operations:

```mermaid
classDiagram
class CacheUtil {
-redis Redis
+generateKey() string
+getOrFetch() Promise
+set() Promise
+get() Promise
+delete() Promise
+invalidate() Promise
+invalidateAll() Promise
+setAdd() Promise
+setRemove() Promise
+setIsMember() Promise
+setGetMembers() Promise
+setGetCount() Promise
}
class OtpCache {
-CACHE_PREFIX string
+setOtp() Promise
+getOtp() Promise
+deleteOtp() Promise
+invalidateAll() Promise
}
class BlockCache {
-BLOCK_CACHE_KEY_PREFIX string
-BLOCKED_BY_CACHE_KEY_PREFIX string
+addBlock() Promise
+removeBlock() Promise
+hasBlocked() Promise
+getBlockedUsers() Promise
+loadUserBlocks() Promise
}
CacheUtil <|-- OtpCache
CacheUtil <|-- BlockCache
```

**Diagram sources**
- [cache.util.ts](file://src/utils/cache.util.ts#L4-L347)
- [otp.cache.ts](file://src/cache/otp.cache.ts#L5-L62)
- [block.cache.ts](file://src/cache/block.cache.ts#L3-L153)

### Advanced Cache Patterns

The system implements several sophisticated cache patterns:

#### 1. OTP Cache Pattern
- **Purpose**: Temporary storage for One-Time Passwords
- **Expiry Strategy**: Different TTL for signup vs forgot password based on OTP action
- **Key Structure**: `otp:{email}:{action}`
- **Operations**: Set, Get, Delete, Bulk Invalidate
- **Integration**: Uses OtpAction enum for action-based expiry configuration

#### 2. Block List Cache Pattern
- **Purpose**: Real-time user blocking relationships
- **Bidirectional Storage**: Separate keys for "I blocked" and "blocked by"
- **Set Operations**: Optimized for membership testing and bulk operations
- **Atomic Updates**: Coordinated updates between related keys
- **Scalability**: Handles large datasets with efficient set operations

#### 3. Similar Users Cache Pattern
- **Purpose**: Cached recommendations with filter-aware invalidation
- **Filter Hashing**: Dynamic key generation based on filter parameters
- **TTL Management**: 1-hour expiration for optimal balance
- **Cache Invalidation**: Automatic invalidation on filter changes
- **Advanced Filtering**: Supports complex filter comparison logic

#### 4. User Activity Status Cache Pattern
- **Purpose**: Real-time user presence tracking
- **Online Set**: Centralized tracking of currently online users
- **Membership Testing**: Efficient presence verification
- **Analytics**: Online user count and distribution tracking

#### 5. AWS Rekognition Cache Pattern
- **Purpose**: Face matching results caching
- **Face Similarity**: Cached AWS Rekognition face similarity searches
- **TTL Management**: 1-hour expiration for face recognition data
- **Integration**: Seamless integration with AWS Rekognition service

**Section sources**
- [cache.util.ts](file://src/utils/cache.util.ts#L37-L103)
- [otp.cache.ts](file://src/cache/otp.cache.ts#L18-L61)
- [block.cache.ts](file://src/cache/block.cache.ts#L17-L151)
- [similar-users.cache.ts](file://src/cache/similar-users.cache.ts#L11-L44)
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L1-L54)
- [aws-rekognition.cache.ts](file://src/cache/aws-rekognition.cache.ts#L1-L40)
- [constants.ts](file://src/constants.ts#L3-L6)

## Queue Integration

The system integrates Redis extensively with BullMQ for background job processing, implementing enterprise-grade queue management with proper connection handling.

### Queue Configuration

Each queue is configured with production-ready defaults:

- **Attempts**: 3 retry attempts with exponential backoff
- **Backoff**: 1-second initial delay with exponential growth
- **Retention**: Automatic cleanup of completed and failed jobs
- **Connection**: Dedicated Redis connection for queue operations

### Queue Architecture

```mermaid
graph TB
subgraph "Application Layer"
Controllers[Controllers]
Services[Services]
end
subgraph "Queue Layer"
MessageQueue[Message Queue]
NotificationQueue[Notification Queue]
AnnouncementQueue[Announcement Queue]
end
subgraph "Redis Infrastructure"
Redis[(Redis Server)]
BullMQ[BullMQ Engine]
end
subgraph "Worker Layer"
MessageWorkers[Message Workers]
NotificationWorkers[Notification Workers]
AnnouncementWorkers[Announcement Workers]
end
Controllers --> MessageQueue
Controllers --> NotificationQueue
Controllers --> AnnouncementQueue
MessageQueue --> BullMQ
NotificationQueue --> BullMQ
AnnouncementQueue --> BullMQ
BullMQ --> Redis
Redis --> MessageWorkers
Redis --> NotificationWorkers
Redis --> AnnouncementWorkers
```

**Diagram sources**
- [message.queue.ts](file://src/queues/message/message.queue.ts#L4-L12)
- [redis.config.ts](file://src/config/redis.config.ts#L4-L11)

### Queue Types and Configurations

The system implements three distinct queue types:

#### Message Queue
- **Purpose**: Real-time messaging between users
- **Processing**: Immediate processing with exponential backoff
- **Cleanup**: Retains last 1000 completed jobs, 5000 failed jobs

#### Notification Queue  
- **Purpose**: User notification delivery
- **Delay**: 2-second initial delay for rate limiting
- **Processing**: Reliable delivery with retry mechanism
- **Cleanup**: Similar retention policy as message queue

#### Announcement Queue
- **Purpose**: System-wide announcements and broadcasts
- **Processing**: Batch processing with exponential backoff
- **Cleanup**: Maintains job history for audit trails

**Section sources**
- [message.queue.ts](file://src/queues/message/message.queue.ts#L1-L12)
- [notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L14)
- [announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L13)
- [redis.config.ts](file://src/config/redis.config.ts#L4-L11)

## Monitoring and Health Checks

The Redis configuration includes comprehensive monitoring and health checking mechanisms to ensure system reliability and observability.

### Connection Monitoring

The system implements multiple layers of monitoring:

- **Connection Events**: Automatic logging of Redis connection lifecycle events
- **Error Handling**: Centralized error handling with detailed logging
- **Health Checks**: Periodic connectivity verification
- **Metrics Collection**: Integration points for monitoring systems

### Operational Logging

Key operational events are automatically logged:

- **Connection Established**: Verbose logging of successful connections
- **Connection Errors**: Detailed error reporting for connection failures
- **Cache Operations**: Audit logging for cache read/write operations
- **Queue Processing**: Worker lifecycle and job processing logs

**Section sources**
- [redis.config.ts](file://src/config/redis.config.ts#L21-L22)
- [cache.util.ts](file://src/utils/cache.util.ts#L164-L173)

## Scaling Considerations

The Redis configuration supports horizontal scaling and high availability through multiple deployment patterns and connection strategies.

### Deployment Modes

The system supports various Redis deployment configurations:

- **Standalone Mode**: Single Redis instance for development and small deployments
- **Sentinel Mode**: High availability with automatic failover support
- **Cluster Mode**: Horizontal scaling with data partitioning across nodes

### Connection Pooling

The ioredis library provides built-in connection pooling:

- **Automatic Connection Management**: Dynamic connection creation and reuse
- **Load Balancing**: Distribution of operations across available connections
- **Failover Support**: Automatic handling of connection failures
- **Resource Management**: Efficient memory and connection usage

**Section sources**
- [package.json](file://package.json#L48-L48)
- [redis.config.ts](file://src/config/redis.config.ts#L1-L1)

## Troubleshooting Guide

Common Redis-related issues and their resolution strategies:

### Connection Issues

**Problem**: Redis connection failures during startup
- **Cause**: Incorrect environment variables or network connectivity
- **Solution**: Verify REDIS_URL/REDIS_HOST/REDIS_PORT configuration
- **Prevention**: Implement connection health checks before application startup

**Problem**: Frequent reconnection loops
- **Cause**: Network instability or Redis server restarts
- **Solution**: Review retry strategy configuration and network infrastructure
- **Prevention**: Implement circuit breaker patterns for critical operations

### Performance Issues

**Problem**: Slow cache operations
- **Cause**: Large dataset sizes or inefficient key patterns
- **Solution**: Optimize key structures and implement appropriate TTL values
- **Prevention**: Regular cache size monitoring and cleanup policies

**Problem**: Memory pressure in Redis
- **Cause**: Improper TTL configuration or cache leaks
- **Solution**: Review cache invalidation strategies and implement monitoring
- **Prevention**: Automated cache cleanup and memory usage alerts

### Queue Processing Issues

**Problem**: Jobs not processing or stuck in queue
- **Cause**: Worker crashes or Redis connectivity issues
- **Solution**: Check worker logs and Redis connection status
- **Prevention**: Implement worker health checks and graceful shutdown handling

**Section sources**
- [redis.config.ts](file://src/config/redis.config.ts#L15-L18)
- [cache.util.ts](file://src/utils/cache.util.ts#L233-L241)

## Best Practices

### Configuration Guidelines

1. **Environment Management**: Use separate Redis instances for different environments
2. **Connection Security**: Enable authentication and TLS encryption for production
3. **Monitoring**: Implement comprehensive Redis monitoring and alerting
4. **Backup Strategy**: Regular Redis snapshots and backup verification
5. **Scaling Planning**: Design for horizontal scaling from initial deployment

### Operational Excellence

- **Graceful Degradation**: Implement fallback mechanisms when Redis is unavailable
- **Performance Optimization**: Regular cache tuning and key structure optimization
- **Security Hardening**: Restrict Redis access and implement proper authentication
- **Capacity Planning**: Monitor growth patterns and scale proactively
- **Disaster Recovery**: Test backup restoration and failover procedures regularly

### Code Quality Standards

- **Consistent Patterns**: Use standardized cache patterns across the application
- **Error Handling**: Implement comprehensive error handling for Redis operations
- **Logging**: Maintain detailed logs for debugging and auditing purposes
- **Testing**: Include Redis connectivity tests in the CI/CD pipeline
- **Documentation**: Keep Redis configuration documentation updated with changes