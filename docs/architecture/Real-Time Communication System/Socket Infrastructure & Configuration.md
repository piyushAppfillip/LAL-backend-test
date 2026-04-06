# Socket Infrastructure & Configuration

<cite>
**Referenced Files in This Document**
- [server.ts](../../../src/server.ts)
- [app.ts](../../../src/app.ts)
- [socket.ts](../../../src/modules/chat/socket.ts)
- [middleware.ts](../../../src/modules/chat/middleware.ts)
- [types.ts](../../../src/modules/chat/types.ts)
- [events/index.ts](../../../src/modules/chat/events/index.ts)
- [events/conversation.event.ts](../../../src/modules/chat/events/conversation.event.ts)
- [events/message.event.ts](../../../src/modules/chat/events/message.event.ts)
- [events/user-activity-status.event.ts](../../../src/modules/chat/events/user-activity-status.event.ts)
- [socket-room.util.ts](../../../src/utils/socket-room.util.ts)
- [env.config.ts](../../../src/config/env.config.ts)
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

This document describes the Socket.IO infrastructure and configuration used for real-time messaging. It covers server initialization, connection lifecycle, middleware pipeline, authentication and payload validation, room management utilities, and practical examples. It also outlines scaling considerations and performance optimization strategies grounded in the repository’s implementation.

## Project Structure

The socket subsystem is centered around a dedicated module under chat with a small set of supporting utilities and configuration.

```mermaid
graph TB
Server["HTTP Server<br/>src/server.ts"] --> SocketMgr["Socket Manager<br/>src/modules/chat/socket.ts"]
SocketMgr --> Config["Socket Options<br/>SOCKET_CONFIG"]
SocketMgr --> MWAuth["Auth Middleware<br/>src/modules/chat/middleware.ts"]
SocketMgr --> MWSize["Payload Size Middleware<br/>src/modules/chat/middleware.ts"]
SocketMgr --> Events["Event Handlers<br/>src/modules/chat/events/index.ts"]
Events --> MsgEvt["Message Event Handler<br/>src/modules/chat/events/message.event.ts"]
Events --> ConvEvt["Conversation Event Handler<br/>src/modules/chat/events/conversation.event.ts"]
Events --> UserActEvt["User Activity Status Event<br/>src/modules/chat/events/user-activity-status.event.ts"]
MsgEvt --> RoomUtil["Room Utilities<br/>src/utils/socket-room.util.ts"]
ConvEvt --> RoomUtil
UserActEvt --> RoomUtil
Types["Types<br/>src/modules/chat/types.ts"] --> SocketMgr
Types --> Events
Env["Environment Config<br/>src/config/env.config.ts"] --> SocketMgr
Env --> MWAuth
```

**Diagram sources**

