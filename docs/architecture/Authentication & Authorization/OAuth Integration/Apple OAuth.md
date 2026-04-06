# Apple OAuth

<cite>
**Referenced Files in This Document**
- [apple.ts](../../../../src/clients/apple.ts)
- [env.config.ts](../../../../src/config/env.config.ts)
- [helper.ts](../../../../src/modules/auth/helper.ts)
- [dto.ts](../../../../src/modules/auth/dto.ts)
- [enums.ts](../../../../src/modules/auth/enums.ts)
- [service.ts](../../../../src/modules/user/service.ts)
- [repo.ts](../../../../src/modules/user/repo.ts)
- [model.ts](../../../../src/modules/user/model.ts)
- [apple-in-app-purchase.ts](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts)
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

This document explains Apple OAuth integration in the backend, focusing on configuration, authorization flow, token validation, and user credential handling. It also covers Apple’s privacy-first approach, including how the system respects private email and handles user identifiers, and outlines operational considerations such as token revocation and compliance.

## Project Structure

Apple OAuth is implemented across a small set of focused modules:

- Configuration: Apple OAuth credentials and endpoints are loaded from environment variables.
- Client: A dedicated Apple client exchanges authorization codes for tokens and decodes user payloads from the id_token.
- Authentication service: Orchestrates social login using Apple via a strategy pattern.
- User service/repository/model: Persists Apple user identifiers and manages user lifecycle.

```mermaid
graph TB
subgraph "Config"
ENV["ENV loader<br/>env.config.ts"]
end
subgraph "Client Layer"
AppleAuth["AppleAuthService<br/>apple.ts"]
end
subgraph "Auth Service"
LoginSvc["LoginService<br/>helper.ts"]
AppleStrat["AppleLoginStrategy<br/>helper.ts"]
end
subgraph "User Layer"
UserSvc["UserService<br/>service.ts"]
UserRepo["UserRepository<br/>repo.ts"]
UserModel["User Model<br/>model.ts"]
end
ENV --> AppleAuth
AppleAuth --> LoginSvc
LoginSvc --> AppleStrat
AppleStrat --> UserSvc
UserSvc --> UserRepo
UserRepo --> UserModel
```

**Diagram sources**

