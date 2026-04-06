# Middleware & Route Protection

<cite>
**Referenced Files in This Document**
- [app.ts](../../../src/app.ts)
- [auth.middleware.ts](../../../src/middlewares/auth.middleware.ts)
- [global.middleware.ts](../../../src/middlewares/global.middleware.ts)
- [logging.middleware.ts](../../../src/middlewares/logging.middleware.ts)
- [middleware.ts](../../../src/middleware.ts)
- [auth.route.ts](../../../src/modules/auth/route.ts)
- [admin.route.ts](../../../src/modules/admin/route.ts)
- [user.route.ts](../../../src/modules/user/route.ts)
- [chat.middleware.ts](../../../src/modules/chat/middleware.ts)
- [auth.controller.ts](../../../src/modules/auth/controller.ts)
- [user.controller.ts](../../../src/modules/user/controller.ts)
- [admin.controller.ts](../../../src/modules/admin/controller.ts)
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

This document explains the middleware implementation and route protection mechanisms in the backend. It covers the authentication middleware stack (JWT validation, user authorization checks, and request preprocessing), middleware execution order, error handling, and response formatting. It also documents route protection strategies for different access levels and resource types, global middleware configuration, custom middleware development, and composition patterns. Practical examples show how middleware is used in controllers, error handling scenarios, and performance optimization techniques, along with debugging, logging, and security considerations.

## Project Structure

The middleware stack is registered globally at the application level and composed with route modules. Authentication and authorization middleware are applied before route registration, while global error handling is registered last. Some modules apply additional middleware locally (e.g., DTO validation, rate limiting, S3 cleanup).

```mermaid
graph TB
subgraph "Application"
APP["Express App<br/>src/app.ts"]
LOGMW["Logging Middleware<br/>src/middlewares/logging.middleware.ts"]
AUTHMW["Auth Middleware<br/>src/middlewares/auth.middleware.ts"]
GLOBALERR["Global Error Handler<br/>src/middlewares/global.middleware.ts"]
end
subgraph "Modules"
AUTH_ROUTE["Auth Routes<br/>src/modules/auth/route.ts"]
ADMIN_ROUTE["Admin Routes<br/>src/modules/admin/route.ts"]
USER_ROUTE["User Routes<br/>src/modules/user/route.ts"]
end
APP --> LOGMW
APP --> AUTHMW
APP --> GLOBALERR
APP --> AUTH_ROUTE
APP --> ADMIN_ROUTE
APP --> USER_ROUTE
```

**Diagram sources**

