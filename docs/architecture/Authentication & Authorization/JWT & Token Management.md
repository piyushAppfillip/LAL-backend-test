# JWT & Token Management

<cite>
**Referenced Files in This Document**
- [jwt.util.ts](../../../src/utils/jwt.util.ts)
- [auth.middleware.ts](../../../src/middlewares/auth.middleware.ts)
- [env.config.ts](../../../src/config/env.config.ts)
- [helper.ts](../../../src/modules/auth/helper.ts)
- [route.ts](../../../src/modules/auth/route.ts)
- [controller.ts](../../../src/modules/auth/controller.ts)
- [dto.ts](../../../src/modules/auth/dto.ts)
- [constants.ts](../../../src/constants.ts)
- [notification-tokens.service.ts](../../../src/modules/user/notification-tokens/service.ts)
- [apple.ts](../../../src/clients/apple.ts)
- [google.ts](../../../src/clients/google.ts)
- [JWT & Token Management.md](../../../docs/architecture/Authentication & Authorization/JWT & Token Management.md)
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

This document explains the JWT token management and authentication system used by the LAL platform. It covers how tokens are generated, validated, and protected, along with environment configuration, middleware enforcement, and operational best practices. It also provides practical examples of token creation, validation, and renewal flows, and outlines secure storage and transmission recommendations.

## Project Structure

The JWT and authentication logic is implemented across several modules:

- Environment configuration defines JWT secret and expiration.
- Middleware enforces authentication and authorization for routes.
- Utilities handle token signing and verification.
- Authentication services generate tokens upon successful login/signup.
- Route registration binds endpoints to controllers.

```mermaid
graph TB
subgraph "App Bootstrap"
APP["Express App<br/>app.ts"]
end
subgraph "Auth Layer"
ROUTES["Auth Routes<br/>route.ts"]
CTRL["Auth Controller<br/>controller.ts"]
SVC["Auth Services<br/>helper.ts"]
end
subgraph "Security"
MWAUTH["Auth Middleware<br/>auth.middleware.ts"]
ENV["Env Config<br/>env.config.ts"]
JWTU["JWT Utility<br/>jwt.util.ts"]
end
APP --> MWAUTH
APP --> ROUTES
ROUTES --> CTRL
CTRL --> SVC
SVC --> JWTU
MWAUTH --> JWTU
ENV --> JWTU
ENV --> MWAUTH
```

**Diagram sources**

