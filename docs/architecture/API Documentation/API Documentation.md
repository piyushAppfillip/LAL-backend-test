# API Documentation

<cite>
**Referenced Files in This Document**
- [openapi.yaml](file://openapi.yaml)
- [app.ts](file://src/app.ts)
- [server.ts](file://src/server.ts)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts)
- [socket.ts](file://src/modules/chat/socket.ts)
- [middleware.ts](file://src/modules/chat/middleware.ts)
- [events/index.ts](file://src/modules/chat/events/index.ts)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts)
- [events/conversation.event.ts](file://src/modules/chat/events/conversation.event.ts)
- [events/user-activity-status.event.ts](file://src/modules/chat/events/user-activity-status.event.ts)
- [controller.ts](file://src/modules/auth/controller.ts)
- [controller.ts](file://src/modules/user/controller.ts)
- [controller.ts](file://src/modules/chat/conversation/controller.ts)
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
This document provides comprehensive API documentation for the Look-A-Like Match platform. It covers RESTful endpoints, WebSocket connections, and real-time messaging interfaces. It also documents the OpenAPI specification, endpoint categorization, authentication, rate limiting considerations, error handling, and practical client implementation guidance.

## Project Structure
The API is implemented as an Express server with modular route registration and a Socket.IO real-time layer. The server initializes HTTP routes and WebSocket handlers, integrates middleware for authentication and authorization, and connects to external systems (database, Redis, message queues).

```mermaid
graph TB
Client["Client Application"] --> Express["Express App<br/>src/app.ts"]
Express --> AuthMW["Auth Middleware<br/>src/middlewares/auth.middleware.ts"]
Express --> Routes["Registered Routes<br/>src/app.ts"]
Routes --> Controllers["Controllers<br/>modules/*/controller.ts"]
Express --> HTTPServer["HTTP Server<br/>src/server.ts"]
HTTPServer --> SocketIO["Socket.IO Server<br/>src/modules/chat/socket.ts"]
SocketIO --> Events["Socket Event Handlers<br/>src/modules/chat/events/index.ts"]
```

**Diagram sources**
- [app.ts](file://src/app.ts#L24-L67)
- [server.ts](file://src/server.ts#L18-L36)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L172)
- [socket.ts](file://src/modules/chat/socket.ts#L26-L87)
- [events/index.ts](file://src/modules/chat/events/index.ts#L26-L164)

**Section sources**
- [app.ts](file://src/app.ts#L1-L68)
- [server.ts](file://src/server.ts#L1-L37)

## Core Components
- REST API: Implemented via Express routes registered under base paths such as /auth, /user, /otp, /reaction, /dating-preference, /lifestyle-preference, /user-profile, /user-prompt, /conversation, /message, /block-user, /remove-user, /notification, and /subscription.
- Authentication: Bearer JWT tokens required for protected routes; public routes include authentication and OTP endpoints.
- Real-time API: Socket.IO server with typed events for conversations, typing indicators, message sending, seen/delivered status, and user activity broadcasting.

**Section sources**
- [openapi.yaml](file://openapi.yaml#L23-L491)
- [app.ts](file://src/app.ts#L47-L62)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L57-L77)

## Architecture Overview
The system separates concerns across Express routes, controllers, and Socket.IO event handlers. Controllers orchestrate domain logic and return standardized responses. Socket.IO manages real-time interactions with authentication and payload-size middleware.

```mermaid
sequenceDiagram
participant C as "Client"
participant S as "Express Server<br/>src/app.ts"
participant MW as "Auth Middleware<br/>src/middlewares/auth.middleware.ts"
participant CTRL as "Controller<br/>modules/*/controller.ts"
participant WS as "Socket.IO<br/>src/modules/chat/socket.ts"
C->>S : HTTP Request (with Authorization : Bearer)
S->>MW : Authenticate and Authorize
MW-->>S : Attach user context
S->>CTRL : Route to controller
CTRL-->>C : HTTP Response
C->>WS : WebSocket Connect (with token)
WS->>WS : Auth and Payload Size Middleware
WS-->>C : Connection Established
C->>WS : Events (e.g., send-message, join-conversation)
WS-->>C : Real-time Responses (e.g., new-message, typing)
```

**Diagram sources**
- [app.ts](file://src/app.ts#L42-L44)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L172)
- [socket.ts](file://src/modules/chat/socket.ts#L26-L87)
- [events/index.ts](file://src/modules/chat/events/index.ts#L26-L164)

## Detailed Component Analysis

### REST API Endpoints
Endpoints are categorized and defined in the OpenAPI specification. The base paths are registered in the Express app and handled by respective controllers.

- Authentication
  - POST /auth/signup
  - POST /auth/complete-signup
  - POST /auth/login
  - POST /auth/forgot-password
  - POST /auth/reset-password

- OTP
  - POST /otp/verify
  - POST /otp/resend

- Users
  - GET /user/details
  - GET /user/details/{id}
  - GET /user/history (query: page, name, category)
  - GET /user/similar-faces (query: page, interestedIn, minAge, maxAge, minHeight, maxHeight)
  - POST /user/onboarding
  - PATCH /user-profile/personal-details

- Preferences
  - POST /dating-preference
  - POST /lifestyle-preference

- Reactions
  - POST /reaction/like
  - POST /reaction/dislike

- Blocked Users
  - POST /block-user
  - PATCH /block-user/unblock

- Removed Users
  - POST /remove-user

- Admin Prompt
  - POST /admin/prompt

- User Prompt
  - POST /user-prompt

- Conversations
  - POST /conversation
  - GET /conversation
  - DELETE /conversation/{conversationId}

- Messages
  - POST /message (via WebSocket)

- Notifications
  - POST /notification (via queue)

- Subscriptions
  - POST /subscription (via queue/webhooks)

- System
  - Health check: GET /health

Authentication and Authorization
- Security scheme: bearerAuth (JWT)
- Public routes: authentication and OTP endpoints
- Protected routes require Bearer token; admin routes require role=admin

Rate Limiting
- Not implemented at the HTTP layer; consider adding rate limiting middleware for public endpoints.

OpenAPI Specification
- Version: 3.0.0
- Servers: development and production URLs
- Tags: Auth, Users, OTP, Prompt, Reaction, Chat, Preferences, Block, System

**Section sources**
- [openapi.yaml](file://openapi.yaml#L23-L491)
- [app.ts](file://src/app.ts#L47-L62)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L57-L77)

### WebSocket API and Real-Time Messaging
WebSocket endpoints are handled by Socket.IO with typed payloads and events.

Connection Handling
- Transport: websocket only
- CORS: enabled for GET, POST, PUT, PATCH, DELETE with credentials
- Payload size limit: 10 MB enforced via middleware
- Authentication: Bearer token passed via handshake.auth or Authorization header

Events and Message Formats
- join-conversation
  - Payload: { conversationId: string }
  - Emits: conversation-seen to participants
- leave-conversation
  - Payload: { conversationId: string }
- start-typing
  - Payload: { conversationId: string, senderId: string, senderName: string, receiverId: string }
  - Emits: typing with status=start
- stop-typing
  - Payload: { conversationId: string, senderId: string, senderName: string, receiverId: string }
  - Emits: typing with status=stop
- send-message
  - Payload: { conversationId: string, senderId: string, receiverId: string, message: string, media?: string[] }
  - Immediate acknowledgment returned with { success: true, messageId, timestamp }
  - Emits: new-message to room if receiver is present; otherwise triggers push notification via queue
- message-seen
  - Payload: { messageId: string }
  - Emits: message-seen with status=seen to room
- delete-message
  - Payload: { messageId: string }
  - Emits: message-deleted to room

User Activity Broadcasting
- On connect: marks user online, loads caches, emits user-online
- On disconnect: clears caches, emits user-offline

Error Handling
- Socket emits error-message on handler errors
- Authentication failures disconnect socket and emit error
- Payload too large emits payload-error

```mermaid
sequenceDiagram
participant Client as "Client"
participant IO as "Socket.IO Server<br/>socket.ts"
participant EH as "Event Handler<br/>events/index.ts"
participant ME as "MessageEvent<br/>events/message.event.ts"
participant NC as "Notification Producer<br/>queues/notification"
Client->>IO : connect (Authorization : Bearer)
IO->>IO : socketAuthMiddleware
IO->>EH : registerHandlers(socket)
Client->>IO : join-conversation {conversationId}
IO->>EH : emit conversation-seen
Client->>IO : send-message {conversationId,senderId,receiverId,message,media}
IO->>ME : sendMessage(...)
ME-->>IO : acknowledge {success,messageId,timestamp}
alt Receiver in Room
IO-->>Client : new-message {messageData,media}
else Receiver Offline
IO->>NC : produce push notification
end
Client->>IO : message-seen {messageId}
IO-->>Client : message-seen {status : seen,messageId}
Client->>IO : delete-message {messageId}
IO-->>Client : message-deleted {messageId}
```

**Diagram sources**
- [socket.ts](file://src/modules/chat/socket.ts#L26-L87)
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L31)
- [events/index.ts](file://src/modules/chat/events/index.ts#L26-L164)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L44-L116)

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L11-L19)
- [middleware.ts](file://src/modules/chat/middleware.ts#L58-L78)
- [events/index.ts](file://src/modules/chat/events/index.ts#L26-L164)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L44-L116)
- [events/conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L4-L16)
- [events/user-activity-status.event.ts](file://src/modules/chat/events/user-activity-status.event.ts#L9-L48)

### Authentication Methods
- JWT Bearer tokens in Authorization header
- Token verification against configured secret
- Public routes excluded from auth checks
- Admin-only routes require role=admin

```mermaid
flowchart TD
Start(["Incoming HTTP Request"]) --> CheckPublic["Is Public Route?"]
CheckPublic --> |Yes| SkipAuth["Skip Authentication"]
CheckPublic --> |No| HasHeader["Has Authorization: Bearer?"]
HasHeader --> |No| Err401a["401 Token Missing"]
HasHeader --> |Yes| VerifySecret["Verify JWT Secret Configured"]
VerifySecret --> |No| Err500["500 JWT_SECRET Not Configured"]
VerifySecret --> |Yes| VerifyToken["Verify JWT"]
VerifyToken --> |Fail| Err401b["401 Invalid or Expired Token"]
VerifyToken --> |Success| AttachUser["Attach User Context"]
AttachUser --> RoleCheck["Admin Route?"]
RoleCheck --> |Yes| AdminRole["Require role=admin"]
RoleCheck --> |No| Proceed["Proceed to Controller"]
AdminRole --> |Fail| Err403["403 Admin Access Required"]
AdminRole --> |Pass| Proceed
```

**Diagram sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L172)

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L18-L55)
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L79-L172)

### Controllers and Use Cases
- AuthController: Handles sign-up, completion, login, forgot-password, reset-password
- UserController: Retrieves user details, onboarding, history, similar faces, uploads profile pictures, verifies user
- ConversationController: Creates, lists, deletes conversations

Common Use Cases
- New user registration: POST /auth/signup -> verify OTP -> POST /auth/complete-signup -> receive JWT
- Login: POST /auth/login -> receive JWT
- Real-time chat: Connect WebSocket -> join-conversation -> send-message -> receive new-message
- Preference setup: POST /dating-preference and POST /lifestyle-preference
- Blocking: POST /block-user and PATCH /block-user/unblock

**Section sources**
- [controller.ts](file://src/modules/auth/controller.ts#L6-L69)
- [controller.ts](file://src/modules/user/controller.ts#L9-L179)
- [controller.ts](file://src/modules/chat/conversation/controller.ts#L6-L48)

## Dependency Analysis
The system exhibits layered dependencies: Express app registers routes, controllers depend on services, Socket.IO depends on event handlers and middleware, and both HTTP and WebSocket flows integrate with external systems (queues, cache, storage).

```mermaid
graph LR
Express["Express App<br/>src/app.ts"] --> Routes["Route Modules<br/>modules/*/route.ts"]
Routes --> Controllers["Controllers<br/>modules/*/controller.ts"]
Controllers --> Services["Services<br/>modules/*/service.ts"]
Express --> AuthMW["Auth Middleware<br/>src/middlewares/auth.middleware.ts"]
Express --> Server["HTTP Server<br/>src/server.ts"]
Server --> SocketIO["Socket.IO<br/>src/modules/chat/socket.ts"]
SocketIO --> SocketMW["Socket Middleware<br/>src/modules/chat/middleware.ts"]
SocketIO --> SocketEvents["Socket Events<br/>src/modules/chat/events/index.ts"]
SocketEvents --> MessageEvent["MessageEvent<br/>events/message.event.ts"]
SocketEvents --> ConvEvent["ConversationEvent<br/>events/conversation.event.ts"]
SocketEvents --> UserActivity["UserActivityStatusEvent<br/>events/user-activity-status.event.ts"]
```

**Diagram sources**
- [app.ts](file://src/app.ts#L47-L62)
- [server.ts](file://src/server.ts#L14-L16)
- [socket.ts](file://src/modules/chat/socket.ts#L26-L40)
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L31)
- [events/index.ts](file://src/modules/chat/events/index.ts#L17-L29)

**Section sources**
- [app.ts](file://src/app.ts#L1-L68)
- [server.ts](file://src/server.ts#L1-L37)
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)
- [events/index.ts](file://src/modules/chat/events/index.ts#L1-L166)

## Performance Considerations
- Payload size: Socket.IO enforces a 10 MB payload limit; avoid oversized media arrays.
- Media processing: MessageEvent processes media and builds CloudFront URLs; ensure efficient media handling.
- Caching: User activity and removal/block caches are refreshed on connect/offline; maintain cache freshness.
- Queues: Message and notification producers offload work; ensure queue consumers are healthy.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common Issues and Remedies
- 401 Unauthorized
  - Cause: Missing or invalid/expired Bearer token
  - Resolution: Re-authenticate and retry with a valid token
- 403 Forbidden
  - Cause: Insufficient role for admin-only routes
  - Resolution: Ensure user role is admin
- Socket Authentication Error
  - Cause: Missing or invalid token in handshake
  - Resolution: Include Authorization: Bearer token during WebSocket connect
- Payload Too Large
  - Cause: Event payload exceeds 10 MB
  - Resolution: Reduce media count or size; split messages
- Receiver Offline
  - Cause: Push notification path triggered
  - Resolution: Client should poll or rely on push notifications

**Section sources**
- [auth.middleware.ts](file://src/middlewares/auth.middleware.ts#L87-L129)
- [middleware.ts](file://src/modules/chat/middleware.ts#L15-L29)
- [middleware.ts](file://src/modules/chat/middleware.ts#L62-L75)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L108-L123)

## Conclusion
The Look-A-Like Match API combines a robust REST layer with a secure, real-time WebSocket messaging system. The OpenAPI specification outlines endpoint categories and schemas, while middleware ensures consistent authentication and authorization. Clients should implement JWT-based authentication for HTTP endpoints and token-based WebSocket connections for real-time features, adhering to payload limits and following the documented event flows.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Endpoint Reference and Schemas
- Base Paths
  - /auth, /otp, /user, /user-profile, /user-prompt, /reaction, /dating-preference, /lifestyle-preference, /block-user, /remove-user, /conversation, /message, /notification, /subscription
- OpenAPI Details
  - Version: 3.0.0
  - Servers: development and production
  - Security: bearerAuth (JWT)

**Section sources**
- [openapi.yaml](file://openapi.yaml#L1-L10)
- [openapi.yaml](file://openapi.yaml#L23-L491)
- [app.ts](file://src/app.ts#L47-L62)