- [app.ts:30-76](../../../src/app.ts#L30-L76)
- [logging.middleware.ts:9-52](../../../src/middlewares/logging.middleware.ts#L9-L52)
- [auth.middleware.ts:112-225](../../../src/middlewares/auth.middleware.ts#L112-L225)
- [global.middleware.ts:6-20](../../../src/middlewares/global.middleware.ts#L6-L20)
- [auth.route.ts:14-29](../../../src/modules/auth/route.ts#L14-L29)
- [admin.route.ts:6-30](../../../src/modules/admin/route.ts#L6-L30)
- [user.route.ts:16-70](../../../src/modules/user/route.ts#L16-L70)

**Section sources**

- [app.ts:24-76](../../../src/app.ts#L24-L76)

## Core Components

- Authentication middleware: Validates Authorization header, verifies JWT, attaches user claims to the request, and enforces account suspension checks.
- Authorization middleware: Enforces role-based access control (admin vs user) and handles admin-only routes.
- Global error handler: Centralized error response formatting and logging.
- DTO validation middleware: Validates request bodies against DTO classes and formats validation errors.
- Logging middleware: Structured request/response logging with timing and body parsing.
- Socket middleware (for real-time): JWT-based authentication, error wrapping, and payload size enforcement for Socket.IO.

**Section sources**

- [auth.middleware.ts:112-225](../../../src/middlewares/auth.middleware.ts#L112-L225)
- [auth.middleware.ts:15-52](../../../src/middlewares/auth.middleware.ts#L15-L52)
- [global.middleware.ts:6-57](../../../src/middlewares/global.middleware.ts#L6-L57)
- [middleware.ts:5-54](../../../src/middleware.ts#L5-L54)
- [logging.middleware.ts:9-52](../../../src/middlewares/logging.middleware.ts#L9-L52)
- [chat.middleware.ts:6-98](../../../src/modules/chat/middleware.ts#L6-L98)

## Architecture Overview

The middleware stack is registered in the following order:

1. Optional request logging
2. Authentication middleware
3. Authorization middleware
4. Route modules
5. Global error handler

```mermaid
sequenceDiagram
participant Client as "Client"
participant App as "Express App<br/>src/app.ts"
participant Log as "Logging Middleware<br/>src/middlewares/logging.middleware.ts"
participant Auth as "Auth Middleware<br/>src/middlewares/auth.middleware.ts"
participant Authz as "Authorization Middleware<br/>src/middlewares/auth.middleware.ts"
participant Route as "Route Module<br/>src/modules/*"
participant Ctrl as "Controller<br/>src/modules/*/controller.ts"
Client->>App : "HTTP Request"
App->>Log : "Pre-process request"
Log-->>App : "Proceed"
App->>Auth : "Verify Authorization header and JWT"
Auth-->>App : "Attach user or error"
App->>Authz : "Check role and admin routes"
Authz-->>App : "Allow or deny"
App->>Route : "Dispatch to matched route"
Route->>Ctrl : "Invoke controller action"
Ctrl-->>Client : "Response"
App-->>Client : "Global error handler if thrown"
```

**Diagram sources**

- [app.ts:39-76](../../../src/app.ts#L39-L76)
- [logging.middleware.ts:9-52](../../../src/middlewares/logging.middleware.ts#L9-L52)
- [auth.middleware.ts:112-225](../../../src/middlewares/auth.middleware.ts#L112-L225)
- [auth.controller.ts:6-106](../../../src/modules/auth/controller.ts#L6-L106)

## Detailed Component Analysis

### Authentication Middleware Stack

- Purpose: Extract Authorization header, verify JWT, attach user claims, enforce account suspension checks, and support public/admin exemptions.
- Execution order: Runs before authorization and route handlers.
- Public routes: Explicitly excluded from authentication checks.
- Admin routes: Explicitly enforced for admin-only access.
- Suspension checks: Blocks requests for suspended accounts unless exempted.

```mermaid
flowchart TD
Start(["Incoming Request"]) --> CheckPublic["Is Public Route?"]
CheckPublic --> |Yes| NextPublic["Skip Auth<br/>Call next()"]
CheckPublic --> |No| ReadHeader["Read Authorization Header"]
ReadHeader --> HasBearer{"Has Bearer Prefix?"}
HasBearer --> |No| ErrMissing["401 Token Missing"]
HasBearer --> |Yes| ExtractToken["Extract Token"]
ExtractToken --> SecretCheck{"JWT_SECRET Configured?"}
SecretCheck --> |No| ErrSecret["500 JWT_SECRET Not Configured"]
SecretCheck --> |Yes| VerifyJWT["jwt.verify(token, secret)"]
VerifyJWT --> DecodeOK{"Decoded?"}
DecodeOK --> |No| ErrInvalid["401 Invalid/Expired Token"]
DecodeOK --> |Yes| AttachUser["Attach User Claims to req.user"]
AttachUser --> SuspCheck["Check Suspension Status"]
SuspCheck --> IsSuspended{"Is Suspended?"}
IsSuspended --> |Yes & Not Exempt| ErrSuspended["403 Account Suspended"]
IsSuspended --> |No or Exempt| NextAuthz["Proceed to Authorization"]
NextPublic --> End(["Exit"])
NextAuthz --> End
ErrMissing --> End
ErrSecret --> End
ErrInvalid --> End
ErrSuspended --> End
```

**Diagram sources**

- [auth.middleware.ts:100-183](../../../src/middlewares/auth.middleware.ts#L100-L183)

**Section sources**

- [auth.middleware.ts:112-183](../../../src/middlewares/auth.middleware.ts#L112-L183)

### Authorization Middleware

- Purpose: Enforce role-based access control and admin-only routes.
- Admin routes: Only admin users are allowed.
- Role enforcement: Non-admin routes require role=user.

```mermaid
flowchart TD
Start(["After Auth"]) --> CheckPublic["Is Public Route?"]
CheckPublic --> |Yes| AllowPublic["Allow"]
CheckPublic --> |No| HasUser{"Has req.user?"}
HasUser --> |No| ErrUnauth["401 Unauthorized"]
HasUser --> |Yes| IsAdminRoute["Is Admin Route?"]
IsAdminRoute --> |Yes| CheckRoleAdmin{"Role == admin?"}
CheckRoleAdmin --> |No| ErrAdminReq["403 Admin Access Required"]
CheckRoleAdmin --> |Yes| AllowAdmin["Allow"]
IsAdminRoute --> |No| CheckRoleUser{"Role == user?"}
CheckRoleUser --> |No| ErrUserReq["403 User Access Required"]
CheckRoleUser --> |Yes| AllowUser["Allow"]
AllowPublic --> End(["Exit"])
AllowAdmin --> End
AllowUser --> End
ErrUnauth --> End
ErrAdminReq --> End
ErrUserReq --> End
```

**Diagram sources**

- [auth.middleware.ts:185-225](../../../src/middlewares/auth.middleware.ts#L185-L225)

**Section sources**

- [auth.middleware.ts:185-225](../../../src/middlewares/auth.middleware.ts#L185-L225)

### Global Error Handler and DTO Validation

- Global error handler: Standardizes error responses, logs to Sentry, and prints stack traces to console.
- DTO validation: Transforms request body to DTO instances, validates constraints, and formats validation errors.

```mermaid
flowchart TD
Start(["Middleware/Controller"]) --> TryBlock["Try Block"]
TryBlock --> Throws{"Throws Error?"}
Throws --> |No| Next["next()"]
Throws --> |Yes| ErrorHandler["Global Error Handler"]
ErrorHandler --> LogSentry["logToSentry(err, req)"]
LogSentry --> BuildResp["Build {success,status,error}"]
BuildResp --> SendResp["res.status().json(...)"]
SendResp --> End(["Exit"])
Next --> End
```

**Diagram sources**

- [global.middleware.ts:6-20](../../../src/middlewares/global.middleware.ts#L6-L20)

**Section sources**

- [global.middleware.ts:6-57](../../../src/middlewares/global.middleware.ts#L6-L57)
- [middleware.ts:5-54](../../../src/middleware.ts#L5-L54)

### Logging Middleware

- Purpose: Logs incoming requests and outgoing responses with timing and parsed bodies.
- Behavior: Overrides res.send to capture response metadata and logs before delegating.

```mermaid
flowchart TD
Start(["Request Enter"]) --> CaptureReq["Capture Method/URL/Headers/Body"]
CaptureReq --> LogReq["Log Request"]
LogReq --> CallNext["Call next()"]
CallNext --> InterceptRes["Override res.send"]
InterceptRes --> ParseBody["Parse Body (JSON)"]
ParseBody --> LogRes["Log Status/Duration/Body"]
LogRes --> RestoreSend["Restore Original res.send"]
RestoreSend --> End(["Exit"])
```

**Diagram sources**

- [logging.middleware.ts:9-52](../../../src/middlewares/logging.middleware.ts#L9-L52)

**Section sources**

- [logging.middleware.ts:9-52](../../../src/middlewares/logging.middleware.ts#L9-L52)

### Socket.IO Middleware (Real-Time)

- Purpose: Authenticate sockets via JWT, wrap event listeners to propagate errors, and enforce payload size limits.
- Patterns: Middleware functions for auth, error handling, and payload size checks.

```mermaid
flowchart TD
Start(["Socket Connect"]) --> GetToken["Get token from handshake.auth or headers"]
GetToken --> HasToken{"Token Present?"}
HasToken --> |No| ErrNoToken["Emit 'error' and abort"]
HasToken --> |Yes| VerifyToken["jwt.verify(token, SECRET)"]
VerifyToken --> AttachUser["Attach user info to socket"]
AttachUser --> Next["next()"]
ErrNoToken --> End(["Exit"])
Next --> End
```

**Diagram sources**

- [chat.middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)

**Section sources**

- [chat.middleware.ts:6-98](../../../src/modules/chat/middleware.ts#L6-L98)

### Route Protection Strategies

- Public routes: Open to unauthenticated users (e.g., login, signup, OTP).
- Admin routes: Restricted to admin users.
- Suspension exemptions: Certain routes remain accessible even for suspended accounts.
- Subscription exemptions: Certain routes are exempt from subscription checks (currently commented out in the auth middleware).

Examples of protected routes:

- Admin-only: Retrieving all users, managing announcements/prompts.
- User-only: Editing profile, uploading pictures, changing passwords.
- Public: Authentication endpoints, OTP endpoints, customer support.

**Section sources**

- [auth.middleware.ts:71-98](../../../src/middlewares/auth.middleware.ts#L71-L98)
- [auth.middleware.ts:104-110](../../../src/middlewares/auth.middleware.ts#L104-L110)
- [admin.route.ts:8-29](../../../src/modules/admin/route.ts#L8-L29)
- [user.route.ts:18-69](../../../src/modules/user/route.ts#L18-L69)
- [auth.route.ts:16-27](../../../src/modules/auth/route.ts#L16-L27)

### Middleware Composition Patterns

- Global middleware: Applied at the app level to intercept all requests.
- Local middleware: Applied per route/module for specialized behavior (e.g., S3 cleanup, rate limiting).
- Composition order: Global middleware runs first, followed by auth/authorization, then route-specific middleware, and finally controllers.

Examples:

- DTO validation applied to specific routes.
- S3 cleanup middleware applied before upload handlers.
- Rate limiting middleware applied to sensitive endpoints.

**Section sources**

- [app.ts:19-26, 46-73:19-26](../../../src/app.ts#L19-L26)
- [auth.route.ts:3-4, 16-27:3-4](../../../src/modules/auth/route.ts#L3-L4)
- [user.route.ts:12-13, 29-37:12-13](../../../src/modules/user/route.ts#L12-L13)

## Dependency Analysis

- Application registers middleware and routes in a specific order.
- Auth middleware depends on environment configuration for JWT secret and on user service for suspension checks.
- Global error handler depends on Sentry logging and centralized error response formatting.
- Route modules depend on controllers and may depend on local middleware (e.g., S3 cleanup).

```mermaid
graph LR
APP["src/app.ts"] --> AUTHMW["src/middlewares/auth.middleware.ts"]
APP --> GLOBALERR["src/middlewares/global.middleware.ts"]
APP --> LOGMW["src/middlewares/logging.middleware.ts"]
AUTHMW --> ROUTES["Module Routes<br/>src/modules/*/route.ts"]
ROUTES --> CTRL["Controllers<br/>src/modules/*/controller.ts"]
GLOBALERR --> CTRL
LOGMW --> CTRL
```

**Diagram sources**

- [app.ts:24-76](../../../src/app.ts#L24-L76)
- [auth.middleware.ts:112-225](../../../src/middlewares/auth.middleware.ts#L112-L225)
- [global.middleware.ts:6-20](../../../src/middlewares/global.middleware.ts#L6-L20)
- [logging.middleware.ts:9-52](../../../src/middlewares/logging.middleware.ts#L9-L52)

**Section sources**

- [app.ts:24-76](../../../src/app.ts#L24-L76)

## Performance Considerations

- Prefer enabling logging middleware selectively in non-production environments due to overhead of parsing and logging request/response bodies.
- Keep JWT secret in environment configuration to avoid runtime configuration overhead.
- Use DTO validation middleware to fail fast on invalid payloads, reducing downstream processing costs.
- For high-throughput endpoints, consider rate limiting middleware (e.g., forgot password limiter) to prevent abuse.
- For real-time traffic, enforce payload size limits to avoid memory pressure and slow responses.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Missing Authorization header: Returns 401 with localized error message indicating missing token.
- Invalid or expired token: Returns 401 with localized error message indicating invalid/expired token.
- JWT_SECRET not configured: Returns 500 with localized error message indicating missing secret.
- Unauthorized access (no user attached): Returns 401 with localized error message.
- Admin-only route accessed by non-admin: Returns 403 with localized error message indicating admin access required.
- User-only route accessed by non-user: Returns 403 with localized error message indicating user access required.
- Account suspended: Returns 403 with localized error message indicating account suspension unless route is exempt.
- DTO validation errors: Returns 400 with structured field-level validation errors.
- Global error handler: Logs to Sentry, prints stack trace to console, and responds with standardized error object.

Practical debugging tips:

- Enable logging middleware temporarily to inspect request/response payloads and durations.
- Verify JWT_SECRET is set in environment configuration.
- Confirm route patterns for public/admin exemptions align with intended access control.
- Use Sentry integration to correlate errors with request contexts.

**Section sources**

- [auth.middleware.ts:20-69, 112-183, 185-225:20-69](../../../src/middlewares/auth.middleware.ts#L20-L69)
- [global.middleware.ts:6-20](../../../src/middlewares/global.middleware.ts#L6-L20)
- [middleware.ts:19-30](../../../src/middleware.ts#L19-L30)

## Conclusion

The middleware stack provides robust authentication, authorization, and error handling across the application. Authentication middleware validates tokens and enforces account status, while authorization middleware ensures role-based access control. Global error handling and DTO validation improve reliability and developer experience. Route protection strategies leverage public/admin exemptions and suspension checks to balance usability and security. Socket middleware extends these protections to real-time channels. By composing global and local middleware thoughtfully, the system achieves predictable, secure, and observable request processing.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Practical Examples

- Using middleware in controllers:
  - Controllers access the authenticated user via the request object and use localized messages for responses.
  - Example paths:
    - [auth.controller.ts:8-103](../../../src/modules/auth/controller.ts#L8-L103)
    - [user.controller.ts:10-373](../../../src/modules/user/controller.ts#L10-L373)
    - [admin.controller.ts:6-193](../../../src/modules/admin/controller.ts#L6-L193)

- Applying DTO validation to routes:
  - Routes import and apply the global DTO validator before invoking controllers.
  - Example paths:
    - [auth.route.ts:16-27](../../../src/modules/auth/route.ts#L16-L27)
    - [admin.route.ts:17-25](../../../src/modules/admin/route.ts#L17-L25)
    - [user.route.ts:25, 43-56](../../../src/modules/user/route.ts#L25,L43-L56)

- Applying local middleware:
  - S3 cleanup middleware removes old files before uploads.
  - Example path:
    - [user.route.ts:29-37](../../../src/modules/user/route.ts#L29-L37)

- Rate limiting middleware:
  - Example path:
    - [auth.route.ts:21-26](../../../src/modules/auth/route.ts#L21-L26)

- Socket middleware usage:
  - Example paths:
    - [chat.middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
    - [chat.middleware.ts:33-56](../../../src/modules/chat/middleware.ts#L33-L56)
    - [chat.middleware.ts:58-98](../../../src/modules/chat/middleware.ts#L58-L98)
