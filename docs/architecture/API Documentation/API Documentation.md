# API Documentation

<cite>
**Referenced Files in This Document**
- [openapi.yaml](../../../openapi.yaml)
- [app.ts](../../../src/app.ts)
- [server.ts](../../../src/server.ts)
- [auth.route.ts](../../../src/modules/auth/route.ts)
- [auth.controller.ts](../../../src/modules/auth/controller.ts)
- [auth.middleware.ts](../../../src/middlewares/auth.middleware.ts)
- [chat.socket.ts](../../../src/modules/chat/socket.ts)
- [chat.events.index.ts](../../../src/modules/chat/events/index.ts)
- [chat.conversation.route.ts](../../../src/modules/chat/conversation/route.ts)
- [reaction.route.ts](../../../src/modules/reaction/route.ts)
- [dating.preference.route.ts](../../../src/modules/dating-preference/route.ts)
- [admin.route.ts](../../../src/modules/admin/route.ts)
- [notification.route.ts](../../../src/modules/notification/route.ts)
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

This document provides comprehensive API documentation for the LAL platform, derived from the OpenAPI specification and the backend codebase. It covers REST endpoints for authentication, user management, chat messaging, notifications, and admin functions, along with WebSocket endpoints for real-time communication. It also documents authentication requirements, request/response schemas, parameter validation, error handling, rate limiting considerations, security posture, and operational guidance.

## Project Structure

The API surface is organized by Express routes grouped under logical namespaces. The server initializes HTTP routes and WebSocket connections, applies authentication and authorization middleware, and exposes endpoints for core features.

```mermaid
graph TB
Server["HTTP Server<br/>src/server.ts"] --> App["Express App<br/>src/app.ts"]
App --> RoutesAuth["Auth Routes<br/>src/modules/auth/route.ts"]
App --> RoutesUser["User Routes<br/>src/modules/user/route*"]
App --> RoutesChat["Chat Routes<br/>src/modules/chat/*"]
App --> RoutesReaction["Reaction Routes<br/>src/modules/reaction/route.ts"]
App --> RoutesPref["Preferences Routes<br/>src/modules/dating-preference/route.ts<br/>src/modules/lifestyle-preference/route.ts"]
App --> RoutesAdmin["Admin Routes<br/>src/modules/admin/route.ts"]
App --> RoutesNotif["Notification Routes<br/>src/modules/notification/route.ts"]
Server --> Socket["WebSocket Server<br/>src/modules/chat/socket.ts"]
```

**Diagram sources**

