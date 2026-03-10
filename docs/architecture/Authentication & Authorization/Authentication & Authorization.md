# Authentication & Authorization

<cite>
**Referenced Files in This Document**
- [controller.ts](file://src/modules/auth/controller.ts)
- [service.ts](file://src/modules/auth/service.ts)
- [route.ts](file://src/modules/auth/route.ts)
- [dto.ts](file://src/modules/auth/dto.ts)
- [enums.ts](file://src/modules/auth/enums.ts)
- [helper.ts](file://src/modules/auth/helper.ts)
- [middleware.ts](file://src/modules/auth/middleware.ts)
- [message.ts](file://src/modules/auth/message.ts)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts)
- [jwt.util.ts](file://src/utils/jwt.util.ts)
- [password.util.ts](file://src/utils/password.util.ts)
- [env.config.ts](file://src/config/env.config.ts)
- [model.ts](file://src/modules/role/model.ts)
- [service.ts](file://src/modules/user/service.ts)
- [constants.ts](file://src/constants.ts)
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
This document describes the authentication and authorization system for the Look-A-Like Match platform. It covers JWT-based authentication, token generation and validation, middleware-based route protection, role-based access control (RBAC), password hashing with bcrypt, and the end-to-end login/logout workflows. It also documents the authentication API endpoints, request/response schemas, error handling, and practical client integration guidance.

## Project Structure
The authentication system spans several modules and utilities:
- Route definitions for authentication endpoints
- Controller layer exposing endpoints
- Service layer orchestrating business logic
- Helper services for signup, login, and password reset
- DTOs for request validation
- Middleware for authentication and authorization
- Utilities for JWT and password hashing
- Environment configuration for secrets and expiration
- Role entity and user service integration

```mermaid
graph TB
subgraph "Auth Module"
R["route.ts"]
C["controller.ts"]
S["service.ts"]
H["helper.ts"]
D["dto.ts"]
E["enums.ts"]
M["middleware.ts"]
MSG["message.ts"]
end
subgraph "Middlewares"
AMW["auth.middleware.ts"]
end
subgraph "Utilities"
J["jwt.util.ts"]
P["password.util.ts"]
end
subgraph "Config"
ENV["env.config.ts"]
end
subgraph "Domain Services"
US["user/service.ts"]
ROLE["role/model.ts"]
end
R --> C --> S --> H
H --> J
H --> P
H --> US
AMW --> J
AMW --> ENV
S --> D
H --> D
H --> MSG
H --> E
US --> ROLE
```

**Diagram sources**
- [route.ts](file://src/modules/auth/route.ts#L1-L21)
- [controller.ts](file://src/modules/auth/controller.ts#L1-L70)
- [service.ts](file://src/modules/auth/service.ts#L1-L46)
- [helper.ts](file://src/modules/auth/helper.ts#L1-L416)
- [dto.ts](file://src/modules/auth/dto.ts#L1-L141)
- [enums.ts](file://src/modules/auth/enums.ts#L1-L15)
- [middleware.ts](file://src/modules/auth/middleware.ts#L1-L16)
- [message.ts](file://src/modules/auth/message.ts#L1-L105)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [jwt.util.ts](file://src/utils/jwt.util.ts#L1-L70)
- [password.util.ts](file://src/utils/password.util.ts#L1-L13)
- [env.config.ts](file://src/config/env.config.ts#L1-L156)
- [service.ts](file://src/modules/user/service.ts#L1-L561)
- [model.ts](file://src/modules/role/model.ts#L1-L11)

**Section sources**
- [route.ts](file://src/modules/auth/route.ts#L1-L21)
- [controller.ts](file://src/modules/auth/controller.ts#L1-L70)
- [service.ts](file://src/modules/auth/service.ts#L1-L46)
- [helper.ts](file://src/modules/auth/helper.ts#L1-L416)
- [dto.ts](file://src/modules/auth/dto.ts#L1-L141)
- [enums.ts](file://src/modules/auth/enums.ts#L1-L15)
- [middleware.ts](file://src/modules/auth/middleware.ts#L1-L16)
- [message.ts](file://src/modules/auth/message.ts#L1-L105)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [jwt.util.ts](file://src/utils/jwt.util.ts#L1-L70)
- [password.util.ts](file://src/utils/password.util.ts#L1-L13)
- [env.config.ts](file://src/config/env.config.ts#L1-L156)
- [service.ts](file://src/modules/user/service.ts#L1-L561)
- [model.ts](file://src/modules/role/model.ts#L1-L11)

## Core Components
- Authentication routes: signup, complete-signup, login, forgot-password, reset-password
- Authentication controller: delegates to service layer and responds with localized messages
- Authentication service: composes helper services for signup, login, and password reset
- Helper services: SignupService, LoginService, PasswordResetService
- DTOs: strict validation for signup, login, forgot-password, reset-password
- JWT utilities: token generation and verification
- Password utilities: bcrypt hashing and comparison
- Authentication middleware: bearer token extraction, JWT verification, user injection, public/admin route detection
- Authorization middleware: role enforcement (admin/user)
- Environment configuration: JWT secret and expiry
- User service: persistence, retrieval, password updates
- Role entity: database representation of roles

**Section sources**
- [route.ts](file://src/modules/auth/route.ts#L1-L21)
- [controller.ts](file://src/modules/auth/controller.ts#L1-L70)
- [service.ts](file://src/modules/auth/service.ts#L1-L46)
- [helper.ts](file://src/modules/auth/helper.ts#L1-L416)
- [dto.ts](file://src/modules/auth/dto.ts#L1-L141)
- [jwt.util.ts](file://src/utils/jwt.util.ts#L1-L70)
- [password.util.ts](file://src/utils/password.util.ts#L1-L13)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [env.config.ts](file://src/config/env.config.ts#L100-L104)
- [service.ts](file://src/modules/user/service.ts#L162-L168)
- [model.ts](file://src/modules/role/model.ts#L1-L11)

## Architecture Overview
The authentication flow integrates route validation, DTO-based input sanitization, service orchestration, and middleware-based protection. Tokens carry user identity and role, enabling fine-grained authorization.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Router as "Auth Routes"
participant Controller as "Auth Controller"
participant Service as "Auth Service"
participant Helper as "Helper Services"
participant JWT as "JwtUtil"
participant UserSvc as "UserService"
participant DB as "Database"
Client->>Router : POST /auth/signup
Router->>Controller : validateDTO(SignupDto)
Controller->>Service : signup(payload)
Service->>Helper : SignupService.initiateSignup
Helper->>Helper : generate OTP
Helper->>UserSvc : save user (role=user, authType=email)
Helper->>JWT : generateToken(user, role)
JWT-->>Helper : signed token
Helper-->>Service : {user, token}
Service-->>Controller : {user, token}
Controller-->>Client : 200 JSON {message, user, token}
Client->>Router : POST /auth/login
Router->>Controller : validateDTO(LoginDto)
Controller->>Service : login(payload)
Service->>Helper : LoginService.login
Helper->>UserSvc : getActiveUserByEmailAndRole
Helper->>UserSvc : comparePassword
Helper->>JWT : generateToken(user, role)
JWT-->>Helper : signed token
Helper-->>Service : {user, token}
Service-->>Controller : {user, token}
Controller-->>Client : 200 JSON {message, user, token}
```

**Diagram sources**
- [route.ts](file://src/modules/auth/route.ts#L9-L18)
- [controller.ts](file://src/modules/auth/controller.ts#L7-L41)
- [service.ts](file://src/modules/auth/service.ts#L22-L33)
- [helper.ts](file://src/modules/auth/helper.ts#L36-L81)
- [jwt.util.ts](file://src/utils/jwt.util.ts#L28-L53)
- [service.ts](file://src/modules/user/service.ts#L104-L110)

## Detailed Component Analysis

### Authentication Routes and Controllers
- Routes define endpoints for signup, complete-signup, login, forgot-password, and reset-password.
- Each route applies DTO validation before invoking the controller.
- Controllers delegate to the service layer and return localized success messages.

```mermaid
flowchart TD
Start(["Incoming Request"]) --> Validate["Validate DTO"]
Validate --> Valid{"Valid?"}
Valid --> |No| ErrorResponse["Return 400 with validation errors"]
Valid --> |Yes| CallController["Call Auth Controller"]
CallController --> CallService["Call Auth Service"]
CallService --> ReturnResponse["Return JSON with message and payload"]
ReturnResponse --> End(["End"])
ErrorResponse --> End
```

**Diagram sources**
- [route.ts](file://src/modules/auth/route.ts#L9-L18)
- [controller.ts](file://src/modules/auth/controller.ts#L7-L41)
- [dto.ts](file://src/modules/auth/dto.ts#L18-L56)

**Section sources**
- [route.ts](file://src/modules/auth/route.ts#L1-L21)
- [controller.ts](file://src/modules/auth/controller.ts#L1-L70)
- [dto.ts](file://src/modules/auth/dto.ts#L1-L141)

### Authentication Service Orchestration
- AuthService composes three helper services:
  - SignupService: initiates OTP and completes signup with hashed password
  - LoginService: supports email/password and social providers (Google, Apple placeholder)
  - PasswordResetService: OTP-based password reset with validation

```mermaid
classDiagram
class AuthService {
+signup(data, lang)
+completeSignUp(data, lang)
+login(data, lang)
+forgotPassword(data, lang)
+resetPassword(data, lang)
}
class SignupService {
+initiateSignup(data, lang)
+completeSignup(data, lang)
}
class LoginService {
+login(data, lang)
}
class PasswordResetService {
+initiateForgotPassword(data, lang)
+resetPassword(data, lang)
}
AuthService --> SignupService
AuthService --> LoginService
AuthService --> PasswordResetService
```

**Diagram sources**
- [service.ts](file://src/modules/auth/service.ts#L10-L43)
- [helper.ts](file://src/modules/auth/helper.ts#L31-L108)
- [helper.ts](file://src/modules/auth/helper.ts#L275-L331)
- [helper.ts](file://src/modules/auth/helper.ts#L339-L415)

**Section sources**
- [service.ts](file://src/modules/auth/service.ts#L1-L46)
- [helper.ts](file://src/modules/auth/helper.ts#L1-L416)

### JWT Utilities and Token Payload
- JwtUtil generates tokens containing user identity, role, and notification preferences.
- JwtUtil verifies tokens and throws unauthorized on failure.
- Token expiration is controlled by environment configuration.

```mermaid
flowchart TD
GenStart(["Generate Token"]) --> GetSecret["Read JWT_SECRET and EXPIRES_IN"]
GetSecret --> HasSecret{"Secret present?"}
HasSecret --> |No| ThrowErr["Throw error"]
HasSecret --> |Yes| BuildPayload["Build payload with userId, name, email, fcmToken,<br/>notifications, role"]
BuildPayload --> Sign["Sign with secret and expiry"]
Sign --> ReturnToken["Return signed token"]
```

**Diagram sources**
- [jwt.util.ts](file://src/utils/jwt.util.ts#L28-L53)
- [env.config.ts](file://src/config/env.config.ts#L100-L104)

**Section sources**
- [jwt.util.ts](file://src/utils/jwt.util.ts#L1-L70)
- [env.config.ts](file://src/config/env.config.ts#L100-L104)

### Password Hashing with bcrypt
- PasswordUtil hashes passwords with bcrypt at a fixed cost.
- PasswordUtil compares plaintext against stored hash.

```mermaid
flowchart TD
PWStart(["Password Received"]) --> Hash["Hash with bcrypt saltRounds=10"]
Hash --> Store["Store hashed password"]
Store --> VerifyStart(["Verify Login"]) --> Compare["Compare with bcrypt"]
Compare --> Result{"Match?"}
Result --> |Yes| Allow["Allow login"]
Result --> |No| Deny["Deny login"]
```

**Diagram sources**
- [password.util.ts](file://src/utils/password.util.ts#L4-L11)
- [helper.ts](file://src/modules/auth/helper.ts#L55-L55)
- [helper.ts](file://src/modules/auth/helper.ts#L177-L184)

**Section sources**
- [password.util.ts](file://src/utils/password.util.ts#L1-L13)
- [helper.ts](file://src/modules/auth/helper.ts#L55-L55)
- [helper.ts](file://src/modules/auth/helper.ts#L177-L184)

### Authentication Middleware
- authenticate:
  - Skips public routes
  - Extracts Bearer token from Authorization header
  - Verifies token using JWT secret from environment
  - Injects user claims into request object
- authorize:
  - Enforces admin vs user routes based on user role
  - Returns appropriate 401/403 responses with localized messages

```mermaid
flowchart TD
AMWStart(["Incoming Request"]) --> PublicCheck{"Public route?"}
PublicCheck --> |Yes| Next["next()"]
PublicCheck --> |No| Extract["Extract Authorization header"]
Extract --> HasBearer{"Has Bearer?"}
HasBearer --> |No| TokenMissing["401 Token missing"]
HasBearer --> |Yes| ReadToken["Read token"]
ReadToken --> SecretCheck{"JWT_SECRET configured?"}
SecretCheck --> |No| SecretErr["500 JWT_SECRET not configured"]
SecretCheck --> |Yes| Verify["jwt.verify(token, secret)"]
Verify --> Verified{"Valid?"}
Verified --> |No| Invalid["401 Invalid or expired token"]
Verified --> |Yes| Inject["Inject user into req"]
Inject --> RoleCheck{"Admin route?"}
RoleCheck --> |Yes| AdminRole{"role=admin?"}
AdminRole --> |No| Admin403["403 Admin access required"]
AdminRole --> |Yes| Next
RoleCheck --> |No| UserRole{"role=user?"}
UserRole --> |No| User403["403 User access required"]
UserRole --> |Yes| Next
```

**Diagram sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L172)
- [env.config.ts](file://src/config/env.config.ts#L100-L104)

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [env.config.ts](file://src/config/env.config.ts#L100-L104)

### Authorization and Role-Based Access Control
- Roles: admin and user
- Admin routes are detected via regex patterns
- authorize middleware enforces role-based access

```mermaid
classDiagram
class Role {
+User
+Admin
}
class AuthMiddleware {
+authenticate(req,res,next)
+authorize(req,res,next)
}
AuthMiddleware --> Role : "checks"
```

**Diagram sources**
- [enums.ts](file://src/modules/auth/enums.ts#L11-L14)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L57-L77)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L132-L172)

**Section sources**
- [enums.ts](file://src/modules/auth/enums.ts#L1-L15)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L57-L77)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L132-L172)

### Login Workflows
- Email/Password login:
  - Validates account active and not suspended
  - Compares password with bcrypt hash
  - Generates JWT with user claims and role
- Social login (Google):
  - Verifies external token via Google client
  - Creates or retrieves user
  - Generates JWT

```mermaid
sequenceDiagram
participant Client as "Client"
participant Ctrl as "Auth Controller"
participant Svc as "Auth Service"
participant LSvc as "LoginService"
participant Strat as "EmailLoginStrategy/GoogleLoginStrategy"
participant User as "UserService"
participant JWT as "JwtUtil"
Client->>Ctrl : POST /auth/login
Ctrl->>Svc : login(payload)
Svc->>LSvc : login(payload)
alt provider=google
LSvc->>Strat : GoogleLoginStrategy.login
Strat->>User : getOrCreateUser
else provider=email
LSvc->>Strat : EmailLoginStrategy.login
Strat->>User : getActiveUserByEmailAndRole
Strat->>User : comparePassword
end
Strat->>JWT : generateToken(user, role)
JWT-->>Strat : token
Strat-->>LSvc : {user, token}
LSvc-->>Svc : {user, token}
Svc-->>Ctrl : {user, token}
Ctrl-->>Client : 200 JSON {message, user, token}
```

**Diagram sources**
- [controller.ts](file://src/modules/auth/controller.ts#L30-L41)
- [service.ts](file://src/modules/auth/service.ts#L31-L33)
- [helper.ts](file://src/modules/auth/helper.ts#L275-L331)
- [helper.ts](file://src/modules/auth/helper.ts#L126-L185)
- [helper.ts](file://src/modules/auth/helper.ts#L187-L261)
- [jwt.util.ts](file://src/utils/jwt.util.ts#L28-L53)

**Section sources**
- [controller.ts](file://src/modules/auth/controller.ts#L30-L41)
- [service.ts](file://src/modules/auth/service.ts#L31-L33)
- [helper.ts](file://src/modules/auth/helper.ts#L275-L331)
- [helper.ts](file://src/modules/auth/helper.ts#L126-L185)
- [helper.ts](file://src/modules/auth/helper.ts#L187-L261)
- [jwt.util.ts](file://src/utils/jwt.util.ts#L28-L53)

### Logout Workflow
- No dedicated logout endpoint exists.
- Clients should discard the JWT token locally.
- Token expiration is enforced server-side during authentication middleware verification.

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L108-L129)
- [jwt.util.ts](file://src/utils/jwt.util.ts#L55-L68)

### Password Reset Workflow
- Initiate: validates user exists, generates OTP, stores in cache, sends email
- Reset: validates OTP, ensures new password differs from old, hashes and updates

```mermaid
sequenceDiagram
participant Client as "Client"
participant Ctrl as "Auth Controller"
participant Svc as "Auth Service"
participant PRSvc as "PasswordResetService"
participant User as "UserService"
participant OTP as "OtpCache"
participant Mail as "EmailUtil"
Client->>Ctrl : POST /auth/forgot-password
Ctrl->>Svc : forgotPassword(payload)
Svc->>PRSvc : initiateForgotPassword(payload)
PRSvc->>User : getActiveUserByEmail
PRSvc->>OTP : setOtp(email, forgot-password, otp)
PRSvc->>Mail : sendOtpEmail(email, otp)
PRSvc-->>Svc : {email}
Svc-->>Ctrl : {email}
Ctrl-->>Client : 200 JSON {message, email}
Client->>Ctrl : POST /auth/reset-password
Ctrl->>Svc : resetPassword(payload)
Svc->>PRSvc : resetPassword(payload)
PRSvc->>User : getActiveUserByEmail
PRSvc->>OTP : verifyOtp(email, otp)
PRSvc->>User : updateUserPassword(hashed)
PRSvc-->>Svc : void
Svc-->>Ctrl : void
Ctrl-->>Client : 200 JSON {message}
```

**Diagram sources**
- [controller.ts](file://src/modules/auth/controller.ts#L43-L66)
- [service.ts](file://src/modules/auth/service.ts#L36-L42)
- [helper.ts](file://src/modules/auth/helper.ts#L339-L415)
- [service.ts](file://src/modules/user/service.ts#L166-L168)

**Section sources**
- [controller.ts](file://src/modules/auth/controller.ts#L43-L66)
- [service.ts](file://src/modules/auth/service.ts#L36-L42)
- [helper.ts](file://src/modules/auth/helper.ts#L339-L415)
- [service.ts](file://src/modules/user/service.ts#L166-L168)

### API Endpoints Specification

- POST /auth/signup
  - Request: SignupDto
    - email: string, required, valid email
  - Response: EmailResponse
    - email: string
  - Notes: Sends OTP to email; user not yet created

- POST /auth/complete-signup
  - Request: CompleteSignupDto
    - fullName: string, required
    - email: string, required, valid email
    - password: string, required, 8–100 chars, mixed case, digit, special char
    - fcmToken: string, required
    - otp: number, required, 6-digit
  - Response: AuthResponse
    - user: sanitized user object
    - token: JWT string
  - Notes: Creates user with role=user and authType=email

- POST /auth/login
  - Request: LoginDto
    - email: string, optional if provider present
    - password: string, optional if provider present
    - fcmToken: string, optional
    - role: enum 'user' | 'admin', required for email login
    - provider: enum 'google' | 'apple', optional
    - socialToken: string, required if provider present
  - Response: AuthResponse
    - user: sanitized user object
    - token: JWT string
  - Notes: Supports email/password and social providers

- POST /auth/forgot-password
  - Request: ForgotPasswordDto
    - email: string, required, valid email
  - Response: EmailResponse
    - email: string
  - Notes: Rate-limited endpoint; sends OTP to email

- POST /auth/reset-password
  - Request: ResetPasswordDto
    - email: string, required, valid email
    - newPassword: string, required, 8–100 chars, mixed case, digit, special char
    - otp: number, required, 6-digit
  - Response: void
  - Notes: Updates user password with hashed value

- Error Responses
  - 400 Bad Request: Validation errors, invalid credentials, unsupported provider
  - 401 Unauthorized: Missing/invalid/expired token, unauthorized
  - 403 Forbidden: Admin access required, user access required
  - 404 Not Found: User not found (forgot password)
  - 429 Too Many Requests: Forgot password rate limit exceeded

**Section sources**
- [route.ts](file://src/modules/auth/route.ts#L9-L18)
- [dto.ts](file://src/modules/auth/dto.ts#L18-L141)
- [helper.ts](file://src/modules/auth/helper.ts#L36-L81)
- [helper.ts](file://src/modules/auth/helper.ts#L126-L185)
- [helper.ts](file://src/modules/auth/helper.ts#L187-L261)
- [helper.ts](file://src/modules/auth/helper.ts#L339-L415)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L18-L55)
- [middleware.ts](file://src/modules/auth/middleware.ts#L5-L15)

### Security Measures
- JWT-based sessionless authentication with configurable expiry
- Strict DTO validation and sanitization
- bcrypt password hashing with fixed cost
- OTP-based flows for signup and password reset with expiry
- Public/admin route separation and role enforcement
- Environment validation for JWT secret and other secrets
- Rate limiting for sensitive endpoints

**Section sources**
- [jwt.util.ts](file://src/utils/jwt.util.ts#L28-L53)
- [password.util.ts](file://src/utils/password.util.ts#L4-L11)
- [dto.ts](file://src/modules/auth/dto.ts#L18-L141)
- [env.config.ts](file://src/config/env.config.ts#L10-L49)
- [middleware.ts](file://src/modules/auth/middleware.ts#L5-L15)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L57-L77)

### Practical Client Integration Examples
- Login
  - Send POST /auth/login with email/password or provider/socialToken
  - On success, store the returned JWT token
  - Include Authorization: Bearer <token> on protected requests
- Signup
  - POST /auth/signup with email
  - Receive OTP, then POST /auth/complete-signup with fullName, password, fcmToken, otp
  - Store returned JWT token
- Password Reset
  - POST /auth/forgot-password with email
  - Receive OTP, then POST /auth/reset-password with email, newPassword, otp
- Logout
  - Discard JWT token locally; no server-side invalidation endpoint

**Section sources**
- [controller.ts](file://src/modules/auth/controller.ts#L7-L66)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L130)

### Error Handling
- Authentication middleware returns localized messages for missing token, invalid/expired token, JWT secret not configured, unauthorized, admin/user access required.
- Service layer throws domain-specific exceptions (not found, bad request) with localized messages.
- Rate limiter returns structured error on excessive forgot-password attempts.

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L18-L55)
- [helper.ts](file://src/modules/auth/helper.ts#L87-L97)
- [helper.ts](file://src/modules/auth/helper.ts#L137-L141)
- [helper.ts](file://src/modules/auth/helper.ts#L375-L388)
- [helper.ts](file://src/modules/auth/helper.ts#L390-L405)
- [middleware.ts](file://src/modules/auth/middleware.ts#L5-L15)

## Dependency Analysis
```mermaid
graph LR
R["route.ts"] --> C["controller.ts"]
C --> S["service.ts"]
S --> HS["helper.ts"]
HS --> US["user/service.ts"]
HS --> J["jwt.util.ts"]
HS --> P["password.util.ts"]
AMW["auth.middleware.ts"] --> J
AMW --> ENV["env.config.ts"]
HS --> DTO["dto.ts"]
HS --> MSG["message.ts"]
HS --> ENUM["enums.ts"]
US --> ROLE["role/model.ts"]
```

**Diagram sources**
- [route.ts](file://src/modules/auth/route.ts#L1-L21)
- [controller.ts](file://src/modules/auth/controller.ts#L1-L70)
- [service.ts](file://src/modules/auth/service.ts#L1-L46)
- [helper.ts](file://src/modules/auth/helper.ts#L1-L416)
- [jwt.util.ts](file://src/utils/jwt.util.ts#L1-L70)
- [password.util.ts](file://src/utils/password.util.ts#L1-L13)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [env.config.ts](file://src/config/env.config.ts#L1-L156)
- [dto.ts](file://src/modules/auth/dto.ts#L1-L141)
- [message.ts](file://src/modules/auth/message.ts#L1-L105)
- [enums.ts](file://src/modules/auth/enums.ts#L1-L15)
- [service.ts](file://src/modules/user/service.ts#L1-L561)
- [model.ts](file://src/modules/role/model.ts#L1-L11)

**Section sources**
- [route.ts](file://src/modules/auth/route.ts#L1-L21)
- [controller.ts](file://src/modules/auth/controller.ts#L1-L70)
- [service.ts](file://src/modules/auth/service.ts#L1-L46)
- [helper.ts](file://src/modules/auth/helper.ts#L1-L416)
- [jwt.util.ts](file://src/utils/jwt.util.ts#L1-L70)
- [password.util.ts](file://src/utils/password.util.ts#L1-L13)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [env.config.ts](file://src/config/env.config.ts#L1-L156)
- [dto.ts](file://src/modules/auth/dto.ts#L1-L141)
- [message.ts](file://src/modules/auth/message.ts#L1-L105)
- [enums.ts](file://src/modules/auth/enums.ts#L1-L15)
- [service.ts](file://src/modules/user/service.ts#L1-L561)
- [model.ts](file://src/modules/role/model.ts#L1-L11)

## Performance Considerations
- Token verification is CPU-bound but fast; keep JWT_SECRET short-lived if needed via EXPIRES_IN
- bcrypt hashing cost is fixed; consider adjusting salt rounds if performance becomes a concern
- OTP caching and email delivery are externalized; ensure cache TTL aligns with OTP expiry
- Rate limiting reduces brute-force attempts on forgot-password

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- 401 Missing Token
  - Ensure Authorization header is present and starts with "Bearer "
- 401 Invalid or Expired Token
  - Verify JWT_SECRET correctness and token expiry
- 500 JWT_SECRET Not Configured
  - Confirm environment variable is set
- 403 Admin/User Access Required
  - Ensure user role matches route requirements
- 400 Invalid Credentials
  - Check email/password or provider token validity
- 429 Too Many Requests (Forgot Password)
  - Respect rate limit; wait for cooldown

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L87-L129)
- [jwt.util.ts](file://src/utils/jwt.util.ts#L55-L68)
- [env.config.ts](file://src/config/env.config.ts#L100-L104)
- [middleware.ts](file://src/modules/auth/middleware.ts#L5-L15)

## Conclusion
The authentication system employs robust JWT-based authentication, strict input validation, bcrypt password hashing, and middleware-driven protection. It supports both email/password and social login, with OTP-based flows for secure onboarding and password resets. RBAC is enforced via middleware to protect admin routes and enforce user-only access where required.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Endpoint Reference
- POST /auth/signup
  - Request: SignupDto
  - Response: EmailResponse
- POST /auth/complete-signup
  - Request: CompleteSignupDto
  - Response: AuthResponse
- POST /auth/login
  - Request: LoginDto
  - Response: AuthResponse
- POST /auth/forgot-password
  - Request: ForgotPasswordDto
  - Response: EmailResponse
- POST /auth/reset-password
  - Request: ResetPasswordDto
  - Response: void

**Section sources**
- [route.ts](file://src/modules/auth/route.ts#L9-L18)
- [dto.ts](file://src/modules/auth/dto.ts#L18-L141)
- [helper.ts](file://src/modules/auth/helper.ts#L36-L81)
- [helper.ts](file://src/modules/auth/helper.ts#L126-L185)
- [helper.ts](file://src/modules/auth/helper.ts#L187-L261)
- [helper.ts](file://src/modules/auth/helper.ts#L339-L415)