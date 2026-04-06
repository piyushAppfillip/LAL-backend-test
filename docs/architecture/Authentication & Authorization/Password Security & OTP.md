# Password Security & OTP

<cite>
**Referenced Files in This Document**
- [password.util.ts](../../../src/utils/password.util.ts)
- [otp.util.ts](../../../src/utils/otp.util.ts)
- [otp.cache.ts](../../../src/cache/otp.cache.ts)
- [env.config.ts](../../../src/config/env.config.ts)
- [constants.ts](../../../src/constants.ts)
- [email.util.ts](../../../src/utils/email.util.ts)
- [cache.util.ts](../../../src/utils/cache.util.ts)
- [service.ts (User)](../../../src/modules/user/service.ts)
- [service.ts (OTP)](../../../src/modules/otp/service.ts)
- [service.ts (Auth)](../../../src/modules/auth/service.ts)
- [message.util.ts](../../../src/utils/message.util.ts)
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

This document focuses on password security and OTP verification systems in the backend. It explains how passwords are hashed and validated, how OTPs are generated, delivered, verified, and expired, and how these components integrate into user operations such as password resets and email updates. Practical examples are provided via code snippet paths, and security best practices are emphasized to mitigate brute force and timing attacks.

## Project Structure

The password and OTP systems are implemented across utility modules, caching, configuration, and domain services:

- Password hashing and comparison utilities
- OTP generation, sending, verification, and lifecycle management
- Redis-backed OTP cache with per-action expiration
- Environment-driven OTP expiry configuration
- Email delivery for OTPs
- Domain services orchestrating user operations and OTP flows

```mermaid
graph TB
subgraph "Utilities"
PU["PasswordUtil<br/>hashPassword(), comparePassword()"]
OU["OtpUtil<br/>generate(), send(), verify(), verifyOnly()"]
EU["EmailUtil<br/>sendOtpEmail()"]
MU["MessageUtil<br/>getLocalizedMessage()"]
end
subgraph "Caching"
OC["OtpCache<br/>setOtp(), getOtp(), deleteOtp(), invalidateAll()"]
CU["CacheUtil<br/>generic Redis ops"]
end
subgraph "Config"
ENV["ENV.OTP<br/>expiry seconds per action"]
CONST["OtpAction enum"]
end
subgraph "Services"
US["UserService<br/>changePassword(), editEmail(), confirmDeleteProfile()"]
OS["OtpService<br/>verifyOtp(), resendOtp()"]
AS["AuthService<br/>forgotPassword(), resetPassword()"]
end
PU --> US
OU --> US
OU --> OS
EU --> OU
OC --> OU
OC --> OS
CU --> OC
ENV --> OC
CONST --> OU
MU --> OU
AS --> OU
```

**Diagram sources**