- [env.config.ts:108-166](../../../../src/config/env.config.ts#L108-L166)
- [apple.ts:21-95](../../../../src/clients/apple.ts#L21-L95)
- [helper.ts:269-343](../../../../src/modules/auth/helper.ts#L269-L343)
- [service.ts:122-128](../../../../src/modules/user/service.ts#L122-L128)
- [repo.ts:441-507](../../../../src/modules/user/repo.ts#L441-L507)
- [model.ts:18-36](../../../../src/modules/user/model.ts#L18-L36)

**Section sources**

- [env.config.ts:108-166](../../../../src/config/env.config.ts#L108-L166)
- [apple.ts:21-95](../../../../src/clients/apple.ts#L21-L95)
- [helper.ts:269-343](../../../../src/modules/auth/helper.ts#L269-L343)
- [service.ts:122-128](../../../../src/modules/user/service.ts#L122-L128)
- [repo.ts:441-507](../../../../src/modules/user/repo.ts#L441-L507)
- [model.ts:18-36](../../../../src/modules/user/model.ts#L18-L36)

## Core Components

- AppleAuthService: Builds Apple’s client_secret JWT, exchanges authorization codes for tokens, and decodes id_token payloads.
- LoginService and AppleLoginStrategy: Provide the Apple login strategy and orchestrate user creation or retrieval.
- UserService and UserRepository: Persist and retrieve users keyed by Apple’s sub (Apple ID).
- Environment configuration: Loads Apple OAuth credentials and endpoints.

Key responsibilities:

- Apple ID token decoding and validation.
- User identity mapping via apple_sub.
- Privacy-aware handling of optional email and private email indicators.

**Section sources**

- [apple.ts:21-95](../../../../src/clients/apple.ts#L21-L95)
- [helper.ts:269-343](../../../../src/modules/auth/helper.ts#L269-L343)
- [service.ts:122-128](../../../../src/modules/user/service.ts#L122-L128)
- [repo.ts:441-507](../../../../src/modules/user/repo.ts#L441-L507)
- [model.ts:18-36](../../../../src/modules/user/model.ts#L18-L36)
- [env.config.ts:108-166](../../../../src/config/env.config.ts#L108-L166)

## Architecture Overview

The Apple OAuth flow is a client-side initiated authorization followed by a backend exchange and verification.

```mermaid
sequenceDiagram
participant Client as "Client App"
participant Backend as "LoginService<br/>helper.ts"
participant AppleAuth as "AppleAuthService<br/>apple.ts"
participant AppleOAuth as "Apple OAuth Server"
participant UserSvc as "UserService<br/>service.ts"
Client->>Backend : "Login with provider=apple and idToken"
Backend->>AppleAuth : "verifyToken(idToken)"
AppleAuth->>AppleOAuth : "Exchange authorization code for tokens"
AppleOAuth-->>AppleAuth : "Tokens (id_token, etc.)"
AppleAuth-->>Backend : "Decoded id_token payload (sub, email?, private?)"
Backend->>UserSvc : "Get or create user by apple_sub"
UserSvc-->>Backend : "User record"
Backend-->>Client : "App JWT and user profile"
```

**Diagram sources**

- [helper.ts:398-410](../../../../src/modules/auth/helper.ts#L398-L410)
- [helper.ts:302-310](../../../../src/modules/auth/helper.ts#L302-L310)
- [apple.ts:46-71](../../../../src/clients/apple.ts#L46-L71)
- [apple.ts:78-94](../../../../src/clients/apple.ts#L78-L94)
- [service.ts:122-128](../../../../src/modules/user/service.ts#L122-L128)

## Detailed Component Analysis

### AppleAuthService

Responsibilities:

- Build a client_secret JWT using Apple’s ES256 with team, client, and key identifiers.
- Exchange an authorization code for tokens via Apple’s token endpoint.
- Decode id_token to extract user identifier and optional contact fields.

Security and validation:

- Validates presence of sub in id_token payload.
- Wraps errors into a standardized bad request exception.

Privacy-aware fields:

- Supports optional email and private email indicator from id_token.

Operational notes:

- Uses configured redirect URI and client credentials from environment.

**Section sources**

- [apple.ts:26-41](../../../../src/clients/apple.ts#L26-L41)
- [apple.ts:46-71](../../../../src/clients/apple.ts#L46-L71)
- [apple.ts:78-94](../../../../src/clients/apple.ts#L78-L94)
- [env.config.ts:158-165](../../../../src/config/env.config.ts#L158-L165)

### AppleLoginStrategy and LoginService

Responsibilities:

- Accept an idToken from the client.
- Delegate verification to AppleAuthService.
- Retrieve or create a local user using apple_sub.
- Generate the application’s JWT for session management.

Flow highlights:

- Strategy selection based on provider enum.
- Account status checks before issuing tokens.

**Section sources**

- [helper.ts:269-343](../../../../src/modules/auth/helper.ts#L269-L343)
- [helper.ts:351-410](../../../../src/modules/auth/helper.ts#L351-L410)
- [enums.ts:1-4](../../../../src/modules/auth/enums.ts#L1-L4)

### User Identity and Persistence

- Apple’s sub is the primary user identifier stored in apple_sub.
- First-party email and full name may be included on initial authorization; subsequent logins rely on sub.
- User lookup by apple_sub ensures continuity across reinstalls and app updates.

```mermaid
flowchart TD
Start(["Apple Login Request"]) --> Verify["Verify Apple id_token via AppleAuthService"]
Verify --> HasSub{"sub present?"}
HasSub --> |No| Error["Throw invalid credentials"]
HasSub --> |Yes| Lookup["Lookup user by apple_sub"]
Lookup --> Found{"Existing user?"}
Found --> |Yes| Status["Validate account status"]
Found --> |No| Create["Create user with apple_sub and optional email/fullName"]
Status --> Issue["Issue app JWT"]
Create --> Issue
Issue --> End(["Authenticated"])
```

**Diagram sources**

- [apple.ts:78-94](../../../../src/clients/apple.ts#L78-L94)
- [helper.ts:302-310](../../../../src/modules/auth/helper.ts#L302-L310)
- [helper.ts:312-334](../../../../src/modules/auth/helper.ts#L312-L334)
- [service.ts:122-128](../../../../src/modules/user/service.ts#L122-L128)
- [repo.ts:441-507](../../../../src/modules/user/repo.ts#L441-L507)
- [model.ts:35](../../../../src/modules/user/model.ts#L35)

**Section sources**

- [helper.ts:302-334](../../../../src/modules/auth/helper.ts#L302-L334)
- [service.ts:122-128](../../../../src/modules/user/service.ts#L122-L128)
- [repo.ts:441-507](../../../../src/modules/user/repo.ts#L441-L507)
- [model.ts:35](../../../../src/modules/user/model.ts#L35)

### Configuration and Environment

Required environment variables for Apple OAuth:

- APPLE_PRIVATE_KEY
- APPLE_TEAM_ID
- APPLE_CLIENT_ID
- APPLE_KEY_ID
- APPLE_REDIRECT_URI

These are validated during startup and exposed via the ENV object for use by AppleAuthService.

**Section sources**

- [env.config.ts:10-67](../../../../src/config/env.config.ts#L10-L67)
- [env.config.ts:158-165](../../../../src/config/env.config.ts#L158-L165)

### DTO and Provider Selection

- LoginDto supports provider and socialToken for social providers.
- SocialProvider enum includes Apple and Google.
- LoginService routes to the Apple strategy when provider=apple.

**Section sources**

- [dto.ts:59-112](../../../../src/modules/auth/dto.ts#L59-L112)
- [enums.ts:1-4](../../../../src/modules/auth/enums.ts#L1-L4)
- [helper.ts:351-410](../../../../src/modules/auth/helper.ts#L351-L410)

### Apple ID Token Validation and Privacy Considerations

- Validation: The id_token is decoded and checked for a non-empty sub. Additional verification against Apple’s public keys is noted as recommended for production.
- Privacy: Apple may return a private email and a flag indicating it. The implementation preserves optional email and private email fields for downstream use while relying on sub for identity.

**Section sources**

- [apple.ts:78-94](../../../../src/clients/apple.ts#L78-L94)
- [apple.ts:14-19](../../../../src/clients/apple.ts#L14-L19)

### Token Revocation and Compliance

- Apple subscription cancellation cannot be triggered programmatically; users must cancel via device settings.
- The system does not implement explicit token revocation checks for Apple ID tokens in the current code.

**Section sources**

- [apple-in-app-purchase.ts:41-45](../../../../src/modules/subscription/in-app-purchase/apple-in-app-purchase.ts#L41-L45)

## Dependency Analysis

```mermaid
classDiagram
class AppleAuthService {
+generateClientSecret() string
+exchangeCode(code) AppleTokenResponse
+verifyToken(code) AppleUserPayload
}
class LoginService {
+login(data, lang) AuthResponse
-loginWithSocial(data, lang) AuthResponse
}
class AppleLoginStrategy {
+login(data, lang) AuthResponse
-verifyAppleToken(code, lang) any
-getOrCreateUser(data, lang) any
}
class UserService {
+getUserByAppleSub(appleSub) any
+saveUser(userData) User
}
AppleAuthService <.. AppleLoginStrategy : "verifies id_token"
AppleLoginStrategy --> UserService : "lookup/create user"
LoginService --> AppleLoginStrategy : "routes provider=apple"
```

**Diagram sources**

- [apple.ts:21-95](../../../../src/clients/apple.ts#L21-L95)
- [helper.ts:269-343](../../../../src/modules/auth/helper.ts#L269-L343)
- [helper.ts:351-410](../../../../src/modules/auth/helper.ts#L351-L410)
- [service.ts:122-128](../../../../src/modules/user/service.ts#L122-L128)

**Section sources**

- [apple.ts:21-95](../../../../src/clients/apple.ts#L21-L95)
- [helper.ts:269-343](../../../../src/modules/auth/helper.ts#L269-L343)
- [helper.ts:351-410](../../../../src/modules/auth/helper.ts#L351-L410)
- [service.ts:122-128](../../../../src/modules/user/service.ts#L122-L128)

## Performance Considerations

- Network latency: The Apple token exchange is an external HTTP call; consider caching short-lived metadata if needed, but avoid caching tokens themselves.
- Token verification: Decoding id_token is lightweight; verification against Apple’s keys adds cryptographic overhead and should be reserved for production deployments.
- User lookup: apple_sub is indexed in the database, ensuring fast retrieval.

## Troubleshooting Guide

Common issues and remedies:

- Invalid Apple id_token payload: Ensure the idToken is fresh and not malformed. The decoder requires a non-empty sub.
- Unable to exchange code with Apple: Verify redirect_uri, client_id, and client_secret generation. Confirm environment variables are set and valid.
- Account suspended: The strategy validates account status and throws a user-facing error if suspended.
- Missing environment variables: Startup enforces required Apple OAuth variables; ensure all are present.

**Section sources**

- [apple.ts:78-94](../../../../src/clients/apple.ts#L78-L94)
- [apple.ts:46-71](../../../../src/clients/apple.ts#L46-L71)
- [env.config.ts:10-67](../../../../src/config/env.config.ts#L10-L67)
- [helper.ts:336-342](../../../../src/modules/auth/helper.ts#L336-L342)

## Conclusion

The Apple OAuth integration follows a clean separation of concerns: a dedicated client handles Apple-specific token exchange and id_token decoding, while the authentication service coordinates user identity and persistence. The implementation respects Apple’s privacy model by relying on sub for identity and preserving optional email fields. For production, consider adding Apple public key verification and monitoring token revocation signals where applicable.

## Appendices

### Practical Setup Checklist

- Configure environment variables for Apple OAuth.
- Ensure redirect_uri matches Apple’s registered OAuth settings.
- Implement provider routing in LoginDto and select provider=apple.
- Handle optional email and private email fields returned by Apple.

**Section sources**

- [env.config.ts:158-165](../../../../src/config/env.config.ts#L158-L165)
- [dto.ts:59-112](../../../../src/modules/auth/dto.ts#L59-L112)
- [enums.ts:1-4](../../../../src/modules/auth/enums.ts#L1-L4)
