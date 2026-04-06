# Authentication & Authorization

<cite>
**Referenced Files in This Document**
- [app.ts](../../../src/app.ts)
- [auth.controller.ts](../../../src/modules/auth/controller.ts)
- [auth.service.ts](../../../src/modules/auth/service.ts)
- [auth.route.ts](../../../src/modules/auth/route.ts)
- [auth.dto.ts](../../../src/modules/auth/dto.ts)
- [auth.enums.ts](../../../src/modules/auth/enums.ts)
- [auth.helper.ts](../../../src/modules/auth/helper.ts)
- [auth.message.ts](../../../src/modules/auth/message.ts)
- [auth.middleware.ts](../../../src/middlewares/auth.middleware.ts)
- [auth.middleware (module)](../../../src/modules/auth/middleware.ts)
- [jwt.util.ts](../../../src/utils/jwt.util.ts)
- [password.util.ts](../../../src/utils/password.util.ts)
- [otp.util.ts](../../../src/utils/otp.util.ts)
- [otp.cache.ts](../../../src/cache/otp.cache.ts)
- [google.client.ts](../../../src/clients/google.ts)
- [apple.client.ts](../../../src/clients/apple.ts)
- [env.config.ts](../../../src/config/env.config.ts)
- [constants.ts](../../../src/constants.ts)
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

This document explains the authentication and authorization system of the LAL platform. It covers JWT-based authentication, OAuth integrations with Google and Apple, OTP verification, password hashing, role-based access control, middleware enforcement, and practical usage patterns. It also documents the middleware stack, route protection strategies, and common troubleshooting scenarios.

## Project Structure

Authentication and authorization are implemented across several modules and utilities:

- Express routes and controllers under the auth module
- Services implementing login, signup, and password reset flows
- Middleware enforcing authentication and authorization
- Utilities for JWT signing/verification, password hashing, and OTP generation/validation
- OAuth clients for Google and Apple
- Environment configuration and constants

```mermaid
graph TB
subgraph "HTTP Layer"
APP["Express App<br/>src/app.ts"]
ROUTER_AUTH["Auth Routes<br/>src/modules/auth/route.ts"]
end
subgraph "Auth Module"
CTRL["Auth Controller<br/>src/modules/auth/controller.ts"]
SVC["Auth Service<br/>src/modules/auth/service.ts"]
HELP["Auth Helper<br/>src/modules/auth/helper.ts"]
DTO["Auth DTOs<br/>src/modules/auth/dto.ts"]
ENUMS["Auth Enums<br/>src/modules/auth/enums.ts"]
MSG["Auth Messages<br/>src/modules/auth/message.ts"]
end
subgraph "Middleware"
MW_AUTH["Auth Middleware<br/>src/middlewares/auth.middleware.ts"]
MW_RATE["Forgot Password Limiter<br/>src/modules/auth/middleware.ts"]
end
subgraph "Utilities"
JWT["JWT Util<br/>src/utils/jwt.util.ts"]
PASS["Password Util<br/>src/utils/password.util.ts"]
OTP_UTIL["OTP Util<br/>src/utils/otp.util.ts"]
OTP_CACHE["OTP Cache<br/>src/cache/otp.cache.ts"]
end
subgraph "OAuth Clients"
GCLIENT["Google Client<br/>src/clients/google.ts"]
ACLIENT["Apple Client<br/>src/clients/apple.ts"]
end
subgraph "Config"
ENV["Environment Config<br/>src/config/env.config.ts"]
CONST["Constants<br/>src/constants.ts"]
end
APP --> ROUTER_AUTH
ROUTER_AUTH --> CTRL
CTRL --> SVC
SVC --> HELP
HELP --> JWT
HELP --> PASS
HELP --> OTP_UTIL
OTP_UTIL --> OTP_CACHE
HELP --> GCLIENT
HELP --> ACLIENT
APP --> MW_AUTH
APP --> MW_RATE
ENV --> JWT
ENV --> OTP_UTIL
ENV --> GCLIENT
ENV --> ACLIENT
CONST --> HELP
```

