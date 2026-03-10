# Middleware & Route Protection

<cite>
**Referenced Files in This Document**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts)
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts)
- [jwt.util.ts](file://src/utils/jwt.util.ts)
- [header.util.ts](file://src/utils/header.util.ts)
- [env.config.ts](file://src/config/env.config.ts)
- [app.ts](file://src/app.ts)
- [server.ts](file://src/server.ts)
- [route.ts](file://src/modules/auth/route.ts)
- [middleware.ts](file://src/modules/auth/middleware.ts)
- [middleware.ts](file://src/modules/user/middleware.ts)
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

## Introduction
This document explains the authentication middleware and route protection mechanisms in the application. It covers how requests are preprocessed, validated, and secured across middleware layers, how access control is enforced, and how errors are handled and reported. It also provides guidance on implementing custom middleware, protecting specific routes, and optimizing middleware performance.

## Project Structure
The authentication and protection pipeline is implemented as Express middleware and integrated at the application level. Public and admin routes are explicitly recognized, while JWT verification and role-based authorization are applied globally to protected routes.

```mermaid
graph TB
Client["Client"] --> App["Express App"]
App --> Logger["Logging Middleware"]
App --> AuthMW["Auth Middleware<br/>authenticate()"]
App --> AuthZMW["Auth Middleware<br/>authorize()"]
App --> Routes["Route Modules"]
Routes --> AuthRoutes["/auth routes"]
Routes --> OtherRoutes["Other modules"]
App --> ErrorHandler["Global Error Handler"]
```

**Diagram sources**
- [app.ts](file://src/app.ts#L24-L67)
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L9-L52)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L132-L172)

**Section sources**
- [app.ts](file://src/app.ts#L24-L67)

## Core Components
- Authentication middleware
  - Validates presence and validity of Authorization Bearer tokens.
  - Decodes token payload and attaches user identity to the request object.
  - Supports internationalized error messages and public/admin route exemptions.
- Authorization middleware
  - Enforces role-based access control (user vs admin).
  - Applies admin-only restrictions to admin routes.
- Global middleware
  - Provides DTO validation and global error handling.
- Utilities
  - JWT utility for signing and verifying tokens.
  - Header utility for language detection.
  - Environment configuration for secrets and settings.

Key responsibilities and behaviors:
- Token extraction and validation occur before authorization checks.
- Public routes bypass both authentication and authorization.
- Admin routes require admin role; otherwise user role is required.
- Errors are localized and returned consistently.

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L6-L172)
- [jwt.util.ts](file://src/utils/jwt.util.ts#L27-L68)
- [header.util.ts](file://src/utils/header.util.ts#L3-L7)
- [env.config.ts](file://src/config/env.config.ts#L100-L104)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L6-L57)

## Architecture Overview
The middleware chain runs in the following order for each request:
1. Logging middleware logs request and response metadata.
2. Authentication middleware verifies the Bearer token and attaches user info.
3. Authorization middleware enforces role-based access control.
4. Route handlers execute after successful middleware chain.
5. Global error handler standardizes error responses.

```mermaid
sequenceDiagram
participant C as "Client"
participant L as "Logging Middleware"
participant A as "Auth Middleware<br/>authenticate()"
participant Z as "Auth Middleware<br/>authorize()"
participant R as "Route Handler"
participant E as "Global Error Handler"
C->>L : "HTTP Request"
L->>A : "Pass to authenticate()"
A->>A : "Check Authorization header"
A->>A : "Verify JWT"
A->>Z : "Attach user and pass to authorize()"
Z->>Z : "Check role and admin route"
Z->>R : "Allow or deny"
R-->>C : "HTTP Response"
Note over L,E : "Errors bubble to global error handler"
```

**Diagram sources**
- [app.ts](file://src/app.ts#L35-L44)
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L9-L52)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L132-L172)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L6-L20)

## Detailed Component Analysis

### Authentication Middleware
Responsibilities:
- Detects public routes and skips authentication.
- Extracts Bearer token from Authorization header.
- Verifies JWT using configured secret.
- Attaches user identity to the request object.
- Returns localized error messages for missing/expired/invalid tokens.

Execution flow:
- If public route, continue to next middleware.
- If missing or malformed Authorization header, return 401.
- If JWT secret is not configured, return 500.
- On successful verification, attach user profile to request and continue.
- On failure, return 401 with localized message.

```mermaid
flowchart TD
Start(["Request enters authenticate"]) --> IsPublic["Is public route?"]
IsPublic --> |Yes| NextA["Call next()"]
IsPublic --> |No| HasHeader["Has 'Bearer ' header?"]
HasHeader --> |No| Err401a["Return 401: token missing"]
HasHeader --> |Yes| GetSecret["Read JWT secret"]
GetSecret --> SecretOK{"Secret configured?"}
SecretOK --> |No| Err500["Return 500: secret not configured"]
SecretOK --> |Yes| Verify["Verify JWT"]
Verify --> OK{"Valid?"}
OK --> |No| Err401b["Return 401: invalid/expired token"]
OK --> |Yes| Attach["Attach user to request"]
Attach --> NextA
```

**Diagram sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)
- [env.config.ts](file://src/config/env.config.ts#L100-L104)

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)

### Authorization Middleware
Responsibilities:
- Skips authorization for public routes.
- Ensures a verified user exists on the request.
- Enforces admin-only routes for admin-protected paths.
- Enforces user role for non-admin protected routes.

Execution flow:
- If public route, continue.
- If no user attached, return 401.
- If route is admin-only and user is not admin, return 403.
- If user is not a regular user for non-admin routes, return 403.
- Otherwise, allow request to proceed.

```mermaid
flowchart TD
Start(["Request enters authorize"]) --> IsPublic["Is public route?"]
IsPublic --> |Yes| NextZ["Call next()"]
IsPublic --> |No| HasUser{"Has verified user?"}
HasUser --> |No| Err401["Return 401: unauthorized"]
HasUser --> |Yes| IsAdminRoute["Is admin route?"]
IsAdminRoute --> |Yes| IsAdmin{"Is user admin?"}
IsAdmin --> |No| Err403a["Return 403: admin access required"]
IsAdmin --> |Yes| NextZ
IsAdminRoute --> |No| IsUserRole{"Is user role 'user'?"}
IsUserRole --> |No| Err403b["Return 403: user access required"]
IsUserRole --> |Yes| NextZ
```

**Diagram sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L132-L172)

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L132-L172)

### Route Protection Mechanisms and Access Control Patterns
- Public routes: Explicitly whitelisted to bypass authentication and authorization.
- Admin routes: Admin role required; enforced via route pattern matching.
- Protected routes: Require authenticated user; non-admin routes enforce user role.

Patterns:
- Middleware chaining ensures authentication precedes authorization.
- Route modules define their own validations (DTO) independently of auth middleware.
- Rate limiting can be applied selectively to sensitive endpoints (e.g., forgot password).

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L57-L77)
- [route.ts](file://src/modules/auth/route.ts#L9-L18)
- [middleware.ts](file://src/modules/auth/middleware.ts#L5-L15)

### Request Preprocessing and Validation
- Logging middleware captures request and response metadata and timing.
- DTO validation middleware transforms request bodies and validates them, returning structured validation errors.
- Header utility extracts language for localized messages.

```mermaid
sequenceDiagram
participant C as "Client"
participant L as "Logging Middleware"
participant V as "DTO Validation Middleware"
participant A as "Auth Middleware"
participant Z as "Auth Middleware"
participant H as "Route Handler"
C->>L : "HTTP Request"
L->>V : "Log request"
V->>V : "Transform and validate DTO"
V->>A : "On success, pass to authenticate"
A->>Z : "On success, pass to authorize"
Z->>H : "On success, pass to handler"
H-->>C : "HTTP Response"
```

**Diagram sources**
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L9-L52)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L22-L33)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L132-L172)

**Section sources**
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L9-L52)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L22-L57)
- [header.util.ts](file://src/utils/header.util.ts#L3-L7)

### JWT Lifecycle and Session Management
- Token generation: Encodes user identity, roles, and preferences with expiration.
- Token verification: Validates signature and expiration; throws on failure.
- Session representation: User identity attached to request object after successful verification.

```mermaid
flowchart TD
GenStart["Generate token"] --> ReadSecret["Read JWT secret"]
ReadSecret --> Sign["Sign payload with options"]
Sign --> Token["Return signed token"]
VerifyStart["Verify token"] --> ReadSecret2["Read JWT secret"]
ReadSecret2 --> TryVerify["Try verify signature and claims"]
TryVerify --> Valid{"Valid?"}
Valid --> |Yes| Payload["Return decoded payload"]
Valid --> |No| ThrowErr["Throw unauthorized exception"]
```

**Diagram sources**
- [jwt.util.ts](file://src/utils/jwt.util.ts#L27-L68)
- [env.config.ts](file://src/config/env.config.ts#L100-L104)

**Section sources**
- [jwt.util.ts](file://src/utils/jwt.util.ts#L27-L68)

### Implementing Custom Middleware
Examples of extending the middleware stack:
- Pre-route cleanup: Delete old files from storage before updates.
- Feature-specific protections: Apply rate limits to sensitive endpoints.
- Conditional logic: Gate access based on additional user attributes.

Implementation patterns:
- Use Express’s next() to continue the chain or res.status(...).json(...) to short-circuit.
- Respect public/admin route logic to avoid blocking legitimate requests.
- Keep middleware focused and composable.

**Section sources**
- [middleware.ts](file://src/modules/user/middleware.ts#L6-L20)
- [middleware.ts](file://src/modules/auth/middleware.ts#L5-L15)

### Protecting Specific Routes
- Add route-level middleware to apply validation or rate limiting.
- Combine route-level middleware with global auth middleware for layered protection.
- Use admin route patterns to restrict access to administrative endpoints.

**Section sources**
- [route.ts](file://src/modules/auth/route.ts#L9-L18)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L57-L77)

### Handling Authentication Failures
- Authentication failures return 401 with localized messages.
- Authorization failures return 401 (unauthorized) or 403 (forbidden) with localized messages.
- Global error handler standardizes error responses and logs to Sentry.

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L87-L129)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L139-L171)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L6-L20)

## Dependency Analysis
Key dependencies and relationships:
- Application mounts logging, auth, and error-handling middleware globally.
- Auth middleware depends on environment configuration for JWT secret and header utility for localization.
- Route modules depend on DTO validation middleware and may include rate limiting.
- User module demonstrates a custom middleware that leverages the verified user context.

```mermaid
graph LR
App["app.ts"] --> LogMW["logging.middleware.ts"]
App --> AuthMW["auth.middleware.ts"]
App --> ErrHW["global.middleware.ts"]
AuthMW --> Env["env.config.ts"]
AuthMW --> Head["header.util.ts"]
AuthMW --> JwtU["jwt.util.ts"]
AuthRoutes["modules/auth/route.ts"] --> Val["global.middleware.ts (validateDTO)"]
AuthRoutes --> Limiter["modules/auth/middleware.ts (rate limit)"]
UserMW["modules/user/middleware.ts"] --> JwtU
```

**Diagram sources**
- [app.ts](file://src/app.ts#L17-L65)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L16)
- [env.config.ts](file://src/config/env.config.ts#L100-L104)
- [header.util.ts](file://src/utils/header.util.ts#L3-L7)
- [jwt.util.ts](file://src/utils/jwt.util.ts#L27-L68)
- [route.ts](file://src/modules/auth/route.ts#L3-L5)
- [middleware.ts](file://src/modules/auth/middleware.ts#L5-L15)
- [middleware.ts](file://src/modules/user/middleware.ts#L6-L20)

**Section sources**
- [app.ts](file://src/app.ts#L17-L65)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L16)
- [route.ts](file://src/modules/auth/route.ts#L3-L5)

## Performance Considerations
- Minimize synchronous work inside middleware; rely on asynchronous services.
- Cache frequently accessed configuration values (e.g., JWT secret) if accessed often.
- Prefer early exits for public routes to avoid unnecessary processing.
- Use efficient logging and avoid heavy serialization in hot paths.
- Apply selective rate limiting to reduce load on sensitive endpoints.
- Keep middleware small and composable to improve maintainability and testability.

## Troubleshooting Guide
Common issues and resolutions:
- Missing Authorization header or malformed Bearer token: Ensure clients send Authorization: Bearer <token>.
- JWT secret not configured: Confirm environment variables are set and loaded at startup.
- Invalid or expired token: Regenerate token with valid expiration; verify clock synchronization.
- Unauthorized or forbidden responses: Verify user role and route protection patterns.
- Debugging: Enable request/response logging and inspect global error handler output.

Operational checks:
- Confirm middleware registration order in the application bootstrap.
- Validate environment configuration loading and required variables.
- Review route protection patterns and public/admin route lists.

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L87-L129)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L139-L171)
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L9-L52)
- [global.middleware.ts](file://src/middlewares/global.middleware.ts#L6-L20)
- [env.config.ts](file://src/config/env.config.ts#L44-L49)
- [server.ts](file://src/server.ts#L24-L36)

## Conclusion
The authentication and route protection system is built around a clear middleware chain: logging, authentication, authorization, route handlers, and global error handling. Public and admin routes are explicitly managed, JWT verification is centralized, and role-based access control is enforced consistently. By following the patterns documented here, developers can implement secure, maintainable middleware and protect routes effectively while preserving performance and debuggability.