- [password.util.ts:1-13](../../../src/utils/password.util.ts#L1-L13)
- [otp.util.ts:1-88](../../../src/utils/otp.util.ts#L1-L88)
- [email.util.ts:1-69](../../../src/utils/email.util.ts#L1-L69)
- [otp.cache.ts:1-62](../../../src/cache/otp.cache.ts#L1-L62)
- [cache.util.ts:1-347](../../../src/utils/cache.util.ts#L1-L347)
- [env.config.ts:145-151](../../../src/config/env.config.ts#L145-L151)
- [constants.ts:3-8](../../../src/constants.ts#L3-L8)
- [service.ts (User):359-395](../../../src/modules/user/service.ts#L359-L395)
- [service.ts (OTP):1-23](../../../src/modules/otp/service.ts#L1-L23)
- [service.ts (Auth):1-58](../../../src/modules/auth/service.ts#L1-L58)

**Section sources**

- [password.util.ts:1-13](../../../src/utils/password.util.ts#L1-L13)
- [otp.util.ts:1-88](../../../src/utils/otp.util.ts#L1-L88)
- [otp.cache.ts:1-62](../../../src/cache/otp.cache.ts#L1-L62)
- [env.config.ts:145-151](../../../src/config/env.config.ts#L145-L151)
- [constants.ts:3-8](../../../src/constants.ts#L3-L8)
- [email.util.ts:1-69](../../../src/utils/email.util.ts#L1-L69)
- [cache.util.ts:1-347](../../../src/utils/cache.util.ts#L1-L347)
- [service.ts (User):359-395](../../../src/modules/user/service.ts#L359-L395)
- [service.ts (OTP):1-23](../../../src/modules/otp/service.ts#L1-L23)
- [service.ts (Auth):1-58](../../../src/modules/auth/service.ts#L1-L58)

## Core Components

- Password hashing and validation
  - Hashing uses bcrypt with a fixed number of rounds.
  - Validation compares plaintext against stored hash.
  - Example path: [hashPassword():4-7](../../../src/utils/password.util.ts#L4-L7), [comparePassword():9-11](../../../src/utils/password.util.ts#L9-L11)
- OTP generation and delivery
  - 6-digit numeric OTPs are generated and stored in Redis with per-action expiry.
  - OTP emails are sent via configured SMTP transport.
  - Example path: [OtpUtil.generate():23-25](../../../src/utils/otp.util.ts#L23-L25), [OtpUtil.send():27-32](../../../src/utils/otp.util.ts#L27-L32), [EmailUtil.sendOtpEmail():12-48](../../../src/utils/email.util.ts#L12-L48)
- OTP verification and lifecycle
  - Verification retrieves OTP from cache, compares with submitted value, and deletes on successful verification.
  - Two modes: destructive verification (deletes OTP) and non-destructive verification (no deletion).
  - Example path: [OtpUtil.verify():34-60](../../../src/utils/otp.util.ts#L34-L60), [OtpUtil.verifyOnly():62-86](../../../src/utils/otp.util.ts#L62-L86), [OtpCache.getOtp()/deleteOtp():37-51](../../../src/cache/otp.cache.ts#L37-L51)
- Expiration and per-action configuration
  - Expiry seconds are configurable per OTP action and enforced at storage time.
  - Example path: [ENV.OTP.\*\_EXPIRY_SECONDS:146-151](../../../src/config/env.config.ts#L146-L151), [OtpCache.getExpiry():12-16](../../../src/cache/otp.cache.ts#L12-L16)
- User operations integrating OTP and password flows
  - Changing password validates old password and stores a new hash.
  - Editing email triggers OTP send and verification before update.
  - Deleting profile triggers OTP send and verification before deletion.
  - Example path: [UserService.changePassword():359-368](../../../src/modules/user/service.ts#L359-368), [UserService.editEmail():326-337](../../../src/modules/user/service.ts#L326-337), [UserService.confirmDeleteProfile():384-395](../../../src/modules/user/service.ts#L384-395)

**Section sources**

- [password.util.ts:1-13](../../../src/utils/password.util.ts#L1-L13)
- [otp.util.ts:1-88](../../../src/utils/otp.util.ts#L1-L88)
- [otp.cache.ts:1-62](../../../src/cache/otp.cache.ts#L1-L62)
- [env.config.ts:145-151](../../../src/config/env.config.ts#L145-L151)
- [email.util.ts:1-69](../../../src/utils/email.util.ts#L1-L69)
- [service.ts (User):326-368](../../../src/modules/user/service.ts#L326-L368)
- [service.ts (User):384-395](../../../src/modules/user/service.ts#L384-L395)

## Architecture Overview

The system separates concerns across utilities, cache, configuration, and services. OTPs are ephemeral and stored in Redis with short TTLs. Emails are sent asynchronously. Passwords are handled exclusively via hashing and comparison utilities.

```mermaid
sequenceDiagram
participant Client as "Client"
participant AuthSvc as "AuthService"
participant UserSvc as "UserService"
participant OtpSvc as "OtpService"
participant OtpUtil as "OtpUtil"
participant OtpCache as "OtpCache"
participant EmailUtil as "EmailUtil"
rect rgb(255,255,255)
Note over Client,AuthSvc : "Password reset flow"
Client->>AuthSvc : "forgotPassword(email)"
AuthSvc->>OtpUtil : "send(email, action='forgot-password')"
OtpUtil->>OtpCache : "setOtp(email, action, otp, expiry)"
OtpUtil->>EmailUtil : "sendOtpEmail(email, action, otp)"
Client-->>AuthSvc : "resetPassword(email, otp, newPassword)"
AuthSvc->>OtpUtil : "verify(email, action, otp)"
OtpUtil->>OtpCache : "getOtp(email, action)"
OtpUtil-->>AuthSvc : "void on success"
AuthSvc->>UserSvc : "updatePassword(email, hashed(newPassword))"
end
rect rgb(255,255,255)
Note over Client,UserSvc : "Change email flow"
Client->>UserSvc : "editUserDetails(userId, { email }, ...)"
UserSvc->>OtpUtil : "send(email, action='edit-email')"
OtpUtil->>OtpCache : "setOtp(...)"
OtpUtil->>EmailUtil : "sendOtpEmail(...)"
Client-->>UserSvc : "updateEmail(userId, { email, otp })"
UserSvc->>OtpUtil : "verify(email, action, otp)"
OtpUtil->>OtpCache : "getOtp(email, action)"
OtpUtil-->>UserSvc : "void on success"
UserSvc->>UserSvc : "updateEmailById(userId, email)"
end
```

**Diagram sources**

- [service.ts (Auth):48-54](../../../src/modules/auth/service.ts#L48-L54)
- [service.ts (User):326-337](../../../src/modules/user/service.ts#L326-L337)
- [service.ts (User):359-368](../../../src/modules/user/service.ts#L359-L368)
- [otp.util.ts:27-32](../../../src/utils/otp.util.ts#L27-L32)
- [otp.util.ts:34-60](../../../src/utils/otp.util.ts#L34-L60)
- [otp.cache.ts:24-29](../../../src/cache/otp.cache.ts#L24-L29)
- [email.util.ts:12-48](../../../src/utils/email.util.ts#L12-L48)

## Detailed Component Analysis

### Password Hashing and Validation

- Implementation pattern
  - Fixed bcrypt cost factor is applied during hashing.
  - Validation uses bcrypt compare to avoid timing variations by design.
- Data structures and complexity
  - Hashing and comparison are O(n) with bcrypt; constant-time comparison is handled internally by bcrypt.
- Security considerations
  - Use bcrypt; avoid storing plain-text passwords.
  - Enforce strong password policies at input validation (not shown here).
- Practical example paths
  - [Hash new password](../../../src/modules/user/service.ts#L365)
  - [Compare old password](../../../src/modules/user/service.ts#L555)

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

- [password.util.ts:1-13](../../../src/utils/password.util.ts#L1-L13)
- [service.ts (User):545-562](../../../src/modules/user/service.ts#L545-L562)
- [service.ts (User):564-581](../../../src/modules/user/service.ts#L564-L581)

### OTP Generation, Delivery, and Verification

- Generation
  - 6-digit numeric OTPs are produced uniformly at random.
- Delivery
  - OTPs are stored in Redis with TTL derived from action-specific expiry.
  - An email is sent with the OTP and action-specific subject/description.
- Verification
  - Retrieves OTP from cache; throws localized errors if missing/expired or invalid.
  - Supports destructive verification (deletes OTP) and non-destructive verification (no deletion).
- Lifecycle management
  - OTPs expire automatically via Redis TTL.
  - All OTPs for an email can be invalidated by prefix.

```mermaid
flowchart TD
Start(["Start OTP Send"]) --> Gen["Generate 6-digit OTP"]
Gen --> Store["Store in Redis with TTL"]
Store --> Email["Send OTP email"]
Email --> Wait["Client receives OTP"]
Wait --> Verify["Verify OTP (destructive or non-destructive)"]
Verify --> Exists{"OTP exists?"}
Exists --> |No| Expired["Throw expired/not exist error"]
Exists --> |Yes| Match{"Matches submitted value?"}
Match --> |No| Invalid["Throw invalid OTP error"]
Match --> |Yes| DeleteOpt{"Destructive?"}
DeleteOpt --> |Yes| Del["Delete OTP from cache"]
DeleteOpt --> |No| Done["Return success"]
Del --> Done
```

**Diagram sources**

- [otp.util.ts:23-60](../../../src/utils/otp.util.ts#L23-L60)
- [otp.cache.ts:24-51](../../../src/cache/otp.cache.ts#L24-L51)
- [email.util.ts:12-48](../../../src/utils/email.util.ts#L12-L48)

**Section sources**

- [otp.util.ts:1-88](../../../src/utils/otp.util.ts#L1-L88)
- [otp.cache.ts:1-62](../../../src/cache/otp.cache.ts#L1-L62)
- [email.util.ts:1-69](../../../src/utils/email.util.ts#L1-L69)
- [env.config.ts:145-151](../../../src/config/env.config.ts#L145-L151)
- [constants.ts:3-8](../../../src/constants.ts#L3-L8)

### OTP Resend and Non-Destructive Verification

- Resend OTP
  - Generates a new OTP, updates cache TTL, and sends email.
- Non-destructive verification
  - Validates OTP presence and correctness without deleting it.

```mermaid
sequenceDiagram
participant Client as "Client"
participant OtpSvc as "OtpService"
participant OtpUtil as "OtpUtil"
participant OtpCache as "OtpCache"
participant EmailUtil as "EmailUtil"
Client->>OtpSvc : "resendOtp({ email, action })"
OtpSvc->>OtpUtil : "generate()"
OtpUtil-->>OtpSvc : "otp"
OtpSvc->>OtpCache : "setOtp(email, action, otp)"
OtpSvc->>EmailUtil : "sendOtpEmail(email, action, otp)"
OtpSvc-->>Client : "{ email }"
Client->>OtpSvc : "verifyOtp({ email, action, otp })"
OtpSvc->>OtpUtil : "verifyOnly(...)"
OtpUtil->>OtpCache : "getOtp(email, action)"
OtpUtil-->>OtpSvc : "void on success"
OtpSvc-->>Client : "OK"
```

**Diagram sources**

- [service.ts (OTP):10-19](../../../src/modules/otp/service.ts#L10-L19)
- [otp.util.ts:62-86](../../../src/utils/otp.util.ts#L62-L86)
- [otp.cache.ts:37-40](../../../src/cache/otp.cache.ts#L37-L40)
- [email.util.ts:12-48](../../../src/utils/email.util.ts#L12-L48)

**Section sources**

- [service.ts (OTP):1-23](../../../src/modules/otp/service.ts#L1-L23)
- [otp.util.ts:62-86](../../../src/utils/otp.util.ts#L62-L86)

### Password Reset Workflows

- Initiation
  - Trigger OTP send for “forgot-password” action.
- Verification
  - Verify OTP; on success, proceed to reset.
- Execution
  - Hash new password and persist to user record.

```mermaid
sequenceDiagram
participant Client as "Client"
participant AuthSvc as "AuthService"
participant OtpUtil as "OtpUtil"
participant OtpCache as "OtpCache"
participant UserSvc as "UserService"
Client->>AuthSvc : "forgotPassword(email)"
AuthSvc->>OtpUtil : "send(email, 'forgot-password')"
Client-->>AuthSvc : "resetPassword(email, otp, newPassword)"
AuthSvc->>OtpUtil : "verify(email, 'forgot-password', otp)"
OtpUtil->>OtpCache : "getOtp(email, 'forgot-password')"
OtpUtil-->>AuthSvc : "void"
AuthSvc->>UserSvc : "updatePassword(email, hashed(newPassword))"
```

**Diagram sources**

- [service.ts (Auth):48-54](../../../src/modules/auth/service.ts#L48-L54)
- [otp.util.ts:34-60](../../../src/utils/otp.util.ts#L34-L60)
- [otp.cache.ts:37-51](../../../src/cache/otp.cache.ts#L37-L51)
- [service.ts (User):204-206](../../../src/modules/user/service.ts#L204-L206)

**Section sources**

- [service.ts (Auth):48-54](../../../src/modules/auth/service.ts#L48-L54)
- [service.ts (User):204-206](../../../src/modules/user/service.ts#L204-L206)

### Email Update and Profile Deletion OTP Flows

- Edit email
  - Sends OTP for “edit-email” action; verifies OTP before updating email.
- Delete profile
  - Sends OTP for “delete-profile” action; verifies OTP before deleting user.

```mermaid
sequenceDiagram
participant Client as "Client"
participant UserSvc as "UserService"
participant OtpUtil as "OtpUtil"
participant OtpCache as "OtpCache"
rect rgb(255,255,255)
Note over Client,UserSvc : "Edit email"
Client->>UserSvc : "editUserDetails(userId, { email }, ...)"
UserSvc->>OtpUtil : "send(email, 'edit-email')"
Client-->>UserSvc : "updateEmail(userId, { email, otp })"
UserSvc->>OtpUtil : "verify(email, 'edit-email', otp)"
OtpUtil->>OtpCache : "getOtp(email, 'edit-email')"
OtpUtil-->>UserSvc : "void"
UserSvc->>UserSvc : "updateEmailById(userId, email)"
end
rect rgb(255,255,255)
Note over Client,UserSvc : "Delete profile"
Client->>UserSvc : "deleteUserProfile(userId)"
UserSvc->>OtpUtil : "send(user.email, 'delete-profile')"
Client-->>UserSvc : "confirmDeleteProfile(userId, { otp })"
UserSvc->>OtpUtil : "verify(user.email, 'delete-profile', otp)"
OtpUtil->>OtpCache : "getOtp(user.email, 'delete-profile')"
OtpUtil-->>UserSvc : "void"
UserSvc->>UserSvc : "deleteUserById(userId)"
end
```

**Diagram sources**

- [service.ts (User):310-312](../../../src/modules/user/service.ts#L310-L312)
- [service.ts (User):326-337](../../../src/modules/user/service.ts#L326-L337)
- [service.ts (User):378-395](../../../src/modules/user/service.ts#L378-L395)
- [otp.util.ts:34-60](../../../src/utils/otp.util.ts#L34-L60)
- [otp.cache.ts:37-51](../../../src/cache/otp.cache.ts#L37-L51)

**Section sources**

- [service.ts (User):310-337](../../../src/modules/user/service.ts#L310-L337)
- [service.ts (User):378-395](../../../src/modules/user/service.ts#L378-L395)

## Dependency Analysis

- Coupling and cohesion
  - PasswordUtil and OtpUtil are cohesive utilities with low coupling to domain logic.
  - OtpCache encapsulates Redis operations and expiry logic, reducing duplication.
  - Services orchestrate flows and depend on utilities and cache for cross-cutting concerns.
- External dependencies
  - Redis for OTP persistence and TTL.
  - SMTP transport for OTP emails.
  - bcrypt for password hashing.
- Potential circular dependencies
  - None observed among the analyzed files.

```mermaid
graph LR
AuthService["AuthService"] --> OtpUtil
UserService["UserService"] --> PasswordUtil
UserService --> OtpUtil
OtpService["OtpService"] --> OtpUtil
OtpUtil --> OtpCache
OtpUtil --> EmailUtil
OtpCache --> CacheUtil
OtpCache --> ENV_OTP["ENV.OTP.*_EXPIRY_SECONDS"]
OtpUtil --> MessageUtil
```

**Diagram sources**

- [service.ts (Auth):1-58](../../../src/modules/auth/service.ts#L1-L58)
- [service.ts (User):15-16](../../../src/modules/user/service.ts#L15-L16)
- [service.ts (OTP):1-2](../../../src/modules/otp/service.ts#L1-L2)
- [otp.util.ts:1-5](../../../src/utils/otp.util.ts#L1-L5)
- [otp.cache.ts:1-3](../../../src/cache/otp.cache.ts#L1-L3)
- [cache.util.ts:1-3](../../../src/utils/cache.util.ts#L1-L3)
- [env.config.ts:145-151](../../../src/config/env.config.ts#L145-L151)
- [message.util.ts:1-8](../../../src/utils/message.util.ts#L1-L8)

**Section sources**

- [service.ts (Auth):1-58](../../../src/modules/auth/service.ts#L1-L58)
- [service.ts (User):15-16](../../../src/modules/user/service.ts#L15-L16)
- [service.ts (OTP):1-2](../../../src/modules/otp/service.ts#L1-L2)
- [otp.util.ts:1-5](../../../src/utils/otp.util.ts#L1-L5)
- [otp.cache.ts:1-3](../../../src/cache/otp.cache.ts#L1-L3)
- [cache.util.ts:1-3](../../../src/utils/cache.util.ts#L1-L3)
- [env.config.ts:145-151](../../../src/config/env.config.ts#L145-L151)
- [message.util.ts:1-8](../../../src/utils/message.util.ts#L1-L8)

## Performance Considerations

- OTP caching
  - Redis TTL ensures automatic cleanup; choose appropriate expiry per action to balance usability and security.
- Password hashing
  - bcrypt cost factor affects CPU usage; tune carefully to meet target verification latency without compromising security.
- Email delivery
  - Asynchronous send prevents blocking; ensure retry/backoff for transient failures.
- Cache operations
  - Use generic cache utilities for consistent TTL handling and error logging.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- OTP expired or not found
  - Symptom: Verification fails with expired/not exist message.
  - Action: Resend OTP and ensure client retries within expiry window.
  - Reference: [OTP_ERROR_MESSAGES.EXPIRED_OR_NOT_EXIST:7-20](../../../src/utils/otp.util.ts#L7-L20), [OtpUtil.verify():44-51](../../../src/utils/otp.util.ts#L44-L51)
- Invalid OTP
  - Symptom: Verification fails with invalid OTP message.
  - Action: Confirm user input matches email and re-send OTP if needed.
  - Reference: [OTP_ERROR_MESSAGES.INVALID:14-20](../../../src/utils/otp.util.ts#L14-L20), [OtpUtil.verify():53-57](../../../src/utils/otp.util.ts#L53-L57)
- OTP not deleted after verification
  - Behavior: Destructive verification deletes OTP; non-destructive verification does not.
  - Reference: [OtpUtil.verify() vs verifyOnly:34-60](../../../src/utils/otp.util.ts#L34-L60), [OtpUtil.verifyOnly():62-86](../../../src/utils/otp.util.ts#L62-L86)
- Password validation failure
  - Symptom: Old password mismatch during change/reset.
  - Action: Ensure correct input and that user has a password hash; bcrypt compare is used internally.
  - Reference: [UserService.validatePassword():545-562](../../../src/modules/user/service.ts#L545-L562)
- Expiry misconfiguration
  - Symptom: OTPs expire too quickly or slowly.
  - Action: Adjust environment variables for per-action expiry.
  - Reference: [ENV.OTP.\*\_EXPIRY_SECONDS:146-151](../../../src/config/env.config.ts#L146-L151)

**Section sources**

- [otp.util.ts:7-20](../../../src/utils/otp.util.ts#L7-L20)
- [otp.util.ts:34-60](../../../src/utils/otp.util.ts#L34-L60)
- [otp.util.ts:62-86](../../../src/utils/otp.util.ts#L62-L86)
- [service.ts (User):545-562](../../../src/modules/user/service.ts#L545-L562)
- [env.config.ts:146-151](../../../src/config/env.config.ts#L146-L151)

## Conclusion

The backend implements robust password and OTP systems:

- Passwords are securely hashed with bcrypt and validated without exposing timing differences.
- OTPs are generated, delivered, and verified with strict expiration handling and localized error messaging.
- User operations integrate OTPs for sensitive actions like email updates and profile deletion.
- Security best practices are embedded through bcrypt, Redis TTL, and careful error handling. To further strengthen the system, consider adding rate limiting around OTP resend and verification endpoints, enforcing minimum password entropy, and monitoring OTP delivery failures.
