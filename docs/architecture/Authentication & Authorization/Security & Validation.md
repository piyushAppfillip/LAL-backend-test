# Security & Validation

<cite>
**Referenced Files in This Document**
- [auth.service.ts](file://src/modules/auth/service.ts)
- [auth.controller.ts](file://src/modules/auth/controller.ts)
- [auth.dto.ts](file://src/modules/auth/dto.ts)
- [auth.helper.ts](file://src/modules/auth/helper.ts)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts)
- [otp.util.ts](file://src/utils/otp.util.ts)
- [otp.cache.ts](file://src/cache/otp.cache.ts)
- [password.util.ts](file://src/utils/password.util.ts)
- [env.config.ts](file://src/config/env.config.ts)
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts)
- [auth.route.ts](file://src/modules/auth/route.ts)
- [auth.middleware.rateLimit.ts](file://src/modules/auth/middleware.ts)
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
This document provides comprehensive security and validation documentation for the authentication system. It covers password hashing with bcrypt, input validation and DTO patterns, request sanitization, and protections against common threats such as credential stuffing, brute force, and misuse of OTP flows. It also documents rate limiting, account lockout considerations, suspicious activity detection, security logging, and incident response practices grounded in the repository’s implementation.

## Project Structure
The authentication subsystem is organized around a layered design:
- Routes define endpoints and apply validation middleware.
- Controllers handle HTTP requests and responses.
- Services encapsulate business logic for signup, login, and password reset.
- Helpers implement strategy-based login flows and OTP verification.
- Utilities provide cryptographic hashing, OTP generation/verification, and JWT token generation.
- Middleware enforces authentication and authorization, and applies rate limits.
- Environment configuration centralizes secrets and feature flags.
- Logging middleware captures structured request/response logs for auditing.

```mermaid
graph TB
subgraph "HTTP Layer"
R["Routes<br/>auth.route.ts"]
C["Controller<br/>auth.controller.ts"]
end
subgraph "Business Logic"
S["Service<br/>auth.service.ts"]
HS["Helper<br/>auth.helper.ts"]
end
subgraph "Validation & Sanitization"
DTO["DTOs<br/>auth.dto.ts"]
V["Global Validator<br/>global.middleware.validateDTO(...)"]
end
subgraph "Security Utilities"
PWU["PasswordUtil<br/>password.util.ts"]
OTU["OtpUtil<br/>otp.util.ts"]
OTC["OtpCache<br/>otp.cache.ts"]
JTW["JWT (via JwtUtil)<br/>auth.middleware.ts"]
RL["Rate Limiter<br/>auth.middleware.rateLimit.ts"]
end
subgraph "Infrastructure"
ENV["ENV Config<br/>env.config.ts"]
LOG["Logging Middleware<br/>logging.middleware.ts"]
end
R --> V
R --> C
C --> S
S --> HS
HS --> PWU
HS --> OTU
OTU --> OTC
C --> JTW
R --> RL
R --> ENV
C --> LOG
```

**Diagram sources**
- [auth.route.ts](file://src/modules/auth/route.ts#L1-L21)
- [auth.controller.ts](file://src/modules/auth/controller.ts#L1-L70)
- [auth.service.ts](file://src/modules/auth/service.ts#L1-L46)
- [auth.helper.ts](file://src/modules/auth/helper.ts#L1-L416)
- [auth.dto.ts](file://src/modules/auth/dto.ts#L1-L141)
- [password.util.ts](file://src/utils/password.util.ts#L1-L13)
- [otp.util.ts](file://src/utils/otp.util.ts#L1-L53)
- [otp.cache.ts](file://src/cache/otp.cache.ts#L1-L62)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [auth.middleware.rateLimit.ts](file://src/modules/auth/middleware.ts#L1-L16)
- [env.config.ts](file://src/config/env.config.ts#L1-L156)
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L1-L55)

**Section sources**
- [auth.route.ts](file://src/modules/auth/route.ts#L1-L21)
- [auth.controller.ts](file://src/modules/auth/controller.ts#L1-L70)
- [auth.service.ts](file://src/modules/auth/service.ts#L1-L46)
- [auth.helper.ts](file://src/modules/auth/helper.ts#L1-L416)
- [auth.dto.ts](file://src/modules/auth/dto.ts#L1-L141)
- [password.util.ts](file://src/utils/password.util.ts#L1-L13)
- [otp.util.ts](file://src/utils/otp.util.ts#L1-L53)
- [otp.cache.ts](file://src/cache/otp.cache.ts#L1-L62)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [auth.middleware.rateLimit.ts](file://src/modules/auth/middleware.ts#L1-L16)
- [env.config.ts](file://src/config/env.config.ts#L1-L156)
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L1-L55)

## Core Components
- Authentication middleware validates bearer tokens and enforces role-based access.
- DTOs define strict input validation rules with sanitization transforms.
- OTP utilities and cache enforce time-bound verification with expiration and deletion semantics.
- Password utilities implement bcrypt hashing and comparison.
- Rate limiter restricts sensitive endpoints like “forgot password”.
- Logging middleware records structured request/response logs for audit trails.

Key implementation references:
- Authentication and authorization: [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L173)
- DTO validation and sanitization: [auth.dto.ts](file://src/modules/auth/dto.ts#L18-L141)
- OTP generation/verification: [otp.util.ts](file://src/utils/otp.util.ts#L20-L53), [otp.cache.ts](file://src/cache/otp.cache.ts#L5-L62)
- Password hashing/comparison: [password.util.ts](file://src/utils/password.util.ts#L3-L13)
- Rate limiting: [auth.middleware.rateLimit.ts](file://src/modules/auth/middleware.ts#L5-L16)
- Logging: [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L9-L55)

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L173)
- [auth.dto.ts](file://src/modules/auth/dto.ts#L18-L141)
- [otp.util.ts](file://src/utils/otp.util.ts#L20-L53)
- [otp.cache.ts](file://src/cache/otp.cache.ts#L5-L62)
- [password.util.ts](file://src/utils/password.util.ts#L3-L13)
- [auth.middleware.rateLimit.ts](file://src/modules/auth/middleware.ts#L5-L16)
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L9-L55)

## Architecture Overview
The authentication flow integrates validation, OTP-based verification, and secure token issuance.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Routes<br/>auth.route.ts"
participant Ctrl as "Controller<br/>auth.controller.ts"
participant Svc as "Service<br/>auth.service.ts"
participant Helper as "Helper<br/>auth.helper.ts"
participant OTPU as "OtpUtil<br/>otp.util.ts"
participant OTPC as "OtpCache<br/>otp.cache.ts"
participant PWU as "PasswordUtil<br/>password.util.ts"
participant JWT as "JWT (via auth.middleware.ts)"
participant Log as "Logging Middleware"
Client->>Route : POST /auth/signup
Route->>Ctrl : validateDTO(SignupDto)
Ctrl->>Svc : signup(data, lang)
Svc->>Helper : initiateSignup(data, lang)
Helper->>OTPU : generateOtp()
Helper->>OTPC : setOtp(email, action, otp)
Helper-->>Client : {email}
Client->>Route : POST /auth/complete-signup
Route->>Ctrl : validateDTO(CompleteSignupDto)
Ctrl->>Svc : completeSignUp(data, lang)
Svc->>Helper : completeSignup(data, lang)
Helper->>OTPU : verifyOtp({email, action, otp})
Helper->>PWU : hashPassword(newPassword)
Helper-->>Client : {user, token}
Note over JWT,Client : Token issued by JwtUtil during login/complete-signup
Route->>Log : log request/response
```

**Diagram sources**
- [auth.route.ts](file://src/modules/auth/route.ts#L9-L18)
- [auth.controller.ts](file://src/modules/auth/controller.ts#L7-L66)
- [auth.service.ts](file://src/modules/auth/service.ts#L22-L42)
- [auth.helper.ts](file://src/modules/auth/helper.ts#L36-L81)
- [otp.util.ts](file://src/utils/otp.util.ts#L25-L51)
- [otp.cache.ts](file://src/cache/otp.cache.ts#L24-L50)
- [password.util.ts](file://src/utils/password.util.ts#L4-L11)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L108-L129)
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L9-L55)

## Detailed Component Analysis

### Password Hashing and Salt Generation
- bcrypt is used for password hashing with a fixed cost factor.
- Hashing occurs during user creation and password reset.
- Comparison uses bcrypt to verify credentials securely.

Implementation highlights:
- Hashing: [password.util.ts](file://src/utils/password.util.ts#L4-L7)
- Comparison: [password.util.ts](file://src/utils/password.util.ts#L9-L11)
- Usage in signup: [auth.helper.ts](file://src/modules/auth/helper.ts#L55)
- Usage in password reset: [auth.helper.ts](file://src/modules/auth/helper.ts#L367)

Security best practices evidenced:
- Fixed bcrypt cost factor ensures consistent CPU/memory usage.
- Never store plaintext passwords; always compare hashes.

**Section sources**
- [password.util.ts](file://src/utils/password.util.ts#L3-L13)
- [auth.helper.ts](file://src/modules/auth/helper.ts#L55-L55)
- [auth.helper.ts](file://src/modules/auth/helper.ts#L367-L367)

### Input Validation, DTO Patterns, and Request Sanitization
- DTOs define strict validation rules using decorators for emails, strings, enums, lengths, and regex patterns.
- Sanitization transforms trim and normalize inputs (e.g., lowercasing emails).
- Conditional validation supports social login scenarios.

Examples:
- Email validation and sanitization: [auth.dto.ts](file://src/modules/auth/dto.ts#L19-L22), [auth.dto.ts](file://src/modules/auth/dto.ts#L63-L66)
- Password strength requirements: [auth.dto.ts](file://src/modules/auth/dto.ts#L36-L44), [auth.dto.ts](file://src/modules/auth/dto.ts#L125-L133)
- Role and provider validation: [auth.dto.ts](file://src/modules/auth/dto.ts#L90-L111)
- Conditional validation for provider-based login: [auth.dto.ts](file://src/modules/auth/dto.ts#L64-L65), [auth.dto.ts](file://src/modules/auth/dto.ts#L107-L110)

Request sanitization:
- Trim and lowercase email fields: [auth.dto.ts](file://src/modules/auth/dto.ts#L19), [auth.dto.ts](file://src/modules/auth/dto.ts#L31), [auth.dto.ts](file://src/modules/auth/dto.ts#L120)

**Section sources**
- [auth.dto.ts](file://src/modules/auth/dto.ts#L18-L141)

### OTP-Based Verification and Security Controls
- OTP generation, storage, retrieval, and deletion are centralized.
- Expiration is enforced per action (signup vs forgot-password).
- OTP verification compares provided OTP with cached value and deletes upon success.

Key flows:
- Generate and send OTP: [auth.helper.ts](file://src/modules/auth/helper.ts#L41-L44), [otp.util.ts](file://src/utils/otp.util.ts#L21-L23)
- Verify OTP and cleanup: [otp.util.ts](file://src/utils/otp.util.ts#L25-L51), [otp.cache.ts](file://src/cache/otp.cache.ts#L37-L50)
- Action-specific expiry: [otp.cache.ts](file://src/cache/otp.cache.ts#L12-L16), [env.config.ts](file://src/config/env.config.ts#L120-L123)

```mermaid
flowchart TD
Start(["Verify OTP"]) --> GetStored["Get OTP from cache by email+action"]
GetStored --> Exists{"OTP exists?"}
Exists --> |No| Expired["Throw expired/not exist error"]
Exists --> |Yes| Compare["Compare numeric values"]
Compare --> Match{"Match?"}
Match --> |No| Invalid["Throw invalid OTP error"]
Match --> |Yes| Delete["Delete OTP from cache"]
Delete --> Done(["Success"])
Expired --> Done
Invalid --> Done
```

**Diagram sources**
- [otp.util.ts](file://src/utils/otp.util.ts#L25-L51)
- [otp.cache.ts](file://src/cache/otp.cache.ts#L37-L50)

**Section sources**
- [otp.util.ts](file://src/utils/otp.util.ts#L20-L53)
- [otp.cache.ts](file://src/cache/otp.cache.ts#L5-L62)
- [env.config.ts](file://src/config/env.config.ts#L120-L123)

### Authentication and Authorization
- Bearer token validation with JWT secret enforcement.
- Public routes bypass authentication; admin routes require admin role.
- User roles enforced via authorize middleware.

Key behaviors:
- Token extraction and verification: [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L96-L129)
- Role checks: [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L132-L172)
- Public/admin route lists: [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L57-L77)

```mermaid
sequenceDiagram
participant Client as "Client"
participant MW as "authenticate()"
participant AUTH as "authorize()"
participant JWT as "JWT Verify"
Client->>MW : Request with Authorization : Bearer ...
MW->>JWT : verify(token, secret)
JWT-->>MW : decoded payload or error
MW-->>Client : 401 if missing/expired/invalid
MW->>AUTH : next()
AUTH-->>Client : 403 if insufficient role
AUTH-->>Client : next() on success
```

**Diagram sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L173)

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L173)

### Rate Limiting and Brute Force Mitigation
- Rate limiter applied to “forgot password” endpoint to throttle requests per user identifier.
- Uses configurable window and max requests; returns standardized headers.

Reference:
- [auth.middleware.rateLimit.ts](file://src/modules/auth/middleware.ts#L5-L16)

Note: Account lockout and credential stuffing protections are not implemented in code; see Recommendations below.

**Section sources**
- [auth.middleware.rateLimit.ts](file://src/modules/auth/middleware.ts#L5-L16)

### Suspicious Activity Detection and Logging
- Structured request/response logging captures method, URL, headers, bodies, status, and duration.
- Logs are written via Winston configuration; suitable for audit and monitoring.

Reference:
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L9-L55)

Recommendations:
- Add correlation IDs and user identifiers to logs.
- Integrate with SIEM/SOC for anomaly detection.
- Mask sensitive fields in logs (e.g., OTPs, tokens).

**Section sources**
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L9-L55)

### Security Logging and Audit Trail
- Logging middleware serializes request/response bodies and durations.
- Use consistent log levels and include timestamps for compliance.

Reference:
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L9-L55)

**Section sources**
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L9-L55)

### Request Sanitization and Data Protection
- DTOs trim and normalize inputs (emails, names).
- Sensitive fields are sanitized from responses (e.g., removing password hash).

References:
- Sanitization transforms: [auth.dto.ts](file://src/modules/auth/dto.ts#L19), [auth.dto.ts](file://src/modules/auth/dto.ts#L26), [auth.dto.ts](file://src/modules/auth/dto.ts#L31), [auth.dto.ts](file://src/modules/auth/dto.ts#L120)
- Response sanitization: [constants.ts](file://src/constants.ts#L30-L32)

**Section sources**
- [auth.dto.ts](file://src/modules/auth/dto.ts#L18-L141)
- [constants.ts](file://src/constants.ts#L30-L32)

### CSRF, XSS, and Other Attack Surface Mitigations
- CSRF: Not implemented in code. Recommended mitigations include SameSite cookies, CSRF tokens for state-changing forms, and Origin/CORS policies.
- XSS: No client-side code observed here; server-side templating or HTML rendering is not shown. Ensure output encoding and Content-Security-Policy headers if serving HTML.
- Credential Stuffing: Not implemented in code. Recommended controls include device/fingerprinting, IP reputation, throttling per IP, and behavioral analytics.

[No sources needed since this section provides general guidance]

## Dependency Analysis
The authentication system exhibits clear separation of concerns with explicit dependencies among modules.

```mermaid
graph LR
DTO["auth.dto.ts"] --> SVC["auth.service.ts"]
SVC --> HELPER["auth.helper.ts"]
HELPER --> OTPU["otp.util.ts"]
OTPU --> OTPC["otp.cache.ts"]
HELPER --> PWU["password.util.ts"]
CTRL["auth.controller.ts"] --> SVC
ROUTE["auth.route.ts"] --> CTRL
CTRL --> LOG["logging.middleware.ts"]
MWAUTH["auth.middleware.ts"] --> JWT["JWT"]
ROUTE --> RL["rateLimit (auth.middleware.rateLimit.ts)"]
ENV["env.config.ts"] --> OTPC
ENV --> MWAUTH
```

**Diagram sources**
- [auth.dto.ts](file://src/modules/auth/dto.ts#L1-L141)
- [auth.service.ts](file://src/modules/auth/service.ts#L1-L46)
- [auth.helper.ts](file://src/modules/auth/helper.ts#L1-L416)
- [otp.util.ts](file://src/utils/otp.util.ts#L1-L53)
- [otp.cache.ts](file://src/cache/otp.cache.ts#L1-L62)
- [password.util.ts](file://src/utils/password.util.ts#L1-L13)
- [auth.controller.ts](file://src/modules/auth/controller.ts#L1-L70)
- [auth.route.ts](file://src/modules/auth/route.ts#L1-L21)
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L1-L55)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [auth.middleware.rateLimit.ts](file://src/modules/auth/middleware.ts#L1-L16)
- [env.config.ts](file://src/config/env.config.ts#L1-L156)

**Section sources**
- [auth.dto.ts](file://src/modules/auth/dto.ts#L1-L141)
- [auth.service.ts](file://src/modules/auth/service.ts#L1-L46)
- [auth.helper.ts](file://src/modules/auth/helper.ts#L1-L416)
- [otp.util.ts](file://src/utils/otp.util.ts#L1-L53)
- [otp.cache.ts](file://src/cache/otp.cache.ts#L1-L62)
- [password.util.ts](file://src/utils/password.util.ts#L1-L13)
- [auth.controller.ts](file://src/modules/auth/controller.ts#L1-L70)
- [auth.route.ts](file://src/modules/auth/route.ts#L1-L21)
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L1-L55)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L1-L173)
- [auth.middleware.rateLimit.ts](file://src/modules/auth/middleware.ts#L1-L16)
- [env.config.ts](file://src/config/env.config.ts#L1-L156)

## Performance Considerations
- bcrypt cost factor is fixed; tune based on hardware capacity to balance security and latency.
- OTP caching uses Redis; ensure low-latency connectivity and appropriate TTLs.
- JWT verification is lightweight; avoid excessive token sizes.
- Logging serialization can increase overhead under high load; consider sampling or structured log batching.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and remedies:
- Invalid or expired token: Ensure Authorization header starts with Bearer and JWT_SECRET is configured.
  - Reference: [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L87-L129)
- Missing JWT_SECRET: Server responds with internal error indicating misconfiguration.
  - Reference: [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L99-L106)
- OTP expired or invalid: Verify OTP freshness and correctness; check cache keys and expiry.
  - References: [otp.util.ts](file://src/utils/otp.util.ts#L35-L51), [otp.cache.ts](file://src/cache/otp.cache.ts#L12-L16)
- Too many requests to forgot password: Apply rate limit policy and consider IP/device tracking.
  - Reference: [auth.middleware.rateLimit.ts](file://src/modules/auth/middleware.ts#L5-L16)
- Logging not capturing sensitive data: Confirm logging middleware is registered and sensitive fields are masked.
  - Reference: [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L9-L55)

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L87-L129)
- [otp.util.ts](file://src/utils/otp.util.ts#L35-L51)
- [otp.cache.ts](file://src/cache/otp.cache.ts#L12-L16)
- [auth.middleware.rateLimit.ts](file://src/modules/auth/middleware.ts#L5-L16)
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L9-L55)

## Conclusion
The authentication system implements robust input validation, OTP-based verification, bcrypt-based password hashing, and JWT-based sessionless authentication. It includes rate limiting for sensitive endpoints and comprehensive request/response logging suitable for audits. Additional protections such as CSRF mitigation, XSS safeguards, and credential stuffing/brute-force controls are not present in code and should be implemented to achieve defense-in-depth.

## Appendices

### Validation Rule Definitions (Selected)
- Email fields:
  - Presence and format validated; normalized to lowercase and trimmed.
  - References: [auth.dto.ts](file://src/modules/auth/dto.ts#L19-L22), [auth.dto.ts](file://src/modules/auth/dto.ts#L31-L34), [auth.dto.ts](file://src/modules/auth/dto.ts#L120-L123)
- Password fields:
  - Length bounds and complexity requirements enforced.
  - References: [auth.dto.ts](file://src/modules/auth/dto.ts#L36-L44), [auth.dto.ts](file://src/modules/auth/dto.ts#L125-L133)
- OTP fields:
  - Numeric 6-digit requirement enforced.
  - References: [auth.dto.ts](file://src/modules/auth/dto.ts#L51-L56), [auth.dto.ts](file://src/modules/auth/dto.ts#L135-L140)
- Role and provider:
  - Enum validation; conditional presence based on provider.
  - References: [auth.dto.ts](file://src/modules/auth/dto.ts#L90-L111)

**Section sources**
- [auth.dto.ts](file://src/modules/auth/dto.ts#L18-L141)

### Security Logging Practices
- Capture request method, URL, headers, and body.
- Record response status, duration, and body.
- Ensure sensitive fields are redacted in logs.
- Use structured logging for downstream analysis.

References:
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L9-L55)

**Section sources**
- [logging.middleware.ts](file://src/middlewares/logging.middleware.ts#L9-L55)

### Recommendations for Enhanced Security
- CSRF: Implement CSRF tokens for state-changing operations and enforce SameSite cookies.
- XSS: Apply output encoding and CSP headers; avoid inline scripts.
- Credential Stuffing/Brute Force: Add account lockout thresholds, device/IP reputation, and behavioral analytics.
- Secrets Management: Ensure JWT_SECRET and other secrets are rotated and managed via secure vaults.
- Incident Response: Define escalation paths, forensic capture, and remediation playbooks aligned with audit logs.

[No sources needed since this section provides general guidance]