- [server.ts:19-39](../../../src/server.ts#L19-L39)
- [app.ts:50-71](../../../src/app.ts#L50-L71)
- [auth.route.ts:1-30](../../../src/modules/auth/route.ts#L1-L30)
- [chat.socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)

**Section sources**

- [server.ts:19-39](../../../src/server.ts#L19-L39)
- [app.ts:50-71](../../../src/app.ts#L50-L71)

## Core Components

- REST API: Implemented via Express routers mounted under base paths such as /auth, /user, /otp, /reaction, /conversation, /notification, /admin, etc.
- Authentication: JWT-based bearer tokens validated by middleware; public routes excluded from auth checks.
- Authorization: Role-based enforcement (admin vs user) for protected routes.
- Real-time Messaging: WebSocket server with typed events for chat and activity status.

Key OpenAPI-managed elements:

- Base servers and security scheme (bearer JWT).
- Tagged endpoints across Auth, Users, OTP, Prompt, Reaction, Chat, Preferences, Block, and System.
- Request/response schemas defined centrally under components.

**Section sources**

- [openapi.yaml:1-13](../../../openapi.yaml#L1-L13)
- [openapi.yaml:23-492](../../../openapi.yaml#L23-L492)
- [auth.middleware.ts:112-225](../../../src/middlewares/auth.middleware.ts#L112-L225)

## Architecture Overview

The runtime architecture integrates HTTP endpoints and WebSocket channels. Authentication middleware validates tokens and attaches user context; authorization middleware enforces role-based access. WebSocket connections are established separately and rely on prior authentication.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Server as "HTTP Server<br/>src/server.ts"
participant App as "Express App<br/>src/app.ts"
participant MW as "Auth & Authorize<br/>src/middlewares/auth.middleware.ts"
participant Ctrl as "Controller<br/>src/modules/*"
participant WS as "Socket.IO<br/>src/modules/chat/socket.ts"
Client->>Server : "HTTP request"
Server->>App : "Pass request"
App->>MW : "Authenticate & Authorize"
MW-->>App : "Attach user context"
App->>Ctrl : "Dispatch to handler"
Ctrl-->>Client : "HTTP response"
Client->>WS : "WebSocket connect"
WS-->>Client : "Events : join-conversation, send-message, etc."
```

**Diagram sources**

- [server.ts:21-23](../../../src/server.ts#L21-L23)
- [app.ts:47-48](../../../src/app.ts#L47-L48)
- [auth.middleware.ts:112-225](../../../src/middlewares/auth.middleware.ts#L112-L225)
- [chat.socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)

## Detailed Component Analysis

### Authentication Endpoints

- Base Path: /auth
- Public endpoints (no bearer required):
  - POST /auth/signup
  - POST /auth/complete-signup
  - POST /auth/login
  - POST /auth/logout
  - POST /auth/forgot-password
  - POST /auth/reset-password
- Protected endpoints (requires Bearer JWT):
  - None explicitly listed in OpenAPI for /auth beyond public actions shown.
- Authentication flow:
  - Clients send credentials to /auth/login to receive a JWT.
  - Subsequent requests include Authorization: Bearer <token>.
- Security:
  - JWT secret is required; middleware returns 500 if not configured.
  - Token verification failure yields 401.

OpenAPI Schemas:

- LoginDto, CompleteSignupDto, ForgotPasswordDto, ResetPasswordDto, LogoutDto.

Response examples:

- Login returns token and user object.
- Complete signup returns token and user.
- Forgot password returns a message indicating OTP sent.
- Reset password returns a message indicating successful update.

Validation rules:

- Email format enforced.
- Password length constraints for sign-up.
- Role/provider/socialToken fields supported for login variants.

Rate limiting:

- Forgot password route has a dedicated limiter applied in routing but commented out in current code.

**Section sources**

- [openapi.yaml:25-137](../../../openapi.yaml#L25-L137)
- [auth.route.ts:16-27](../../../src/modules/auth/route.ts#L16-L27)
- [auth.controller.ts:7-103](../../../src/modules/auth/controller.ts#L7-L103)
- [auth.middleware.ts:112-183](../../../src/middlewares/auth.middleware.ts#L112-L183)

### OTP Endpoints

- Base Path: /otp
- POST /otp/verify
  - Verifies OTP for a given action and email.
- POST /otp/resend
  - Resends OTP for a given action and email.
- Schemas: VerifyOtpDto, ResendOtpDto.

Validation rules:

- Action and OTP numeric fields.
- Email format enforced.

**Section sources**

- [openapi.yaml:139-176](../../../openapi.yaml#L139-L176)
- [app.ts:4-5](../../../src/app.ts#L4-L5)

### User Management Endpoints

- Base Path: /user
- POST /user/onboarding
  - Saves onboarding details (location, profile, interests).
- GET /user/details
  - Retrieves current user details.
- GET /user/details/{id}
  - Retrieves another user’s details by ID.
- GET /user/history
  - Query params: page, name, category.
- GET /user/similar-faces
  - Query params: page, interestedIn, minAge, maxAge, minHeight, maxHeight.
- Base Path: /user-profile
- PATCH /user-profile/personal-details
  - Updates personal details (bodyType, relationshipStatus, childrenPreference, height, unit, languages).
- Base Path: /user-prompt
- POST /user-prompt
  - Saves prompt answers with constraints on item count and answer length.

Validation rules:

- Onboarding DTO enforces nested structure and field lengths.
- Personal details supports arrays and numeric fields.
- Prompt answers enforce UUID per item and max length.

**Section sources**

- [openapi.yaml:217-373](../../../openapi.yaml#L217-L373)
- [app.ts:13-16](../../../src/app.ts#L13-L16)

### Reaction Endpoints

- Base Path: /reaction
- POST /reaction/like
  - Requires SaveLikeDto (receiverId, matchScore, variant).
- POST /reaction/dislike
  - Requires SaveDislikeDto (receiverId, matchScore, variant).
- Responses indicate match outcome or success.

Validation rules:

- UUID format for receiverId.
- Numeric matchScore.
- Variant enumeration implied by request body.

**Section sources**

- [openapi.yaml:375-412](../../../openapi.yaml#L375-L412)
- [reaction.route.ts:8-9](../../../src/modules/reaction/route.ts#L8-L9)

### Preferences Endpoints

- Base Path: /dating-preference
  - POST /dating-preference with DatingPreferenceDTO (minAge, maxAge, interestedIn, lookingFor).
- Base Path: /lifestyle-preference
  - POST /lifestyle-preference with LifestylePreferenceDTO (smoking, politicalViews, diet, workoutRoutine).

Validation rules:

- Age boundaries enforced.
- Controlled vocabulary for preference fields.

**Section sources**

- [openapi.yaml:414-451](../../../openapi.yaml#L414-L451)
- [dating.preference.route.ts:8](../../../src/modules/dating-preference/route.ts#L8)

### Block/Removed System Endpoints

- Base Path: /block-user
  - POST /block-user with BlockUserDto (blockedId).
  - PATCH /block-user/unblock with UnblockUserDto (blockedId).
- Base Path: /remove-user
  - POST /remove-user with RemoveUserDto (removedId).

Validation rules:

- UUID format for blockedId and removedId.

**Section sources**

- [openapi.yaml:178-215](../../../openapi.yaml#L178-L215)
- [app.ts:13-14](../../../src/app.ts#L13-L14)

### Admin Endpoints

- Base Path: /admin
- GET /admin/dashboard/stats
- GET /admin/user/all
- PATCH /admin/user/:userId/suspend
- PATCH /admin/user/:userId/unsuspend/:reportId
- POST /admin/announcement with AnnouncementDto
- GET /admin/announcement/all
- DELETE /admin/announcement/:id
- GET /admin/prompt/all
- POST /admin/prompt with PromptDto
- PUT /admin/prompt/:id with PromptDto
- DELETE /admin/prompt/:id
- GET /admin/report/all

Validation rules:

- PromptDto enforces question length constraints.
- Path parameters and query parameters used as needed.

**Section sources**

- [openapi.yaml:452-491](../../../openapi.yaml#L452-L491)
- [admin.route.ts:9-29](../../../src/modules/admin/route.ts#L9-L29)

### Notification Endpoints

- Base Path: /notification
- GET /notification/all
  - Returns paginated notifications for the authenticated user.

**Section sources**

- [openapi.yaml:216-216](../../../openapi.yaml#L216-L216)
- [notification.route.ts:6](../../../src/modules/notification/route.ts#L6)

### WebSocket Endpoints (Real-Time)

- Transport: WebSocket only (no upgrades).
- Connection lifecycle:
  - Initialize Socket.IO with CORS and buffer limits.
  - Enforce authentication and payload size middleware.
  - On connect: mark user online, register handlers, set disconnect/error handlers.
- Events:
  - join-conversation: payload includes conversationId; emits conversation-seen to room.
  - leave-conversation: leaves the room.
  - start-typing: validates blocking/removal state; emits typing indicators to room.
  - stop-typing: stops typing indicator.
  - send-message: validates blocking/removal state; delivers to room or triggers push notification queue if user offline.
  - message-seen: marks message as seen and emits status to room.
  - delete-message: deletes message and broadcasts deletion to room.
  - error-message: emits standardized error messages to client.
- Payloads and types are defined in chat types and enforced by event handlers.

```mermaid
sequenceDiagram
participant Client as "Client"
participant IO as "Socket.IO Server<br/>src/modules/chat/socket.ts"
participant Handler as "SocketEventHandler<br/>src/modules/chat/events/index.ts"
Client->>IO : "connect (authenticated)"
IO->>Handler : "registerHandlers(socket)"
Client->>Handler : "join-conversation {conversationId}"
Handler-->>Client : "conversation-seen {success, conversationId}"
Client->>Handler : "send-message {content, receiverId, conversationId}"
Handler-->>Client : "acknowledge {success, timestamp}"
Handler-->>OtherClients : "new-message {messageData, media}"
```

**Diagram sources**

- [chat.socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)
- [chat.events.index.ts:35-67](../../../src/modules/chat/events/index.ts#L35-L67)
- [chat.events.index.ts:123-181](../../../src/modules/chat/events/index.ts#L123-L181)

**Section sources**

- [chat.socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)
- [chat.events.index.ts:30-214](../../../src/modules/chat/events/index.ts#L30-L214)

### Conversation Management Endpoints

- Base Path: /conversation
- POST /conversation/ with CreateConversationDto
- GET /conversation/ by userId
- DELETE /conversation/:conversationId

These endpoints integrate with WebSocket rooms to manage chat sessions.

**Section sources**

- [openapi.yaml:216-216](../../../openapi.yaml#L216-L216)
- [chat.conversation.route.ts:8-10](../../../src/modules/chat/conversation/route.ts#L8-L10)

## Dependency Analysis

- Routing and middleware:
  - app.ts mounts all route modules and applies authentication/authorization middleware globally.
  - auth.middleware.ts defines public/admin exemptions and enforces JWT verification and role checks.
- WebSocket:
  - server.ts initializes Socket.IO and delegates to chat.socket.ts.
  - chat.events.index.ts orchestrates room joins, typing, message delivery, and notifications.
- OpenAPI:
  - openapi.yaml centralizes endpoint definitions, schemas, and security.

```mermaid
graph LR
OpenAPI["OpenAPI Spec<br/>openapi.yaml"] --> Routes["Express Routes<br/>src/modules/*/route.ts"]
Routes --> Controller["Controllers<br/>src/modules/*/controller.ts"]
Controller --> Service["Services<br/>src/modules/*/service.ts"]
AppFile["Express App<br/>src/app.ts"] --> Routes
AppFile --> MW["Auth Middleware<br/>src/middlewares/auth.middleware.ts"]
ServerFile["Server<br/>src/server.ts"] --> Socket["Socket.IO<br/>src/modules/chat/socket.ts"]
Socket --> Events["Event Handlers<br/>src/modules/chat/events/index.ts"]
```

**Diagram sources**

- [openapi.yaml:23-492](../../../openapi.yaml#L23-L492)
- [app.ts:50-71](../../../src/app.ts#L50-L71)
- [auth.middleware.ts:112-225](../../../src/middlewares/auth.middleware.ts#L112-L225)
- [server.ts:21-23](../../../src/server.ts#L21-L23)
- [chat.socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)
- [chat.events.index.ts:21-33](../../../src/modules/chat/events/index.ts#L21-L33)

**Section sources**

- [app.ts:50-71](../../../src/app.ts#L50-L71)
- [auth.middleware.ts:112-225](../../../src/middlewares/auth.middleware.ts#L112-L225)
- [server.ts:21-23](../../../src/server.ts#L21-L23)

## Performance Considerations

- WebSocket:
  - Max payload size configured to balance throughput and safety.
  - Ping/Pong intervals tuned to maintain connectivity without overhead.
  - Locked transport to WebSocket to avoid mid-session upgrade churn.
- HTTP:
  - Centralized middleware applies auth/authorize once per request.
  - Consider adding rate limiting for sensitive endpoints (e.g., login/forgot-password) if not using external WAF.
- Caching:
  - Blocked/removed checks leverage caches/services to reduce DB load during chat operations.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- 401 Unauthorized:
  - Missing or malformed Authorization header; ensure Bearer <token> is sent.
- 403 Forbidden:
  - Account suspended or insufficient permissions; verify user role and subscription status exemptions.
- 500 JWT Secret Not Configured:
  - Server misconfiguration; ensure JWT secret is present in environment.
- WebSocket Connection Errors:
  - Authentication failure emits error and disconnects; confirm pre-authentication steps.
  - Room join failures emit error-message; inspect conversationId and permissions.

Operational checks:

- Health endpoint: GET /health returns environment status.
- Ensure database and Redis are reachable; server initialization depends on these.

**Section sources**

- [auth.middleware.ts:120-182](../../../src/middlewares/auth.middleware.ts#L120-L182)
- [chat.socket.ts:70-100](../../../src/modules/chat/socket.ts#L70-L100)
- [app.ts:42-44](../../../src/app.ts#L42-L44)

## Conclusion

The LAL API provides a robust REST surface with JWT-based authentication and authorization, complemented by a real-time WebSocket layer for chat. The OpenAPI specification consolidates endpoint definitions, schemas, and security, while the Express and Socket.IO stacks implement the runtime behavior. Adhering to the documented schemas, authentication requirements, and operational guidance ensures reliable integration and performance.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Versioning Strategy

- OpenAPI version is declared; no explicit versioned base paths observed in current routes.
- Recommendations:
  - Use semantic versioning (e.g., /v1/) and keep backward-compatible changes.
  - Introduce Deprecation headers and Sunset headers for endpoint lifecycles.

[No sources needed since this section provides general guidance]

### Rate Limiting Policies

- Current code includes a dedicated limiter for forgot-password; it is currently commented out in routing.
- Recommendations:
  - Enable and tune per-endpoint limits.
  - Apply sliding window or token bucket strategies.
  - Distinguish between public and authenticated endpoints.

[No sources needed since this section provides general guidance]

### Security Considerations

- Transport:
  - HTTPS recommended in production environments.
- Authentication:
  - Store JWT secrets securely; rotate periodically.
  - Validate token claims (issuer, audience, expiry).
- Authorization:
  - Enforce role checks for admin-only endpoints.
- Input Validation:
  - DTO schemas define constraints; apply strict validation at ingress.
- WebSocket:
  - Enforce authentication before registering handlers.
  - Monitor payload sizes and enforce timeouts.

[No sources needed since this section provides general guidance]

### Practical Examples and Integration Patterns

- Authentication flow:
  - POST /auth/signup -> POST /otp/verify -> POST /auth/complete-signup -> POST /auth/login -> subsequent calls with Bearer token.
- Chat flow:
  - Establish WebSocket connection, join-conversation, send-message, react to typing and seen events.
- Admin operations:
  - Use /admin endpoints after authenticating as admin; manage prompts, announcements, and users.

[No sources needed since this section provides general guidance]

### Testing Strategies

- Unit/integration tests for controllers/services.
- Contract tests against OpenAPI spec.
- Load testing for WebSocket and HTTP endpoints.
- End-to-end scenarios covering auth, chat, and admin flows.

[No sources needed since this section provides general guidance]

### Client Implementation Guidelines

- Use bearer tokens for authenticated requests.
- Implement retry/backoff for transient errors.
- Subscribe to WebSocket rooms upon joining conversations.
- Respect rate limits and handle 429 responses gracefully.

[No sources needed since this section provides general guidance]

### Performance Optimization Recommendations

- HTTP:
  - Enable compression and caching where appropriate.
  - Use pagination for list endpoints.
- WebSocket:
  - Batch events when possible.
  - Monitor memory and connection counts; scale horizontally.

[No sources needed since this section provides general guidance]

### API Changelog and Migration Notes

- Review OpenAPI version increments for breaking/non-breaking changes.
- Maintain backward-compatible schemas and deprecate fields with clear timelines.
- Provide migration guides for DTO changes and endpoint renames.

[No sources needed since this section provides general guidance]
