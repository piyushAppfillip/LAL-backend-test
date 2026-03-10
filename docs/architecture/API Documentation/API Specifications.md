# API Specifications

<cite>
**Referenced Files in This Document**
- [openapi.yaml](file://openapi.yaml)
- [package.json](file://package.json)
- [src/app.ts](file://src/app.ts)
- [src/config/env.config.ts](file://src/config/env.config.ts)
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts)
- [src/utils/jwt.util.ts](file://src/utils/jwt.util.ts)
- [src/modules/auth/dto.ts](file://src/modules/auth/dto.ts)
- [src/modules/user/dto.ts](file://src/modules/user/dto.ts)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts)
- [src/modules/user/service.ts](file://src/modules/user/service.ts)
- [src/middlewares/global.middleware.ts](file://src/middlewares/global.middleware.ts)
- [src/constants.ts](file://src/constants.ts)
- [src/utils/header.util.ts](file://src/utils/header.util.ts)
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
This document provides comprehensive API specifications for the Look-A-Like Match platform. It covers the OpenAPI 3.0 structure, server configurations, Bearer JWT authentication, API versioning, request/response schemas, validation rules, environment-specific settings, endpoint categorization by tags, pagination and filtering, error handling, testing strategies, documentation generation, and client SDK generation guidelines.

## Project Structure
The API surface is organized around modular routes registered in the central application bootstrap. Middleware enforces authentication and authorization globally, while DTOs define strict request schemas validated at runtime.

```mermaid
graph TB
Client["Client"]
App["Express App<br/>src/app.ts"]
AuthMW["Auth Middleware<br/>src/middlewares/auth.middleware.ts"]
RoutesAuth["Routes: /auth, /otp<br/>src/app.ts"]
RoutesUsers["Routes: /user, /user-profile, /user-prompt<br/>src/app.ts"]
RoutesPrefs["Routes: /dating-preference, /lifestyle-preference<br/>src/app.ts"]
RoutesChat["Routes: /message, /conversation<br/>src/app.ts"]
RoutesAdmin["Routes: /admin<br/>src/app.ts"]
Client --> App
App --> AuthMW
App --> RoutesAuth
App --> RoutesUsers
App --> RoutesPrefs
App --> RoutesChat
App --> RoutesAdmin
```

**Diagram sources**
- [src/app.ts](file://src/app.ts#L1-L68)
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L173)

**Section sources**
- [src/app.ts](file://src/app.ts#L1-L68)

## Core Components
- OpenAPI 3.0 specification: Auto-generated from code and defines servers, security, tags, paths, and schemas.
- Environment configuration: Centralized environment variables and validation.
- Authentication: Bearer JWT enforced via middleware with role-based access control.
- Validation: DTOs with class-validator decorators and runtime validation middleware.
- Pagination and filtering: Implemented in user service/repository queries.
- Error handling: Centralized error handler and Sentry logging.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L1-L747)
- [src/config/env.config.ts](file://src/config/env.config.ts#L1-L156)
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L173)
- [src/middlewares/global.middleware.ts](file://src/middlewares/global.middleware.ts#L6-L20)

## Architecture Overview
The API follows a layered architecture:
- Entry point initializes middleware and routes.
- Authentication middleware verifies Bearer tokens and enforces roles.
- Route handlers delegate to services and repositories.
- DTOs validate inputs; global error handler standardizes errors.

```mermaid
sequenceDiagram
participant C as "Client"
participant A as "App<br/>src/app.ts"
participant AMW as "Auth Middleware<br/>src/middlewares/auth.middleware.ts"
participant S as "Service<br/>src/modules/user/service.ts"
participant R as "Repo<br/>src/modules/user/repo.ts"
C->>A : HTTP Request
A->>AMW : Enforce auth and roles
AMW-->>A : Authorized or error
A->>S : Invoke business logic
S->>R : Query database (pagination/filters)
R-->>S : Results with totalCount
S-->>A : Formatted response
A-->>C : HTTP Response
```

**Diagram sources**
- [src/app.ts](file://src/app.ts#L42-L62)
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L173)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L132-L156)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L355-L509)

## Detailed Component Analysis

### OpenAPI 3.0 Specification
- Title and version: Defined in the spec.
- Servers: Development and production base URLs.
- Security: Bearer JWT applied globally except public endpoints.
- Tags: Categorize endpoints (Auth, Users, OTP, Prompt, Reaction, Chat, Preferences, Block, System).
- Paths: Endpoints for authentication, OTP, blocking, user onboarding, user details, user history, similar faces, preferences, prompts, reactions, admin prompt, and removal.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L1-L747)

### Server Configurations and Versioning
- Base URLs:
  - Development: http://localhost:3000
  - Production: https://lookalikematch.com/api
- API version: Spec version 1.0.1; application version 1.1.0 in package metadata.
- Environment variables are validated at startup.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L6-L10)
- [package.json](file://package.json#L3-L3)
- [src/config/env.config.ts](file://src/config/env.config.ts#L10-L49)

### Security Scheme: Bearer JWT
- Global security requirement applies to most endpoints.
- Public routes explicitly bypass authentication.
- Admin routes enforce admin role.
- JWT secret and expiry configured via environment variables.

```mermaid
flowchart TD
Start(["Incoming Request"]) --> CheckPublic["Is Public Route?"]
CheckPublic --> |Yes| Next1["Proceed"]
CheckPublic --> |No| CheckAuth["Has Bearer Token?"]
CheckAuth --> |No| Err401a["401 Unauthorized"]
CheckAuth --> |Yes| Verify["Verify JWT Secret"]
Verify --> |Missing| Err500["500 Internal Server Error"]
Verify --> |Invalid/Expired| Err401b["401 Unauthorized"]
Verify --> |Valid| RoleCheck["Role Check (user/admin)"]
RoleCheck --> |Unauthorized| Err403["403 Forbidden"]
RoleCheck --> |Authorized| Next1
```

**Diagram sources**
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L173)
- [src/utils/jwt.util.ts](file://src/utils/jwt.util.ts#L27-L68)
- [src/config/env.config.ts](file://src/config/env.config.ts#L100-L104)

**Section sources**
- [openapi.yaml](file://openapi.yaml#L11-L12)
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L57-L77)
- [src/utils/jwt.util.ts](file://src/utils/jwt.util.ts#L27-L68)
- [src/config/env.config.ts](file://src/config/env.config.ts#L100-L104)

### Authentication DTOs and Validation
- LoginDto supports email/password or social provider login.
- Password constraints enforced (length, character sets).
- OTP validation for sign-up completion and password reset.
- DTOs decorated with class-validator and transformed via class-transformer.

**Section sources**
- [src/modules/auth/dto.ts](file://src/modules/auth/dto.ts#L58-L111)
- [src/modules/auth/dto.ts](file://src/modules/auth/dto.ts#L25-L56)
- [src/modules/auth/dto.ts](file://src/modules/auth/dto.ts#L119-L140)

### User DTOs and Validation
- OnboardingDTO requires nested LocationDTO and ProfileDTO with constraints (min/max lengths, date format, enum).
- Interests array validated for non-empty entries.

**Section sources**
- [src/modules/user/dto.ts](file://src/modules/user/dto.ts#L53-L70)
- [src/modules/user/dto.ts](file://src/modules/user/dto.ts#L18-L51)

### Pagination, Filtering, and Sorting
- Pagination: Fixed page size of 10 across user queries.
- Filtering:
  - User history: page, name, category.
  - Similar users: page, interestedIn, minAge, maxAge, minHeight, maxHeight (supports cm/ft).
- Sorting: Ordered by creation date or match time descending.

```mermaid
flowchart TD
QStart(["Query Users"]) --> Filters["Apply Filters:<br/>page, name, category"]
Filters --> Paging["Limit 10 per page"]
Paging --> Exec["Execute SQL with window function<br/>totalCount"]
Exec --> Format["Format response with pagination"]
Format --> QEnd(["Return"])
```

**Diagram sources**
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L644-L800)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L152-L156)

**Section sources**
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L21-L47)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L360-L509)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L45-L71)

### Endpoint Categories and Tags
- Auth: /auth/signup, /auth/complete-signup, /auth/login, /auth/forgot-password, /auth/reset-password
- OTP: /otp/verify, /otp/resend
- Users: /user/onboarding, /user/details, /user/details/{id}, /user/history, /user/similar-faces
- Prompt: /user-prompt, /admin/prompt
- Reaction: /reaction/like, /reaction/dislike
- Preferences: /dating-preference, /lifestyle-preference
- Block: /block-user, /block-user/unblock
- System: /remove-user

**Section sources**
- [openapi.yaml](file://openapi.yaml#L23-L492)

### Request/Response Schemas
- Auth:
  - SignupDto: email (string, email)
  - CompleteSignupDto: fullName, email, password, fcmToken, otp
  - LoginDto: email, password, role, provider, socialToken
  - ForgotPasswordDto: email
  - ResetPasswordDto: email, newPassword, otp
- OTP:
  - VerifyOtpDto: email, action, otp
  - ResendOtpDto: email, action
- Block:
  - BlockUserDto: blockedId (uuid)
  - UnblockUserDto: blockedId (uuid)
- User:
  - OnboardingDTO: nested location, profile, interests[]
  - PersonalDetailsDTO: bodyType, relationshipStatus, childrenPreference, height, unit, languages[]
- Prompt:
  - SavePromptDTO: prompts[] with promptId (uuid), answer (max length 1000)
  - PromptDto: question (min 10, max 150)
- Reaction:
  - SaveLikeDto: reactionReceiverId (uuid), matchScore, variant
  - SaveDislikeDto: reactionReceiverId (uuid), matchScore
- Preferences:
  - DatingPreferenceDTO: minAge, maxAge, interestedIn, lookingFor
  - LifestylePreferenceDTO: smoking, politicalViews, diet, workoutRoutine
- System:
  - RemoveUserDto: removedId (uuid)

Constraints and formats are defined in the OpenAPI spec and enforced by DTOs.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L499-L747)
- [src/modules/auth/dto.ts](file://src/modules/auth/dto.ts#L18-L140)
- [src/modules/user/dto.ts](file://src/modules/user/dto.ts#L53-L70)

### Error Response Formats and Codes
- Standardized error payload: success=false, status=number, error=string.
- Validation errors: 400 with field-level messages.
- Auth errors: 401/403 with localized messages.
- Global error handler captures unhandled exceptions and logs to Sentry.

**Section sources**
- [src/middlewares/global.middleware.ts](file://src/middlewares/global.middleware.ts#L6-L20)
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L18-L55)

### Testing Strategies, Mock Data, and Integration Approaches
- Unit tests: Validate DTOs and service logic using mocks for repositories and external services.
- Integration tests: Spin up test database, seed minimal data, and exercise endpoints with realistic payloads.
- Mock data: Use factories for users, profiles, photos, reactions, and preferences.
- API tests: Use Postman/Newman or OpenAPI Generator-based clients to validate schema compliance and behavior.
- Environment isolation: Use separate .env.test with isolated DB and AWS resources.

[No sources needed since this section provides general guidance]

### Rate Limiting Policies
- Not explicitly configured in the provided code. Recommended approach:
  - Apply rate limiting per endpoint or globally using a library compatible with Express.
  - Different limits for public endpoints vs authenticated endpoints.
  - Store counters in Redis for distributed deployments.

[No sources needed since this section provides general guidance]

### API Documentation Generation and Maintenance
- Generation: The OpenAPI YAML is auto-generated from code; keep DTOs and route handlers aligned.
- Maintenance:
  - Update OpenAPI spec when adding/removing endpoints or changing schemas.
  - Keep environment variables synchronized with servers and security schemes.
  - Version the API by bumping spec version and application version consistently.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L1-L747)
- [package.json](file://package.json#L3-L3)

### Backward Compatibility and Migration
- Maintain stable base URLs and tag categories.
- Avoid breaking changes to existing DTO fields; introduce new optional fields.
- Use deprecation notices and support multiple schema versions during transitions.

[No sources needed since this section provides general guidance]

### Client SDK Generation Guidelines
- Generate SDKs from the OpenAPI spec using official generators.
- Configure SDK with base URL per environment and Bearer token injection.
- Validate requests against DTO constraints before sending.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L6-L10)

## Dependency Analysis
- Application bootstrap registers routes and middleware.
- Authentication middleware depends on JWT secret and environment configuration.
- Services depend on repositories for data access and on AWS utilities for face matching.
- DTOs depend on class-validator and class-transformer.

```mermaid
graph LR
App["src/app.ts"] --> AuthMW["src/middlewares/auth.middleware.ts"]
App --> Routes["Route Modules"]
AuthMW --> JWTU["src/utils/jwt.util.ts"]
JWTU --> ENV["src/config/env.config.ts"]
Routes --> Service["src/modules/user/service.ts"]
Service --> Repo["src/modules/user/repo.ts"]
Service --> Const["src/constants.ts"]
Routes --> DTOA["src/modules/auth/dto.ts"]
Routes --> DTU["src/modules/user/dto.ts"]
```

**Diagram sources**
- [src/app.ts](file://src/app.ts#L1-L68)
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L173)
- [src/utils/jwt.util.ts](file://src/utils/jwt.util.ts#L27-L68)
- [src/config/env.config.ts](file://src/config/env.config.ts#L100-L104)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L561)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [src/constants.ts](file://src/constants.ts#L1-L107)
- [src/modules/auth/dto.ts](file://src/modules/auth/dto.ts#L1-L141)
- [src/modules/user/dto.ts](file://src/modules/user/dto.ts#L1-L79)

**Section sources**
- [src/app.ts](file://src/app.ts#L1-L68)
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L173)
- [src/utils/jwt.util.ts](file://src/utils/jwt.util.ts#L27-L68)
- [src/config/env.config.ts](file://src/config/env.config.ts#L100-L104)
- [src/modules/user/service.ts](file://src/modules/user/service.ts#L1-L561)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [src/modules/auth/dto.ts](file://src/modules/auth/dto.ts#L1-L141)
- [src/modules/user/dto.ts](file://src/modules/user/dto.ts#L1-L79)

## Performance Considerations
- Pagination: Fixed page size of 10 reduces payload sizes; ensure totalCount is computed efficiently.
- Filtering: Use indexed columns and appropriate WHERE clauses; avoid N+1 queries.
- Caching: Cache frequently accessed user data and invalidate on updates.
- AWS Rekognition: Batch requests and handle throttling; consider local caching for repeated comparisons.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Missing JWT_SECRET: Authentication middleware returns 500; configure environment variable.
- Invalid/expired token: Returns 401; regenerate token or adjust expiry.
- Unauthorized access: Returns 401/403 depending on role; verify user role and admin routes.
- Validation errors: Returns 400 with field-level messages; fix payload according to DTO constraints.
- Sentry logging: Errors are logged to Sentry; check DSN configuration.

**Section sources**
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L99-L129)
- [src/middlewares/global.middleware.ts](file://src/middlewares/global.middleware.ts#L6-L20)
- [src/config/env.config.ts](file://src/config/env.config.ts#L152-L154)

## Conclusion
The Look-A-Like Match API is structured around a clear OpenAPI 3.0 specification, robust Bearer JWT authentication, and strict DTO-driven validation. Pagination and filtering are implemented consistently across user-centric endpoints. The provided environment configuration and middleware ensure secure and reliable operation. Following the testing, documentation, and maintenance practices outlined here will help sustain a high-quality API lifecycle.

## Appendices

### Environment Variables Reference
- App: PORT, NODE_ENV
- Database: DATABASE_URL, DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE
- JWT: JWT_SECRET, JWT_EXPIRES_IN
- Redis: REDIS_URL, REDIS_HOST, REDIS_PORT
- SMTP: SMTP_EMAIL_USER, SMTP_EMAIL_PASSWORD
- AWS: AWS_S3_BUCKET_REGION, AWS_S3_BUCKET_NAME, AWS_REKOGNITION_REGION, AWS_REKOGNITION_COLLECTION_ID, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_CLOUDFRONT_URL
- OTP: SIGNUP_OTP_EXPIRY_SECONDS, FORGOT_PASSWORD_OTP_EXPIRY_SECONDS
- OAuth: GOOGLE_OAUTH_API_URL
- Sentry: SENTRY_DSN

**Section sources**
- [src/config/env.config.ts](file://src/config/env.config.ts#L10-L154)

### API Constants
- OTP actions: signup, forgot-password
- Gender enum: male, female, non_binary, other, prefer_not_to_say
- Notification types: profile_view, like, match, message, subscription
- Notification channels: push, list, both

**Section sources**
- [src/constants.ts](file://src/constants.ts#L3-L24)

### Localization and Headers
- Accept-Language header determines localized error messages.

**Section sources**
- [src/utils/header.util.ts](file://src/utils/header.util.ts#L3-L7)
- [src/middlewares/auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L18-L55)