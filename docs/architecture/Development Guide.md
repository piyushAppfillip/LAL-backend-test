# Development Guide

<cite>
**Referenced Files in This Document**
- [Development.md](file://docs/development/Development.md)
- [Development Guide.md](file://docs/architecture/Development Guide.md)
- [.eslintrc.json](file://.eslintrc.json)
- [.prettierrc](file://.prettierrc)
- [.husky/pre-commit](file://.husky/pre-commit)
- [package.json](file://package.json)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
- [tsconfig.json](file://tsconfig.json)
- [ecosystem.config.json](file://ecosystem.config.json)
- [nodemon.json](file://nodemon.json)
- [src/app.ts](file://src/app.ts)
- [src/server.ts](file://src/server.ts)
- [src/config/data-source.ts](file://src/config/data-source.ts)
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts)
- [src/modules/user/route.ts](file://src/modules/user/route.ts)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts)
- [src/modules/user/service.ts](file://src/modules/user/service.ts)
</cite>

## Update Summary
**Changes Made**
- Restructured documentation to consolidate development workflow from restructured docs/development/Development.md
- Enhanced project structure documentation with comprehensive module-based architecture details
- Updated environment configuration section with detailed variable reference and security guidelines
- Expanded development workflow with improved build processes and module alias configurations
- Added comprehensive troubleshooting section with practical solutions
- Integrated architecture overview with detailed component analysis
- Enhanced code quality section with linting and formatting guidelines
- Updated dependency analysis with complete toolchain integration

## Table of Contents
1. [Introduction](#introduction)
2. [Prerequisites](#prerequisites)
3. [Initial Setup](#initial-setup)
4. [Environment Configuration](#environment-configuration)
5. [Development Workflow](#development-workflow)
6. [Project Structure](#project-structure)
7. [Core Components](#core-components)
8. [Architecture Overview](#architecture-overview)
9. [Detailed Component Analysis](#detailed-component-analysis)
10. [Dependency Analysis](#dependency-analysis)
11. [Performance Considerations](#performance-considerations)
12. [Troubleshooting Guide](#troubleshooting-guide)
13. [Conclusion](#conclusion)
14. [Appendices](#appendices)

## Introduction
This development guide documents the Look-A-Like Match platform's development workflow, coding standards, and best practices. The platform is an enterprise-grade dating solution built with Node.js, Express, TypeScript, and TypeORM. It explains how to set up the environment, adhere to code quality rules enforced by ESLint and Prettier, use Husky pre-commit hooks, follow the modular project structure, write tests, create and run migrations, implement new features, and collaborate via pull requests and continuous integration. It also covers debugging techniques, performance optimization strategies, and operational deployment practices.

**Section sources**
- [Development.md](file://docs/development/Development.md#L1-L15)
- [Development Guide.md](file://docs/architecture/Development Guide.md#L34-L35)

## Prerequisites
Before you begin, ensure you have the following installed:

- **Node.js**: v18.x or higher (LTS recommended)
- **npm**: v9.x or higher (comes with Node.js)
- **PostgreSQL**: v14.x or higher
- **Redis**: v7.x or higher
- **Git**: Latest version

### Check Installations
```bash
node --version    # Should show v18.x or higher
npm --version     # Should show v9.x or higher
psql --version    # Should show PostgreSQL 14.x or higher
redis-cli --version  # Should show Redis 7.x or higher
```

**Section sources**
- [Development.md](file://docs/development/Development.md#L18-L35)

## Initial Setup
### 1. Clone the Repository
```bash
git clone https://github.com/LaunchBoxGlobal/LAL-backend.git
cd LAL-backend
```

### 2. Install Dependencies
```bash
npm install
```

This will install all dependencies listed in `package.json`, including:
- Runtime dependencies (express, typeorm, socket.io, etc.)
- Development dependencies (typescript, nodemon, eslint, etc.)

### 3. Set Up Git Hooks (Optional)
```bash
npm run prepare
```

This sets up Husky for pre-commit hooks to ensure code quality.

**Section sources**
- [Development.md](file://docs/development/Development.md#L39-L66)

## Environment Configuration
### Create Environment File
Copy the example environment file and configure it:
```bash
cp .env.example .env
```

### Environment Variables Reference
Edit `.env` with your configuration:

**Application Settings**
```env
NODE_ENV=development                    # development | production | staging
PORT=3000                               # API server port
API_VERSION=v1                          # API version prefix
```

**Database Configuration (PostgreSQL)**
```env
DB_HOST=localhost                       # Database host
DB_PORT=5432                            # Database port
DB_USERNAME=your_db_user                # Database username
DB_PASSWORD=your_db_password            # Database password
DB_NAME=lookalikematch_dev              # Database name
DB_SYNCHRONIZE=false                    # Auto-sync entities (NEVER true in production)
DB_LOGGING=true                         # Enable SQL query logging
DB_POOL_SIZE=10                         # Connection pool size
```

**Redis Configuration (Caching & Sessions)**
```env
REDIS_HOST=localhost                    # Redis host
REDIS_PORT=6379                         # Redis port
REDIS_PASSWORD=                         # Redis password (leave empty if none)
REDIS_DB=0                              # Redis database number
REDIS_TTL=3600                          # Cache TTL in seconds
```

**JWT Authentication**
```env
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d                       # Token expiration (e.g., 7d, 24h, 60m)
JWT_REFRESH_SECRET=your-refresh-token-secret
JWT_REFRESH_EXPIRES_IN=30d              # Refresh token expiration
```

**AWS Services**
```env
# AWS Credentials
AWS_REGION=us-east-1                    # AWS region
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key

# S3 Configuration
AWS_S3_BUCKET=your-s3-bucket-name       # S3 bucket for file uploads
AWS_S3_REGION=us-east-1                 # S3 bucket region

# AWS Rekognition (Face recognition)
AWS_REKOGNITION_COLLECTION_ID=lookalike-faces
AWS_REKOGNITION_MIN_CONFIDENCE=90       # Minimum confidence for face detection

# AWS Translate
AWS_TRANSLATE_ENABLED=true              # Enable/disable translation service
```

**Firebase Configuration (Push Notifications)**
```env
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_PRIVATE_KEY=your-firebase-private-key
FIREBASE_CLIENT_EMAIL=your-firebase-client-email
FIREBASE_DATABASE_URL=https://your-project.firebaseio.com
```

**Email Configuration (SMTP)**
```env
SMTP_HOST=smtp.gmail.com                # SMTP server host
SMTP_PORT=587                           # SMTP port (587 for TLS)
SMTP_SECURE=false                       # Use SSL (true for port 465)
SMTP_USER=your-email@gmail.com          # SMTP username
SMTP_PASSWORD=your-app-password         # SMTP password or app password
SMTP_FROM_NAME=Look-A-Like Match
SMTP_FROM_EMAIL=noreply@lookalikematch.com
```

**Rate Limiting**
```env
RATE_LIMIT_WINDOW_MS=900000             # 15 minutes in milliseconds
RATE_LIMIT_MAX_REQUESTS=100             # Max requests per window
```

**CORS Configuration**
```env
CORS_ORIGIN=http://localhost:3001       # Allowed origins (comma-separated)
CORS_CREDENTIALS=true                   # Allow credentials
```

**File Upload Limits**
```env
MAX_FILE_SIZE=10485760                  # 10MB in bytes
MAX_FILES_PER_UPLOAD=5                  # Maximum files per request
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/webp,video/mp4
```

**Geolocation**
```env
MAX_DISTANCE_KM=50                      # Maximum match distance in kilometers
DEFAULT_DISTANCE_KM=25                  # Default search radius
```

**Socket.IO Configuration**
```env
SOCKET_IO_CORS_ORIGIN=http://localhost:3001
SOCKET_IO_PATH=/socket.io
SOCKET_IO_PING_TIMEOUT=60000            # 60 seconds
SOCKET_IO_PING_INTERVAL=25000           # 25 seconds
```

**Monitoring & Logging**
```env
# Sentry (Error tracking)
SENTRY_DSN=your-sentry-dsn-url
SENTRY_ENVIRONMENT=development
SENTRY_TRACES_SAMPLE_RATE=1.0           # 1.0 = 100% sampling

# Logging
LOG_LEVEL=info                          # error | warn | info | debug | verbose
LOG_FILE_PATH=logs/app.log              # Log file location
```

**Cron Jobs**
```env
ENABLE_CRON_JOBS=true                   # Enable scheduled tasks
CLEANUP_CRON_SCHEDULE=0 2 * * *         # Daily at 2 AM
```

**Feature Flags**
```env
ENABLE_SWAGGER_DOCS=true                # Enable API documentation
ENABLE_SOCIAL_LOGIN=true                # Enable social authentication
ENABLE_VIDEO_CALLS=true                 # Enable video call features
ENABLE_AI_MATCHING=true                 # Enable AI-powered matching
```

### Important Security Notes
⚠️ **NEVER commit `.env` file to version control**

- The `.env` file contains sensitive credentials
- Always use `.env.example` as a template
- Rotate secrets regularly in production
- Use different credentials for each environment

**Section sources**
- [Development.md](file://docs/development/Development.md#L179-L326)

## Development Workflow
### Starting the Development Server
The development server uses `nodemon` for automatic restarts on file changes:
```bash
npm run dev
```

**What happens:**
1. TypeScript files are compiled on-the-fly using `ts-node`
2. Change module aliases to `src` in `package.json`
3. Module aliases (`@/`) resolve to `src/` directory
4. Server restarts automatically on file changes
5. TypeScript path mappings are registered via `tsconfig-paths`

### Development Server Features
- ✅ **Hot Reload**: Automatic restart on file changes
- ✅ **TypeScript Support**: Direct TS execution without pre-compilation
- ✅ **Path Aliases**: Use `@/` instead of relative imports
- ✅ **Error Reporting**: Detailed TypeScript error messages
- ✅ **Debug Mode**: Verbose logging enabled

### Example Output
```bash
[nodemon] 3.1.11
[nodemon] to restart at any time, enter `rs`
[nodemon] watching path(s): src/**/*
[nodemon] watching extensions: ts,json
[nodemon] starting `ts-node -r tsconfig-paths/register src/server.ts`
🚀 Server running on port 3000
✅ Database connected
✅ Redis connected
```

**Section sources**
- [Development.md](file://docs/development/Development.md#L339-L377)

## Project Structure
Understanding the project organization will help you navigate and develop efficiently.

### Root Directory Structure
```
look-a-like-match/
├── src/                        # Source code (development)
│   ├── modules/                # Feature modules (modular architecture)
│   ├── cache/                  # Redis caching layer
│   ├── clients/                # External service clients
│   ├── config/                 # Application configuration
│   ├── exceptions/             # Custom error classes
│   ├── middlewares/            # Express middleware functions
│   ├── processors/             # Background job processors
│   ├── utils/                  # Utility functions
│   ├── app.ts                  # Express app setup
│   ├── constants.ts            # Application constants
│   ├── sentry.ts               # Error tracking configuration
│   └── server.ts               # Application entry point
├── build/                      # Compiled code (production)
├── logs/                       # Application logs
├── node_modules/               # Dependencies
├── .env                        # Environment variables (gitignored)
├── .env.example                # Environment template
├── .eslintrc.json              # ESLint configuration
├── .gitignore                  # Git ignore rules
├── .prettierrc                 # Prettier configuration
├── DEVELOPMENT.md              # This file
├── ecosystem.config.js         # PM2 configuration
├── nodemon.json                # Nodemon configuration
├── package.json                # Project metadata & scripts
├── package-lock.json           # Dependency lock file
└── tsconfig.json               # TypeScript configuration
```

### Module-Based Architecture
Each feature is organized as a self-contained module with consistent structure:
```
src/modules/<feature-name>/
├── route.ts           # Express route definitions
├── controller.ts      # HTTP request handlers
├── service.ts         # Business logic layer
└── repo.ts           # Database repository (TypeORM)
```

### Available Modules
The application includes the following feature modules:
- **admin** - Administrative functions and user management
- **auth** - Authentication and authorization
- **blocked-user** - User blocking functionality
- **chat** - Real-time messaging system
- **dating-preference** - User dating preferences
- **interest** - User interests and hobbies
- **language** - Multi-language support
- **lifestyle-preference** - Lifestyle compatibility settings
- **match** - Matching algorithm and suggestions
- **notification** - Push notifications and alerts
- **otp** - One-time password verification
- **prompt** - User prompts and questions
- **reaction** - Reactions and interactions
- **removed-user** - User removal and soft deletes
- **role** - Role-based access control
- **user** - Core user management
- **user-photo** - Photo uploads and management
- **user-profile** - User profile information
- **user-prompt** - User prompt responses

### Module Example: User Module
```
src/modules/user/
├── route.ts              # Defines /api/v1/users endpoints
├── controller.ts         # Handles HTTP requests, validation
├── service.ts           # Business logic, orchestration
└── repo.ts              # Database queries using TypeORM
```

**Flow:**
1. **Route** → Receives HTTP request
2. **Controller** → Validates input, calls service
3. **Service** → Executes business logic, calls repository
4. **Repository** → Performs database operations

**Section sources**
- [Development.md](file://docs/development/Development.md#L69-L151)

## Core Components
- Express application bootstrap and routing registration are centralized in the Express app file. Authentication and authorization middleware are applied globally to enforce access control.
- The server initializes database connections, Redis, Socket.IO, and background queue consumers on startup.
- TypeORM DataSource defines entities, connection settings, and migration paths.
- Authentication middleware validates tokens and enforces role-based access for admin routes.

**Section sources**
- [src/app.ts](file://src/app.ts#L1-L68)
- [src/server.ts](file://src/server.ts#L1-L37)
- [src/config/data-source.ts](file://src/config/data-source.ts#L1-L74)
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)

## Architecture Overview
The system uses a layered architecture:
- Presentation: Express routes and controllers
- Application: Services orchestrating business logic
- Persistence: TypeORM repositories and entities
- Infrastructure: External clients (AWS S3/Rekognition, Firebase), Redis, logging, monitoring

```mermaid
graph TB
CLIENT["Client Apps"]
ROUTER["Express Router<br/>src/app.ts"]
CTRL_USER["UserController<br/>src/modules/user/controller.ts"]
SVC_USER["UserService<br/>src/modules/user/service.ts"]
REPO_USER["User Repository<br/>src/modules/user/repo.ts"]
ENTITIES["TypeORM Entities<br/>src/config/data-source.ts"]
DB["PostgreSQL"]
CACHE["Redis"]
S3["AWS S3"]
REK["AWS Rekognition"]
FCM["Firebase Cloud Messaging"]
CLIENT --> ROUTER
ROUTER --> CTRL_USER
CTRL_USER --> SVC_USER
SVC_USER --> REPO_USER
REPO_USER --> ENTITIES
ENTITIES --> DB
SVC_USER --> CACHE
SVC_USER --> S3
SVC_USER --> REK
SVC_USER --> FCM
```

**Diagram sources**
- [src/app.ts](file://src/app.ts#L1-L68)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L561)
- [src/config/data-source.ts](file://src/config/data-source.ts#L1-L74)

## Detailed Component Analysis

### Module Pattern and Naming Conventions
- Each feature module follows a consistent structure: route.ts, controller.ts, service.ts, repo.ts, DTOs, enums, messages, and optional middleware.
- Route files define HTTP endpoints and wire them to controller methods.
- Controllers handle request validation, extract user context, and delegate to services.
- Services encapsulate business logic, orchestrate repositories, external clients, and caches.
- Repositories abstract database operations using TypeORM.

```mermaid
flowchart TD
Start(["HTTP Request"]) --> Route["Route Handler<br/>route.ts"]
Route --> Controller["Controller Method<br/>controller.ts"]
Controller --> Validation["Validation & DTO Binding"]
Validation --> Service["Service Method<br/>service.ts"]
Service --> Repo["Repository Calls<br/>repo.ts"]
Repo --> DB["PostgreSQL"]
Service --> External["External Clients<br/>AWS, Firebase, Redis"]
Service --> Cache["Redis Cache"]
Service --> Result["Formatted Response"]
Result --> End(["HTTP Response"])
```

**Diagram sources**
- [src/modules/user/route.ts](file://src/modules/user/route.ts#L1-L35)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L561)

**Section sources**
- [Development.md](file://docs/development/Development.md#L106-L151)
- [src/modules/user/route.ts](file://src/modules/user/route.ts#L1-L35)
- [src/modules/user/controller.ts](file://src/modules/user/controller.ts#L1-L180)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L561)

### Authentication and Authorization Middleware
- Authentication verifies Bearer tokens and attaches user claims to the request.
- Authorization enforces role checks; admin routes require admin role, while others require user role.
- Public routes are whitelisted for unauthenticated access.

```mermaid
sequenceDiagram
participant C as "Client"
participant R as "Router<br/>src/app.ts"
participant A as "Auth Middleware<br/>authenticate"
participant Z as "Authorize Middleware<br/>authorize"
participant Ctrl as "Controller<br/>controller.ts"
C->>R : "HTTP Request"
R->>A : "authenticate()"
A-->>R : "Attach user or 401"
R->>Z : "authorize()"
Z-->>R : "Allow or 403"
R->>Ctrl : "Invoke handler"
Ctrl-->>C : "Response"
```

**Diagram sources**
- [src/app.ts](file://src/app.ts#L42-L62)
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L173)

**Section sources**
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [src/app.ts](file://src/app.ts#L42-L62)

### Migration Workflow
- Migrations are managed via TypeORM CLI commands integrated into npm scripts.
- Create, generate, run, and revert migrations using dedicated scripts.

```mermaid
flowchart TD
Dev["Developer"] --> Create["npm run migrate:create -- <Name>"]
Dev --> Generate["npm run migrate:generate"]
Dev --> Run["npm run migrate:run"]
Dev --> Revert["npm run migrate:revert"]
Run --> DB["PostgreSQL Schema Updated"]
```

**Diagram sources**
- [package.json](file://package.json#L20-L23)
- [src/config/data-source.ts](file://src/config/data-source.ts#L71-L71)

**Section sources**
- [package.json](file://package.json#L20-L23)
- [src/config/data-source.ts](file://src/config/data-source.ts#L71-L71)

### Testing Guidelines
- Unit tests: Place near the code under test (e.g., service tests alongside service.ts).
- Integration tests: Validate controller-to-service flows and repository interactions.
- Mock external dependencies (AWS, Redis, database) to isolate units.
- Use deterministic fixtures and cleanup after tests.
- Keep tests focused, fast, and deterministic.

### Pull Request and Code Review Workflow
- Branch from develop, keep commits small and focused.
- Include tests and documentation updates.
- Run linting and formatting locally before committing.
- Open PRs targeting develop; request reviews from maintainers.
- Resolve comments promptly and re-run checks.

### Continuous Integration and Deployment
- CI/CD is configured via GitHub Actions; the workflow file is present but currently disabled.
- Deployment to production targets an EC2 instance using SSH, PM2, and environment variables.

```mermaid
sequenceDiagram
participant Dev as "Developer"
participant GH as "GitHub Actions<br/>.github/workflows/deploy.yml"
participant EC2 as "EC2 Server"
participant PM2 as "PM2"
Dev->>GH : "Push to branch"
GH->>EC2 : "SSH & Deploy"
EC2->>EC2 : "Install deps, build"
EC2->>PM2 : "Start app"
PM2-->>Dev : "Service available"
```

**Diagram sources**
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml#L1-L101)

**Section sources**
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml#L1-L101)

## Dependency Analysis
- Build and runtime dependencies are declared in package.json.
- Scripts integrate linting, formatting, TypeORM migrations, and development server.
- Path aliases enable clean imports using @/ and are resolved at runtime and compile time.

```mermaid
graph LR
PKG["package.json"]
ESL["ESLint<br/>.eslintrc.json"]
PRET["Prettier<br/>.prettierrc"]
HSK["Husky<br/>.husky/pre-commit"]
TSC["TypeScript<br/>tsconfig.json"]
APP["src/app.ts"]
SRV["src/server.ts"]
PKG --> ESL
PKG --> PRET
PKG --> HSK
ESL --> APP
ESL --> SRV
PRET --> APP
PRET --> SRV
TSC --> APP
TSC --> SRV
```

**Diagram sources**
- [package.json](file://package.json#L1-L108)
- [.eslintrc.json](file://.eslintrc.json#L1-L30)
- [.prettierrc](file://.prettierrc#L1-L9)
- [.husky/pre-commit](file://.husky/pre-commit#L1-L5)
- [tsconfig.json](file://tsconfig.json#L1-L28)
- [src/app.ts](file://src/app.ts#L1-L68)
- [src/server.ts](file://src/server.ts#L1-L37)

**Section sources**
- [package.json](file://package.json#L1-L108)
- [tsconfig.json](file://tsconfig.json#L1-L28)

## Performance Considerations
- Use pagination in service methods to limit result sets.
- Leverage Redis caching for frequently accessed data and computed results.
- Batch external API calls and avoid synchronous I/O in hot paths.
- Monitor database queries and add indexes for common filters.
- Use connection pooling and keep-alive settings appropriately.
- Profile CPU and memory in staging and production environments.

## Troubleshooting Guide
Common issues and resolutions:

### 1. Port Already in Use
**Error:**
```
Error: listen EADDRINUSE: address already in use :::3000
```

**Solution:**
```bash
# Find process using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>

# Or use different port in .env
PORT=3001
```

### 2. Database Connection Failed
**Error:**
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

**Solution:**
```bash
# Check if PostgreSQL is running
service postgresql status

# Start PostgreSQL
service postgresql start

# Verify connection
psql -h localhost -U your_db_user -d lookalikematch_dev
```

### 3. Redis Connection Failed
**Error:**
```
Error: Redis connection refused
```

**Solution:**
```bash
# Start Redis server
redis-server

# Or as service
service redis-server start

# Test connection
redis-cli ping  # Should return "PONG"
```

### 4. Module Alias Not Resolving
**Error:**
```
Error: Cannot find module '@/services/user.service'
```

**Solution:**

For development:
```bash
# Ensure tsconfig-paths is registered
nodemon --exec ts-node -r tsconfig-paths/register src/server.ts
```

For production:
```bash
# Ensure module-alias is imported first in server.ts
import 'module-alias/register';
```

### 5. TypeScript Compilation Errors
**Error:**
```
error TS2307: Cannot find module '@/types'
```

**Solution:**
```bash
# Clear TypeScript cache
rm -rf build/
rm -rf node_modules/.cache

# Reinstall dependencies
npm install

# Rebuild
npm run build
```

**Section sources**
- [Development.md](file://docs/development/Development.md#L573-L693)

## Conclusion
This guide consolidates the development workflow, standards, and operational practices for the Look-A-Like Match platform. By following the established patterns—module-first architecture, strict linting/formatting, robust middleware, and migration discipline—you can contribute effectively and maintain code quality at scale.

## Appendices

### Coding Standards and Tooling
- ESLint configuration extends Airbnb base and TypeScript recommended rules, integrates Prettier, and enforces strict rules for console usage and unused variables.
- Prettier formatting rules enforce semicolons, trailing commas, single quotes, print width, tab width, and arrow parens.
- Husky pre-commit hook runs linting to prevent committing problematic code.

**Section sources**
- [.eslintrc.json](file://.eslintrc.json#L1-L30)
- [.prettierrc](file://.prettierrc#L1-L9)
- [.husky/pre-commit](file://.husky/pre-commit#L1-L5)

### Development Workflow Checklist
- Install prerequisites and clone the repository.
- Install dependencies and set up Git hooks.
- Configure environment variables from the example template.
- Start the development server and verify health checks.
- Run linting and formatting before committing.

**Section sources**
- [Development.md](file://docs/development/Development.md#L18-L66)

### Production Startup and Scaling
- Build the project and start the server using PM2 with cluster mode.
- Ensure environment variables are present and services are reachable.

**Section sources**
- [Development.md](file://docs/development/Development.md#L380-L413)
- [ecosystem.config.json](file://ecosystem.config.json#L1-L18)

### Module Aliases Configuration
Module aliases allow you to use clean import paths like `@/services/user` instead of `../../../services/user`.

#### Development Mode (`npm run dev`)
**Module Alias Resolution:**
```
@/ → src/
```

**Configuration Files:**

1. **`tsconfig.json`** - TypeScript path mapping:
```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["src/*"],
      "@/modules/*": ["src/modules/*"]
    }
  }
}
```

2. **`package.json`** - Runtime module aliases:
```json
{
  "_moduleAliases": {
    "@": "src"
  }
}
```

3. **`nodemon.json`** - Register paths on startup:
```json
{
  "execMap": {
    "ts": "ts-node -r tsconfig-paths/register"
  }
}
```

**Example Usage in Development:**
```typescript
// Instead of this:
import { UserService } from '../../../modules/user/service';
import { authMiddleware } from '../../../middlewares/auth';

// Use this:
import { UserService } from '@/modules/user/service';
import { authMiddleware } from '@/middlewares/auth';
```

#### Production Mode (`npm run build` + `npm start`)
**Module Alias Resolution:**
```
@/ → build/
```

**Configuration:**

1. **`tsconfig.json`** - Compiles with path mappings
2. **`package.json`** - Update `_moduleAliases` for production:
```json
{
  "_moduleAliases": {
    "@": "build"
  }
}
```

3. **`src/server.ts`** - Register aliases at startup:
```typescript
import 'module-alias/register'; // Must be first import
import express from 'express';
// ... rest of imports
```

**Section sources**
- [Development.md](file://docs/development/Development.md#L416-L522)

### Code Quality
#### Linting
Check code for style and syntax issues:
```bash
npm run lint
```

Automatically fix linting issues:
```bash
npm run lint:fix
```

#### Code Formatting
Format code with Prettier:
```bash
npm run format
```

#### ESLint Configuration
The project uses:
- **TypeScript ESLint** for TypeScript-specific rules
- **Prettier** for consistent formatting
- **Airbnb style guide** as base configuration

#### Pre-commit Hooks
Husky runs linting and formatting before each commit:

1. Staged files are linted
2. Code is formatted automatically
3. Commit is blocked if errors exist

To bypass (not recommended):
```bash
git commit --no-verify
```

**Section sources**
- [Development.md](file://docs/development/Development.md#L525-L571)

### Building for Production
#### Build Process
The build process compiles TypeScript to JavaScript:
```bash
npm run build
```

**What happens:**
1. TypeScript compiler (`tsc`) reads `tsconfig.json`
2. Change module aliases to `build` in `package.json`
3. All `.ts` files in `src/` are compiled to `.js` files
4. Output is written to `build/` directory
5. Type declarations (`.d.ts`) are generated
6. Source maps are created for debugging

#### Starting Production Server
After building, start the production server:
```bash
npm start
```

**Important Notes:**
- Uses compiled JavaScript from `build/` directory
- Module aliases resolve to `build/` instead of `src/`
- No automatic restart (use PM2 or similar in production)
- Optimized for performance

**Section sources**
- [Development.md](file://docs/development/Development.md#L380-L413)

### Additional Resources
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [TypeORM Documentation](https://typeorm.io/)
- [Express.js Guide](https://expressjs.com/en/guide/routing.html)
- [Socket.IO Documentation](https://socket.io/docs/v4/)
- [Redis Documentation](https://redis.io/documentation/)

### Support
For issues and questions:
- **Bug Reports**: [GitHub Issues](https://github.com/LaunchBoxGlobal/LAL-Backend/issues)
- **Email**: afshal.hassan@launchboxglobal.co

**Section sources**
- [Development.md](file://docs/development/Development.md#L696-L717)