# Production Deployment

<cite>
**Referenced Files in This Document**
- [Dockerfile](file://Dockerfile)
- [docker-compose.yml](file://docker-compose.yml)
- [ecosystem.config.json](file://ecosystem.config.json)
- [package.json](file://package.json)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
- [build/app.js](file://build/app.js)
- [build/server.js](file://build/server.js)
- [.env](file://.env)
- [src/config/env.config.ts](file://src/config/env.config.ts)
- [src/config/data-source.ts](file://src/config/data-source.ts)
- [src/config/redis.config.ts](file://src/config/redis.config.ts)
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts)
- [src/modules/chat/socket.ts](file://src/modules/chat/socket.ts)
- [src/queues/message/index.ts](file://src/queues/message/index.ts)
- [src/queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts)
- [src/queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts)
</cite>

## Update Summary
**Changes Made**
- Added comprehensive Docker containerization infrastructure with multi-stage Node.js 22 Alpine builds
- Integrated docker-compose.yml for local development and testing environments
- Enhanced production deployment configuration with container-first approach
- Updated environment variable handling for containerized deployments
- Modified PM2 ecosystem configuration for optimal container performance

## Table of Contents
1. [Introduction](#introduction)
2. [Containerized Architecture Overview](#containerized-architecture-overview)
3. [Docker Containerization](#docker-containerization)
4. [Multi-Stage Docker Build](#multi-stage-docker-build)
5. [Docker Compose Configuration](#docker-compose-configuration)
6. [PM2 Ecosystem Configuration](#pm2-ecosystem-configuration)
7. [Environment Variable Management](#environment-variable-management)
8. [Production Deployment Strategies](#production-deployment-strategies)
9. [Container Orchestration Options](#container-orchestration-options)
10. [Performance Considerations](#performance-considerations)
11. [Troubleshooting Guide](#troubleshooting-guide)
12. [Conclusion](#conclusion)
13. [Appendices](#appendices)

## Introduction
This document provides comprehensive production deployment guidance for the Look-A-Like Match platform with a focus on modern containerized deployment strategies. The platform now features a complete Docker containerization infrastructure with multi-stage builds, optimized for production environments using Node.js 22 Alpine Linux. This includes PM2 ecosystem configuration, container orchestration options, CI/CD pipelines, and best practices for zero-downtime deployments.

## Containerized Architecture Overview
The platform now operates on a container-first architecture with Docker as the primary deployment vehicle. The system consists of a multi-stage Docker build that produces a lean production image, complemented by docker-compose for development and testing environments.

```mermaid
graph TB
subgraph "Container Runtime"
Docker["Docker Engine"]
Dockerfile["Multi-Stage Dockerfile<br/>Node.js 22 Alpine"]
Compose["Docker Compose<br/>Local Development"]
PM2["PM2 Daemon<br/>Cluster Mode"]
NodeApp["Node.js Application<br/>Express + Socket.IO"]
end
subgraph "Infrastructure"
Redis["Redis"]
Postgres["PostgreSQL"]
Sentry["Sentry"]
end
subgraph "CI/CD"
GH["GitHub Actions"]
Repo["Repository"]
end
GH --> Repo
Docker --> Dockerfile
Docker --> Compose
Compose --> PM2
PM2 --> NodeApp
NodeApp --> Redis
NodeApp --> Postgres
NodeApp --> Sentry
```

**Diagram sources**
- [Dockerfile](file://Dockerfile#L1-L22)
- [docker-compose.yml](file://docker-compose.yml#L1-L8)
- [ecosystem.config.json](file://ecosystem.config.json#L1-L18)
- [build/server.js](file://build/server.js#L1-L33)
- [src/config/redis.config.ts](file://src/config/redis.config.ts#L1-L25)
- [src/config/data-source.ts](file://src/config/data-source.ts#L1-L70)
- [src/config/sentry.config.ts](file://src/config/sentry.config.ts#L1-L73)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml#L1-L101)

**Section sources**
- [Dockerfile](file://Dockerfile#L1-L22)
- [docker-compose.yml](file://docker-compose.yml#L1-L8)
- [ecosystem.config.json](file://ecosystem.config.json#L1-L18)
- [package.json](file://package.json#L1-L108)

## Docker Containerization
The platform now includes comprehensive Docker containerization with a multi-stage build process designed for optimal production performance and security. The Dockerfile utilizes Node.js 22 Alpine Linux as the base image, providing a lightweight foundation while maintaining full functionality.

Key containerization features:
- Multi-stage build process for optimal image size and security
- Node.js 22 Alpine Linux base image for reduced attack surface
- Optimized production dependencies with dev dependencies excluded
- Standardized port exposure (3000) for container networking
- Environment variable injection via docker-compose

**Section sources**
- [Dockerfile](file://Dockerfile#L1-L22)
- [docker-compose.yml](file://docker-compose.yml#L1-L8)

## Multi-Stage Docker Build
The Dockerfile implements a sophisticated two-stage build process:

**Builder Stage (node:22-alpine)**
- Installs all dependencies including dev dependencies
- Compiles TypeScript to JavaScript
- Creates the build artifacts in the build directory

**Runner Stage (node:22-alpine)**
- Installs only production dependencies (--omit=dev)
- Copies compiled build artifacts from builder stage
- Sets up production-ready environment

This approach reduces final image size significantly while ensuring all build dependencies are available during compilation.

```mermaid
sequenceDiagram
participant Dev as "Development Stage"
participant Builder as "Builder Container"
participant Runner as "Runner Container"
participant Prod as "Production Container"
Dev->>Builder : Copy source code + package.json
Builder->>Builder : npm install (all dependencies)
Builder->>Builder : npm run build (TypeScript -> JS)
Builder->>Runner : Copy build artifacts
Runner->>Runner : npm install --omit=dev
Runner->>Prod : Final production image
```

**Diagram sources**
- [Dockerfile](file://Dockerfile#L1-L22)

**Section sources**
- [Dockerfile](file://Dockerfile#L1-L22)

## Docker Compose Configuration
The docker-compose.yml provides a streamlined development and testing environment configuration:

- **Service Definition**: Single service named "app"
- **Build Context**: Uses current directory (.) for build context
- **Port Mapping**: Maps host port 3000 to container port 3000
- **Environment Injection**: Loads environment variables from .env file
- **Production Ready**: Designed for both development and production scenarios

This configuration enables rapid deployment and testing of the application in isolated container environments.

**Section sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L8)

## PM2 Ecosystem Configuration
The PM2 ecosystem configuration has been optimized for containerized deployments:

- **Application Name**: "look-a-like-match-backend"
- **Script Path**: "./build/server.js" pointing to compiled JavaScript
- **Instances**: 1 (optimized for container orchestration)
- **Exec Mode**: "cluster" for multi-core utilization
- **Environment Variables**: NODE_ENV set to "production", PORT set to 3000
- **Logging**: Centralized log files with timestamp formatting

The configuration is designed to work seamlessly with container orchestration platforms and ensures proper resource utilization within container limits.

**Section sources**
- [ecosystem.config.json](file://ecosystem.config.json#L1-L18)

## Environment Variable Management
The platform implements comprehensive environment variable management for containerized deployments:

**Required Environment Variables**:
- PORT: Application port (default 3000)
- NODE_ENV: Environment type (production)
- DATABASE_URL: PostgreSQL connection string
- JWT_SECRET: JSON Web Token signing key
- JWT_EXPIRES_IN: Token expiration time
- REDIS_URL: Redis connection URL
- SMTP_EMAIL_USER: Email authentication username
- SMTP_EMAIL_PASSWORD: Email authentication password
- AWS_S3_BUCKET_REGION: AWS S3 bucket region
- AWS_S3_BUCKET_NAME: AWS S3 bucket name
- AWS_REKOGNITION_REGION: AWS Rekognition region
- AWS_REKOGNITION_COLLECTION_ID: AWS Rekognition collection ID
- AWS_ACCESS_KEY_ID: AWS IAM access key
- AWS_SECRET_ACCESS_KEY: AWS IAM secret key

**Validation Strategy**:
- Early validation during application startup
- Graceful shutdown on missing required variables
- Comprehensive error reporting with specific missing variable names

**Section sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L10-L49)
- [src/config/env.config.ts](file://src/config/env.config.ts#L83-L156)

## Production Deployment Strategies
The platform supports multiple deployment strategies optimized for containerized environments:

### Docker Native Deployment
- Direct container deployment using docker-compose
- Single container with PM2 managing Node.js processes
- Environment variables injected via .env file
- Port 3000 exposed for external access

### Kubernetes Deployment (Recommended)
While not currently implemented, the architecture supports Kubernetes deployment with:
- Deployment with multiple replicas for high availability
- ConfigMap for environment variables
- Secret for sensitive configuration
- Service for load balancing
- Persistent volume claims for logs and data

### Blue-Green Deployment
- Two identical container sets for seamless switching
- Health checks for zero-downtime transitions
- Traffic routing via load balancer

**Section sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L8)
- [ecosystem.config.json](file://ecosystem.config.json#L1-L18)

## Container Orchestration Options
The platform is designed to work with various container orchestration platforms:

### Docker Swarm
- Native swarm support with service definitions
- Built-in load balancing and service discovery
- Simple scaling and rolling updates

### Kubernetes
- Pod specifications with resource limits
- Service definitions for internal/external access
- ConfigMaps and Secrets for configuration management
- Ingress controllers for external routing

### Rancher
- High-level orchestration with monitoring
- Automated scaling based on metrics
- Integrated logging and alerting

**Section sources**
- [Dockerfile](file://Dockerfile#L1-L22)
- [docker-compose.yml](file://docker-compose.yml#L1-L8)

## Performance Considerations
Containerized deployments offer several performance advantages:

### Image Optimization
- Alpine Linux base reduces image size by ~50%
- Multi-stage builds eliminate build dependencies from final image
- Optimized Node.js runtime for container environments

### Resource Management
- CPU and memory limits can be set per container
- PM2 cluster mode optimizes multi-core utilization
- Redis and PostgreSQL connections managed efficiently

### Network Performance
- Container networking optimized for microservices
- Load balancing handled at orchestration level
- Health checks ensure optimal resource allocation

**Section sources**
- [Dockerfile](file://Dockerfile#L1-L22)
- [ecosystem.config.json](file://ecosystem.config.json#L6-L7)

## Troubleshooting Guide
Common container deployment issues and solutions:

### Container Startup Issues
- **Missing Environment Variables**: Verify .env file presence and correctness
- **Port Conflicts**: Ensure port 3000 is available on host
- **Permission Issues**: Check file permissions for .env and build artifacts

### Container Health Issues
- **Memory Exhaustion**: Monitor container memory usage and adjust limits
- **CPU Throttling**: Check for container CPU limits affecting performance
- **Network Connectivity**: Verify Redis and PostgreSQL connectivity

### Container Logs and Diagnostics
- **Application Logs**: Check PM2 logs in ./logs directory
- **Container Logs**: Use docker logs <container-id> for container-level diagnostics
- **Health Checks**: Implement readiness and liveness probes

**Section sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L44-L49)
- [ecosystem.config.json](file://ecosystem.config.json#L12-L14)

## Conclusion
The Look-A-Like Match platform now features a comprehensive containerized deployment architecture that provides optimal performance, security, and scalability. The multi-stage Docker build process, combined with PM2 cluster management and robust environment variable handling, creates a production-ready foundation for enterprise deployments. The architecture supports both simple container deployments and complex orchestration environments, ensuring flexibility for various deployment scenarios.

## Appendices

### Docker Build Commands
- **Build Docker Image**:
  ```bash
  docker build -t look-a-like-match:latest .
  ```
- **Run Container Locally**:
  ```bash
  docker run -p 3000:3000 --env-file .env look-a-like-match:latest
  ```
- **Build with Compose**:
  ```bash
  docker-compose build
  ```

**Section sources**
- [Dockerfile](file://Dockerfile#L1-L22)
- [docker-compose.yml](file://docker-compose.yml#L1-L8)

### Container Deployment Commands
- **Start with Compose**:
  ```bash
  docker-compose up -d
  ```
- **View Container Status**:
  ```bash
  docker-compose ps
  ```
- **View Container Logs**:
  ```bash
  docker-compose logs -f app
  ```
- **Stop Containers**:
  ```bash
  docker-compose down
  ```

**Section sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L8)

### Environment Variable Configuration
- **Required Variables**: PORT, NODE_ENV, DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN, REDIS_URL, SMTP_EMAIL_USER, SMTP_EMAIL_PASSWORD, AWS_S3_BUCKET_REGION, AWS_S3_BUCKET_NAME, AWS_REKOGNITION_REGION, AWS_REKOGNITION_COLLECTION_ID, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY
- **File Location**: Create .env file in project root
- **Format**: KEY=value pairs, one per line

**Section sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L10-L49)
- [.env](file://.env#L1-L52)

### Zero-Downtime Deployment Strategies
- **Blue-Green Deployment**: Maintain two identical container sets
- **Rolling Updates**: Gradually replace containers with new versions
- **Health Checks**: Implement readiness probes for graceful transitions
- **Load Balancing**: Use orchestration platform for traffic distribution

### Security Considerations
- **Image Security**: Regularly update base images and scan for vulnerabilities
- **Secret Management**: Use environment variables or secret managers
- **Network Security**: Restrict container network access and use firewalls
- **Resource Limits**: Set CPU and memory limits to prevent resource exhaustion