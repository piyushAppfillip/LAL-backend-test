# LookALike - Dating Platform API

An enterprise-grade dating platform backend API built with modern technologies including Node.js, Express, TypeScript, and TypeORM. The platform provides comprehensive matching, real-time communication, user management, and administrative features for a scalable dating application.

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Documentation](#documentation)
- [Available Scripts](#available-scripts)
- [Architecture](#architecture)
- [Key Modules](#key-modules)
- [Environment Configuration](#environment-configuration)
- [License](#license)

## Overview

**Look-A-Like Match** is a production-ready dating platform API that enables users to discover matches based on AI-powered recommendations and facial recognition. The system features real-time messaging, activity tracking, subscription management, photo verification, and comprehensive admin controls.

**Version:** 1.1.0  
**Author:** Launchbox Global Team

## Key Features

### User & Authentication

- **User Management** - Complete user registration, profile customization, activity tracking, and account management
- **Authentication & Authorization** - JWT-based token authentication with multi-role-based access control (RBAC)
- **Social Login Integration** - Google OAuth and Apple Sign-In support

### Matching & Discovery

- **Advanced Matching Engine** - AI-powered recommendation algorithm with intelligent preference matching
- **User Preferences & Interests** - Granular preference settings including age, location, lifestyle, and interests
- **Activity Status Tracking** - Real-time user online/offline status and activity history

### Communication & Engagement

- **Real-Time Chat** - Socket.IO powered instant messaging with typing indicators and delivery status
- **Notification System** - Multi-channel notifications (push, email, in-app) with custom templates
- **Engagement Tracking** - Like/reaction system with engagement metrics and user activity logs

### Media & Content

- **Photo Management** - Secure photo upload with AWS S3 storage and intelligent organization
- **Photo Verification** - AWS Rekognition-powered facial recognition and photo quality validation
- **Face Collection Indexing** - Advanced facial recognition collections for matching accuracy

### Monetization & Administration

- **Subscription Management** - Flexible subscription plans with recurring billing and payment processing
- **Admin Controls** - Comprehensive admin dashboard for user management, content moderation, and system monitoring
- **Announcements & Prompts** - Admin-driven system announcements and user prompts

### Backend Performance

- **Background Job Processing** - Scalable asynchronous task queue with BullMQ for messages, notifications, and announcements
- **Caching Layer** - Redis-backed multi-tier caching for optimized performance and reduced database load
- **Error Tracking & Monitoring** - Sentry integration for real-time error tracking and performance profiling

## Technology Stack

### Core Framework

- **Runtime:** Node.js v18+ (LTS)
- **Framework:** Express 5.x
- **Language:** TypeScript
- **ORM:** TypeORM

### Database & Caching

- **Database:** PostgreSQL 14+
- **Cache:** Redis 7+

### Real-Time & Background Processing

- **Real-Time Communication:** Socket.IO
- **Job Queue:** BullMQ
- **Message Queue:** Redis-backed

### Cloud Services

- **File Storage:** AWS S3
- **Facial Recognition:** AWS Rekognition
- **Translation:** AWS Translate
- **Identity:** Firebase Admin SDK, Google OAuth, Apple Sign-In

### Utilities & Middleware

- **Authentication:** JWT (jsonwebtoken)
- **Password Hashing:** bcrypt
- **Email:** SMTP integration
- **Validation:** class-validator, class-transformer
- **HTTP Client:** Axios
- **Monitoring:** Sentry
- **Logging:** Winston
- **Rate Limiting:** express-rate-limit
- **CORS:** cors middleware

### Development Tools

- **Bundler:** TypeScript Compiler (tsc)
- **Development Server:** Nodemon
- **Linting:** ESLint
- **Code Formatting:** Prettier
- **Database Migrations:** TypeORM CLI
- **Process Management:** PM2 (via ecosystem.config.json)
- **Git Hooks:** Husky

## Quick Start

### Prerequisites

Before you begin, ensure you have:

- Node.js v18.x or higher (LTS recommended)
- npm v9.x or higher
- PostgreSQL v14.x or higher
- Redis v7.x or higher
- Git

### Installation

```bash
# Clone the repository
git clone https://github.com/LaunchBoxGlobal/LAL-backend.git
cd LAL-backend

# Install dependencies
npm install

# Setup environment configuration
cp .env.example .env

# Configure your .env file with required credentials and settings
# (Database, Redis, JWT, AWS, Firebase, SMTP, etc.)

# Run database migrations
npm run migrate:run

# Start development server
npm run dev
```

### Running in Production

```bash
# Build the project
npm run build

# Start the application
npm start
```

## Project Structure

```
src/
├── config/                 # Application configuration
│   ├── env.config.ts      # Environment variables
│   ├── data-source.ts     # TypeORM database configuration
│   ├── redis.config.ts    # Redis configuration
│   ├── aws-s3.config.ts   # AWS S3 client setup
│   ├── aws-rekognition.config.ts  # AWS Rekognition setup
│   ├── firebase.config.ts # Firebase configuration
│   └── ...
├── modules/               # Feature modules (modular architecture)
│   ├── auth/             # Authentication & Authorization
│   ├── user/             # User management
│   ├── chat/             # Chat & messaging
│   ├── notification/     # Notifications system
│   ├── match/            # Matching engine
│   ├── subscription/     # Subscription management
│   ├── reaction/         # Like/reaction system
│   ├── media/            # Media & photo management
│   ├── user-photo/       # Photo handling
│   ├── admin/            # Admin features
│   ├── announcement/     # Announcements
│   ├── customer-support/ # Support tickets
│   └── ...
├── middlewares/          # Express middleware
│   ├── auth.middleware.ts
│   ├── global.middleware.ts
│   └── logging.middleware.ts
├── queues/               # Background job workers
│   ├── message/          # Message processing
│   ├── notification/     # Notification processing
│   └── announcement/     # Announcement processing
├── cache/                # Caching utilities
├── utils/                # Shared utilities
├── exceptions/           # Custom error classes
├── schedulers/           # Scheduled tasks (cron jobs)
├── clients/              # Third-party API clients (Google, Apple)
├── private-keys/         # Private keys for services
├── app.ts               # Express app setup
├── server.ts            # Server bootstrap
├── middleware.ts        # Global middleware configuration
└── auth.middleware.ts   # Authentication setup

migrations/              # Database migrations
docs/                    # Project documentation
build/                   # Compiled JavaScript output
```

## Documentation

Comprehensive documentation is available in the [docs/](docs/) directory. Below is the complete documentation structure:

### Getting Started & Overview

- [Getting Started](docs/architecture/Getting%20Started.md) - Local setup, prerequisites, and first-time configuration
- [Development Guide](docs/architecture/Development%20Guide.md) - Development best practices and workflow
- [Architecture Overview](docs/architecture/Architecture%20Overview.md) - System design and layered architecture

### Core Features

- **[User Management System](docs/architecture/User%20Management%20System/User%20Management%20System.md)** - User registration, profiles, and account management
  - [Core User Operations](docs/architecture/User%20Management%20System/Core%20User%20Operations.md)
  - [User Profile Management](docs/architecture/User%20Management%20System/User%20Profile%20Management.md)
  - [User Activity & Status Tracking](docs/architecture/User%20Management%20System/User%20Activity%20%26%20Status%20Tracking.md)
  - [Blocked Users & Removal System](docs/architecture/User%20Management%20System/Blocked%20Users%20%26%20Removal%20System.md)

- **[Authentication & Authorization](docs/architecture/Authentication%20%26%20Authorization/Authentication%20%26%20Authorization.md)** - JWT and RBAC implementation
  - [JWT & Token Management](docs/architecture/Authentication%20%26%20Authorization/JWT%20%26%20Token%20Management.md)
  - [Password Security & OTP](docs/architecture/Authentication%20%26%20Authorization/Password%20Security%20%26%20OTP.md)
  - [Middleware & Route Protection](docs/architecture/Authentication%20%26%20Authorization/Middleware%20%26%20Route%20Protection.md)

- **[Media & Storage Management](docs/architecture/Media%20%26%20Storage%20Management/Media%20%26%20Storage%20Management.md)** - Photo handling and cloud storage
  - [Photo Upload & Processing](docs/architecture/Media%20%26%20Storage%20Management/Photo%20Upload%20%26%20Processing.md)
  - [AWS S3 Integration](docs/architecture/Media%20%26%20Storage%20Management/AWS%20S3%20Integration.md)
  - [User Photo Management](docs/architecture/Media%20%26%20Storage%20Management/User%20Photo%20Management.md)

- **[Real-time Communication System](docs/architecture/Real-time%20Communication%20System/Real-time%20Communication%20System.md)** - Socket.IO powered chat
  - [Message Handling System](docs/architecture/Real-time%20Communication%20System/Message%20Handling%20System.md)
  - [Conversation Management](docs/architecture/Real-time%20Communication%20System/Conversation%20Management.md)
  - [Event System & User Activity](docs/architecture/Real-time%20Communication%20System/Event%20System%20%26%20User%20Activity.md)

- **[Notification System](docs/architecture/Notification%20System/Notification%20System.md)** - Multi-channel notifications
  - [Delivery Channels & Integration](docs/architecture/Notification%20System/Delivery%20Channels%20%26%20Integration.md)
  - [Template System & Message Generation](docs/architecture/Notification%20System/Template%20System%20%26%20Message%20Generation.md)
  - [Queue Processing & Background Jobs](docs/architecture/Notification%20System/Queue%20Processing%20%26%20Background%20Jobs.md)

- **[Background Job Processing](docs/architecture/Background%20Job%20Processing/Background%20Job%20Processing.md)** - BullMQ and queue management
  - [Queue Architecture Overview](docs/architecture/Background%20Job%20Processing/Queue%20Architecture%20Overview.md)
  - [Message Queue System](docs/architecture/Background%20Job%20Processing/Message%20Queue%20System.md)
  - [Job Scheduling System](docs/architecture/Background%20Job%20Processing/Job%20Scheduling%20System.md)

- **[Subscription Management](docs/architecture/Subscription%20Management/Subscription%20Management.md)** - Subscription plans and billing
  - [Subscription Model and Data Management](docs/architecture/Subscription%20Management/Subscription%20Model%20and%20Data%20Management.md)
  - [Subscription Scheduler](docs/architecture/Subscription%20Management/Subscription%20Scheduler.md)
  - [Webhook Processing System](docs/architecture/Subscription%20Management/Webhook%20Processing%20System.md)

- **[Admin Panel & System Management](docs/architecture/Admin%20Panel%20%26%20System%20Management/Admin%20Panel%20%26%20System%20Management.md)** - Admin features and controls
  - [User Management](docs/architecture/Admin%20Panel%20%26%20System%20Management/User%20Management.md)
  - [Announcement & Prompt Management](docs/architecture/Admin%20Panel%20%26%20System%20Management/Announcement%20%26%20Prompt%20Management.md)
  - [Content Moderation](docs/architecture/Admin%20Panel%20%26%20System%20Management/Content%20Moderation.md)

### Infrastructure & Deployment

- **[Database Design & ORM](docs/architecture/Database%20Design%20%26%20ORM/Database%20Design%20%26%20ORM.md)** - Entity relationships and schema
  - [Core Entities & Models](docs/architecture/Database%20Design%20%26%20ORM/Core%20Entities%20%26%20Models.md)
  - [Entity Relationships & Associations](docs/architecture/Database%20Design%20%26%20ORM/Entity%20Relationships%20%26%20Associations.md)
  - [Migrations & Schema Management](docs/architecture/Database%20Design%20%26%20ORM/Migrations%20%26%20Schema%20Management.md)

- **[Configuration & Deployment](docs/architecture/Configuration%20%26%20Deployment/Configuration%20%26%20Deployment.md)** - Deployment strategies and environment setup

- **[API Documentation](docs/architecture/API%20Documentation/API%20Endpoints%20%26%20Usage.md)** - RESTful API endpoints and usage

### Development

- [Development Documentation](docs/development/Development.md) - Development environment setup and workflow

## Available Scripts

```bash
# Development
npm run dev              # Start development server with auto-reload (nodemon)
npm run build           # Compile TypeScript to JavaScript
npm run start           # Start production server

# Code Quality
npm run lint            # Check code with ESLint
npm run lint:fix        # Fix linting issues automatically
npm run format          # Format code with Prettier

# Database
npm run migrate:create  # Create a new migration
npm run migrate:generate # Generate migration from entity changes
npm run migrate:run     # Run pending migrations
npm run migrate:revert  # Revert the last migration

# Utilities
npm run prepare         # Setup Git hooks (Husky)
```

## Architecture

The application follows a **modular, layered architecture**:

### Layered Design

1. **Presentation Layer** - Express routes with request validation
2. **Business Logic Layer** - Controllers and services implementing business rules
3. **Data Access Layer** - TypeORM repositories and entity management
4. **Infrastructure Layer** - Database, cache, and external service integrations

### Key Components

- **Express App** - Main HTTP server with middleware chain
- **TypeORM DataSource** - PostgreSQL connection and entity management
- **Redis Client** - Caching and session management
- **Socket.IO** - Real-time bidirectional communication
- **BullMQ Queue** - Asynchronous job processing
- **AWS Services** - S3 for media storage, Rekognition for facial analysis

### Cross-Cutting Concerns

- **Authentication** - JWT-based with role-based access control
- **Caching** - Redis-backed with smart invalidation
- **Logging** - Winston structured logging
- **Error Handling** - Centralized exception handling
- **Monitoring** - Sentry error tracking and performance profiling

## Key Modules

| Module               | Purpose                                       |
| -------------------- | --------------------------------------------- |
| **auth**             | User authentication and authorization         |
| **user**             | User profile and account management           |
| **chat**             | Real-time messaging and conversations         |
| **match**            | Matching algorithm and recommendations        |
| **notification**     | Multi-channel push notifications              |
| **subscription**     | Subscription plans and payments               |
| **reaction**         | Like/unlike and engagement tracking           |
| **media**            | Media upload and processing                   |
| **admin**            | Administrative controls and monitoring        |
| **announcement**     | System announcements and broadcasts           |
| **otp**              | One-time password generation and verification |
| **customer-support** | Support ticket management                     |
| **interest**         | User interests and preferences                |
| **language**         | Multi-language support                        |
| **role**             | Role-based access control                     |

## Environment Configuration

Create a `.env` file based on `.env.example` with the following categories:

- **Application** - App name, version, environment (dev/prod)
- **Database** - PostgreSQL connection details
- **Redis** - Cache and queue configuration
- **JWT** - Token secrets and expiration
- **AWS** - S3, Rekognition, and Translate credentials
- **Firebase** - Firebase project configuration
- **OAuth** - Google and Apple authentication
- **Email** - SMTP configuration
- **Rate Limiting** - Request rate limits
- **File Upload** - Size and type restrictions
- **Monitoring** - Sentry DSN for error tracking
- **Logging** - Winston logger configuration

## License

UNLICENSED - This project is proprietary and confidential.

---

**For detailed information:**

- **Setup:** See [Getting Started](docs/architecture/Getting%20Started.md)
- **Development:** See [Development Guide](docs/architecture/Development%20Guide.md)
- **Architecture:** See [Architecture Overview](docs/architecture/Architecture%20Overview.md)
- **Full Docs:** Browse the [Documentation](docs/)
