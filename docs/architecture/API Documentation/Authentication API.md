# Authentication API

<cite>
**Referenced Files in This Document**
- [controller.ts](../../../src/modules/auth/controller.ts)
- [route.ts](../../../src/modules/auth/route.ts)
- [service.ts](../../../src/modules/auth/service.ts)
- [dto.ts](../../../src/modules/auth/dto.ts)
- [enums.ts](../../../src/modules/auth/enums.ts)
- [helper.ts](../../../src/modules/auth/helper.ts)
- [controller.ts](../../../src/modules/otp/controller.ts)
- [route.ts](../../../src/modules/otp/route.ts)
- [dto.ts](../../../src/modules/otp/dto.ts)
- [jwt.util.ts](../../../src/utils/jwt.util.ts)
- [password.util.ts](../../../src/utils/password.util.ts)
- [otp.util.ts](../../../src/utils/otp.util.ts)
- [google.ts](../../../src/clients/google.ts)
- [apple.ts](../../../src/clients/apple.ts)
- [auth.middleware.ts](../../../src/middlewares/auth.middleware.ts)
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

This document provides comprehensive API documentation for the Authentication module endpoints. It covers all authentication-related endpoints, including signup, login, forgot password, reset password, logout, and OTP verification. It also details JWT token generation and validation, OAuth integrations with Google and Apple, password hashing mechanisms, parameter validation rules, error responses, and end-to-end authentication flows. Practical examples and integration patterns for mobile and web clients are included.

## Project Structure

The Authentication module is organized around Express routes, controllers, services, DTOs, and supporting utilities. OTP verification and resend endpoints are implemented in a separate OTP module. Authentication middleware protects routes and validates JWT tokens.

```mermaid
graph TB
subgraph "Auth Module"
AR["auth/route.ts"]
AC["auth/controller.ts"]
AS["auth/service.ts"]
AH["auth/helper.ts"]
AD["auth/dto.ts"]
AE["auth/enums.ts"]
end
subgraph "OTP Module"
OR["otp/route.ts"]
OC["otp/controller.ts"]
OD["otp/dto.ts"]
end
subgraph "Utilities"
JU["utils/jwt.util.ts"]
PU["utils/password.util.ts"]
OU["utils/otp.util.ts"]
end
subgraph "OAuth Clients"
GC["clients/google.ts"]
ACli["clients/apple.ts"]
end
subgraph "Middleware"
AMW["middlewares/auth.middleware.ts"]
end
AR --> AC --> AS --> AH
OR --> OC
AH --> JU
AH --> PU
AH --> OU
AH --> GC
AH --> ACli
AR --> AMW
OR --> AMW
```

**Diagram sources**

