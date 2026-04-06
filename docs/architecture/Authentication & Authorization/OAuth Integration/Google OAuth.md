# Google OAuth

<cite>
**Referenced Files in This Document**
- [google.ts](../../../../src/clients/google.ts)
- [env.config.ts](../../../../src/config/env.config.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)
- [dto.ts](../../../../src/modules/auth/dto.ts)
- [enums.ts](../../../../src/modules/auth/enums.ts)
- [route.ts](../../../../src/modules/auth/route.ts)
- [controller.ts](../../../../src/modules/auth/controller.ts)
- [service.ts](../../../../src/modules/auth/service.ts)
- [Authentication & Authorization.md](../../../../docs/architecture/Authentication & Authorization/Authentication & Authorization.md)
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

This document explains how Google OAuth is integrated into the backend. It covers the client configuration, token verification flow, user profile handling, and the end-to-end login experience. It also highlights environment setup, error handling, and operational considerations such as API quotas and privacy compliance.

## Project Structure

Google OAuth support is implemented across a small set of focused modules:

- Client wrapper for Google token verification
- Environment configuration for Google OAuth base URL
- Authentication service layer that selects the Google login strategy
- DTOs and enums that enable provider-based login
- Route/controller/service wiring for the login endpoint

```mermaid
graph TB
subgraph "Auth Module"
R["route.ts"]
C["controller.ts"]
S["service.ts"]
H["helper.ts"]
D["dto.ts"]
E["enums.ts"]
end
subgraph "Clients"
G["google.ts"]
end
subgraph "Config"
ENV["env.config.ts"]
end
R --> C --> S --> H
H --> G
H --> D
H --> E
G --> ENV
```

**Diagram sources**