**Diagram sources**

- [app.ts:46-48](../../../src/app.ts#L46-L48)
- [auth.route.ts:14-29](../../../src/modules/auth/route.ts#L14-L29)
- [auth.controller.ts:6-106](../../../src/modules/auth/controller.ts#L6-L106)
- [auth.service.ts:17-57](../../../src/modules/auth/service.ts#L17-L57)
- [auth.helper.ts:39-501](../../../src/modules/auth/helper.ts#L39-L501)
- [jwt.util.ts:26-67](../../../src/utils/jwt.util.ts#L26-L67)
- [password.util.ts:3-12](../../../src/utils/password.util.ts#L3-L12)
- [otp.util.ts:22-87](../../../src/utils/otp.util.ts#L22-L87)
- [otp.cache.ts:5-61](../../../src/cache/otp.cache.ts#L5-L61)
- [google.client.ts:5-21](../../../src/clients/google.ts#L5-L21)
- [apple.client.ts:21-95](../../../src/clients/apple.ts#L21-L95)
- [env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)
- [constants.ts:3-8](../../../src/constants.ts#L3-L8)

**Section sources**

- [app.ts:24-48](../../../src/app.ts#L24-L48)
- [auth.route.ts:14-29](../../../src/modules/auth/route.ts#L14-L29)

## Core Components

- JWT Utility: Generates and verifies tokens using environment-configured secret and expiration.
- Password Utility: Hashes passwords with bcrypt and compares provided passwords against stored hashes.
- OTP Utility and Cache: Generates 6-digit OTPs, stores them in cache with per-action TTLs, and validates OTPs.
- OAuth Clients: Verify tokens with Google and Apple, returning user identifiers for sign-in/sign-up.
- Auth Services: Implement email/password login, social login strategies, signup initiation/completion, and password reset.
- Middleware: Enforces bearer token presence, verifies JWT, checks account suspension, and enforces role-based access.

**Section sources**

- [jwt.util.ts:26-67](../../../src/utils/jwt.util.ts#L26-L67)
- [password.util.ts:3-12](../../../src/utils/password.util.ts#L3-L12)
- [otp.util.ts:22-87](../../../src/utils/otp.util.ts#L22-L87)
- [otp.cache.ts:5-61](../../../src/cache/otp.cache.ts#L5-L61)
- [google.client.ts:5-21](../../../src/clients/google.ts#L5-L21)
- [apple.client.ts:21-95](../../../src/clients/apple.ts#L21-L95)
- [auth.helper.ts:39-501](../../../src/modules/auth/helper.ts#L39-L501)
- [auth.middleware.ts:112-225](../../../src/middlewares/auth.middleware.ts#L112-L225)

## Architecture Overview

The authentication pipeline integrates route handlers, services, and middleware to enforce secure access and manage user sessions via JWT.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Router as "Auth Router<br/>auth.route.ts"
participant Ctrl as "Auth Controller<br/>auth.controller.ts"
participant Svc as "Auth Service<br/>auth.service.ts"
participant Helper as "Auth Helper<br/>auth.helper.ts"
participant Jwt as "JWT Util<br/>jwt.util.ts"
participant Pass as "Password Util<br/>password.util.ts"
participant Otp as "OTP Util<br/>otp.util.ts"
participant Cache as "OTP Cache<br/>otp.cache.ts"
Client->>Router : POST /auth/signup
Router->>Ctrl : signup(req,res)
Ctrl->>Svc : signup(dto, lang)
Svc->>Helper : initiateSignup(dto, lang)
Helper->>Otp : send(email, action=signup)
Otp->>Cache : setOtp(email, action, otp)
Helper-->>Svc : {email}
Svc-->>Ctrl : {email}
Ctrl-->>Client : {message, email}
Client->>Router : POST /auth/complete-signup
Router->>Ctrl : completeSignup(req,res)
Ctrl->>Svc : completeSignUp(dto, lang)
Svc->>Helper : completeSignup(dto, lang)
Helper->>Otp : verify({email, action=signup, otp})
Otp->>Cache : getOtp(email, action)
Helper->>Pass : hashPassword(password)
Helper->>Jwt : generateToken(user, role)
Helper-->>Svc : {user, token}
Svc-->>Ctrl : {user, token}
Ctrl-->>Client : {message, user, token}
```

**Diagram sources**

- [auth.route.ts:16-17](../../../src/modules/auth/route.ts#L16-L17)
- [auth.controller.ts:7-36](../../../src/modules/auth/controller.ts#L7-L36)
- [auth.service.ts:29-35](../../../src/modules/auth/service.ts#L29-L35)
- [auth.helper.ts:44-87](../../../src/modules/auth/helper.ts#L44-L87)
- [otp.util.ts:27-32](../../../src/utils/otp.util.ts#L27-L32)
- [otp.cache.ts:24-29](../../../src/cache/otp.cache.ts#L24-L29)
- [password.util.ts:4-7](../../../src/utils/password.util.ts#L4-L7)
- [jwt.util.ts:27-51](../../../src/utils/jwt.util.ts#L27-L51)

## Detailed Component Analysis

### JWT-Based Authentication

- Token generation embeds user identity, preferences, and role, signed with a server-side secret and expiration.
- Token verification occurs in middleware using the same secret; failures return unauthorized.
- Refresh mechanism is not implemented; clients rely on short-lived tokens and re-authentication.

```mermaid
flowchart TD
Start(["Login/Signup"]) --> Gen["Generate JWT<br/>jwt.util.generateToken(...)"]
Gen --> Send["Send {user, token} to client"]
Send --> NextReq["Next Request with Bearer token"]
NextReq --> Verify["Verify JWT<br/>jwt.util.verifyToken(...)"]
Verify --> Valid{"Valid?"}
Valid --> |Yes| Attach["Attach user claims to request"]
Valid --> |No| Error["Return 401 Unauthorized"]
Attach --> Continue["Proceed to protected route"]
```

**Diagram sources**

- [jwt.util.ts:27-66](../../../src/utils/jwt.util.ts#L27-L66)
- [auth.middleware.ts:142-182](../../../src/middlewares/auth.middleware.ts#L142-L182)

**Section sources**

- [jwt.util.ts:26-67](../../../src/utils/jwt.util.ts#L26-L67)
- [auth.middleware.ts:112-183](../../../src/middlewares/auth.middleware.ts#L112-L183)

### OAuth Integration: Google and Apple

- Google: Verifies ID tokens via Google’s token info endpoint using configured API URL.
- Apple: Generates a signed client secret JWT, exchanges authorization code for tokens, decodes id_token to extract user info.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Router as "Auth Router<br/>auth.route.ts"
participant Ctrl as "Auth Controller<br/>auth.controller.ts"
participant Svc as "Auth Service<br/>auth.service.ts"
participant Helper as "Auth Helper<br/>auth.helper.ts"
participant G as "Google Client<br/>google.client.ts"
participant A as "Apple Client<br/>apple.client.ts"
participant Jwt as "JWT Util<br/>jwt.util.ts"
Client->>Router : POST /auth/login {provider, socialToken}
Router->>Ctrl : login(req,res)
Ctrl->>Svc : login(dto, lang)
Svc->>Helper : login(...social...)
alt provider=google
Helper->>G : verifyToken(idToken)
G-->>Helper : {verified user data}
else provider=apple
Helper->>A : verifyToken(code)
A-->>Helper : {id_token payload}
end
Helper->>Jwt : generateToken(user, role)
Helper-->>Svc : {user, token}
Svc-->>Ctrl : {user, token}
Ctrl-->>Client : {user, token}
```

**Diagram sources**

- [auth.route.ts:18](../../../src/modules/auth/route.ts#L18)
- [auth.controller.ts:38-53](../../../src/modules/auth/controller.ts#L38-L53)
- [auth.service.ts:38-40](../../../src/modules/auth/service.ts#L38-L40)
- [auth.helper.ts:366-411](../../../src/modules/auth/helper.ts#L366-L411)
- [google.client.ts:6-20](../../../src/clients/google.ts#L6-L20)
- [apple.client.ts:46-94](../../../src/clients/apple.ts#L46-L94)
- [jwt.util.ts:27-51](../../../src/utils/jwt.util.ts#L27-L51)

**Section sources**

- [google.client.ts:5-21](../../../src/clients/google.ts#L5-L21)
- [apple.client.ts:21-95](../../../src/clients/apple.ts#L21-L95)
- [auth.helper.ts:197-343](../../../src/modules/auth/helper.ts#L197-L343)

### OTP Verification System

- OTP generation produces a random 6-digit code.
- OTP is stored in cache with action-specific TTLs (signup vs forgot-password).
- Verification compares provided OTP with cached value and deletes upon success.

```mermaid
flowchart TD
A["Initiate Action (signup/forgot-password)"] --> Gen["Generate OTP"]
Gen --> Store["Store in Cache<br/>otp.cache.setOtp(...)"]
Store --> Email["Send OTP via Email"]
Email --> Client["Client submits OTP"]
Client --> Verify["Verify OTP<br/>otp.util.verify(...)"]
Verify --> Valid{"Match?"}
Valid --> |Yes| Delete["Delete OTP from Cache"]
Valid --> |No| Error["Return Invalid OTP"]
Delete --> Done["Proceed with operation"]
```

**Diagram sources**

- [otp.util.ts:23-60](../../../src/utils/otp.util.ts#L23-L60)
- [otp.cache.ts:24-51](../../../src/cache/otp.cache.ts#L24-L51)

**Section sources**

- [otp.util.ts:22-87](../../../src/utils/otp.util.ts#L22-L87)
- [otp.cache.ts:5-61](../../../src/cache/otp.cache.ts#L5-L61)
- [constants.ts:3-8](../../../src/constants.ts#L3-L8)

### Password Hashing with bcrypt

- Passwords are hashed using bcrypt with a fixed salt round count during user creation and password updates.
- During login, provided passwords are compared against stored hashes.

```mermaid
classDiagram
class PasswordUtil {
+hashPassword(password) Promise~string~
+comparePassword(password, hashed) Promise~boolean~
}
```

**Diagram sources**

- [password.util.ts:3-12](../../../src/utils/password.util.ts#L3-L12)

**Section sources**

- [password.util.ts:3-12](../../../src/utils/password.util.ts#L3-L12)
- [auth.helper.ts:60](../../../src/modules/auth/helper.ts#L60)
- [auth.helper.ts:187](../../../src/modules/auth/helper.ts#L187)
- [auth.helper.ts:444](../../../src/modules/auth/helper.ts#L444)

### Role-Based Access Control

- Roles: user and admin.
- Authorization middleware enforces:
  - Public routes are exempt from auth checks.
  - Admin-only routes require role=admin.
  - Non-admin routes require role=user.
- Account suspension blocks access for suspended users unless route is exempt.

```mermaid
flowchart TD
Req["Incoming Request"] --> Public{"Public Route?"}
Public --> |Yes| Allow["Allow"]
Public --> |No| Auth["Authenticate Bearer Token"]
Auth --> Verified{"JWT Valid & User Active?"}
Verified --> |No| Deny["401/403"]
Verified --> |Yes| Admin{"Admin Route?"}
Admin --> |Yes| CheckAdmin{"Role == admin?"}
CheckAdmin --> |No| Deny
CheckAdmin --> |Yes| Allow
Admin --> |No| CheckUser{"Role == user?"}
CheckUser --> |No| Deny
CheckUser --> |Yes| Allow
```

**Diagram sources**

- [auth.middleware.ts:71-98](../../../src/middlewares/auth.middleware.ts#L71-L98)
- [auth.middleware.ts:112-225](../../../src/middlewares/auth.middleware.ts#L112-L225)

**Section sources**

- [auth.enums.ts:11-14](../../../src/modules/auth/enums.ts#L11-L14)
- [auth.middleware.ts:71-98](../../../src/middlewares/auth.middleware.ts#L71-L98)
- [auth.middleware.ts:185-225](../../../src/middlewares/auth.middleware.ts#L185-L225)

### Middleware Stack and Route Protection

- Global middleware order:
  - Logging (optional)
  - Health check endpoint
  - Authentication middleware (enforces bearer token and user status)
  - Authorization middleware (enforces roles and exemptions)
  - Route modules mounted after middleware
  - Global error handler
- Rate limiting applied to forgot-password endpoint.

```mermaid
sequenceDiagram
participant Client as "Client"
participant App as "Express App<br/>app.ts"
participant MWAuth as "authenticate()<br/>auth.middleware.ts"
participant MWAuthz as "authorize()<br/>auth.middleware.ts"
participant Router as "Auth Router<br/>auth.route.ts"
Client->>App : HTTP Request
App->>MWAuth : Enforce token presence & validity
MWAuth->>MWAuthz : Attach user claims & check roles
MWAuthz->>Router : Forward to matched route
Router-->>Client : Response
```

**Diagram sources**

- [app.ts:46-48](../../../src/app.ts#L46-L48)
- [auth.middleware.ts:112-225](../../../src/middlewares/auth.middleware.ts#L112-L225)
- [auth.route.ts:14-29](../../../src/modules/auth/route.ts#L14-L29)

**Section sources**

- [app.ts:24-73](../../../src/app.ts#L24-L73)
- [auth.middleware.ts:71-98](../../../src/middlewares/auth.middleware.ts#L71-L98)
- [auth.middleware (module):5-15](../../../src/modules/auth/middleware.ts#L5-L15)

### Practical Authentication Flows and Examples

- Email/Password Login:
  - Endpoint: POST /auth/login
  - DTO fields: email, password, role, optional fcmToken
  - Flow: validate credentials, check suspension, optionally update FCM token, issue JWT
  - Example snippet path: [auth.controller.ts:38-53](../../../src/modules/auth/controller.ts#L38-L53), [auth.service.ts:38-40](../../../src/modules/auth/service.ts#L38-L40), [auth.helper.ts:132-195](../../../src/modules/auth/helper.ts#L132-L195)
- Social Login (Google):
  - Endpoint: POST /auth/login with provider=google and socialToken
  - Flow: verify Google ID token, upsert user, optionally update FCM token, issue JWT
  - Example snippet path: [auth.helper.ts:197-241](../../../src/modules/auth/helper.ts#L197-L241), [google.client.ts:6-20](../../../src/clients/google.ts#L6-L20)
- Social Login (Apple):
  - Endpoint: POST /auth/login with provider=apple and socialToken
  - Flow: exchange code for tokens, decode id_token, upsert user, optionally update FCM token, issue JWT
  - Example snippet path: [auth.helper.ts:269-343](../../../src/modules/auth/helper.ts#L269-L343), [apple.client.ts:46-94](../../../src/clients/apple.ts#L46-L94)
- Signup Initiation:
  - Endpoint: POST /auth/signup
  - DTO fields: email
  - Flow: validate uniqueness, send OTP, return email
  - Example snippet path: [auth.controller.ts:7-19](../../../src/modules/auth/controller.ts#L7-L19), [auth.service.ts:29-31](../../../src/modules/auth/service.ts#L29-L31), [auth.helper.ts:44-52](../../../src/modules/auth/helper.ts#L44-L52)
- Complete Signup:
  - Endpoint: POST /auth/complete-signup
  - DTO fields: fullName, email, password, otp, optional fcmToken
  - Flow: verify OTP, hash password, create user, optionally update FCM token, issue JWT
  - Example snippet path: [auth.controller.ts:21-36](../../../src/modules/auth/controller.ts#L21-L36), [auth.service.ts:33-35](../../../src/modules/auth/service.ts#L33-L35), [auth.helper.ts:54-87](../../../src/modules/auth/helper.ts#L54-L87)
- Password Reset:
  - Endpoints: POST /auth/forgot-password, POST /auth/reset-password
  - DTOs: email, newPassword, otp
  - Flow: send OTP, verify OTP, hash new password, update user
  - Example snippet path: [auth.controller.ts:55-86](../../../src/modules/auth/controller.ts#L55-L86), [auth.service.ts:48-54](../../../src/modules/auth/service.ts#L48-L54), [auth.helper.ts:424-447](../../../src/modules/auth/helper.ts#L424-L447)

**Section sources**

- [auth.route.ts:16-27](../../../src/modules/auth/route.ts#L16-L27)
- [auth.dto.ts:18-146](../../../src/modules/auth/dto.ts#L18-L146)
- [auth.controller.ts:7-103](../../../src/modules/auth/controller.ts#L7-L103)
- [auth.service.ts:17-57](../../../src/modules/auth/service.ts#L17-L57)
- [auth.helper.ts:39-501](../../../src/modules/auth/helper.ts#L39-L501)

## Dependency Analysis

Key dependencies and relationships:

- Controllers depend on Services.
- Services orchestrate Strategies via the Helper.
- Strategies depend on OAuth clients, JWT utility, password utility, and OTP utilities.
- Middleware depends on environment configuration and user service for account status.
- Environment configuration supplies secrets and provider settings.

```mermaid
graph LR
CTRL["Auth Controller"] --> SVC["Auth Service"]
SVC --> HELP["Auth Helper"]
HELP --> JWT["JWT Util"]
HELP --> PASS["Password Util"]
HELP --> OTP["OTP Util"]
OTP --> CACHE["OTP Cache"]
HELP --> G["Google Client"]
HELP --> A["Apple Client"]
MW["Auth Middleware"] --> ENV["Env Config"]
MW --> HELP
```

**Diagram sources**

- [auth.controller.ts:1-107](../../../src/modules/auth/controller.ts#L1-L107)
- [auth.service.ts:17-57](../../../src/modules/auth/service.ts#L17-L57)
- [auth.helper.ts:39-501](../../../src/modules/auth/helper.ts#L39-L501)
- [jwt.util.ts:26-67](../../../src/utils/jwt.util.ts#L26-L67)
- [password.util.ts:3-12](../../../src/utils/password.util.ts#L3-L12)
- [otp.util.ts:22-87](../../../src/utils/otp.util.ts#L22-L87)
- [otp.cache.ts:5-61](../../../src/cache/otp.cache.ts#L5-L61)
- [google.client.ts:5-21](../../../src/clients/google.ts#L5-L21)
- [apple.client.ts:21-95](../../../src/clients/apple.ts#L21-L95)
- [auth.middleware.ts:112-225](../../../src/middlewares/auth.middleware.ts#L112-L225)
- [env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)

**Section sources**

- [auth.controller.ts:1-107](../../../src/modules/auth/controller.ts#L1-L107)
- [auth.service.ts:17-57](../../../src/modules/auth/service.ts#L17-L57)
- [auth.helper.ts:39-501](../../../src/modules/auth/helper.ts#L39-L501)
- [auth.middleware.ts:112-225](../../../src/middlewares/auth.middleware.ts#L112-L225)
- [env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)

## Performance Considerations

- JWT signing/verification is lightweight; ensure secret rotation procedures are followed carefully.
- OTP caching reduces database load; tune TTLs according to user experience needs.
- Rate limiting on forgot-password prevents abuse without impacting legitimate users.
- Consider adding refresh token storage and rotation for long-lived sessions if required.

## Troubleshooting Guide

Common issues and resolutions:

- Missing Authorization header or malformed Bearer token:
  - Symptom: 401 Unauthorized
  - Resolution: Ensure requests include a valid Bearer token
  - Reference: [auth.middleware.ts:120-127](../../../src/middlewares/auth.middleware.ts#L120-L127)
- Invalid or expired JWT:
  - Symptom: 401 Unauthorized
  - Resolution: Re-authenticate; verify JWT_SECRET and expiration settings
  - Reference: [auth.middleware.ts:175-182](../../../src/middlewares/auth.middleware.ts#L175-L182), [jwt.util.ts:53-66](../../../src/utils/jwt.util.ts#L53-L66)
- JWT_SECRET not configured:
  - Symptom: 500 Internal Server Error
  - Resolution: Set JWT_SECRET and JWT_EXPIRES_IN in environment
  - Reference: [auth.middleware.ts:132-139](../../../src/middlewares/auth.middleware.ts#L132-L139), [env.config.ts:22-24](../../../src/config/env.config.ts#L22-L24)
- Account suspended:
  - Symptom: 403 Forbidden
  - Resolution: Contact support; user cannot access protected routes until reinstated
  - Reference: [auth.middleware.ts:156-163](../../../src/middlewares/auth.middleware.ts#L156-L163)
- Admin access required:
  - Symptom: 403 Forbidden
  - Resolution: Ensure user role is admin for admin routes
  - Reference: [auth.middleware.ts:203-213](../../../src/middlewares/auth.middleware.ts#L203-L213)
- Unsupported provider:
  - Symptom: 400 Bad Request
  - Resolution: Use supported providers (google, apple)
  - Reference: [auth.helper.ts:405](../../../src/modules/auth/helper.ts#L405)
- Invalid OTP or expired:
  - Symptom: 400 Bad Request
  - Resolution: Resend OTP; ensure cache is reachable and TTLs are valid
  - Reference: [otp.util.ts:44-60](../../../src/utils/otp.util.ts#L44-L60), [otp.cache.ts:24-51](../../../src/cache/otp.cache.ts#L24-L51)
- Google/Apple token verification failure:
  - Symptom: 400 Bad Request
  - Resolution: Confirm provider configuration and token validity
  - Reference: [google.client.ts:17-20](../../../src/clients/google.ts#L17-L20), [apple.client.ts:68-70](../../../src/clients/apple.ts#L68-L70)

**Section sources**

- [auth.middleware.ts:120-182](../../../src/middlewares/auth.middleware.ts#L120-L182)
- [jwt.util.ts:53-66](../../../src/utils/jwt.util.ts#L53-L66)
- [env.config.ts:22-24](../../../src/config/env.config.ts#L22-L24)
- [auth.middleware.ts:156-163](../../../src/middlewares/auth.middleware.ts#L156-L163)
- [auth.middleware.ts:203-213](../../../src/middlewares/auth.middleware.ts#L203-L213)
- [auth.helper.ts:405](../../../src/modules/auth/helper.ts#L405)
- [otp.util.ts:44-60](../../../src/utils/otp.util.ts#L44-L60)
- [otp.cache.ts:24-51](../../../src/cache/otp.cache.ts#L24-L51)
- [google.client.ts:17-20](../../../src/clients/google.ts#L17-L20)
- [apple.client.ts:68-70](../../../src/clients/apple.ts#L68-L70)

## Conclusion

The LAL platform implements a robust authentication and authorization system centered on JWT, with strong support for email/password and social login via Google and Apple. OTP-based flows protect sensitive operations, while middleware ensures consistent enforcement of bearer tokens, account status, and role-based access. Proper environment configuration and cache connectivity are essential for reliable operation.

## Appendices

### Environment Variables for Authentication

- JWT: JWT_SECRET, JWT_EXPIRES_IN
- OTP: SIGNUP_OTP_EXPIRY_SECONDS, FORGOT_PASSWORD_OTP_EXPIRY_SECONDS, EDIT_EMAIL_OTP_EXPIRY_SECONDS, DELETE_PROFILE_OTP_EXPIRY_SECONDS
- OAuth: GOOGLE_OAUTH_API_URL, APPLE_PRIVATE_KEY, APPLE_TEAM_ID, APPLE_CLIENT_ID, APPLE_KEY_ID, APPLE_REDIRECT_URI

**Section sources**

- [env.config.ts:22-24](../../../src/config/env.config.ts#L22-L24)
- [env.config.ts:146-151](../../../src/config/env.config.ts#L146-L151)
- [env.config.ts:154-166](../../../src/config/env.config.ts#L154-L166)
