# OAuth Integration

<cite>
**Referenced Files in This Document**
- [google.ts](../../../../src/clients/google.ts)
- [apple.ts](../../../../src/clients/apple.ts)
- [env.config.ts](../../../../src/config/env.config.ts)
- [enums.ts](../../../../src/modules/auth/enums.ts)
- [dto.ts](../../../../src/modules/auth/dto.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)
- [route.ts](../../../../src/modules/auth/route.ts)
- [service.ts](../../../../src/modules/auth/service.ts)
- [controller.ts](../../../../src/modules/auth/controller.ts)
- [service.ts](../../../../src/modules/user/service.ts)
- [repo.ts](../../../../src/modules/user/repo.ts)
- [constants.ts](../../../../src/constants.ts)
- [index.ts](../../../../src/utils/index.ts)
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

This document explains the OAuth integration for Google and Apple providers in the backend. It covers client configuration, token verification, user profile retrieval, account linking, and social login workflows. It also documents the current implementation’s capabilities and highlights areas where additional security controls (such as state parameter validation and PKCE) are not yet implemented.

## Project Structure

The OAuth-related logic is organized under the authentication module and dedicated client utilities:

- Authentication module: DTOs, strategies, routes, controller, and service orchestration
- Provider clients: Google and Apple token verification/exchange
- Environment configuration: OAuth provider credentials and endpoints
- User module: persistence and retrieval of social login identifiers

```mermaid
graph TB
subgraph "Auth Module"
DTO["DTOs<br/>login, signup, etc."]
Enums["Enums<br/>SocialProvider, AuthType"]
Helper["Strategies & Service<br/>LoginService, GoogleLoginStrategy, AppleLoginStrategy"]
Routes["Routes<br/>POST /auth/login"]
Ctrl["Controller"]
Svc["AuthService"]
end
subgraph "Clients"
GClient["GoogleAuthService"]
AClient["AppleAuthService"]
end
subgraph "User Module"
URepo["User Repo<br/>findByAppleSub, findActiveUserByEmailAndRole"]
USvc["User Service"]
end
Env["Environment Config<br/>OAUTH.GOOGLE, OAUTH.APPLE"]
DTO --> Helper
Enums --> Helper
Routes --> Ctrl
Ctrl --> Svc
Svc --> Helper
Helper --> GClient
Helper --> AClient
Helper --> USvc
USvc --> URepo
Env --> GClient
Env --> AClient
```

**Diagram sources**

- [dto.ts](../../../../src/modules/auth/dto.ts)
- [enums.ts](../../../../src/modules/auth/enums.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)
- [route.ts](../../../../src/modules/auth/route.ts)
- [controller.ts](../../../../src/modules/auth/controller.ts)
- [service.ts](../../../../src/modules/auth/service.ts)
- [google.ts](../../../../src/clients/google.ts)
- [apple.ts](../../../../src/clients/apple.ts)
- [service.ts](../../../../src/modules/user/service.ts)
- [repo.ts](../../../../src/modules/user/repo.ts)
- [env.config.ts](../../../../src/config/env.config.ts)

**Section sources**

- [dto.ts](../../../../src/modules/auth/dto.ts)
- [enums.ts](../../../../src/modules/auth/enums.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)
- [route.ts](../../../../src/modules/auth/route.ts)
- [controller.ts](../../../../src/modules/auth/controller.ts)
- [service.ts](../../../../src/modules/auth/service.ts)
- [google.ts](../../../../src/clients/google.ts)
- [apple.ts](../../../../src/clients/apple.ts)
- [service.ts](../../../../src/modules/user/service.ts)
- [repo.ts](../../../../src/modules/user/repo.ts)
- [env.config.ts](../../../../src/config/env.config.ts)

## Core Components

- GoogleAuthService: Verifies Google ID tokens via the Google API endpoint.
- AppleAuthService: Generates Apple client_secret JWT, exchanges authorization code for tokens, and decodes id_token payload.
- LoginService: Orchestrates login strategies, including email, Google, and Apple.
- GoogleLoginStrategy and AppleLoginStrategy: Validate provider tokens, link or create users, and issue JWT.
- Environment configuration: Provides OAuth endpoints and credentials for Google and Apple.
- User module: Retrieves users by email or Apple subject identifier and persists social login metadata.

**Section sources**

