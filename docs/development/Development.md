# Development Guide - Look-A-Like Match API

> Enterprise-grade dating platform API built with Node.js, Express, TypeScript, and TypeORM

## Table of Contents

- [Prerequisites](#prerequisites)
- [Initial Setup](#initial-setup)
- [Environment Configuration](#environment-configuration)
- [Development Workflow](#development-workflow)
- [Building for Production](#building-for-production)
- [Module Aliases Configuration](#module-aliases-configuration)
- [Code Quality](#code-quality)
- [Troubleshooting](#troubleshooting)

---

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

---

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

---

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

### Example Code Structure

**route.ts**

```typescript
import { Router } from 'express';
import { UserController } from './controller';
import { authMiddleware } from '@/middlewares/auth';

const router = Router();
const controller = new UserController();

router.get('/users/:id', authMiddleware, controller.getUser);
router.put('/users/:id', authMiddleware, controller.updateUser);

export default router;
```

---

## Environment Configuration

### Create Environment File

Copy the example environment file and configure it:

```bash
cp .env.example .env
```

### Environment Variables Reference

Edit `.env` with your configuration:

```env
# ==============================================
# APPLICATION SETTINGS
# ==============================================
NODE_ENV=development                    # development | production | staging
PORT=3000                               # API server port
API_VERSION=v1                          # API version prefix

# ==============================================
# DATABASE CONFIGURATION (PostgreSQL)
# ==============================================
DB_HOST=localhost                       # Database host
DB_PORT=5432                            # Database port
DB_USERNAME=your_db_user                # Database username
DB_PASSWORD=your_db_password            # Database password
DB_NAME=lookalikematch_dev              # Database name
DB_SYNCHRONIZE=false                    # Auto-sync entities (NEVER true in production)
DB_LOGGING=true                         # Enable SQL query logging
DB_POOL_SIZE=10                         # Connection pool size

# ==============================================
# REDIS CONFIGURATION (Caching & Sessions)
# ==============================================
REDIS_HOST=localhost                    # Redis host
REDIS_PORT=6379                         # Redis port
REDIS_PASSWORD=                         # Redis password (leave empty if none)
REDIS_DB=0                              # Redis database number
REDIS_TTL=3600                          # Cache TTL in seconds

# ==============================================
# JWT AUTHENTICATION
# ==============================================
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d                       # Token expiration (e.g., 7d, 24h, 60m)
JWT_REFRESH_SECRET=your-refresh-token-secret
JWT_REFRESH_EXPIRES_IN=30d              # Refresh token expiration

# ==============================================
# AWS SERVICES
# ==============================================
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

# ==============================================
# FIREBASE CONFIGURATION (Push Notifications)
# ==============================================
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_PRIVATE_KEY=your-firebase-private-key
FIREBASE_CLIENT_EMAIL=your-firebase-client-email
FIREBASE_DATABASE_URL=https://your-project.firebaseio.com

# ==============================================
# EMAIL CONFIGURATION (SMTP)
# ==============================================
SMTP_HOST=smtp.gmail.com                # SMTP server host
SMTP_PORT=587                           # SMTP port (587 for TLS)
SMTP_SECURE=false                       # Use SSL (true for port 465)
SMTP_USER=your-email@gmail.com          # SMTP username
SMTP_PASSWORD=your-app-password         # SMTP password or app password
SMTP_FROM_NAME=Look-A-Like Match
SMTP_FROM_EMAIL=noreply@lookalikematch.com

# ==============================================
# RATE LIMITING
# ==============================================
RATE_LIMIT_WINDOW_MS=900000             # 15 minutes in milliseconds
RATE_LIMIT_MAX_REQUESTS=100             # Max requests per window

# ==============================================
# CORS CONFIGURATION
# ==============================================
CORS_ORIGIN=http://localhost:3001       # Allowed origins (comma-separated)
CORS_CREDENTIALS=true                   # Allow credentials

# ==============================================
# FILE UPLOAD LIMITS
# ==============================================
MAX_FILE_SIZE=10485760                  # 10MB in bytes
MAX_FILES_PER_UPLOAD=5                  # Maximum files per request
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/webp,video/mp4

# ==============================================
# GEOLOCATION
# ==============================================
MAX_DISTANCE_KM=50                      # Maximum match distance in kilometers
DEFAULT_DISTANCE_KM=25                  # Default search radius

# ==============================================
# SOCKET.IO CONFIGURATION
# ==============================================
SOCKET_IO_CORS_ORIGIN=http://localhost:3001
SOCKET_IO_PATH=/socket.io
SOCKET_IO_PING_TIMEOUT=60000            # 60 seconds
SOCKET_IO_PING_INTERVAL=25000           # 25 seconds

# ==============================================
# MONITORING & LOGGING
# ==============================================
# Sentry (Error tracking)
SENTRY_DSN=your-sentry-dsn-url
SENTRY_ENVIRONMENT=development
SENTRY_TRACES_SAMPLE_RATE=1.0           # 1.0 = 100% sampling

# Logging
LOG_LEVEL=info                          # error | warn | info | debug | verbose
LOG_FILE_PATH=logs/app.log              # Log file location

# ==============================================
# CRON JOBS
# ==============================================
ENABLE_CRON_JOBS=true                   # Enable scheduled tasks
CLEANUP_CRON_SCHEDULE=0 2 * * *         # Daily at 2 AM

# ==============================================
# FEATURE FLAGS
# ==============================================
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

---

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

---

## Building for Production

### Build Process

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

### Starting Production Server

After building, start the production server:

```bash
npm start
```

**Important Notes:**

- Uses compiled JavaScript from `build/` directory
- Module aliases resolve to `build/` instead of `src/`
- No automatic restart (use PM2 or similar in production)
- Optimized for performance

---

## Module Aliases Configuration

Module aliases allow you to use clean import paths like `@/services/user` instead of `../../../services/user`.

### Development Mode (`npm run dev`)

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
      "@/*": ["src/*"]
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

### Production Mode (`npm run build` + `npm start`)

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

### Switching Between Environments

The `_moduleAliases` configuration in `package.json` should be updated based on environment:

**For Development:**

```json
"_moduleAliases": {
  "@": "src"
}
```

**For Production:**

```json
"_moduleAliases": {
  "@": "build"
}
```

---

## Code Quality

### Linting

Check code for style and syntax issues:

```bash
npm run lint
```

Automatically fix linting issues:

```bash
npm run lint:fix
```

### Code Formatting

Format code with Prettier:

```bash
npm run format
```

### ESLint Configuration

The project uses:

- **TypeScript ESLint** for TypeScript-specific rules
- **Prettier** for consistent formatting
- **Airbnb style guide** as base configuration

### Pre-commit Hooks

Husky runs linting and formatting before each commit:

1. Staged files are linted
2. Code is formatted automatically
3. Commit is blocked if errors exist

To bypass (not recommended):

```bash
git commit --no-verify
```

---

## Troubleshooting

### Common Issues and Solutions

#### 1. **Port Already in Use**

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

#### 2. **Database Connection Failed**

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

#### 3. **Redis Connection Failed**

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

#### 4. **Module Alias Not Resolving**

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

#### 5. **TypeScript Compilation Errors**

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

### Getting Help

- **Check logs**: `tail -f logs/app.log`
- **Enable debug mode**: Set `LOG_LEVEL=debug` in `.env`
- **Review TypeORM queries**: Set `DB_LOGGING=true` in `.env`
- **Check environment**: Ensure all required env vars are set
- **Verify services**: Ensure PostgreSQL, Redis are running

---

## Additional Resources

- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [TypeORM Documentation](https://typeorm.io/)
- [Express.js Guide](https://expressjs.com/en/guide/routing.html)
- [Socket.IO Documentation](https://socket.io/docs/v4/)
- [Redis Documentation](https://redis.io/documentation)

---

## Support

For issues and questions:

- **Bug Reports**: [GitHub Issues](https://github.com/LaunchBoxGlobal/LAL-Backend/issues)
- **Email**: afshal.hassan@launchboxglobal.co

---

**Last Updated**: February 2026
**Version**: 1.1.0