- [server.ts:21-23](../../../src/server.ts#L21-L23)
- [socket.ts:35-49](../../../src/modules/chat/socket.ts#L35-L49)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [middleware.ts:58-99](../../../src/modules/chat/middleware.ts#L58-L99)
- [events/index.ts:21-33](../../../src/modules/chat/events/index.ts#L21-L33)
- [events/message.event.ts:23-145](../../../src/modules/chat/events/message.event.ts#L23-L145)
- [events/conversation.event.ts:5-22](../../../src/modules/chat/events/conversation.event.ts#L5-L22)
- [events/user-activity-status.event.ts:9-48](../../../src/modules/chat/events/user-activity-status.event.ts#L9-L48)
- [socket-room.util.ts:4-63](../../../src/utils/socket-room.util.ts#L4-L63)
- [types.ts:9-118](../../../src/modules/chat/types.ts#L9-L118)
- [env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)

**Section sources**

- [server.ts:19-39](../../../src/server.ts#L19-L39)
- [socket.ts:30-56](../../../src/modules/chat/socket.ts#L30-L56)
- [types.ts:9-118](../../../src/modules/chat/types.ts#L9-L118)

## Core Components

- Socket Manager: Initializes Socket.IO with production-grade options, registers middleware, and manages connection lifecycle.
- Middleware: Authentication via JWT and payload size validation.
- Event Handlers: Conversation and message operations, plus user activity broadcasting.
- Room Utilities: Helpers to check presence, enumerate users, and measure room sizes.
- Environment: Centralized configuration for secrets and runtime parameters.

**Section sources**

- [socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [middleware.ts:58-99](../../../src/modules/chat/middleware.ts#L58-L99)
- [events/index.ts:21-215](../../../src/modules/chat/events/index.ts#L21-L215)
- [socket-room.util.ts:4-63](../../../src/utils/socket-room.util.ts#L4-L63)
- [env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)

## Architecture Overview

The socket stack integrates with the HTTP server and Express app. On startup, the HTTP server is created, Socket.IO is initialized with strict transport and timeout settings, and middleware is attached. Upon connection, sockets are authenticated and validated for payload size. Event handlers manage conversation joins, typing indicators, message sends, seen/delivered, and deletions. Room utilities support presence checks and broadcasting.

```mermaid
sequenceDiagram
participant Client as "Client"
participant HTTP as "HTTP Server<br/>src/server.ts"
participant IO as "Socket.IO Server<br/>src/modules/chat/socket.ts"
participant MW as "Middleware<br/>src/modules/chat/middleware.ts"
participant EH as "Event Handlers<br/>src/modules/chat/events/index.ts"
Client->>HTTP : "HTTP request (includes upgrade to WS)"
HTTP->>IO : "Upgrade to WebSocket"
IO->>MW : "Run auth middleware"
MW-->>IO : "Attach user info or error"
IO->>IO : "Run payload size middleware"
IO->>EH : "Emit 'connection'"
EH->>EH : "Register handlers"
Client->>EH : "join-conversation/send-message/..."
EH-->>Client : "Events (typing/new-message/...)"
Client-->>IO : "disconnect"
IO-->>Client : "Cleanup and broadcast offline"
```

**Diagram sources**

- [server.ts:21-23](../../../src/server.ts#L21-L23)
- [socket.ts:35-49](../../../src/modules/chat/socket.ts#L35-L49)
- [socket.ts:58-83](../../../src/modules/chat/socket.ts#L58-L83)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [middleware.ts:58-99](../../../src/modules/chat/middleware.ts#L58-L99)
- [events/index.ts:30-67](../../../src/modules/chat/events/index.ts#L30-L67)

## Detailed Component Analysis

### Socket Initialization and Configuration

- Initialization: The Socket Manager creates a Socket.IO server bound to the HTTP server and sets up event handlers and middleware.
- Configuration options:
  - CORS: Permissive origin and methods, credentials enabled.
  - Transports: Locked to WebSocket only.
  - Buffer size: Large max HTTP buffer for binary uploads.
  - Keep-alive: Ping interval and timeout tuned to prevent idle disconnects.
  - Upgrade and reconnection: Upgrade timeout configured; upgrades disabled to avoid mid-session transport changes.
- Instance management: Singleton-like behavior with lazy initialization and instance retrieval guardrails.

Practical example references:

- Initialize server and socket: [server.ts:21-23](../../../src/server.ts#L21-L23)
- Socket manager initialization: [socket.ts:35-49](../../../src/modules/chat/socket.ts#L35-L49)
- Socket options definition: [socket.ts:11-28](../../../src/modules/chat/socket.ts#L11-L28)

**Section sources**

- [socket.ts:30-56](../../../src/modules/chat/socket.ts#L30-L56)
- [socket.ts:11-28](../../../src/modules/chat/socket.ts#L11-L28)
- [server.ts:21-23](../../../src/server.ts#L21-L23)

### Connection Management and Lifecycle

- Connection handler validates presence of user identity after middleware. If absent, emits an error and disconnects.
- On successful connection:
  - Marks user online and prepares per-user and conversation rooms.
  - Registers event handlers for conversations and messages.
  - Sets up disconnect and error listeners.

Practical example references:

- Connection callback and validation: [socket.ts:70-83](../../../src/modules/chat/socket.ts#L70-L83)
- Disconnect handler: [socket.ts:85-94](../../../src/modules/chat/socket.ts#L85-L94)
- Error handler: [socket.ts:96-100](../../../src/modules/chat/socket.ts#L96-L100)

**Section sources**

- [socket.ts:64-100](../../../src/modules/chat/socket.ts#L64-L100)
- [events/user-activity-status.event.ts:10-48](../../../src/modules/chat/events/user-activity-status.event.ts#L10-L48)

### Middleware Pipeline

- Authentication middleware:
  - Extracts token from handshake auth or Authorization header.
  - Verifies JWT using environment secret.
  - Attaches user identity to the socket.
- Payload size middleware:
  - Computes UTF-8 byte length of serialized arguments.
  - Enforces a 10 MB cap and emits a structured error event when exceeded.

Practical example references:

- Auth middleware: [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- Payload size middleware: [middleware.ts:58-99](../../../src/modules/chat/middleware.ts#L58-L99)
- Environment secret usage: [env.config.ts:124-128](../../../src/config/env.config.ts#L124-L128)

**Section sources**

- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [middleware.ts:58-99](../../../src/modules/chat/middleware.ts#L58-L99)
- [env.config.ts:124-128](../../../src/config/env.config.ts#L124-L128)

### Event Handlers and Room Operations

- Conversation events:
  - Validates participation before allowing a user to join a conversation room.
  - Marks all messages as seen upon join.
- Message events:
  - Enforces sender identity and room membership.
  - Validates media constraints and computes media keys.
  - Acknowledges immediately, then enqueues message processing and conditionally emits live updates or push notifications.
- User activity status:
  - Joins per-user room and broadcasts online/offline events.
  - Refreshes/clears caches related to blocking/removal states.

Room utilities:

- Presence checks, user enumeration, room size, and existence checks using the adapter.

Practical example references:

- Conversation join: [events/conversation.event.ts:6-21](../../../src/modules/chat/events/conversation.event.ts#L6-L21)
- Message send flow: [events/message.event.ts:48-145](../../../src/modules/chat/events/message.event.ts#L48-L145)
- Online/offline broadcast: [events/user-activity-status.event.ts:10-48](../../../src/modules/chat/events/user-activity-status.event.ts#L10-L48)
- Room helpers: [socket-room.util.ts:8-62](../../../src/utils/socket-room.util.ts#L8-L62)

**Section sources**

- [events/index.ts:30-213](../../../src/modules/chat/events/index.ts#L30-L213)
- [events/conversation.event.ts:6-21](../../../src/modules/chat/events/conversation.event.ts#L6-L21)
- [events/message.event.ts:48-145](../../../src/modules/chat/events/message.event.ts#L48-L145)
- [events/user-activity-status.event.ts:10-48](../../../src/modules/chat/events/user-activity-status.event.ts#L10-L48)
- [socket-room.util.ts:8-62](../../../src/utils/socket-room.util.ts#L8-L62)

### Practical Examples

- Socket initialization and binding:
  - Create HTTP server and pass it to the socket initializer.
  - Reference: [server.ts:21-23](../../../src/server.ts#L21-L23), [socket.ts:35-49](../../../src/modules/chat/socket.ts#L35-L49)

- Connection handling:
  - After middleware, the connection handler logs and registers handlers.
  - Reference: [socket.ts:70-83](../../../src/modules/chat/socket.ts#L70-L83)

- Room operations:
  - Join a conversation room and broadcast seen status.
  - Reference: [events/index.ts:36-53](../../../src/modules/chat/events/index.ts#L36-L53)

- Presence checks and counts:
  - Check if a user is in a room or enumerate users.
  - Reference: [socket-room.util.ts:8-47](../../../src/utils/socket-room.util.ts#L8-L47)

**Section sources**

- [server.ts:21-23](../../../src/server.ts#L21-L23)
- [socket.ts:35-49](../../../src/modules/chat/socket.ts#L35-L49)
- [events/index.ts:36-53](../../../src/modules/chat/events/index.ts#L36-L53)
- [socket-room.util.ts:8-47](../../../src/utils/socket-room.util.ts#L8-L47)

## Dependency Analysis

The socket layer depends on:

- HTTP server creation and binding.
- Environment configuration for secrets and URLs.
- Middleware for authentication and payload validation.
- Event handlers for business logic.
- Room utilities for presence and counting.

```mermaid
graph LR
Server["src/server.ts"] --> SocketMgr["src/modules/chat/socket.ts"]
SocketMgr --> Types["src/modules/chat/types.ts"]
SocketMgr --> MW["src/modules/chat/middleware.ts"]
SocketMgr --> Events["src/modules/chat/events/index.ts"]
Events --> MsgEvt["src/modules/chat/events/message.event.ts"]
Events --> ConvEvt["src/modules/chat/events/conversation.event.ts"]
Events --> UserActEvt["src/modules/chat/events/user-activity-status.event.ts"]
MsgEvt --> RoomUtil["src/utils/socket-room.util.ts"]
ConvEvt --> RoomUtil
UserActEvt --> RoomUtil
MW --> Env["src/config/env.config.ts"]
SocketMgr --> Env
```

**Diagram sources**

- [server.ts:21-23](../../../src/server.ts#L21-L23)
- [socket.ts:35-49](../../../src/modules/chat/socket.ts#L35-L49)
- [types.ts:9-118](../../../src/modules/chat/types.ts#L9-L118)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [events/index.ts:21-33](../../../src/modules/chat/events/index.ts#L21-L33)
- [events/message.event.ts:23-145](../../../src/modules/chat/events/message.event.ts#L23-L145)
- [events/conversation.event.ts:5-22](../../../src/modules/chat/events/conversation.event.ts#L5-L22)
- [events/user-activity-status.event.ts:9-48](../../../src/modules/chat/events/user-activity-status.event.ts#L9-L48)
- [socket-room.util.ts:4-63](../../../src/utils/socket-room.util.ts#L4-L63)
- [env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)

**Section sources**

- [socket.ts:35-49](../../../src/modules/chat/socket.ts#L35-L49)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [events/index.ts:21-33](../../../src/modules/chat/events/index.ts#L21-L33)
- [socket-room.util.ts:4-63](../../../src/utils/socket-room.util.ts#L4-L63)
- [env.config.ts:108-197](../../../src/config/env.config.ts#L108-L197)

## Performance Considerations

- Transport and timeouts:
  - WebSocket-only transport reduces overhead and avoids mid-session upgrades.
  - Tuned ping/timeout and connect/upgrade timeouts improve resilience against flaky networks.
- Payload limits:
  - Payload size middleware enforces a 10 MB cap and emits a structured error event to guide clients toward HTTP uploads for large assets.
- Room presence checks:
  - Room utilities iterate over sockets to check presence; keep rooms bounded and avoid excessive fan-out.
- Acknowledgments and offloading:
  - Immediate acknowledgments reduce client wait times; heavy work is offloaded to background queues.
- Broadcasting:
  - Prefer targeted rooms and broadcast sparingly to minimize network overhead.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Authentication failures:
  - Ensure the token is passed via handshake auth or Authorization header and matches the JWT secret.
  - References: [middleware.ts:12-17](../../../src/modules/chat/middleware.ts#L12-L17), [middleware.ts:20](../../../src/modules/chat/middleware.ts#L20), [env.config.ts:124-128](../../../src/config/env.config.ts#L124-L128)
- Payload too large:
  - Clients receive a structured error event when exceeding the 10 MB limit; switch to HTTP upload for large content.
  - References: [middleware.ts:72-88](../../../src/modules/chat/middleware.ts#L72-L88)
- Connection drops:
  - Review ping/timeout and connect timeouts; ensure clients are behind stable networks.
  - References: [socket.ts:20-28](../../../src/modules/chat/socket.ts#L20-L28)
- Room presence mismatches:
  - Verify user is joined to the conversation room and that room utilities reflect current state.
  - References: [events/index.ts:43](../../../src/modules/chat/events/index.ts#L43), [socket-room.util.ts:8-24](../../../src/utils/socket-room.util.ts#L8-L24)
- Disconnect and error logs:
  - Inspect disconnect reasons and socket error events for diagnostics.
  - References: [socket.ts:86-93](../../../src/modules/chat/socket.ts#L86-L93), [socket.ts:96-100](../../../src/modules/chat/socket.ts#L96-L100)

**Section sources**

- [middleware.ts:12-17](../../../src/modules/chat/middleware.ts#L12-L17)
- [middleware.ts:72-88](../../../src/modules/chat/middleware.ts#L72-L88)
- [socket.ts:20-28](../../../src/modules/chat/socket.ts#L20-L28)
- [events/index.ts:43](../../../src/modules/chat/events/index.ts#L43)
- [socket-room.util.ts:8-24](../../../src/utils/socket-room.util.ts#L8-L24)
- [socket.ts:86-93](../../../src/modules/chat/socket.ts#L86-L93)
- [socket.ts:96-100](../../../src/modules/chat/socket.ts#L96-L100)

## Conclusion

The socket infrastructure is designed for reliability and clarity: strict transport and timeout settings, robust authentication, payload validation, and modular event handling. Room utilities enable efficient channel-based communication. The architecture supports scalable deployment by keeping the socket server lean and delegating heavy tasks to background systems.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Socket Configuration Options Reference

- CORS: Origin wildcard, allowed methods, credentials enabled.
- Transports: WebSocket only.
- Buffer size: Large max HTTP buffer.
- Keep-alive: Ping interval and timeout tuned.
- Upgrade and reconnection: Upgrade timeout configured; upgrades disabled.

References:

- [socket.ts:11-28](../../../src/modules/chat/socket.ts#L11-L28)

**Section sources**

- [socket.ts:11-28](../../../src/modules/chat/socket.ts#L11-L28)

### Authentication Flow

```mermaid
sequenceDiagram
participant Client as "Client"
participant IO as "Socket.IO Server"
participant MW as "Auth Middleware"
participant JWT as "JWT Secret"
Client->>IO : "Connect with token"
IO->>MW : "Invoke middleware"
MW->>JWT : "Verify token"
JWT-->>MW : "Decoded payload"
MW-->>IO : "Attach user info"
IO-->>Client : "Proceed to handlers"
```

**Diagram sources**

- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [env.config.ts:124-128](../../../src/config/env.config.ts#L124-L128)

### Room Management Utilities

```mermaid
flowchart TD
Start(["Room Utility Call"]) --> GetRoom["Get room from adapter"]
GetRoom --> Exists{"Room exists?"}
Exists --> |No| ReturnEmpty["Return empty result"]
Exists --> |Yes| Iterate["Iterate sockets in room"]
Iterate --> CheckUser["Check socket user ID"]
CheckUser --> Found{"Match found?"}
Found --> |Yes| ReturnTrue["Return true/false accordingly"]
Found --> |No| NextSock["Next socket"]
NextSock --> Iterate
ReturnEmpty --> End(["Exit"])
ReturnTrue --> End
```

**Diagram sources**

- [socket-room.util.ts:8-62](../../../src/utils/socket-room.util.ts#L8-L62)
