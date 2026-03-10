# Socket Infrastructure & Configuration

<cite>
**Referenced Files in This Document**
- [server.ts](file://src/server.ts)
- [app.ts](file://src/app.ts)
- [env.config.ts](file://src/config/env.config.ts)
- [socket.ts](file://src/modules/chat/socket.ts)
- [middleware.ts](file://src/modules/chat/middleware.ts)
- [events/index.ts](file://src/modules/chat/events/index.ts)
- [events/conversation.event.ts](file://src/modules/chat/events/conversation.event.ts)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts)
- [types.ts](file://src/modules/chat/types.ts)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts)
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
This document explains the Socket.IO infrastructure and configuration used by the application. It focuses on the SocketManager class, server initialization, connection handling, middleware pipeline (authentication and payload size validation), transport and CORS settings, payload size limits, connection lifecycle management, error handling, and disconnection procedures. It also provides practical examples for configuring the socket server, establishing client connections, and troubleshooting common connection issues.

## Project Structure
The Socket.IO integration is centered around a dedicated module under the chat namespace. The server initialization wires the HTTP server to Socket.IO, while the chat module encapsulates configuration, middleware, event handlers, and utilities.

```mermaid
graph TB
subgraph "Application Layer"
APP["Express App<br/>(app.ts)"]
end
subgraph "HTTP Server"
HTTP["HTTP Server<br/>(server.ts)"]
end
subgraph "Socket.IO Integration"
SM["SocketManager<br/>(socket.ts)"]
CFG["SOCKET_CONFIG<br/>(socket.ts)"]
MW["Middleware<br/>(middleware.ts)"]
EH["Event Handlers<br/>(events/index.ts)"]
ME["Message Event Handler<br/>(events/message.event.ts)"]
CE["Conversation Event Handler<br/>(events/conversation.event.ts)"]
RT["Room Utilities<br/>(utils/socket-room.util.ts)"]
end
APP --> HTTP
HTTP --> SM
SM --> CFG
SM --> MW
SM --> EH
EH --> ME
EH --> CE
ME --> RT
```

**Diagram sources**
- [server.ts](file://src/server.ts#L1-L37)
- [app.ts](file://src/app.ts#L1-L68)
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)
- [middleware.ts](file://src/modules/chat/middleware.ts#L1-L79)
- [events/index.ts](file://src/modules/chat/events/index.ts#L1-L166)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L1-L211)
- [events/conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L1-L18)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L1-L64)

**Section sources**
- [server.ts](file://src/server.ts#L1-L37)
- [app.ts](file://src/app.ts#L1-L68)
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)

## Core Components
- SocketManager: Initializes Socket.IO with configuration, registers middleware, handles connections, and manages lifecycle hooks.
- Middleware: Provides authentication via JWT and payload size validation.
- Event Handlers: Register conversation and message-related handlers and orchestrate delivery and notifications.
- Room Utilities: Helper functions to check presence, enumerate users, and inspect room sizes.

Key responsibilities:
- Initialize Socket.IO server with CORS, transports, and buffer size limits.
- Enforce authentication and payload size constraints before allowing connections.
- Manage online/offline status updates and per-socket error/disconnect handlers.
- Route message events to services and producers, and notify receivers accordingly.

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L21-L88)
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L79)
- [events/index.ts](file://src/modules/chat/events/index.ts#L17-L166)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L4-L64)

## Architecture Overview
The runtime architecture ties the Express app to an HTTP server, initializes Socket.IO, and registers middleware and event handlers. The middleware pipeline authenticates sockets and validates payload sizes. On successful connection, the handler marks the user online, registers event handlers, and sets up disconnect/error listeners.

```mermaid
sequenceDiagram
participant Client as "Client"
participant HTTP as "HTTP Server<br/>(server.ts)"
participant IO as "SocketManager<br/>(socket.ts)"
participant MW as "Middleware<br/>(middleware.ts)"
participant EH as "Event Handlers<br/>(events/index.ts)"
Client->>HTTP : "Connect to WS endpoint"
HTTP->>IO : "initializeSocket(server)"
IO->>IO : "Create Server with SOCKET_CONFIG"
IO->>MW : "Register socketAuthMiddleware"
IO->>MW : "Register payloadSizeMiddleware"
IO->>IO : "Listen for 'connection'"
IO->>Client : "Handshake with auth/token"
MW-->>IO : "next() after auth and size checks"
IO->>EH : "handleConnection(socket)"
EH->>EH : "registerHandlers(socket)"
EH->>Client : "Ready to receive events"
```

**Diagram sources**
- [server.ts](file://src/server.ts#L20-L22)
- [socket.ts](file://src/modules/chat/socket.ts#L26-L74)
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L31)
- [events/index.ts](file://src/modules/chat/events/index.ts#L26-L29)

## Detailed Component Analysis

### SocketManager Implementation
Responsibilities:
- Singleton-like manager that creates and exposes a Socket.IO server instance.
- Applies CORS, transport, and buffer size configuration.
- Registers middleware and connection handlers.
- Manages per-socket lifecycle: online status, event registration, disconnect, and error handling.

Implementation highlights:
- Initialization guards against re-initialization and logs warnings.
- Uses a shared configuration object for CORS, transports, and maxHttpBufferSize.
- Registers two middleware functions globally on the server.
- On connection, validates authenticated user identity and proceeds with setup.

```mermaid
classDiagram
class SocketManager {
-io : Server
-eventHandler : SocketEventHandler
-userActivityStatusEvent : UserActivityStatusEvent
+initialize(server) : Server
+getInstance() : Server
-setupMiddleware() : void
-setupConnectionHandler() : void
-handleConnection(socket) : Promise~void~
-setupDisconnectHandler(socket) : void
-setupErrorHandler(socket) : void
}
class SocketEventHandler {
-io : Server
-messageEvent : MessageEvent
-conversationEvent : ConversationEvent
+registerHandlers(socket) : void
-registerConversationHandlers(socket) : void
-registerMessageHandlers(socket) : void
}
SocketManager --> SocketEventHandler : "creates and uses"
```

**Diagram sources**
- [socket.ts](file://src/modules/chat/socket.ts#L21-L88)
- [events/index.ts](file://src/modules/chat/events/index.ts#L17-L29)

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L21-L88)

### Server Initialization Process
- The HTTP server is created from the Express app.
- Socket.IO is initialized by passing the HTTP server to the SocketManager initializer.
- Application bootstrapping continues with database and queue consumers.

```mermaid
sequenceDiagram
participant Boot as "Bootstrap<br/>(server.ts)"
participant Express as "Express App<br/>(app.ts)"
participant HTTP as "HTTP Server"
participant IO as "SocketManager"
Boot->>Express : "Load app"
Boot->>HTTP : "createServer(app)"
Boot->>IO : "initializeSocket(server)"
IO-->>Boot : "Server instance"
Boot->>Boot : "Start DB, Redis, Queues, Listen on PORT"
```

**Diagram sources**
- [server.ts](file://src/server.ts#L20-L31)
- [socket.ts](file://src/modules/chat/socket.ts#L91-L97)

**Section sources**
- [server.ts](file://src/server.ts#L1-L37)
- [socket.ts](file://src/modules/chat/socket.ts#L91-L97)

### Connection Handling Mechanisms
- On connection, the handler logs the user ID and ensures the socket has a valid user identity.
- Marks the user online, registers event handlers, and sets up disconnect and error listeners.
- Disconnect handler marks the user offline and logs the event.

```mermaid
flowchart TD
Start(["Connection Event"]) --> CheckUser["Check socket.userId"]
CheckUser --> HasUser{"User authenticated?"}
HasUser --> |No| EmitError["Emit 'error' event"]
EmitError --> Disconnect["Disconnect socket"]
HasUser --> |Yes| MarkOnline["Mark user online"]
MarkOnline --> RegisterHandlers["Register event handlers"]
RegisterHandlers --> SetupDisconnect["Setup disconnect handler"]
SetupDisconnect --> SetupError["Setup error handler"]
SetupError --> End(["Ready"])
Disconnect --> End
```

**Diagram sources**
- [socket.ts](file://src/modules/chat/socket.ts#L61-L87)

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L55-L87)

### CORS Configuration
- CORS allows any origin, supports multiple HTTP methods, and permits credentials.
- This configuration enables cross-origin browser clients to connect securely.

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L11-L19)

### Transport Settings and Payload Size Limits
- Transports restricted to WebSocket only.
- maxHttpBufferSize set to 10 MB, controlling Engine.IO frame size.
- Payload size middleware enforces the same 10 MB limit at the Socket.IO level and emits a structured error event when exceeded.

```mermaid
flowchart TD
A["Incoming Packet"] --> B["Calculate UTF-8 byte length"]
B --> C{"Size <= 10MB?"}
C --> |Yes| D["Pass to next handler"]
C --> |No| E["Emit 'payload-error'"]
E --> F["Block event propagation"]
```

**Diagram sources**
- [socket.ts](file://src/modules/chat/socket.ts#L17-L19)
- [middleware.ts](file://src/modules/chat/middleware.ts#L58-L79)

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L11-L19)
- [middleware.ts](file://src/modules/chat/middleware.ts#L58-L79)

### Middleware Pipeline
- Authentication middleware:
  - Extracts token from handshake auth or Authorization header.
  - Verifies JWT using the configured secret and attaches user identity to the socket.
  - Propagates errors to the next callback on failure.
- Payload size middleware:
  - Calculates the serialized payload size and blocks oversized events.
  - Emits a structured payload-error event and does not call the next handler.

```mermaid
sequenceDiagram
participant Client as "Client"
participant IO as "SocketManager"
participant Auth as "socketAuthMiddleware"
participant Size as "payloadSizeMiddleware"
Client->>IO : "Handshake with token"
IO->>Auth : "Run auth middleware"
Auth-->>IO : "next() if valid"
IO->>Size : "Run payload size middleware"
Size-->>IO : "next() if under limit"
IO-->>Client : "Proceed to connection"
```

**Diagram sources**
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L31)
- [middleware.ts](file://src/modules/chat/middleware.ts#L58-L79)

**Section sources**
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L31)
- [middleware.ts](file://src/modules/chat/middleware.ts#L58-L79)

### Connection Lifecycle Management
- Online/Offline Status:
  - On connection, the user is marked online.
  - On disconnect, the user is marked offline.
- Event Registration:
  - Conversation handlers: join/leave conversations.
  - Message handlers: typing indicators, send, seen, delete.
- Room Presence:
  - Room utilities support checking presence, enumerating users, and room size.

```mermaid
sequenceDiagram
participant S as "SocketManager"
participant U as "UserActivityStatusEvent"
participant H as "SocketEventHandler"
participant R as "Room Utils"
S->>U : "markUserOnline(socket)"
S->>H : "registerHandlers(socket)"
H->>R : "isUserInRoom(...)"
S->>S : "Setup disconnect handler"
S->>U : "markUserOffline(socket)"
```

**Diagram sources**
- [socket.ts](file://src/modules/chat/socket.ts#L70-L80)
- [events/index.ts](file://src/modules/chat/events/index.ts#L31-L63)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L8-L24)

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L61-L87)
- [events/index.ts](file://src/modules/chat/events/index.ts#L31-L63)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L8-L24)

### Error Handling Strategies
- Per-event error wrapping middleware:
  - Wraps socket.on listeners to catch and propagate errors.
  - Logs errors and throws a standardized error for Socket.IO to emit as an 'error' event.
- Connection-level error handling:
  - Logs socket errors and disconnects unauthenticated sockets after emitting an error event.
- Event-level error handling:
  - Handlers emit user-friendly error messages and acknowledge failures where applicable.

```mermaid
flowchart TD
Start(["Event Received"]) --> Try["Execute handler"]
Try --> Ok{"Success?"}
Ok --> |Yes| Done(["Done"])
Ok --> |No| Log["Log error"]
Log --> Throw["Throw standardized error"]
Throw --> Emit["Socket.IO emits 'error'"]
Emit --> Done
```

**Diagram sources**
- [middleware.ts](file://src/modules/chat/middleware.ts#L33-L56)
- [socket.ts](file://src/modules/chat/socket.ts#L83-L87)
- [events/index.ts](file://src/modules/chat/events/index.ts#L45-L48)

**Section sources**
- [middleware.ts](file://src/modules/chat/middleware.ts#L33-L56)
- [socket.ts](file://src/modules/chat/socket.ts#L83-L87)
- [events/index.ts](file://src/modules/chat/events/index.ts#L45-L48)

### Disconnection Procedures
- On disconnect, the user’s online status is updated to offline.
- The handler logs the disconnection event with the user identifier.

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L76-L81)

### Message Flow and Delivery
- Message sending:
  - Validates sender identity and conversation context.
  - Checks removal/block conditions concurrently.
  - Produces a message job for asynchronous processing.
  - Acknowledges immediately with a success response.
  - Emits live message if the receiver is present; otherwise, triggers a push notification pathway.
- Media handling:
  - Processes media and builds CloudFront URLs for delivery.

```mermaid
sequenceDiagram
participant Client as "Client"
participant ME as "MessageEvent"
participant RT as "Room Utils"
participant NP as "Notification Producer"
Client->>ME : "send-message(payload, ack)"
ME->>ME : "Validate sender and payload"
ME->>RT : "isUserInRoom(conversationId, receiverId)"
alt Receiver online
ME-->>Client : "Acknowledge success"
ME-->>Client : "Emit 'new-message'"
else Receiver offline
ME->>NP : "Produce push notification"
ME-->>Client : "Acknowledge success"
end
```

**Diagram sources**
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L44-L116)
- [events/index.ts](file://src/modules/chat/events/index.ts#L95-L132)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L8-L24)

**Section sources**
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L44-L116)
- [events/index.ts](file://src/modules/chat/events/index.ts#L95-L132)

## Dependency Analysis
- SocketManager depends on:
  - Socket.IO server configuration and middleware.
  - Event handlers for conversation and message events.
  - Room utilities for presence checks.
- Event handlers depend on:
  - Services and producers for persistence and notifications.
  - Room utilities for presence checks.
- Middleware depends on:
  - Environment configuration for JWT secret.
  - Socket.IO extended error types.

```mermaid
graph LR
SM["SocketManager"] --> CFG["SOCKET_CONFIG"]
SM --> MW["Auth & Payload Middlewares"]
SM --> EH["SocketEventHandler"]
EH --> ME["MessageEvent"]
EH --> CE["ConversationEvent"]
ME --> RT["SocketRoomUtil"]
MW --> ENV["ENV.JWT.SECRET"]
```

**Diagram sources**
- [socket.ts](file://src/modules/chat/socket.ts#L21-L40)
- [middleware.ts](file://src/modules/chat/middleware.ts#L1-L31)
- [events/index.ts](file://src/modules/chat/events/index.ts#L17-L29)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L1-L20)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L1-L64)
- [env.config.ts](file://src/config/env.config.ts#L100-L104)

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L21-L40)
- [middleware.ts](file://src/modules/chat/middleware.ts#L1-L31)
- [events/index.ts](file://src/modules/chat/events/index.ts#L17-L29)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L1-L20)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L1-L64)
- [env.config.ts](file://src/config/env.config.ts#L100-L104)

## Performance Considerations
- Transport restriction to WebSocket reduces overhead and simplifies connection handling.
- 10 MB maxHttpBufferSize and payload size limit prevent memory pressure and mitigate abuse.
- Concurrent checks for removal/block status minimize blocking and improve responsiveness.
- Immediate acknowledgment of message sends improves perceived latency.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Authentication failures:
  - Ensure the client passes a valid JWT in handshake auth or Authorization header.
  - Confirm the JWT secret matches the server configuration.
- Payload too large:
  - Reduce message payload size or split media uploads.
  - The server emits a structured payload-error event when exceeding the 10 MB limit.
- Connection denied:
  - Unauthenticated sockets receive an error event and are disconnected.
- Receiver offline:
  - Live delivery is skipped; a push notification pathway is triggered.
- Room presence checks:
  - Use room utilities to verify presence and room size before emitting events.

**Section sources**
- [middleware.ts](file://src/modules/chat/middleware.ts#L12-L31)
- [middleware.ts](file://src/modules/chat/middleware.ts#L62-L75)
- [socket.ts](file://src/modules/chat/socket.ts#L64-L68)
- [events/index.ts](file://src/modules/chat/events/index.ts#L110-L122)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L8-L24)

## Conclusion
The Socket.IO infrastructure is encapsulated in a focused module with clear separation of concerns. SocketManager centralizes initialization, middleware, and lifecycle management. The middleware pipeline enforces authentication and payload limits, while event handlers manage conversation and messaging workflows. Room utilities and environment configuration support robust, scalable real-time communication.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Socket Server Configuration Example
- Initialize the HTTP server from the Express app.
- Pass the server to the SocketManager initializer.
- Confirm CORS, transports, and buffer size align with deployment needs.

**Section sources**
- [server.ts](file://src/server.ts#L20-L22)
- [socket.ts](file://src/modules/chat/socket.ts#L32-L39)
- [socket.ts](file://src/modules/chat/socket.ts#L11-L19)

### Client Connection Establishment
- Connect to the WebSocket endpoint from the browser or client SDK.
- Provide a valid JWT either in handshake auth or Authorization header.
- Listen for events such as new-message, typing, and error-message.

**Section sources**
- [middleware.ts](file://src/modules/chat/middleware.ts#L12-L24)
- [events/index.ts](file://src/modules/chat/events/index.ts#L32-L49)
- [events/index.ts](file://src/modules/chat/events/index.ts#L66-L93)

### Environment Variables
- Required variables include JWT secret and expiration, ensuring secure authentication.

**Section sources**
- [env.config.ts](file://src/config/env.config.ts#L10-L49)
- [env.config.ts](file://src/config/env.config.ts#L100-L104)