- [route.ts:1-30](../../../src/modules/auth/route.ts#L1-L30)
- [controller.ts:1-107](../../../src/modules/auth/controller.ts#L1-L107)
- [service.ts:1-58](../../../src/modules/auth/service.ts#L1-L58)
- [helper.ts:1-502](../../../src/modules/auth/helper.ts#L1-L502)
- [dto.ts:1-147](../../../src/modules/auth/dto.ts#L1-L147)
- [enums.ts:1-15](../../../src/modules/auth/enums.ts#L1-L15)
- [route.ts:1-48](../../../src/modules/otp/route.ts#L1-L48)
- [controller.ts:1-28](../../../src/modules/otp/controller.ts#L1-L28)
- [dto.ts:1-30](../../../src/modules/otp/dto.ts#L1-L30)
- [jwt.util.ts:1-68](../../../src/utils/jwt.util.ts#L1-L68)
- [password.util.ts:1-13](../../../src/utils/password.util.ts#L1-L13)
- [otp.util.ts:1-88](../../../src/utils/otp.util.ts#L1-L88)
- [google.ts:1-22](../../../src/clients/google.ts#L1-L22)
- [apple.ts:1-96](../../../src/clients/apple.ts#L1-L96)
- [auth.middleware.ts:1-226](../../../src/middlewares/auth.middleware.ts#L1-L226)

**Section sources**

- [route.ts:1-30](../../../src/modules/auth/route.ts#L1-L30)
- [route.ts:1-48](../../../src/modules/otp/route.ts#L1-L48)
- [auth.middleware.ts:71-98](../../../src/middlewares/auth.middleware.ts#L71-L98)

## Core Components

- Auth Routes: Define endpoints for signup, complete-signup, login, logout, forgot-password, and reset-password.
- Auth Controller: Orchestrates DTO validation and calls the AuthService.
- Auth Service: Delegates to specialized services (SignupService, LoginService, PasswordResetService).
- Auth Helper: Implements business logic for OTP, JWT, password hashing, OAuth verification, and user creation/update.
- DTOs and Enums: Define request schemas, validation rules, and enumerations for providers and roles.
- OTP Module: Provides verify and resend endpoints with rate limiting and OTP caching/email delivery.
- Utilities: JWT token generation/verification, password hashing/verification, OTP generation/verification.
- OAuth Clients: Google and Apple token verification/exchange.
- Auth Middleware: Validates Authorization header, verifies JWT, checks account suspension, and enforces role-based access.

**Section sources**

- [controller.ts:1-107](../../../src/modules/auth/controller.ts#L1-L107)
- [service.ts:1-58](../../../src/modules/auth/service.ts#L1-L58)
- [helper.ts:1-502](../../../src/modules/auth/helper.ts#L1-L502)
- [dto.ts:1-147](../../../src/modules/auth/dto.ts#L1-L147)
- [enums.ts:1-15](../../../src/modules/auth/enums.ts#L1-L15)
- [controller.ts:1-28](../../../src/modules/otp/controller.ts#L1-L28)
- [route.ts:1-48](../../../src/modules/otp/route.ts#L1-L48)
- [dto.ts:1-30](../../../src/modules/otp/dto.ts#L1-L30)
- [jwt.util.ts:1-68](../../../src/utils/jwt.util.ts#L1-L68)
- [password.util.ts:1-13](../../../src/utils/password.util.ts#L1-L13)
- [otp.util.ts:1-88](../../../src/utils/otp.util.ts#L1-L88)
- [google.ts:1-22](../../../src/clients/google.ts#L1-L22)
- [apple.ts:1-96](../../../src/clients/apple.ts#L1-L96)
- [auth.middleware.ts:1-226](../../../src/middlewares/auth.middleware.ts#L1-L226)

## Architecture Overview

The authentication flow integrates route validation, service orchestration, and utility functions. JWT tokens are generated upon successful authentication and validated by middleware for protected routes. OTP is used during signup and password reset flows. OAuth login leverages external providers via dedicated clients.

```mermaid
sequenceDiagram
participant C as "Client"
participant R as "Auth Routes"
participant Ctrl as "Auth Controller"
participant Svc as "AuthService"
participant H as "Auth Helper"
participant U as "Utilities"
participant O as "OTP Module"
C->>R : "POST /auth/signup"
R->>Ctrl : "validateDTO(SignupDto)"
Ctrl->>Svc : "signup(data, languageCode)"
Svc->>H : "SignupService.initiateSignup(...)"
H->>U : "OtpUtil.send(email, OtpAction.Signup)"
H-->>Svc : "{ email }"
Svc-->>Ctrl : "{ email }"
Ctrl-->>C : "200 OK { message, email }"
C->>R : "POST /auth/complete-signup"
R->>Ctrl : "validateDTO(CompleteSignupDto)"
Ctrl->>Svc : "completeSignUp(data, languageCode)"
Svc->>H : "SignupService.completeSignup(...)"
H->>U : "OtpUtil.verify({ email, action=Signup, otp })"
H->>U : "PasswordUtil.hashPassword(password)"
H->>H : "create user with AuthType=Email"
H->>U : "JwtUtil.generateToken(user, role)"
H-->>Svc : "{ user, token }"
Svc-->>Ctrl : "{ user, token }"
Ctrl-->>C : "201 Created { message, user, token }"
```

**Diagram sources**

- [route.ts:16-27](../../../src/modules/auth/route.ts#L16-L27)
- [controller.ts:7-36](../../../src/modules/auth/controller.ts#L7-L36)
- [service.ts:29-35](../../../src/modules/auth/service.ts#L29-L35)
- [helper.ts:44-87](../../../src/modules/auth/helper.ts#L44-L87)
- [otp.util.ts:27-32](../../../src/utils/otp.util.ts#L27-L32)
- [password.util.ts:4-7](../../../src/utils/password.util.ts#L4-L7)
- [jwt.util.ts:27-51](../../../src/utils/jwt.util.ts#L27-L51)

## Detailed Component Analysis

### Authentication Endpoints

#### POST /auth/signup

- Description: Initiates user registration by sending an OTP to the provided email.
- Authentication: Not required (public route).
- Request Body (SignupDto):
  - email: string, required, valid email format.
- Response:
  - 200 OK: { message, email }.
- Validation:
  - Email presence and format enforced by class-validator.
- Error Responses:
  - 400 Bad Request: Validation errors.
  - 500 Internal Server Error: Unexpected server issues.

**Section sources**

- [route.ts:16-16](../../../src/modules/auth/route.ts#L16-L16)
- [controller.ts:7-19](../../../src/modules/auth/controller.ts#L7-L19)
- [dto.ts:18-23](../../../src/modules/auth/dto.ts#L18-L23)
- [helper.ts:44-52](../../../src/modules/auth/helper.ts#L44-L52)

#### POST /auth/complete-signup

- Description: Completes registration by verifying OTP and creating the user account.
- Authentication: Not required (public route).
- Request Body (CompleteSignupDto):
  - fullName: string, required.
  - email: string, required, valid email.
  - password: string, required, min 8 chars, max 100, must include uppercase, lowercase, digit, and special character.
  - fcmToken: string, optional.
  - otp: number, required, 6-digit integer.
- Response:
  - 201 Created: { message, user, token }.
- Validation:
  - All fields validated via class-validator; OTP verified against cache.
- Error Responses:
  - 400 Bad Request: Validation or OTP mismatch/expired.
  - 404 Not Found: User not found during certain flows.
  - 500 Internal Server Error: Unexpected server issues.

**Section sources**

- [route.ts:17-17](../../../src/modules/auth/route.ts#L17-L17)
- [controller.ts:21-36](../../../src/modules/auth/controller.ts#L21-L36)
- [dto.ts:25-57](../../../src/modules/auth/dto.ts#L25-L57)
- [helper.ts:54-87](../../../src/modules/auth/helper.ts#L54-L87)
- [otp.util.ts:34-60](../../../src/utils/otp.util.ts#L34-L60)

#### POST /auth/login

- Description: Logs in the user via email/password or social providers.
- Authentication: Not required (public route).
- Request Body (LoginDto):
  - email: string, optional (required when provider is not set), valid email.
  - password: string, optional (required when provider is not set), min 8 chars, max 100, must include uppercase, lowercase, digit, and special character.
  - role: string, optional (required when provider is not set), enum 'user' or 'admin'.
  - provider: string, optional, enum 'google' or 'apple'.
  - socialToken: string, optional (required when provider is set).
  - fcmToken: string, optional.
- Response:
  - 200 OK: { message, user, token }.
- Validation:
  - Conditional validation based on provider presence; provider enum enforcement.
- Error Responses:
  - 400 Bad Request: Invalid credentials or unsupported provider.
  - 401 Unauthorized: Invalid or expired token during verification.
  - 403 Forbidden: Account suspended.
  - 404 Not Found: Invalid credentials for email login.
  - 500 Internal Server Error: Unexpected server issues.

**Section sources**

- [route.ts:18-18](../../../src/modules/auth/route.ts#L18-L18)
- [controller.ts:38-53](../../../src/modules/auth/controller.ts#L38-L53)
- [dto.ts:59-112](../../../src/modules/auth/dto.ts#L59-L112)
- [helper.ts:366-411](../../../src/modules/auth/helper.ts#L366-L411)
- [enums.ts:1-15](../../../src/modules/auth/enums.ts#L1-L15)

#### POST /auth/logout

- Description: Logs out the user by removing FCM token association.
- Authentication: Required (Bearer token).
- Request Body (LogoutDto):
  - fcmToken: string, optional.
- Response:
  - 200 OK: { message }.
- Validation:
  - Optional field; middleware ensures token presence and validity.
- Error Responses:
  - 400 Bad Request: Missing Authorization header or invalid format.
  - 401 Unauthorized: Invalid or expired token.
  - 403 Forbidden: Account suspended.
  - 500 Internal Server Error: Unexpected server issues.

**Section sources**

- [route.ts:19-19](../../../src/modules/auth/route.ts#L19-L19)
- [controller.ts:88-103](../../../src/modules/auth/controller.ts#L88-L103)
- [dto.ts:143-146](../../../src/modules/auth/dto.ts#L143-L146)
- [auth.middleware.ts:112-183](../../../src/middlewares/auth.middleware.ts#L112-L183)

#### POST /auth/forgot-password

- Description: Initiates password reset by sending an OTP to the registered email.
- Authentication: Not required (public route).
- Request Body (ForgotPasswordDto):
  - email: string, required, valid email.
- Response:
  - 200 OK: { message, email }.
- Validation:
  - Email presence and format enforced.
- Error Responses:
  - 404 Not Found: User not found.
  - 500 Internal Server Error: Unexpected server issues.

**Section sources**

- [route.ts:21-26](../../../src/modules/auth/route.ts#L21-L26)
- [controller.ts:55-70](../../../src/modules/auth/controller.ts#L55-L70)
- [dto.ts:114-118](../../../src/modules/auth/dto.ts#L114-L118)
- [helper.ts:424-435](../../../src/modules/auth/helper.ts#L424-L435)

#### POST /auth/reset-password

- Description: Resets the user's password after verifying OTP.
- Authentication: Not required (public route).
- Request Body (ResetPasswordDto):
  - email: string, required, valid email.
  - newPassword: string, required, min 8 chars, max 100, must include uppercase, lowercase, digit, and special character.
  - otp: number, required, 6-digit integer.
- Response:
  - 200 OK: { message }.
- Validation:
  - New password compared against current hash; OTP verified.
- Error Responses:
  - 400 Bad Request: Same as old password or invalid OTP.
  - 404 Not Found: User not found.
  - 500 Internal Server Error: Unexpected server issues.

**Section sources**

- [route.ts:27-27](../../../src/modules/auth/route.ts#L27-L27)
- [controller.ts:72-86](../../../src/modules/auth/controller.ts#L72-L86)
- [dto.ts:120-141](../../../src/modules/auth/dto.ts#L120-L141)
- [helper.ts:437-447](../../../src/modules/auth/helper.ts#L437-L447)
- [otp.util.ts:44-60](../../../src/utils/otp.util.ts#L44-L60)

#### POST /otp/verify

- Description: Verifies an OTP for a given email and action.
- Authentication: Not required (public route).
- Request Body (VerifyOtpDto):
  - email: string, required, valid email.
  - action: string, required, enum of OtpAction values.
  - otp: number, required, 6-digit integer.
- Response:
  - 200 OK: { message }.
- Validation:
  - Email, action, and OTP validated; OTP matched against cache.
- Error Responses:
  - 400 Bad Request: Expired or invalid OTP.
  - 500 Internal Server Error: Unexpected server issues.

**Section sources**

- [route.ts:22-22](../../../src/modules/otp/route.ts#L22-L22)
- [controller.ts:7-14](../../../src/modules/otp/controller.ts#L7-L14)
- [dto.ts:5-18](../../../src/modules/otp/dto.ts#L5-L18)
- [otp.util.ts:34-60](../../../src/utils/otp.util.ts#L34-L60)

#### POST /otp/resend

- Description: Resends an OTP to the provided email for a given action with rate limiting.
- Authentication: Not required (public route).
- Request Body (ResendOtpDto):
  - email: string, required, valid email.
  - action: string, required, enum of OtpAction values.
- Response:
  - 200 OK: { message, email }.
- Validation:
  - Rate limiter restricts resends per user per minute; email and action validated.
- Error Responses:
  - 429 Too Many Requests: Rate limit exceeded.
  - 400 Bad Request: Invalid input.
  - 500 Internal Server Error: Unexpected server issues.

**Section sources**

- [route.ts:23-23](../../../src/modules/otp/route.ts#L23-L23)
- [controller.ts:16-24](../../../src/modules/otp/controller.ts#L16-L24)
- [dto.ts:20-29](../../../src/modules/otp/dto.ts#L20-L29)
- [route.ts:8-18](../../../src/modules/otp/route.ts#L8-L18)

### JWT Token Generation and Validation

- Generation:
  - Payload includes userId, name, email, notification flags, role.
  - Signed with HS256 using a secret from environment configuration.
  - Expires after a configured duration.
- Validation:
  - Middleware extracts Bearer token, verifies signature, and populates req.user.
  - Checks account suspension and enforces role-based access for admin routes.
- Security:
  - Secret must be configured; otherwise, requests are rejected with 500.
  - Token expiration enforced; invalid/expired tokens yield 401.

```mermaid
sequenceDiagram
participant S as "Auth Helper"
participant U as "JWT Utility"
participant MW as "Auth Middleware"
participant CL as "Client"
S->>U : "generateToken(user, role)"
U-->>S : "token"
S-->>CL : "{ user, token }"
CL->>MW : "Request with Authorization : Bearer <token>"
MW->>U : "verifyToken(token)"
U-->>MW : "decoded payload"
MW-->>CL : "Allow request (populate req.user)"
```

**Diagram sources**

- [helper.ts:72-81](../../../src/modules/auth/helper.ts#L72-L81)
- [jwt.util.ts:27-51](../../../src/utils/jwt.util.ts#L27-L51)
- [auth.middleware.ts:112-183](../../../src/middlewares/auth.middleware.ts#L112-L183)

**Section sources**

- [jwt.util.ts:27-66](../../../src/utils/jwt.util.ts#L27-L66)
- [auth.middleware.ts:112-183](../../../src/middlewares/auth.middleware.ts#L112-L183)

### OAuth Integration (Google and Apple)

- Google Login:
  - Client sends idToken; backend verifies via GoogleAuthService.
  - Creates or retrieves user with AuthType=Social.
  - Generates JWT upon successful verification.
- Apple Login:
  - Client sends idToken or authorization code; backend exchanges code and decodes id_token.
  - Retrieves/creates user by Apple sub; supports private email scenarios.
  - Generates JWT upon successful verification.

```mermaid
sequenceDiagram
participant CL as "Client"
participant LS as "LoginService"
participant GS as "GoogleAuthService"
participant AS as "AppleAuthService"
participant H as "Auth Helper"
participant U as "JWT Utility"
CL->>LS : "login({ provider, socialToken, fcmToken })"
alt provider == Google
LS->>GS : "verifyToken(idToken)"
GS-->>LS : "user data"
else provider == Apple
LS->>AS : "verifyToken(code)"
AS-->>LS : "decoded id_token payload"
end
LS->>H : "getOrCreateUser(...)"
H->>U : "generateToken(user, role)"
H-->>LS : "{ user, token }"
LS-->>CL : "{ user, token }"
```

**Diagram sources**

- [helper.ts:366-411](../../../src/modules/auth/helper.ts#L366-L411)
- [google.ts:6-20](../../../src/clients/google.ts#L6-L20)
- [apple.ts:78-94](../../../src/clients/apple.ts#L78-L94)
- [jwt.util.ts:27-51](../../../src/utils/jwt.util.ts#L27-L51)

**Section sources**

- [helper.ts:197-267](../../../src/modules/auth/helper.ts#L197-L267)
- [helper.ts:269-343](../../../src/modules/auth/helper.ts#L269-L343)
- [google.ts:6-20](../../../src/clients/google.ts#L6-L20)
- [apple.ts:46-94](../../../src/clients/apple.ts#L46-L94)

### Password Hashing Mechanism

- Hashing:
  - bcrypt with 10 rounds used to hash passwords during signup and reset.
- Verification:
  - bcrypt.compare compares provided password with stored hash.
- Security:
  - Strong hashing prevents rainbow table attacks; salts are handled internally by bcrypt.

**Section sources**

- [password.util.ts:4-11](../../../src/utils/password.util.ts#L4-L11)
- [helper.ts:60-60](../../../src/modules/auth/helper.ts#L60-L60)
- [helper.ts:444-444](../../../src/modules/auth/helper.ts#L444-L444)

### OTP Verification and Resend Flow

- Generation:
  - 6-digit numeric OTP generated and stored in cache keyed by email+action.
- Sending:
  - OTP emailed asynchronously; email delivery delegated to EmailUtil.
- Verification:
  - OTP retrieved from cache and compared; on success, cache entry deleted.
- Resend:
  - Rate-limited per user per minute; supports per-action resend.

```mermaid
flowchart TD
Start(["Request Received"]) --> Gen["Generate 6-digit OTP"]
Gen --> Store["Store OTP in cache (email+action)"]
Store --> Send["Send OTP email (async)"]
Send --> Wait["Client submits OTP"]
Wait --> Verify["Retrieve OTP from cache"]
Verify --> Exists{"OTP exists?"}
Exists --> |No| ErrExpired["Throw expired/invalid OTP"]
Exists --> |Yes| Match{"Matches submitted OTP?"}
Match --> |No| ErrInvalid["Throw invalid OTP"]
Match --> |Yes| Delete["Delete OTP from cache"]
Delete --> Done(["Success"])
ErrExpired --> Done
ErrInvalid --> Done
```

**Diagram sources**

- [otp.util.ts:23-32](../../../src/utils/otp.util.ts#L23-L32)
- [otp.util.ts:34-60](../../../src/utils/otp.util.ts#L34-L60)
- [route.ts:8-18](../../../src/modules/otp/route.ts#L8-L18)

**Section sources**

- [otp.util.ts:22-87](../../../src/utils/otp.util.ts#L22-L87)
- [route.ts:8-18](../../../src/modules/otp/route.ts#L8-L18)

### Authentication Flow: From Signup to Verified Account

- Step 1: POST /auth/signup → OTP sent to email.
- Step 2: POST /auth/complete-signup → OTP verified, user created, JWT issued.
- Step 3: Subsequent requests include Authorization: Bearer <token>.
- Step 4: Optional: POST /otp/verify to validate OTP for other actions; POST /otp/resend to request a new OTP (rate-limited).

```mermaid
sequenceDiagram
participant C as "Client"
participant A as "Auth Routes"
participant O as "OTP Routes"
C->>A : "POST /auth/signup"
A-->>C : "200 OK { email }"
C->>A : "POST /auth/complete-signup"
A-->>C : "201 Created { user, token }"
C->>A : "Protected request with Authorization : Bearer <token>"
A-->>C : "200 OK"
C->>O : "POST /otp/verify"
O-->>C : "200 OK"
C->>O : "POST /otp/resend"
O-->>C : "200 OK"
```

**Diagram sources**

- [route.ts:16-17](../../../src/modules/auth/route.ts#L16-L17)
- [controller.ts:7-36](../../../src/modules/auth/controller.ts#L7-L36)
- [route.ts:22-23](../../../src/modules/otp/route.ts#L22-L23)
- [controller.ts:7-24](../../../src/modules/otp/controller.ts#L7-L24)
- [auth.middleware.ts:112-183](../../../src/middlewares/auth.middleware.ts#L112-L183)

**Section sources**

- [controller.ts:7-36](../../../src/modules/auth/controller.ts#L7-L36)
- [controller.ts:7-24](../../../src/modules/otp/controller.ts#L7-L24)
- [auth.middleware.ts:112-183](../../../src/middlewares/auth.middleware.ts#L112-L183)

## Dependency Analysis

- Route-layer dependencies:
  - Auth routes depend on DTO validators and AuthController.
  - OTP routes depend on DTO validators and OtpController.
- Controller-layer dependencies:
  - AuthController delegates to AuthService; OTPController delegates to OtpService.
- Service-layer dependencies:
  - AuthService composes SignupService, LoginService, PasswordResetService.
  - LoginService selects strategy based on provider (email, Google, Apple).
- Utility dependencies:
  - AuthHelper uses JwtUtil, PasswordUtil, OtpUtil, EmailUtil, and user services.
  - OAuth clients integrate with external providers.
- Middleware dependencies:
  - Auth middleware depends on JWT utility, user service, and subscription service stub.

```mermaid
graph LR
AR["Auth Routes"] --> AC["Auth Controller"]
OR["OTP Routes"] --> OC["OTP Controller"]
AC --> AS["AuthService"]
AS --> SS["SignupService"]
AS --> LSvc["LoginService"]
AS --> PRS["PasswordResetService"]
LSvc --> ELS["EmailLoginStrategy"]
LSvc --> GLS["GoogleLoginStrategy"]
LSvc --> ALS["AppleLoginStrategy"]
SS --> JU["JwtUtil"]
SS --> PU["PasswordUtil"]
SS --> OU["OtpUtil"]
GLS --> GA["GoogleAuthService"]
ALS --> AA["AppleAuthService"]
```

**Diagram sources**

- [route.ts:1-29](../../../src/modules/auth/route.ts#L1-L29)
- [controller.ts:1-107](../../../src/modules/auth/controller.ts#L1-L107)
- [service.ts:1-58](../../../src/modules/auth/service.ts#L1-L58)
- [helper.ts:39-501](../../../src/modules/auth/helper.ts#L39-L501)
- [jwt.util.ts:1-68](../../../src/utils/jwt.util.ts#L1-L68)
- [password.util.ts:1-13](../../../src/utils/password.util.ts#L1-L13)
- [otp.util.ts:1-88](../../../src/utils/otp.util.ts#L1-L88)
- [google.ts:1-22](../../../src/clients/google.ts#L1-L22)
- [apple.ts:1-96](../../../src/clients/apple.ts#L1-L96)

**Section sources**

- [service.ts:1-58](../../../src/modules/auth/service.ts#L1-L58)
- [helper.ts:351-411](../../../src/modules/auth/helper.ts#L351-L411)
- [auth.middleware.ts:1-226](../../../src/middlewares/auth.middleware.ts#L1-L226)

## Performance Considerations

- OTP resend rate limiting prevents abuse and reduces load on email delivery.
- Asynchronous email sending avoids blocking request completion.
- bcrypt hashing is CPU-intensive; consider monitoring hash rounds and server capacity.
- JWT signing/verification is lightweight but ensure secret rotation procedures are in place.
- Caching OTPs reduces database queries; ensure cache TTL aligns with OTP expiry.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Common Issues and Remedies:
  - Missing Authorization header or malformed Bearer token: Ensure Authorization header is present and starts with "Bearer ".
  - Invalid or expired JWT: Regenerate token after successful login/signup.
  - Account suspended: Contact support; avoid repeated login attempts.
  - OTP expired or invalid: Request a new OTP via /otp/resend; confirm email delivery.
  - Password reset same as old: Choose a new password differing from the current one.
  - OAuth verification failures: Confirm provider token validity and backend configuration (client IDs, secrets, redirect URIs).
- Error Codes:
  - 400 Bad Request: Validation errors, invalid OTP, invalid credentials.
  - 401 Unauthorized: Missing/invalid/expired token.
  - 403 Forbidden: Insufficient privileges or suspended account.
  - 404 Not Found: User not found for certain operations.
  - 429 Too Many Requests: OTP resend rate limit exceeded.
  - 500 Internal Server Error: Server misconfiguration (e.g., missing JWT_SECRET).

**Section sources**

- [auth.middleware.ts:120-182](../../../src/middlewares/auth.middleware.ts#L120-L182)
- [otp.util.ts:44-60](../../../src/utils/otp.util.ts#L44-L60)
- [helper.ts:177-194](../../../src/modules/auth/helper.ts#L177-L194)
- [helper.ts:468-491](../../../src/modules/auth/helper.ts#L468-L491)
- [route.ts:8-18](../../../src/modules/otp/route.ts#L8-L18)

## Conclusion

The Authentication module provides a robust, secure, and extensible set of endpoints for user registration, login, password management, and OTP handling. It integrates seamlessly with JWT-based session management and OAuth providers, ensuring strong security and a smooth user experience. Adhering to the documented schemas, validations, and flows will enable reliable integration across mobile and web clients.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Endpoint Reference Summary

- POST /auth/signup: { email } → 200
- POST /auth/complete-signup: { fullName, email, password, fcmToken?, otp } → 201
- POST /auth/login: { email?, password?, role?, provider?, socialToken?, fcmToken? } → 200
- POST /auth/logout: { fcmToken? } → 200
- POST /auth/forgot-password: { email } → 200
- POST /auth/reset-password: { email, newPassword, otp } → 200
- POST /otp/verify: { email, action, otp } → 200
- POST /otp/resend: { email, action } → 200 (rate-limited)

**Section sources**

- [route.ts:16-27](../../../src/modules/auth/route.ts#L16-L27)
- [route.ts:22-23](../../../src/modules/otp/route.ts#L22-L23)