- [google.ts](../../../../src/clients/google.ts)
- [apple.ts](../../../../src/clients/apple.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)
- [env.config.ts](../../../../src/config/env.config.ts)
- [service.ts](../../../../src/modules/user/service.ts)
- [repo.ts](../../../../src/modules/user/repo.ts)

## Architecture Overview

The social login flow leverages provider-specific token verification and user mapping. The system supports:

- Google ID token verification
- Apple authorization code exchange and id_token decoding
- Account linking by email (Google) or Apple subject (Apple)
- JWT issuance upon successful login

```mermaid
sequenceDiagram
participant Client as "Client App"
participant Routes as "Auth Routes"
participant Ctrl as "Auth Controller"
participant Svc as "AuthService"
participant LSvc as "LoginService"
participant Strat as "Login Strategy"
participant GCli as "GoogleAuthService"
participant ACli as "AppleAuthService"
participant USvc as "UserService"
Client->>Routes : POST /auth/login {provider, socialToken, fcmToken}
Routes->>Ctrl : delegate
Ctrl->>Svc : login(LoginDto)
Svc->>LSvc : login(LoginDto)
alt provider == google
LSvc->>Strat : GoogleLoginStrategy.login
Strat->>GCli : verifyToken(idToken)
GCli-->>Strat : {email, name, ...}
else provider == apple
LSvc->>Strat : AppleLoginStrategy.login
Strat->>ACli : verifyToken(code)
ACli-->>Strat : {sub, email?, email_verified?}
else email
LSvc->>Strat : EmailLoginStrategy.login
Strat-->>LSvc : validated credentials
end
Strat->>USvc : getOrCreateUser(...)
USvc-->>Strat : persisted user
Strat-->>LSvc : AuthResponse {user, token}
LSvc-->>Svc : AuthResponse
Svc-->>Ctrl : AuthResponse
Ctrl-->>Client : AuthResponse
```

**Diagram sources**

- [route.ts](../../../../src/modules/auth/route.ts)
- [controller.ts](../../../../src/modules/auth/controller.ts)
- [service.ts](../../../../src/modules/auth/service.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)
- [google.ts](../../../../src/clients/google.ts)
- [apple.ts](../../../../src/clients/apple.ts)
- [service.ts](../../../../src/modules/user/service.ts)

## Detailed Component Analysis

### Google OAuth Integration

- Token verification: The Google client posts the ID token to the configured Google API URL and expects a successful response payload.
- Login strategy: The Google login strategy validates the returned payload, finds or creates a user by email, and issues a JWT.

```mermaid
flowchart TD
Start(["Google ID Token Received"]) --> Verify["Call GoogleAuthService.verifyToken(idToken)"]
Verify --> RespOK{"Response OK?"}
RespOK --> |No| Err["Throw invalid credentials"]
RespOK --> |Yes| Extract["Extract email, name from payload"]
Extract --> FindUser["Find user by email"]
FindUser --> Exists{"Existing user?"}
Exists --> |Yes| Validate["Validate account status"]
Exists --> |No| CreateUser["Create user with email and name"]
Validate --> IssueJWT["Issue JWT"]
CreateUser --> IssueJWT
IssueJWT --> Done(["Return AuthResponse"])
```

**Diagram sources**

- [google.ts](../../../../src/clients/google.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)
- [service.ts](../../../../src/modules/user/service.ts)

**Section sources**

- [google.ts](../../../../src/clients/google.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)
- [service.ts](../../../../src/modules/user/service.ts)

### Apple OAuth Integration

- Client secret generation: Apple requires a signed client_secret JWT using ES256 with team, key, and client identifiers.
- Authorization code exchange: The Apple client exchanges the authorization code for tokens using the Apple token endpoint.
- Token verification: The Apple strategy decodes the id_token to obtain sub (Apple subject), email, and related claims.
- Account linking: The strategy prioritizes linking by Apple subject; if absent, it falls back to email and name provided during first-party authorization.

```mermaid
flowchart TD
Start(["Authorization Code Received"]) --> GenSecret["Generate client_secret JWT (ES256)"]
GenSecret --> Exchange["POST https://appleid.apple.com/auth/token with code, redirect_uri, client_id, client_secret"]
Exchange --> Tokens{"Tokens received?"}
Tokens --> |No| Err["Throw unable to exchange code"]
Tokens --> |Yes| Decode["Decode id_token to extract sub, email, email_verified"]
Decode --> FindUser["Find user by appleSub=sub"]
FindUser --> Exists{"Existing user?"}
Exists --> |Yes| Validate["Validate account status"]
Exists --> |No| CreateUser["Create user with email, fullName, appleSub=sub"]
Validate --> IssueJWT["Issue JWT"]
CreateUser --> IssueJWT
IssueJWT --> Done(["Return AuthResponse"])
```