- [route.ts:1-21](../../../../src/modules/auth/route.ts#L1-L21)
- [controller.ts:1-70](../../../../src/modules/auth/controller.ts#L1-L70)
- [service.ts:1-46](../../../../src/modules/auth/service.ts#L1-L46)
- [helper.ts:1-416](../../../../src/modules/auth/helper.ts#L1-L416)
- [dto.ts:1-141](../../../../src/modules/auth/dto.ts#L1-L141)
- [enums.ts:1-15](../../../../src/modules/auth/enums.ts#L1-L15)
- [google.ts:1-21](../../../../src/clients/google.ts#L1-L21)
- [env.config.ts:153-166](../../../../src/config/env.config.ts#L153-L166)

**Section sources**

- [route.ts:1-21](../../../../src/modules/auth/route.ts#L1-L21)
- [controller.ts:1-70](../../../../src/modules/auth/controller.ts#L1-L70)
- [service.ts:1-46](../../../../src/modules/auth/service.ts#L1-L46)
- [helper.ts:1-416](../../../../src/modules/auth/helper.ts#L1-L416)
- [dto.ts:1-141](../../../../src/modules/auth/dto.ts#L1-L141)
- [enums.ts:1-15](../../../../src/modules/auth/enums.ts#L1-L15)
- [google.ts:1-21](../../../../src/clients/google.ts#L1-L21)
- [env.config.ts:153-166](../../../../src/config/env.config.ts#L153-L166)

## Core Components

- GoogleAuthService: wraps Google’s token verification endpoint and returns normalized data
- ENV.OAUTH.GOOGLE.API_URL: base URL used for token verification
- GoogleLoginStrategy: validates the Google ID token, resolves or creates a local user, and issues a JWT
- LoginService: dispatches to GoogleLoginStrategy when provider=google
- LoginDto: supports provider and socialToken fields for social login
- SocialProvider enum: includes Google

Key responsibilities:

- Token verification: exchanges the client-provided Google ID token for verified user data
- User resolution: finds an existing user by email or creates a new social user
- JWT issuance: generates a platform JWT for subsequent authenticated requests

**Section sources**

- [google.ts:1-21](../../../../src/clients/google.ts#L1-L21)
- [env.config.ts:153-166](../../../../src/config/env.config.ts#L153-L166)
- [helper.ts:197-267](../../../../src/modules/auth/helper.ts#L197-L267)
- [helper.ts:351-411](../../../../src/modules/auth/helper.ts#L351-L411)
- [dto.ts:59-112](../../../../src/modules/auth/dto.ts#L59-L112)
- [enums.ts:1-4](../../../../src/modules/auth/enums.ts#L1-L4)

## Architecture Overview

The Google OAuth login flow is provider-aware and leverages a strategy pattern to handle external token verification and local user mapping.

```mermaid
sequenceDiagram
participant Client as "Client App"
participant Router as "Auth Routes"
participant Controller as "Auth Controller"
participant Service as "AuthService"
participant LoginSvc as "LoginService"
participant Strategy as "GoogleLoginStrategy"
participant GoogleAuth as "GoogleAuthService"
participant UserSvc as "UserService"
participant JWT as "JwtUtil"
Client->>Router : POST /auth/login {provider : "google", socialToken}
Router->>Controller : validateDTO(LoginDto)
Controller->>Service : login(payload)
Service->>LoginSvc : login(payload)
LoginSvc->>Strategy : GoogleLoginStrategy.login({idToken, fcmToken})
Strategy->>GoogleAuth : verifyToken(idToken)
GoogleAuth-->>Strategy : {verified user data}
Strategy->>UserSvc : getOrCreateUser(email, name)
UserSvc-->>Strategy : {local user}
Strategy->>JWT : generateToken(user, role)
JWT-->>Strategy : {token}
Strategy-->>LoginSvc : {user, token}
LoginSvc-->>Service : {user, token}
Service-->>Controller : {user, token}
Controller-->>Client : 200 {user, token}
```

**Diagram sources**

- [route.ts:16-18](../../../../src/modules/auth/route.ts#L16-L18)
- [controller.ts:38-53](../../../../src/modules/auth/controller.ts#L38-L53)
- [service.ts:37-40](../../../../src/modules/auth/service.ts#L37-L40)
- [helper.ts:351-411](../../../../src/modules/auth/helper.ts#L351-L411)
- [helper.ts:197-267](../../../../src/modules/auth/helper.ts#L197-L267)
- [google.ts:5-21](../../../../src/clients/google.ts#L5-L21)

**Section sources**

- [route.ts:16-18](../../../../src/modules/auth/route.ts#L16-L18)
- [controller.ts:38-53](../../../../src/modules/auth/controller.ts#L38-L53)
- [service.ts:37-40](../../../../src/modules/auth/service.ts#L37-L40)
- [helper.ts:351-411](../../../../src/modules/auth/helper.ts#L351-L411)
- [helper.ts:197-267](../../../../src/modules/auth/helper.ts#L197-L267)
- [google.ts:5-21](../../../../src/clients/google.ts#L5-L21)

## Detailed Component Analysis

### GoogleAuthService

- Purpose: Calls Google’s token verification endpoint with the provided ID token and returns the parsed response
- Behavior: Wraps HTTP calls and normalizes exceptions into application-level errors
- Integration: Used by GoogleLoginStrategy to verify tokens

```mermaid
flowchart TD
Start(["verifyToken(idToken)"]) --> CallGoogle["HTTP POST to ENV.OAUTH.GOOGLE.API_URL<br/>with id_token param"]
CallGoogle --> Ok{"HTTP OK?"}
Ok --> |Yes| ReturnData["Return response data"]
Ok --> |No| ThrowErr["Throw BadRequestException"]
ReturnData --> End(["Done"])
ThrowErr --> End
```

**Diagram sources**

- [google.ts:5-21](../../../../src/clients/google.ts#L5-L21)

**Section sources**

- [google.ts:5-21](../../../../src/clients/google.ts#L5-L21)

### GoogleLoginStrategy

- Purpose: Implements the Google login strategy within the LoginService
- Steps:
  - Verify Google ID token via GoogleAuthService
  - Resolve or create a local user using verified email and name
  - Optionally update FCM token
  - Issue a JWT for the authenticated session

```mermaid
flowchart TD
GSStart(["login({idToken, fcmToken})"]) --> Verify["verifyGoogleToken(idToken)"]
Verify --> Verified{"Valid?"}
Verified --> |No| Err["BadRequestException"]
Verified --> |Yes| Resolve["getOrCreateUser(email, given_name, family_name)"]
Resolve --> SaveToken["updateToken(userId, fcmToken)"]
SaveToken --> GenJWT["generateToken(user, Role.User)"]
GenJWT --> Done(["return {user, token}"])
Err --> Done
```

**Diagram sources**

- [helper.ts:197-267](../../../../src/modules/auth/helper.ts#L197-L267)

**Section sources**

- [helper.ts:197-267](../../../../src/modules/auth/helper.ts#L197-L267)

### LoginService and Provider Dispatch

- Purpose: Selects the appropriate login strategy based on provider
- Behavior: When provider=google, delegates to GoogleLoginStrategy; otherwise falls back to email strategy

```mermaid
classDiagram
class LoginService {
+login(data, languageCode) AuthResponse
-loginWithEmail(...)
-loginWithSocial(...)
}
class GoogleLoginStrategy {
+login(data, languageCode) AuthResponse
}
LoginService --> GoogleLoginStrategy : "dispatch when provider=google"
```

**Diagram sources**

- [helper.ts:351-411](../../../../src/modules/auth/helper.ts#L351-L411)

**Section sources**

- [helper.ts:351-411](../../../../src/modules/auth/helper.ts#L351-L411)

### Environment Configuration

- Purpose: Supplies the Google OAuth verification endpoint URL
- Key setting: GOOGLE_OAUTH_API_URL
- Validation: Required environment variable checked at startup

```mermaid
flowchart TD
EnvStart["Load ENV"] --> Check["Check GOOGLE_OAUTH_API_URL present"]
Check --> Present{"Present?"}
Present --> |Yes| Ready["Proceed"]
Present --> |No| Fatal["Exit process with error"]
```

**Diagram sources**

- [env.config.ts:36-46](../../../../src/config/env.config.ts#L36-L46)
- [env.config.ts:153-166](../../../../src/config/env.config.ts#L153-L166)

**Section sources**

- [env.config.ts:36-46](../../../../src/config/env.config.ts#L36-L46)
- [env.config.ts:153-166](../../../../src/config/env.config.ts#L153-L166)

### DTO and Provider Support

- Purpose: Enables provider-based login via LoginDto
- Fields:
  - provider: enum including Google
  - socialToken: required when provider is set

```mermaid
classDiagram
class LoginDto {
+email?
+password?
+fcmToken?
+role?
+provider? : SocialProvider
+socialToken? : string
}
class SocialProvider {
+Google
+Apple
}
LoginDto --> SocialProvider : "uses"
```

**Diagram sources**

- [dto.ts:59-112](../../../../src/modules/auth/dto.ts#L59-L112)
- [enums.ts:1-4](../../../../src/modules/auth/enums.ts#L1-L4)

**Section sources**

- [dto.ts:59-112](../../../../src/modules/auth/dto.ts#L59-L112)
- [enums.ts:1-4](../../../../src/modules/auth/enums.ts#L1-L4)

### Route, Controller, and Service Wiring

- Route: Exposes POST /auth/login with DTO validation
- Controller: Delegates to AuthService and returns localized messages
- Service: Orchestrates helper services and strategies

```mermaid
sequenceDiagram
participant Client as "Client"
participant Router as "Auth Routes"
participant Controller as "Auth Controller"
participant Service as "AuthService"
Client->>Router : POST /auth/login
Router->>Controller : validateDTO(LoginDto)
Controller->>Service : login(payload)
Service-->>Controller : {user, token}
Controller-->>Client : 200 JSON {message, user, token}
```

**Diagram sources**

- [route.ts:16-18](../../../../src/modules/auth/route.ts#L16-L18)
- [controller.ts:38-53](../../../../src/modules/auth/controller.ts#L38-L53)
- [service.ts:37-40](../../../../src/modules/auth/service.ts#L37-L40)

**Section sources**

- [route.ts:16-18](../../../../src/modules/auth/route.ts#L16-L18)
- [controller.ts:38-53](../../../../src/modules/auth/controller.ts#L38-L53)
- [service.ts:37-40](../../../../src/modules/auth/service.ts#L37-L40)

## Dependency Analysis

- GoogleAuthService depends on ENV.OAUTH.GOOGLE.API_URL
- GoogleLoginStrategy depends on GoogleAuthService and UserService
- LoginService depends on GoogleLoginStrategy and other strategies
- Route/controller/service depend on DTOs and enums

```mermaid
graph LR
G["GoogleAuthService"] --> ENV["ENV.OAUTH.GOOGLE.API_URL"]
Strat["GoogleLoginStrategy"] --> G
Strat --> US["UserService"]
LSvc["LoginService"] --> Strat
Ctrl["Auth Controller"] --> Svc["AuthService"]
Svc --> LSvc
Router["Auth Routes"] --> Ctrl
Router --> DTO["LoginDto"]
Strat --> Enum["SocialProvider"]
```

**Diagram sources**

- [google.ts:5-21](../../../../src/clients/google.ts#L5-L21)
- [helper.ts:197-267](../../../../src/modules/auth/helper.ts#L197-L267)
- [helper.ts:351-411](../../../../src/modules/auth/helper.ts#L351-L411)
- [route.ts:16-18](../../../../src/modules/auth/route.ts#L16-L18)
- [dto.ts:59-112](../../../../src/modules/auth/dto.ts#L59-L112)
- [enums.ts:1-4](../../../../src/modules/auth/enums.ts#L1-L4)

**Section sources**

- [google.ts:5-21](../../../../src/clients/google.ts#L5-L21)
- [helper.ts:197-267](../../../../src/modules/auth/helper.ts#L197-L267)
- [helper.ts:351-411](../../../../src/modules/auth/helper.ts#L351-L411)
- [route.ts:16-18](../../../../src/modules/auth/route.ts#L16-L18)
- [dto.ts:59-112](../../../../src/modules/auth/dto.ts#L59-L112)
- [enums.ts:1-4](../../../../src/modules/auth/enums.ts#L1-L4)

## Performance Considerations

- Token verification adds outbound HTTP latency; consider connection pooling and retry policies at the HTTP client level
- Keep JWT expiry short to minimize long-lived token risks
- Avoid unnecessary user lookups by leveraging email uniqueness and indexing
- Monitor Google OAuth verification endpoint availability and latency in production

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Invalid credentials or token
  - Cause: Google rejected the ID token or returned an error status
  - Resolution: Ensure the client passes a fresh, valid Google ID token; check network connectivity to Google’s verification endpoint
- Unsupported provider
  - Cause: provider field not set to a supported value
  - Resolution: Set provider to "google" when using Google login
- Account suspended
  - Cause: Local user account is suspended
  - Resolution: Contact administrator or reactivate the account
- Environment configuration errors
  - Cause: GOOGLE_OAUTH_API_URL not set
  - Resolution: Set the required environment variable and restart the service

**Section sources**

- [helper.ts:230-240](../../../../src/modules/auth/helper.ts#L230-L240)
- [helper.ts:351-411](../../../../src/modules/auth/helper.ts#L351-L411)
- [env.config.ts:36-46](../../../../src/config/env.config.ts#L36-L46)

## Conclusion

The Google OAuth integration is minimal and robust: a single client wrapper handles token verification, a strategy encapsulates login logic, and the service layer wires everything together. The design cleanly separates concerns and leverages environment configuration for external service URLs.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Practical Setup and Usage

- Backend configuration
  - Set GOOGLE_OAUTH_API_URL to the Google token verification endpoint URL
  - Ensure the environment is validated at startup

- Client integration
  - Obtain a Google ID token from the client-side Google Sign-In SDK
  - Send a login request with provider set to "google" and socialToken set to the ID token
  - Store the returned JWT and include it in Authorization headers for protected routes

- Error handling
  - Expect 400 for invalid credentials or unsupported provider
  - Expect 401 for token-related issues if using JWT-protected routes
  - Expect 403 if accessing admin-only routes without proper role

**Section sources**

- [env.config.ts:36-46](../../../../src/config/env.config.ts#L36-L46)
- [dto.ts:59-112](../../../../src/modules/auth/dto.ts#L59-L112)
- [helper.ts:351-411](../../../../src/modules/auth/helper.ts#L351-L411)
- [Authentication & Authorization.md:569-583](../../../../docs/architecture/Authentication & Authorization/Authentication & Authorization.md#L569-L583)

### Google-Specific Considerations

- API quotas and limits
  - Monitor Google’s tokeninfo verification endpoint usage; implement retries and circuit breakers if needed
- User data permissions
  - Only requested scopes are returned; ensure your client requests only necessary scopes
- Privacy compliance
  - Comply with applicable privacy regulations when storing and processing user data; keep logs minimal and secure

[No sources needed since this section provides general guidance]
