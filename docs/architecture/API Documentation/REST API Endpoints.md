# REST API Endpoints

<cite>
**Referenced Files in This Document**
- [openapi.yaml](file://openapi.yaml)
- [app.ts](file://src/app.ts)
- [server.ts](file://src/server.ts)
- [auth/route.ts](file://src/modules/auth/route.ts)
- [user/route.ts](file://src/modules/user/route.ts)
- [otp/route.ts](file://src/modules/otp/route.ts)
- [chat/message/route.ts](file://src/modules/chat/message/route.ts)
- [chat/conversation/route.ts](file://src/modules/chat/conversation/route.ts)
- [reaction/route.ts](file://src/modules/reaction/route.ts)
- [dating-preference/route.ts](file://src/modules/dating-preference/route.ts)
- [lifestyle-preference/route.ts](file://src/modules/lifestyle-preference/route.ts)
- [blocked-user/route.ts](file://src/modules/blocked-user/route.ts)
- [user-profile/route.ts](file://src/modules/user-profile/route.ts)
- [prompt/route.ts](file://src/modules/prompt/route.ts)
- [user-prompt/route.ts](file://src/modules/user-prompt/route.ts)
- [removed-user/route.ts](file://src/modules/removed-user/route.ts)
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
This document provides comprehensive REST API documentation for the Look-A-Like Match platform. It covers all HTTP endpoints grouped by functional areas, including authentication, user management, OTP verification, chat messaging and conversations, matching reactions, preferences, blocking, user profiles, prompts, and system-level operations. For each endpoint, we specify HTTP methods, URL patterns, request/response schemas via OpenAPI components, authentication requirements, query/path parameters, request body formats, and expected response codes. We also include validation rules, example requests and responses, error scenarios, and rate limiting information. Security is enforced using Bearer JWT authentication.

## Project Structure
The API is mounted under a base Express application and organized by feature modules. Middleware enforces authentication and authorization globally, while individual routes define endpoint behavior.

```mermaid
graph TB
Client["Client"] --> App["Express App<br/>src/app.ts"]
App --> AuthMW["Auth Middleware<br/>authenticate, authorize"]
App --> Routes["Mounted Routes"]
Routes --> AuthRoute["/auth/*<br/>src/modules/auth/route.ts"]
Routes --> UserRoute["/user/*<br/>src/modules/user/route.ts"]
Routes --> OtpRoute["/otp/*<br/>src/modules/otp/route.ts"]
Routes --> ChatMsgRoute["/message/*<br/>src/modules/chat/message/route.ts"]
Routes --> ChatConvRoute["/conversation/*<br/>src/modules/chat/conversation/route.ts"]
Routes --> ReactionRoute["/reaction/*<br/>src/modules/reaction/route.ts"]
Routes --> PrefRoute1["/dating-preference/*<br/>src/modules/dating-preference/route.ts"]
Routes --> PrefRoute2["/lifestyle-preference/*<br/>src/modules/lifestyle-preference/route.ts"]
Routes --> BlockRoute["/block-user/*<br/>src/modules/blocked-user/route.ts"]
Routes --> ProfileRoute["/user-profile/*<br/>src/modules/user-profile/route.ts"]
Routes --> PromptRoute["/prompt/*<br/>src/modules/prompt/route.ts"]
Routes --> UserPromptRoute["/user-prompt/*<br/>src/modules/user-prompt/route.ts"]
Routes --> RemoveRoute["/remove-user/*<br/>src/modules/removed-user/route.ts"]
```

**Diagram sources**
- [app.ts](file://src/app.ts#L24-L67)
- [auth/route.ts](file://src/modules/auth/route.ts#L1-L21)
- [user/route.ts](file://src/modules/user/route.ts#L1-L35)
- [otp/route.ts](file://src/modules/otp/route.ts#L1-L48)
- [chat/message/route.ts](file://src/modules/chat/message/route.ts#L1-L10)
- [chat/conversation/route.ts](file://src/modules/chat/conversation/route.ts#L1-L13)
- [reaction/route.ts](file://src/modules/reaction/route.ts#L1-L12)
- [dating-preference/route.ts](file://src/modules/dating-preference/route.ts#L1-L11)
- [lifestyle-preference/route.ts](file://src/modules/lifestyle-preference/route.ts#L1-L15)
- [blocked-user/route.ts](file://src/modules/blocked-user/route.ts#L1-L12)
- [user-profile/route.ts](file://src/modules/user-profile/route.ts#L1-L15)
- [prompt/route.ts](file://src/modules/prompt/route.ts#L1-L9)
- [user-prompt/route.ts](file://src/modules/user-prompt/route.ts#L1-L11)
- [removed-user/route.ts](file://src/modules/removed-user/route.ts#L1-L11)

**Section sources**
- [app.ts](file://src/app.ts#L24-L67)
- [server.ts](file://src/server.ts#L18-L37)

## Core Components
- Authentication and Authorization: A global middleware chain enforces Bearer JWT authentication and role-based authorization for all routes.
- Route Mounting: Feature-specific routers are mounted under base paths such as /auth, /user, /otp, /chat/message, /chat/conversation, /reaction, /dating-preference, /lifestyle-preference, /block-user, /user-profile, /prompt, /user-prompt, and /remove-user.
- Validation: DTO validation middleware ensures incoming requests conform to OpenAPI-defined schemas before reaching controllers.
- Rate Limiting: Specific endpoints apply rate limits (e.g., OTP resend) to mitigate abuse.

Security Scheme
- Bearer JWT: Defined in OpenAPI components and applied globally via security requirement.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L11-L12)
- [app.ts](file://src/app.ts#L21-L44)
- [otp/route.ts](file://src/modules/otp/route.ts#L8-L18)

## Architecture Overview
The runtime architecture integrates Express routing, middleware, and feature modules. Controllers handle requests validated by DTOs and return structured responses aligned with OpenAPI schemas.

```mermaid
sequenceDiagram
participant C as "Client"
participant A as "Express App<br/>src/app.ts"
participant MW as "Auth Middleware"
participant R as "Feature Router"
participant CTRL as "Controller"
participant RESP as "Response"
C->>A : HTTP Request
A->>MW : Enforce Bearer JWT
MW-->>A : Authorized or Unauthorized
A->>R : Route to Module
R->>CTRL : Invoke Handler
CTRL-->>RESP : JSON Response
RESP-->>C : HTTP Response
```

**Diagram sources**
- [app.ts](file://src/app.ts#L21-L44)
- [auth/route.ts](file://src/modules/auth/route.ts#L1-L21)
- [user/route.ts](file://src/modules/user/route.ts#L1-L35)
- [otp/route.ts](file://src/modules/otp/route.ts#L1-L48)
- [chat/message/route.ts](file://src/modules/chat/message/route.ts#L1-L10)
- [chat/conversation/route.ts](file://src/modules/chat/conversation/route.ts#L1-L13)
- [reaction/route.ts](file://src/modules/reaction/route.ts#L1-L12)
- [dating-preference/route.ts](file://src/modules/dating-preference/route.ts#L1-L11)
- [lifestyle-preference/route.ts](file://src/modules/lifestyle-preference/route.ts#L1-L15)
- [blocked-user/route.ts](file://src/modules/blocked-user/route.ts#L1-L12)
- [user-profile/route.ts](file://src/modules/user-profile/route.ts#L1-L15)
- [prompt/route.ts](file://src/modules/prompt/route.ts#L1-L9)
- [user-prompt/route.ts](file://src/modules/user-prompt/route.ts#L1-L11)
- [removed-user/route.ts](file://src/modules/removed-user/route.ts#L1-L11)

## Detailed Component Analysis

### Authentication Endpoints (/auth/*)
- Base Path: /auth
- Mounted in: [auth/route.ts](file://src/modules/auth/route.ts#L1-L21)
- Global Security: No route-level security override; Bearer JWT required globally.

Endpoints
- POST /auth/signup
  - Description: Initiates user registration by sending an OTP.
  - Authentication: Not required.
  - Request Body: Schema reference to SignupDto.
  - Responses: 200 OK with message and email.
  - Validation: DTO validated via middleware.
  - Example Request: See OpenAPI components for field types and formats.
  - Example Response: See OpenAPI components for message and email fields.

- POST /auth/complete-signup
  - Description: Completes registration with credentials and returns JWT.
  - Authentication: Not required.
  - Request Body: Schema reference to CompleteSignupDto.
  - Responses: 201 Created with token and user object.
  - Validation: DTO validated via middleware.

- POST /auth/login
  - Description: Logs in the user and returns JWT.
  - Authentication: Not required.
  - Request Body: Schema reference to LoginDto.
  - Responses: 200 OK with token and user object.
  - Validation: DTO validated via middleware.

- POST /auth/forgot-password
  - Description: Sends an OTP for password reset.
  - Authentication: Not required.
  - Request Body: Schema reference to ForgotPasswordDto.
  - Responses: 200 OK with message.
  - Validation: DTO validated via middleware.

- POST /auth/reset-password
  - Description: Resets the user’s password using OTP.
  - Authentication: Not required.
  - Request Body: Schema reference to ResetPasswordDto.
  - Responses: 200 OK with message.
  - Validation: DTO validated via middleware.

Validation Rules
- Email format enforced.
- Password minimum/maximum length enforced in schema.
- Role/provider/social token included as optional fields.

Example Requests/Responses
- Refer to OpenAPI components for field types, formats, and examples.

Error Scenarios
- 400 Bad Request for invalid DTO.
- 401 Unauthorized for invalid credentials.
- 404 Not Found for non-existent resources.
- 500 Internal Server Error for unexpected failures.

Rate Limiting
- No explicit rate limiting configured for these endpoints.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L25-L137)
- [auth/route.ts](file://src/modules/auth/route.ts#L9-L18)

### User Management Endpoints (/user/*)
- Base Path: /user
- Mounted in: [user/route.ts](file://src/modules/user/route.ts#L1-L35)
- Global Security: Required.

Endpoints
- POST /user/onboarding
  - Description: Completes user onboarding with profile details.
  - Authentication: Required.
  - Request Body: Schema reference to OnboardingDTO.
  - Responses: 200 OK with message.
  - Validation: DTO validated via middleware.

- GET /user/details
  - Description: Retrieves current user details.
  - Authentication: Required.
  - Responses: 200 OK with user object fields.
  - Validation: None (no body).

- GET /user/details/{id}
  - Description: Retrieves user details by ID.
  - Authentication: Required.
  - Path Parameters: id (string, UUID).
  - Responses: 200 OK with user object fields.
  - Validation: None (no body).

- GET /user/history
  - Description: Lists user history with optional filters.
  - Authentication: Required.
  - Query Parameters:
    - page: integer
    - name: string
    - category: string
  - Responses: 200 OK with paginated results.
  - Validation: None (no body).

- GET /user/similar-faces
  - Description: Finds users with similar faces with optional filters.
  - Authentication: Required.
  - Query Parameters:
    - page: integer
    - interestedIn: string
    - minAge: integer
    - maxAge: integer
    - minHeight: integer
    - maxHeight: integer
  - Responses: 200 OK with results.
  - Validation: None (no body).

Validation Rules
- OnboardingDTO includes nested location, profile, and interests array with constraints.

Example Requests/Responses
- Refer to OpenAPI components for field types, formats, and examples.

Error Scenarios
- 400 Bad Request for invalid DTO or parameters.
- 401 Unauthorized for missing/invalid token.
- 404 Not Found for non-existent user.
- 500 Internal Server Error for unexpected failures.

Rate Limiting
- None explicitly configured.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L217-L334)
- [user/route.ts](file://src/modules/user/route.ts#L10-L17)
- [user/route.ts](file://src/modules/user/route.ts#L21-L29)

### OTP Verification Endpoints (/otp/*)
- Base Path: /otp
- Mounted in: [otp/route.ts](file://src/modules/otp/route.ts#L1-L48)
- Global Security: Not required.

Endpoints
- POST /otp/verify
  - Description: Verifies OTP for a given action.
  - Authentication: Not required.
  - Request Body: Schema reference to VerifyOtpDto.
  - Responses: 200 OK with message.
  - Validation: DTO validated via middleware.

- POST /otp/resend
  - Description: Resends OTP with rate limiting per user identifier.
  - Authentication: Not required.
  - Request Body: Schema reference to ResendOtpDto.
  - Responses: 200 OK with message.
  - Validation: DTO validated via middleware.
  - Rate Limit: 1 request per minute per user identifier.

Note: A test push notification endpoint exists for development/testing but is not part of the primary OTP flow.

Validation Rules
- VerifyOtpDto requires email/action/otp.
- ResendOtpDto requires email/action.

Example Requests/Responses
- Refer to OpenAPI components for field types, formats, and examples.

Error Scenarios
- 400 Bad Request for invalid DTO.
- 429 Too Many Requests during rate limit violation.
- 500 Internal Server Error for unexpected failures.

Rate Limiting Details
- Per-user rate limiter keyed by userId/email/phone; enforces 1 request per minute.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L139-L176)
- [otp/route.ts](file://src/modules/otp/route.ts#L22-L23)
- [otp/route.ts](file://src/modules/otp/route.ts#L8-L18)

### Chat Message Endpoints (/chat/message/*)
- Base Path: /message
- Mounted in: [chat/message/route.ts](file://src/modules/chat/message/route.ts#L1-L10)
- Global Security: Required.

Endpoints
- GET /chat/message/{conversationId}
  - Description: Retrieves messages for a conversation.
  - Authentication: Required.
  - Path Parameters: conversationId (string).
  - Responses: 200 OK with messages.
  - Validation: None (no body).

- DELETE /chat/message/{messageId}
  - Description: Deletes a message by ID.
  - Authentication: Required.
  - Path Parameters: messageId (string).
  - Responses: 200 OK with success indicator.
  - Validation: None (no body).

Validation Rules
- Path parameters are string identifiers.

Example Requests/Responses
- Refer to OpenAPI components for field types, formats, and examples.

Error Scenarios
- 400 Bad Request for invalid parameters.
- 401 Unauthorized for missing/invalid token.
- 404 Not Found for non-existent conversation/message.
- 500 Internal Server Error for unexpected failures.

Rate Limiting
- None explicitly configured.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L217-L334)
- [chat/message/route.ts](file://src/modules/chat/message/route.ts#L6-L7)

### Conversation Endpoints (/chat/conversation/*)
- Base Path: /conversation
- Mounted in: [chat/conversation/route.ts](file://src/modules/chat/conversation/route.ts#L1-L13)
- Global Security: Required.

Endpoints
- POST /chat/conversation/
  - Description: Creates a new conversation.
  - Authentication: Required.
  - Request Body: Schema reference to CreateConversationDto.
  - Responses: 200 OK with conversation details.
  - Validation: DTO validated via middleware.

- GET /chat/conversation/
  - Description: Lists conversations for the current user.
  - Authentication: Required.
  - Responses: 200 OK with conversations.
  - Validation: None (no body).

- DELETE /chat/conversation/{conversationId}
  - Description: Deletes a conversation by ID.
  - Authentication: Required.
  - Path Parameters: conversationId (string).
  - Responses: 200 OK with success indicator.
  - Validation: None (no body).

Validation Rules
- Path parameters are string identifiers.

Example Requests/Responses
- Refer to OpenAPI components for field types, formats, and examples.

Error Scenarios
- 400 Bad Request for invalid DTO or parameters.
- 401 Unauthorized for missing/invalid token.
- 404 Not Found for non-existent conversation.
- 500 Internal Server Error for unexpected failures.

Rate Limiting
- None explicitly configured.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L217-L334)
- [chat/conversation/route.ts](file://src/modules/chat/conversation/route.ts#L8-L10)

### Matching and Reaction Endpoints (/reaction/*)
- Base Path: /reaction
- Mounted in: [reaction/route.ts](file://src/modules/reaction/route.ts#L1-L12)
- Global Security: Required.

Endpoints
- POST /reaction/like
  - Description: Records a like reaction.
  - Authentication: Required.
  - Request Body: Schema reference to SaveLikeDto.
  - Responses: 200 OK with matched flag.
  - Validation: DTO validated via middleware.

- POST /reaction/dislike
  - Description: Records a dislike reaction.
  - Authentication: Required.
  - Request Body: Schema reference to SaveDislikeDto.
  - Responses: 200 OK with success indicator.
  - Validation: DTO validated via middleware.

Validation Rules
- SaveLikeDto and SaveDislikeDto require receiver ID, match score, and variant/type.

Example Requests/Responses
- Refer to OpenAPI components for field types, formats, and examples.

Error Scenarios
- 400 Bad Request for invalid DTO.
- 401 Unauthorized for missing/invalid token.
- 404 Not Found for non-existent user.
- 500 Internal Server Error for unexpected failures.

Rate Limiting
- None explicitly configured.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L375-L412)
- [reaction/route.ts](file://src/modules/reaction/route.ts#L8-L9)

### Preference Endpoints (/dating-preference/*, /lifestyle-preference/*)
- Base Path: /dating-preference and /lifestyle-preference
- Mounted in: [dating-preference/route.ts](file://src/modules/dating-preference/route.ts#L1-L11), [lifestyle-preference/route.ts](file://src/modules/lifestyle-preference/route.ts#L1-L15)
- Global Security: Required.

Endpoints
- POST /dating-preference/
  - Description: Saves dating preferences.
  - Authentication: Required.
  - Request Body: Schema reference to DatingPreferenceDTO.
  - Responses: 200 OK with message.
  - Validation: DTO validated via middleware.

- POST /lifestyle-preference/
  - Description: Saves lifestyle preferences.
  - Authentication: Required.
  - Request Body: Schema reference to LifestylePreferenceDTO.
  - Responses: 200 OK with message.
  - Validation: DTO validated via middleware.

Validation Rules
- DatingPreferenceDTO enforces age range boundaries.
- LifestylePreferenceDTO captures lifestyle attributes.

Example Requests/Responses
- Refer to OpenAPI components for field types, formats, and examples.

Error Scenarios
- 400 Bad Request for invalid DTO.
- 401 Unauthorized for missing/invalid token.
- 500 Internal Server Error for unexpected failures.

Rate Limiting
- None explicitly configured.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L414-L451)
- [dating-preference/route.ts](file://src/modules/dating-preference/route.ts#L8-L8)
- [lifestyle-preference/route.ts](file://src/modules/lifestyle-preference/route.ts#L11-L11)

### Blocking Endpoints (/block-user/*)
- Base Path: /block-user
- Mounted in: [blocked-user/route.ts](file://src/modules/blocked-user/route.ts#L1-L12)
- Global Security: Required.

Endpoints
- POST /block-user/
  - Description: Blocks another user.
  - Authentication: Required.
  - Request Body: Schema reference to BlockUserDto.
  - Responses: 201 Created with message.
  - Validation: DTO validated via middleware.

- PATCH /block-user/unblock
  - Description: Unblocks a previously blocked user.
  - Authentication: Required.
  - Request Body: Schema reference to UnblockUserDto.
  - Responses: 200 OK with message.
  - Validation: DTO validated via middleware.

Validation Rules
- BlockUserDto and UnblockUserDto require a valid user ID.

Example Requests/Responses
- Refer to OpenAPI components for field types, formats, and examples.

Error Scenarios
- 400 Bad Request for invalid DTO.
- 401 Unauthorized for missing/invalid token.
- 404 Not Found for non-existent user.
- 500 Internal Server Error for unexpected failures.

Rate Limiting
- None explicitly configured.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L178-L215)
- [blocked-user/route.ts](file://src/modules/blocked-user/route.ts#L8-L9)

### User Profile Endpoints (/user-profile/*)
- Base Path: /user-profile
- Mounted in: [user-profile/route.ts](file://src/modules/user-profile/route.ts#L1-L15)
- Global Security: Required.

Endpoints
- PATCH /user-profile/personal-details
  - Description: Updates personal details.
  - Authentication: Required.
  - Request Body: Schema reference to PersonalDetailsDTO.
  - Responses: 200 OK with message.
  - Validation: DTO validated via middleware.

Validation Rules
- PersonalDetailsDTO includes arrays and numeric fields with constraints.

Example Requests/Responses
- Refer to OpenAPI components for field types, formats, and examples.

Error Scenarios
- 400 Bad Request for invalid DTO.
- 401 Unauthorized for missing/invalid token.
- 500 Internal Server Error for unexpected failures.

Rate Limiting
- None explicitly configured.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L335-L353)
- [user-profile/route.ts](file://src/modules/user-profile/route.ts#L8-L12)

### Prompt Endpoints (/prompt/*, /user-prompt/*)
- Base Path: /prompt and /user-prompt
- Mounted in: [prompt/route.ts](file://src/modules/prompt/route.ts#L1-L9), [user-prompt/route.ts](file://src/modules/user-prompt/route.ts#L1-L11)
- Global Security: Required.

Endpoints
- GET /prompt/all
  - Description: Retrieves all prompts.
  - Authentication: Required.
  - Responses: 200 OK with prompts.
  - Validation: None (no body).

- POST /user-prompt/
  - Description: Saves user-selected prompts.
  - Authentication: Required.
  - Request Body: Schema reference to SavePromptDTO.
  - Responses: 200 OK with message.
  - Validation: DTO validated via middleware.

Validation Rules
- SavePromptDTO enforces minimum items and answer length constraints.

Example Requests/Responses
- Refer to OpenAPI components for field types, formats, and examples.

Error Scenarios
- 400 Bad Request for invalid DTO.
- 401 Unauthorized for missing/invalid token.
- 500 Internal Server Error for unexpected failures.

Rate Limiting
- None explicitly configured.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L355-L373)
- [prompt/route.ts](file://src/modules/prompt/route.ts#L6-L6)
- [user-prompt/route.ts](file://src/modules/user-prompt/route.ts#L8-L8)

### System Endpoints (/remove-user/*)
- Base Path: /remove-user
- Mounted in: [removed-user/route.ts](file://src/modules/removed-user/route.ts#L1-L11)
- Global Security: Required.

Endpoints
- POST /remove-user/
  - Description: Removes a user account.
  - Authentication: Required.
  - Request Body: Schema reference to RemoveUserDto.
  - Responses: 201 Created with message.
  - Validation: DTO validated via middleware.

Validation Rules
- RemoveUserDto requires a valid user ID.

Example Requests/Responses
- Refer to OpenAPI components for field types, formats, and examples.

Error Scenarios
- 400 Bad Request for invalid DTO.
- 401 Unauthorized for missing/invalid token.
- 404 Not Found for non-existent user.
- 500 Internal Server Error for unexpected failures.

Rate Limiting
- None explicitly configured.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L453-L471)
- [removed-user/route.ts](file://src/modules/removed-user/route.ts#L8-L8)

## Dependency Analysis
The API depends on:
- Express routing and middleware stack.
- Global authentication and authorization middleware.
- DTO validation middleware.
- Feature-specific route modules.

```mermaid
graph TB
APP["src/app.ts"] --> AUTHMW["Auth Middleware"]
APP --> ROUTES["Feature Routes"]
ROUTES --> AUTH["/auth/*"]
ROUTES --> USER["/user/*"]
ROUTES --> OTP["/otp/*"]
ROUTES --> MSG["/message/*"]
ROUTES --> CONV["/conversation/*"]
ROUTES --> REACT["/reaction/*"]
ROUTES --> PREF1["/dating-preference/*"]
ROUTES --> PREF2["/lifestyle-preference/*"]
ROUTES --> BLOCK["/block-user/*"]
ROUTES --> PROFILE["/user-profile/*"]
ROUTES --> PROMPT["/prompt/*"]
ROUTES --> UPROMPT["/user-prompt/*"]
ROUTES --> REMOVE["/remove-user/*"]
```

**Diagram sources**
- [app.ts](file://src/app.ts#L24-L67)
- [auth/route.ts](file://src/modules/auth/route.ts#L1-L21)
- [user/route.ts](file://src/modules/user/route.ts#L1-L35)
- [otp/route.ts](file://src/modules/otp/route.ts#L1-L48)
- [chat/message/route.ts](file://src/modules/chat/message/route.ts#L1-L10)
- [chat/conversation/route.ts](file://src/modules/chat/conversation/route.ts#L1-L13)
- [reaction/route.ts](file://src/modules/reaction/route.ts#L1-L12)
- [dating-preference/route.ts](file://src/modules/dating-preference/route.ts#L1-L11)
- [lifestyle-preference/route.ts](file://src/modules/lifestyle-preference/route.ts#L1-L15)
- [blocked-user/route.ts](file://src/modules/blocked-user/route.ts#L1-L12)
- [user-profile/route.ts](file://src/modules/user-profile/route.ts#L1-L15)
- [prompt/route.ts](file://src/modules/prompt/route.ts#L1-L9)
- [user-prompt/route.ts](file://src/modules/user-prompt/route.ts#L1-L11)
- [removed-user/route.ts](file://src/modules/removed-user/route.ts#L1-L11)

**Section sources**
- [app.ts](file://src/app.ts#L24-L67)

## Performance Considerations
- Global middleware overhead: Authentication and authorization are applied to all routes; ensure efficient token validation and caching where applicable.
- Rate limiting: OTP resend endpoint applies per-user rate limiting; consider similar protections for sensitive endpoints.
- Pagination: User history and similar faces endpoints accept pagination parameters; implement cursor-based pagination for large datasets.
- Caching: Consider caching frequently accessed data (e.g., prompts, preferences) to reduce database load.
- Concurrency: Chat message and conversation endpoints should leverage database transactions and optimistic concurrency controls.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common Issues and Remedies
- Authentication Failures
  - Symptom: 401 Unauthorized responses.
  - Cause: Missing or invalid Bearer token.
  - Fix: Ensure the Authorization header includes a valid JWT.

- Validation Errors
  - Symptom: 400 Bad Request with schema violations.
  - Cause: Missing or invalid fields according to DTO schemas.
  - Fix: Review OpenAPI components for required fields, formats, and constraints.

- Rate Limit Exceeded
  - Symptom: 429 Too Many Requests on OTP resend.
  - Cause: Exceeded per-minute limit per user identifier.
  - Fix: Wait for the cooldown period or adjust client-side retry logic.

- Resource Not Found
  - Symptom: 404 Not Found for user/conversation/message.
  - Cause: Invalid ID or resource deleted.
  - Fix: Verify IDs and ensure resources exist.

- Internal Errors
  - Symptom: 500 Internal Server Error.
  - Cause: Unexpected server-side failure.
  - Fix: Check server logs and Sentry integration for error traces.

**Section sources**
- [otp/route.ts](file://src/modules/otp/route.ts#L8-L18)
- [openapi.yaml](file://openapi.yaml#L493-L497)

## Conclusion
This documentation consolidates the Look-A-Like Match REST API endpoints, their schemas, and operational characteristics. By adhering to the documented request/response formats, validation rules, and security requirements, clients can integrate reliably with the platform. Apply the recommended performance and troubleshooting practices to maintain robustness and scalability.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### OpenAPI Security Scheme
- Name: bearerAuth
- Type: http
- Scheme: bearer
- Bearer Format: JWT
- Applied Globally: Yes

**Section sources**
- [openapi.yaml](file://openapi.yaml#L493-L497)

### Endpoint Summary Table
- Authentication: /auth/*
  - Methods: POST
  - Paths: /auth/signup, /auth/complete-signup, /auth/login, /auth/forgot-password, /auth/reset-password
  - Security: Not required (except global JWT enforcement)
  - DTOs: SignupDto, CompleteSignupDto, LoginDto, ForgotPasswordDto, ResetPasswordDto

- User Management: /user/*
  - Methods: GET, POST, PUT
  - Paths: /user/onboarding, /user/details, /user/details/{id}, /user/history, /user/similar-faces, /user/pictures/upload, /user/verify
  - Security: Required
  - DTOs: OnboardingDTO

- OTP: /otp/*
  - Methods: POST
  - Paths: /otp/verify, /otp/resend
  - Security: Not required
  - DTOs: VerifyOtpDto, ResendOtpDto
  - Rate Limit: 1 per minute per user identifier

- Chat Message: /chat/message/*
  - Methods: GET, DELETE
  - Paths: /chat/message/{conversationId}, /chat/message/{messageId}
  - Security: Required

- Conversation: /chat/conversation/*
  - Methods: POST, GET, DELETE
  - Paths: /chat/conversation/, /chat/conversation/{conversationId}
  - Security: Required

- Reaction: /reaction/*
  - Methods: POST
  - Paths: /reaction/like, /reaction/dislike
  - Security: Required
  - DTOs: SaveLikeDto, SaveDislikeDto

- Preferences: /dating-preference/*, /lifestyle-preference/*
  - Methods: POST
  - Paths: /dating-preference/, /lifestyle-preference/
  - Security: Required
  - DTOs: DatingPreferenceDTO, LifestylePreferenceDTO

- Blocking: /block-user/*
  - Methods: POST, PATCH
  - Paths: /block-user/, /block-user/unblock
  - Security: Required
  - DTOs: BlockUserDto, UnblockUserDto

- User Profile: /user-profile/*
  - Methods: PATCH
  - Paths: /user-profile/personal-details
  - Security: Required
  - DTOs: PersonalDetailsDTO

- Prompt: /prompt/*, /user-prompt/*
  - Methods: GET, POST
  - Paths: /prompt/all, /user-prompt/
  - Security: Required
  - DTOs: SavePromptDTO

- System: /remove-user/*
  - Methods: POST
  - Paths: /remove-user/
  - Security: Required
  - DTOs: RemoveUserDto

**Section sources**
- [openapi.yaml](file://openapi.yaml#L23-L491)
- [auth/route.ts](file://src/modules/auth/route.ts#L9-L18)
- [user/route.ts](file://src/modules/user/route.ts#L10-L29)
- [otp/route.ts](file://src/modules/otp/route.ts#L22-L23)
- [chat/message/route.ts](file://src/modules/chat/message/route.ts#L6-L7)
- [chat/conversation/route.ts](file://src/modules/chat/conversation/route.ts#L8-L10)
- [reaction/route.ts](file://src/modules/reaction/route.ts#L8-L9)
- [dating-preference/route.ts](file://src/modules/dating-preference/route.ts#L8-L8)
- [lifestyle-preference/route.ts](file://src/modules/lifestyle-preference/route.ts#L11-L11)
- [blocked-user/route.ts](file://src/modules/blocked-user/route.ts#L8-L9)
- [user-profile/route.ts](file://src/modules/user-profile/route.ts#L8-L12)
- [prompt/route.ts](file://src/modules/prompt/route.ts#L6-L6)
- [user-prompt/route.ts](file://src/modules/user-prompt/route.ts#L8-L8)
- [removed-user/route.ts](file://src/modules/removed-user/route.ts#L8-L8)