**Diagram sources**

- [apple.ts](../../../../src/clients/apple.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)
- [service.ts](../../../../src/modules/user/service.ts)
- [repo.ts](../../../../src/modules/user/repo.ts)

**Section sources**

- [apple.ts](../../../../src/clients/apple.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)
- [service.ts](../../../../src/modules/user/service.ts)
- [repo.ts](../../../../src/modules/user/repo.ts)

### Authentication Orchestration

- Routes define the login endpoint and DTO validation.
- Controller delegates to AuthService, which orchestrates LoginService.
- LoginService selects the appropriate strategy based on provider or email.

```mermaid
classDiagram
class LoginService {
+login(data, languageCode) AuthResponse
-loginWithEmail(...)
-loginWithSocial(...)
}
class GoogleLoginStrategy {
+login(data, languageCode) AuthResponse
-verifyGoogleToken(...)
-getOrCreateUser(...)
}
class AppleLoginStrategy {
+login(data, languageCode) AuthResponse
-verifyAppleToken(...)
-getOrCreateUser(...)
}
class AuthService {
+login(data, languageCode) AuthResponse
}
class AuthController {
+login(req, res) void
}
AuthController --> AuthService : "calls"
AuthService --> LoginService : "delegates"
LoginService --> GoogleLoginStrategy : "strategy"
LoginService --> AppleLoginStrategy : "strategy"
```

**Diagram sources**

- [route.ts](../../../../src/modules/auth/route.ts)
- [controller.ts](../../../../src/modules/auth/controller.ts)
- [service.ts](../../../../src/modules/auth/service.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)

**Section sources**

- [route.ts](../../../../src/modules/auth/route.ts)
- [controller.ts](../../../../src/modules/auth/controller.ts)
- [service.ts](../../../../src/modules/auth/service.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)

### Environment Configuration and Provider Setup

- Google: Requires GOOGLE_OAUTH_API_URL to verify ID tokens.
- Apple: Requires APPLE_PRIVATE_KEY, APPLE_TEAM_ID, APPLE_CLIENT_ID, APPLE_KEY_ID, APPLE_REDIRECT_URI for client_secret signing and token exchange.

```mermaid
flowchart TD
EnvLoad["Load ENV from env.config.ts"] --> CheckG["Check GOOGLE_OAUTH_API_URL"]
EnvLoad --> CheckA["Check APPLE_* keys and redirect URI"]
CheckG --> Ready["Ready for Google OAuth"]
CheckA --> Ready
```

**Diagram sources**

- [env.config.ts](../../../../src/config/env.config.ts)

**Section sources**

- [env.config.ts](../../../../src/config/env.config.ts)

### User Profile Retrieval and Account Linking

- Google: Links by email; if not found, creates a new user with email and derived name.
- Apple: Links by appleSub (primary); if not found, creates a new user with optional email and name.

```mermaid
flowchart TD
Start(["User Payload from Provider"]) --> Provider{"Provider"}
Provider --> |Google| ByEmail["Lookup by email"]
Provider --> |Apple| BySub["Lookup by appleSub=sub"]
ByEmail --> Found{"Found?"}
Found --> |Yes| Validate["Validate account status"]
Found --> |No| CreateG["Create user with email, name"]
BySub --> Found2{"Found?"}
Found2 --> |Yes| Validate
Found2 --> |No| CreateA["Create user with email, name, appleSub=sub"]
Validate --> Done(["Persisted user"])
CreateG --> Done
CreateA --> Done
```

**Diagram sources**

- [helper.ts](../../../../src/modules/auth/helper.ts)
- [service.ts](../../../../src/modules/user/service.ts)
- [repo.ts](../../../../src/modules/user/repo.ts)

**Section sources**

- [helper.ts](../../../../src/modules/auth/helper.ts)
- [service.ts](../../../../src/modules/user/service.ts)
- [repo.ts](../../../../src/modules/user/repo.ts)

## Dependency Analysis

- LoginService depends on strategies for email, Google, and Apple.
- Strategies depend on provider clients and the user service.
- Provider clients depend on environment configuration for endpoints and credentials.
- The controller and routes depend on DTO validation and the service layer.