- [route.ts:1-21](../../../src/modules/auth/route.ts#L1-L21)
- [controller.ts:1-107](../../../src/modules/auth/controller.ts#L1-L107)
- [helper.ts:17-81](../../../src/modules/auth/helper.ts#L17-L81)
- [jwt.util.ts:27-68](../../../src/utils/jwt.util.ts#L27-L68)
- [auth.middleware.ts:79-130](../../../src/middlewares/auth.middleware.ts#L79-L130)
- [env.config.ts:100-104](../../../src/config/env.config.ts#L100-L104)

**Section sources**

- [route.ts:1-21](../../../src/modules/auth/route.ts#L1-L21)
- [controller.ts:1-107](../../../src/modules/auth/controller.ts#L1-L107)
- [jwt.util.ts:27-68](../../../src/utils/jwt.util.ts#L27-L68)
- [auth.middleware.ts:79-130](../../../src/middlewares/auth.middleware.ts#L79-L130)
- [env.config.ts:100-104](../../../src/config/env.config.ts#L100-L104)

## Core Components

- JWT Utility: Provides token generation and verification using a shared secret and expiration policy.
- Authentication Middleware: Extracts the Bearer token from the Authorization header, validates it, and attaches user claims to the request.
- Environment Configuration: Centralizes JWT secret and expiration settings.
- Auth Services: Generate tokens during login and signup flows.
- Routes: Expose authentication endpoints.

Key responsibilities:

- Token generation: Uses a user profile and role to build the payload and signs with the configured secret.
- Token verification: Verifies signatures and decodes claims; throws on invalid/expired tokens.
- Middleware enforcement: Applies global auth and role-based authorization checks.

**Section sources**

- [jwt.util.ts:27-68](../../../src/utils/jwt.util.ts#L27-L68)
- [auth.middleware.ts:79-130](../../../src/middlewares/auth.middleware.ts#L79-L130)
- [env.config.ts:100-104](../../../src/config/env.config.ts#L100-L104)
- [helper.ts:65-80](../../../src/modules/auth/helper.ts#L65-L80)
- [route.ts:9-18](../../../src/modules/auth/route.ts#L9-L18)

## Architecture Overview

The authentication pipeline integrates middleware and services to enforce secure access and issue JWTs.

```mermaid
sequenceDiagram
participant Client as "Client"
participant App as "Express App<br/>app.ts"
participant MW as "Auth Middleware<br/>auth.middleware.ts"
participant Util as "JWT Utility<br/>jwt.util.ts"
participant Env as "Env Config<br/>env.config.ts"
Client->>App : "HTTP Request"
App->>MW : "Invoke authenticate()"
MW->>MW : "Extract Authorization header"
MW->>Env : "Read JWT_SECRET and JWT_EXPIRES_IN"
MW->>Util : "jwt.verify(token, secret)"
Util-->>MW : "Decoded claims or error"
MW-->>App : "Attach user to req or 401"
App-->>Client : "Authorized response or error"
```

**Diagram sources**

- [auth.middleware.ts:79-130](../../../src/middlewares/auth.middleware.ts#L79-L130)
- [jwt.util.ts:55-68](../../../src/utils/jwt.util.ts#L55-L68)
- [env.config.ts:100-104](../../../src/config/env.config.ts#L100-L104)

## Detailed Component Analysis

### JWT Utility

Responsibilities:

- Generate signed JWT with a user payload and role.
- Verify tokens and decode claims.
- Enforce secret presence and handle verification errors.

Token payload structure:

- userId: Unique identifier for the user.
- name: Full name.
- email: User’s email.
- isMatchNotificationEnabled: Boolean flag.
- isProfileViewNotificationEnabled: Boolean flag.
- role: Role string (e.g., user or admin).

Signing and expiration:

- Secret is loaded from environment configuration.
- Expiration is configured via JWT_EXPIRES_IN.

Validation workflow:

- On verify, if the secret is missing or the token is invalid/expired, an unauthorized error is raised.

Practical examples (paths):

- Token generation during login/signup: [JwtUtil.generateToken:28-53](../../../src/utils/jwt.util.ts#L28-L53)
- Token verification in middleware: [JwtUtil.verifyToken:55-68](../../../src/utils/jwt.util.ts#L55-L68)

```mermaid
classDiagram
class JwtUtil {
+generateToken(user, role) string
+verifyToken(token) TokenPayload
}
class TokenPayload {
+string email
+string userId
}
class User {
+string id
+string name
+string email
+boolean isMatchNotificationEnabled
+boolean isProfileViewNotificationEnabled
}
JwtUtil --> TokenPayload : "returns"
JwtUtil --> User : "consumes"
```

**Diagram sources**

- [jwt.util.ts:9-21](../../../src/utils/jwt.util.ts#L9-L21)
- [jwt.util.ts:27-68](../../../src/utils/jwt.util.ts#L27-L68)

**Section sources**

- [jwt.util.ts:9-21](../../../src/utils/jwt.util.ts#L9-L21)
- [jwt.util.ts:27-68](../../../src/utils/jwt.util.ts#L27-L68)
- [env.config.ts:100-104](../../../src/config/env.config.ts#L100-L104)

### Authentication Middleware

Responsibilities:

- Public route detection: Allows unauthenticated access for specific endpoints.
- Authorization header parsing: Validates Bearer token format.
- Secret validation: Ensures JWT_SECRET is configured.
- Token verification: Decodes and attaches user claims to the request object.
- Role-based authorization: Enforces admin/user roles for protected routes.

Behavior highlights:

- Public routes include auth endpoints and selected public paths.
- Admin routes require role=admin.
- Unauthorized responses use localized messages.

Practical examples (paths):

- Middleware entry and verification: [authenticate:79-130](../../../src/middlewares/auth.middleware.ts#L79-L130)
- Authorization enforcement: [authorize:132-172](../../../src/middlewares/auth.middleware.ts#L132-L172)

```mermaid
flowchart TD
Start(["Incoming Request"]) --> CheckPublic["Check if route is public"]
CheckPublic --> |Yes| NextPublic["Proceed without auth"]
CheckPublic --> |No| ParseHeader["Parse Authorization header"]
ParseHeader --> HasBearer{"Has 'Bearer ' prefix?"}
HasBearer --> |No| ErrMissing["401: Token missing"]
HasBearer --> |Yes| Extract["Extract token"]
Extract --> LoadSecret["Load JWT_SECRET from ENV"]
LoadSecret --> SecretOk{"Secret configured?"}
SecretOk --> |No| ErrSecret["500: JWT_SECRET not configured"]
SecretOk --> |Yes| Verify["Verify token signature"]
Verify --> Valid{"Valid and not expired?"}
Valid --> |No| ErrInvalid["401: Invalid or expired token"]
Valid --> |Yes| Attach["Attach user claims to req.user"]
Attach --> RoleCheck["Authorize by role"]
RoleCheck --> Done(["Call next()"])
ErrMissing --> Done
ErrSecret --> Done
ErrInvalid --> Done
NextPublic --> Done
```

**Diagram sources**

- [auth.middleware.ts:79-172](../../../src/middlewares/auth.middleware.ts#L79-L172)
- [env.config.ts:100-104](../../../src/config/env.config.ts#L100-L104)

**Section sources**

- [auth.middleware.ts:57-77](../../../src/middlewares/auth.middleware.ts#L57-L77)
- [auth.middleware.ts:79-130](../../../src/middlewares/auth.middleware.ts#L79-L130)
- [auth.middleware.ts:132-172](../../../src/middlewares/auth.middleware.ts#L132-L172)

### Environment Configuration

Responsibilities:

- Validate presence of required environment variables, including JWT_SECRET and JWT_EXPIRES_IN.
- Provide centralized access to JWT settings.

Settings:

- JWT_SECRET: Signing secret for JWT.
- JWT_EXPIRES_IN: Token lifetime (e.g., 30d).

Practical examples (paths):

- Required envs validation: [REQUIRED_ENVS:10-42](../../../src/config/env.config.ts#L10-L42)
- JWT settings exposure: [ENV.JWT:100-104](../../../src/config/env.config.ts#L100-L104)

**Section sources**

- [env.config.ts:10-42](../../../src/config/env.config.ts#L10-L42)
- [env.config.ts:100-104](../../../src/config/env.config.ts#L100-L104)

### Authentication Services and Endpoints

Responsibilities:

- Login: Validates credentials, optionally updates device token, and generates a JWT.
- Signup: Completes user registration and issues a JWT.
- Routes: Define endpoints for auth operations.

Token issuance:

- Payload built from user profile and role.
- Generated via JwtUtil.generateToken.

Practical examples (paths):

- Login token generation: [EmailLoginStrategy.login:146-156](../../../src/modules/auth/helper.ts#L146-L156)
- Google login token generation: [GoogleLoginStrategy.login:197-207](../../../src/modules/auth/helper.ts#L197-L207)
- Signup completion and token generation: [SignupService.completeSignup:65-80](../../../src/modules/auth/helper.ts#L65-L80)
- Auth routes definition: [Auth routes:9-18](../../../src/modules/auth/route.ts#L9-L18)
- DTOs for login/signup/forgot/reset: [Auth DTOs:18-140](../../../src/modules/auth/dto.ts#L18-L140)

```mermaid
sequenceDiagram
participant Client as "Client"
participant Routes as "Auth Routes<br/>route.ts"
participant Ctrl as "Auth Controller<br/>controller.ts"
participant Svc as "Auth Services<br/>helper.ts"
participant Jwt as "JWT Utility<br/>jwt.util.ts"
Client->>Routes : "POST /auth/login"
Routes->>Ctrl : "authController.login()"
Ctrl->>Svc : "LoginService.login()"
Svc->>Jwt : "generateToken(user, role)"
Jwt-->>Svc : "token"
Svc-->>Ctrl : "{ user, token }"
Ctrl-->>Client : "200 OK with token"
```

**Diagram sources**

- [route.ts:9-18](../../../src/modules/auth/route.ts#L9-L18)
- [controller.ts:38-53](../../../src/modules/auth/controller.ts#L38-L53)
- [helper.ts:146-156](../../../src/modules/auth/helper.ts#L146-L156)
- [jwt.util.ts:28-53](../../../src/utils/jwt.util.ts#L28-L53)

**Section sources**

- [helper.ts:146-156](../../../src/modules/auth/helper.ts#L146-L156)
- [helper.ts:197-207](../../../src/modules/auth/helper.ts#L197-L207)
- [helper.ts:65-80](../../../src/modules/auth/helper.ts#L65-L80)
- [route.ts:9-18](../../../src/modules/auth/route.ts#L9-L18)
- [dto.ts:58-111](../../../src/modules/auth/dto.ts#L58-L111)

### Token Lifecycle Management

- Creation: Issued on successful login or signup with a user payload and role.
- Validation: Enforced by middleware on protected routes; verified against the configured secret.
- Expiration: Controlled by JWT_EXPIRES_IN; middleware rejects expired tokens.
- Renewal: No dedicated refresh endpoint is present; tokens are long-lived by default.

Operational notes:

- Public routes bypass authentication checks.
- Admin routes require role=admin.
- User routes require role=user.

Practical examples (paths):

- Middleware role enforcement: [authorize:132-172](../../../src/middlewares/auth.middleware.ts#L132-L172)
- Public route patterns: [PUBLIC_ROUTES:58-69](../../../src/middlewares/auth.middleware.ts#L58-L69)

**Section sources**

- [auth.middleware.ts:57-77](../../../src/middlewares/auth.middleware.ts#L57-L77)
- [auth.middleware.ts:132-172](../../../src/middlewares/auth.middleware.ts#L132-L172)

### Token Storage Strategies and Secure Transmission

- Token storage: The current implementation does not prescribe a specific storage location. Administrators should choose secure storage based on deployment platform (e.g., httpOnly cookies for web, secure storage for mobile).
- Secure transmission: All tokens must be transmitted over HTTPS/TLS only.
- Client behavior: Clients should discard JWT tokens locally upon logout; server-side enforcement occurs during middleware verification.

[No sources needed since this section provides general guidance]

## Dependency Analysis

The following diagram shows how JWT-related components depend on each other and on environment configuration.

```mermaid
graph LR
ENV["env.config.ts<br/>ENV.JWT"] --> JWTU["jwt.util.ts<br/>generateToken/verifyToken"]
ENV --> MWAUTH["auth.middleware.ts<br/>authenticate/authorize"]
JWTU --> MWAUTH
JWTU --> SVC["helper.ts<br/>login/signup services"]
MWAUTH --> APP["app.ts<br/>global middleware"]
SVC --> ROUTES["auth/route.ts"]
```

**Diagram sources**

- [env.config.ts:100-104](../../../src/config/env.config.ts#L100-L104)
- [jwt.util.ts:27-68](../../../src/utils/jwt.util.ts#L27-L68)
- [auth.middleware.ts:79-130](../../../src/middlewares/auth.middleware.ts#L79-L130)
- [helper.ts:65-80](../../../src/modules/auth/helper.ts#L65-L80)
- [route.ts:9-18](../../../src/modules/auth/route.ts#L9-L18)

**Section sources**

- [env.config.ts:100-104](../../../src/config/env.config.ts#L100-L104)
- [jwt.util.ts:27-68](../../../src/utils/jwt.util.ts#L27-L68)
- [auth.middleware.ts:79-130](../../../src/middlewares/auth.middleware.ts#L79-L130)
- [helper.ts:65-80](../../../src/modules/auth/helper.ts#L65-L80)
- [route.ts:9-18](../../../src/modules/auth/route.ts#L9-L18)

## Performance Considerations

- Keep JWT payload minimal to reduce token size and signing overhead.
- Use appropriate expiration values to balance security and UX.
- Avoid heavy computations in middleware; rely on fast cryptographic verification.
- Consider rate limiting for sensitive endpoints (e.g., forgot-password) to prevent abuse.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Missing JWT_SECRET: Environment validation requires JWT_SECRET; ensure it is set.
- Invalid or expired token: Middleware catches verification errors and returns unauthorized.
- Token missing from Authorization header: Requests must use Bearer format.
- Admin/user role mismatch: Protected routes enforce role-based access.
- Sanitized user data: Password hash is removed from returned user objects.

**Section sources**

- [env.config.ts:10-42](../../../src/config/env.config.ts#L10-L42)
- [auth.middleware.ts:84-96](../../../src/middlewares/auth.middleware.ts#L84-L96)
- [auth.middleware.ts:108-129](../../../src/middlewares/auth.middleware.ts#L108-L129)
- [auth.middleware.ts:132-172](../../../src/middlewares/auth.middleware.ts#L132-L172)
- [constants.ts:30-32](../../../src/constants.ts#L30-L32)

## Conclusion

The authentication system relies on a simple, robust JWT model: a shared secret, standardized claims, and middleware-driven enforcement. Tokens are generated during login/signup and validated globally for protected routes. While the current design does not include a refresh mechanism, it emphasizes strong environment configuration and role-based access control. Adopting the recommended practices below will further strengthen security and reliability.

## Appendices

### Practical Examples (Paths)

- Create a token on login: [EmailLoginStrategy.login:146-156](../../../src/modules/auth/helper.ts#L146-L156)
- Create a token on signup: [SignupService.completeSignup:65-80](../../../src/modules/auth/helper.ts#L65-L80)
- Verify a token in middleware: [JwtUtil.verifyToken:55-68](../../../src/utils/jwt.util.ts#L55-L68)
- Configure JWT secret and expiration: [ENV.JWT:100-104](../../../src/config/env.config.ts#L100-L104)
- Enforce auth and roles: [authenticate:79-130](../../../src/middlewares/auth.middleware.ts#L79-L130), [authorize:132-172](../../../src/middlewares/auth.middleware.ts#L132-L172)

### Security Best Practices

- Secret management
  - Store JWT_SECRET securely in environment variables and restrict access.
  - Rotate secrets periodically and invalidate active sessions.
- Token lifecycle
  - Set reasonable expiration values aligned with risk tolerance.
  - Avoid embedding sensitive data in tokens; keep payloads minimal.
- Transmission and storage
  - Transmit tokens over HTTPS/TLS only.
  - Store tokens in secure, httpOnly cookies or secure storage depending on platform.
  - Never persist tokens in localStorage or plain text.
- Validation and error handling
  - Treat all verification failures as invalid/expired tokens.
  - Return generic errors to clients; avoid leaking internal details.
- Role-based access
  - Enforce role checks for admin-only endpoints.

[No sources needed since this section provides general guidance]