```mermaid
graph LR
Routes["Auth Routes"] --> Ctrl["Auth Controller"]
Ctrl --> Svc["AuthService"]
Svc --> LSvc["LoginService"]
LSvc --> StratG["GoogleLoginStrategy"]
LSvc --> StratA["AppleLoginStrategy"]
StratG --> GClient["GoogleAuthService"]
StratA --> AClient["AppleAuthService"]
GClient --> Env["ENV.OAUTH.GOOGLE"]
AClient --> EnvA["ENV.OAUTH.APPLE"]
StratG --> USvc["UserService"]
StratA --> USvc
USvc --> URepo["User Repo"]
```

**Diagram sources**

- [route.ts](../../../../src/modules/auth/route.ts)
- [controller.ts](../../../../src/modules/auth/controller.ts)
- [service.ts](../../../../src/modules/auth/service.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)
- [google.ts](../../../../src/clients/google.ts)
- [apple.ts](../../../../src/clients/apple.ts)
- [service.ts](../../../../src/modules/user/service.ts)
- [repo.ts](../../../../src/modules/user/repo.ts)
- [env.config.ts](../../../../src/config/env.config.ts)

**Section sources**

- [route.ts](../../../../src/modules/auth/route.ts)
- [controller.ts](../../../../src/modules/auth/controller.ts)
- [service.ts](../../../../src/modules/auth/service.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)
- [google.ts](../../../../src/clients/google.ts)
- [apple.ts](../../../../src/clients/apple.ts)
- [service.ts](../../../../src/modules/user/service.ts)
- [repo.ts](../../../../src/modules/user/repo.ts)
- [env.config.ts](../../../../src/config/env.config.ts)

## Performance Considerations

- Token verification calls external providers; consider caching verified payloads or short-lived token caches where safe.
- Minimize database roundtrips by batching lookups and using primary-key queries (e.g., findByAppleSub).
- Avoid unnecessary user updates; only persist fields when required.

## Troubleshooting Guide

Common issues and resolutions:

- Invalid provider credentials or missing environment variables:
  - Ensure GOOGLE*OAUTH_API_URL and APPLE*\* variables are set.
- Google ID token verification failure:
  - Confirm the ID token was issued by Google and not expired.
- Apple authorization code exchange failure:
  - Verify redirect_uri matches the registered value and client_secret signature is valid.
- User not found or suspended:
  - Check account status and ensure the user exists for the given provider identifier.

Operational checks:

- Validate environment variables at startup.
- Log provider responses and errors for diagnostics.
- Sanitize user data before returning to clients.

**Section sources**

- [env.config.ts](../../../../src/config/env.config.ts)
- [google.ts](../../../../src/clients/google.ts)
- [apple.ts](../../../../src/clients/apple.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)
- [constants.ts](../../../../src/constants.ts)

## Conclusion

The backend implements robust social login for Google and Apple, including token verification, user creation/linking, and JWT issuance. While the current implementation focuses on token validation and user mapping, additional security measures such as state parameter validation and PKCE are recommended for production hardening.

## Appendices

### Practical Examples

- OAuth client initialization
  - Google: Initialize GoogleAuthService with ENV.GOOGLE_OAUTH_API_URL.
  - Apple: Initialize AppleAuthService with ENV.APPLE\_\* keys and redirect URI.

- Callback handling
  - On receiving provider tokens, call the respective strategy’s login method with the token and optional device token.
  - The strategy verifies the token, links or creates a user, and returns an AuthResponse containing user and token.

- Error scenarios
  - Invalid credentials: thrown when token verification fails or user is suspended.
  - Unsupported provider: thrown when provider is not recognized.

**Section sources**

- [google.ts](../../../../src/clients/google.ts)
- [apple.ts](../../../../src/clients/apple.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)
- [dto.ts](../../../../src/modules/auth/dto.ts)
- [route.ts](../../../../src/modules/auth/route.ts)
- [controller.ts](../../../../src/modules/auth/controller.ts)
- [service.ts](../../../../src/modules/auth/service.ts)

### Security Considerations

- State parameter validation: Implement state checks in the frontend OAuth flow and validate on the backend to prevent CSRF.
- PKCE support: Add PKCE code challenge and verifier handling for enhanced security.
- Token storage: Store tokens securely and avoid logging sensitive values.
- Rate limiting: Apply rate limits on token exchange and login endpoints.
- JWKS verification: For Apple, consider verifying id_token signatures against Apple’s public keys in production.

[No sources needed since this section provides general guidance]
