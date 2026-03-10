# WebSocket Interfaces

<cite>
**Referenced Files in This Document**
- [socket.ts](file://src/modules/chat/socket.ts)
- [middleware.ts](file://src/modules/chat/middleware.ts)
- [types.ts](file://src/modules/chat/types.ts)
- [events/index.ts](file://src/modules/chat/events/index.ts)
- [events/conversation.event.ts](file://src/modules/chat/events/conversation.event.ts)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts)
- [events/user-activity-status.event.ts](file://src/modules/chat/events/user-activity-status.event.ts)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts)
- [server.ts](file://src/server.ts)
- [app.ts](file://src/app.ts)
- [env.config.ts](file://src/config/env.config.ts)
- [message.enums.ts](file://src/modules/chat/message/enums.ts)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts)
- [message.producer.ts](file://src/queues/message/message.producer.ts)
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts)
- [openapi.yaml](file://openapi.yaml)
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
This document describes the WebSocket interfaces powering real-time communication in the Look-A-Like Match platform. It covers the Socket.IO server implementation, connection lifecycle, authentication and authorization, room management, event-driven architecture, and operational guidance for clients and operators. It focuses on the following event families:
- Conversation events: join and leave conversations
- Message events: send, typing indicators, seen notifications, and deletion
- User activity status events: online/offline broadcasting

## Project Structure
The WebSocket stack is implemented under the chat module and integrates with the HTTP server initialization and queue-based persistence pipeline.

```mermaid
graph TB
subgraph "HTTP Server"
A["Express App<br/>app.ts"]
B["HTTP Server<br/>server.ts"]
end
subgraph "Socket.IO Layer"
C["SocketManager<br/>socket.ts"]
D["SocketEventHandler<br/>events/index.ts"]
E["MessageEvent<br/>events/message.event.ts"]
F["ConversationEvent<br/>events/conversation.event.ts"]
G["UserActivityStatusEvent<br/>events/user-activity-status.event.ts"]
H["SocketRoomUtil<br/>utils/socket-room.util.ts"]
end
subgraph "Security & Payload"
I["socketAuthMiddleware<br/>middleware.ts"]
J["payloadSizeMiddleware<br/>middleware.ts"]
K["Types & Payloads<br/>types.ts"]
end
subgraph "Persistence Pipeline"
L["MessageProducer<br/>queues/message/message.producer.ts"]
M["MessageConsumer<br/>queues/message/message.consumer.ts"]
end
A --> B
B --> C
C --> D
D --> E
D --> F
C --> G
E --> H
C --> I
C --> J
E --> L
L --> M
```

**Diagram sources**
- [server.ts](file://src/server.ts#L1-L37)
- [app.ts](file://src/app.ts#L1-L68)
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)
- [events/index.ts](file://src/modules/chat/events/index.ts#L1-L166)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L1-L211)
- [events/conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L1-L18)
- [events/user-activity-status.event.ts](file://src/modules/chat/events/user-activity-status.event.ts#L1-L106)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L1-L64)
- [middleware.ts](file://src/modules/chat/middleware.ts#L1-L79)
- [types.ts](file://src/modules/chat/types.ts#L1-L118)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)

**Section sources**
- [server.ts](file://src/server.ts#L1-L37)
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)
- [events/index.ts](file://src/modules/chat/events/index.ts#L1-L166)

## Core Components
- SocketManager: Initializes Socket.IO with CORS, transports, and payload limits; registers middleware and connection handlers; manages user online/offline status and handler registration.
- SocketEventHandler: Central event router registering conversation and message handlers.
- MessageEvent: Implements message lifecycle (send, typing, seen, delete), media processing, acknowledgment, and delivery decisions.
- ConversationEvent: Handles joining and leaving conversation rooms and marks messages as seen.
- UserActivityStatusEvent: Manages user presence via dedicated rooms and broadcasts online/offline events.
- SocketRoomUtil: Utility for checking room membership, retrieving users in a room, and room existence.
- Middleware: JWT-based authentication and payload size enforcement.
- Types: Strongly typed payloads and data structures for events and acknowledgments.

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L21-L98)
- [events/index.ts](file://src/modules/chat/events/index.ts#L17-L166)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L19-L211)
- [events/conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L4-L18)
- [events/user-activity-status.event.ts](file://src/modules/chat/events/user-activity-status.event.ts#L9-L106)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L4-L64)
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L79)
- [types.ts](file://src/modules/chat/types.ts#L9-L118)

## Architecture Overview
The WebSocket server is attached to the HTTP server during application bootstrap. Upon connection, the Socket.IO server authenticates the client using a JWT token, enforces payload size limits, and registers per-socket handlers. Messages are persisted asynchronously via a Redis-backed queue, while live updates are emitted to conversation rooms and user-specific rooms.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Server as "HTTP Server<br/>server.ts"
participant IO as "SocketManager<br/>socket.ts"
participant MW as "Auth & Payload Middlewares<br/>middleware.ts"
participant Handler as "SocketEventHandler<br/>events/index.ts"
participant Msg as "MessageEvent<br/>events/message.event.ts"
participant Room as "SocketRoomUtil<br/>utils/socket-room.util.ts"
participant Queue as "MessageProducer<br/>queues/message/message.producer.ts"
Client->>Server : "HTTP request to start WS session"
Server->>IO : "initializeSocket(server)"
Client->>IO : "connect with JWT token"
IO->>MW : "apply socketAuthMiddleware"
MW-->>IO : "attach userId/user"
IO->>IO : "markUserOnline"
IO->>Handler : "registerHandlers(socket)"
Client->>Handler : "join-conversation"
Handler->>Room : "socket.join(conversationId)"
Handler-->>Client : "conversation-seen"
Client->>Handler : "send-message"
Handler->>Msg : "sendMessage(..., acknowledge)"
Msg-->>Client : "acknowledge {success, messageId}"
Msg->>Queue : "produce(messageData)"
Msg->>Room : "emit new-message if receiver present"
Msg-->>Client : "message-status-update (DELIVERED)"
```

**Diagram sources**
- [server.ts](file://src/server.ts#L20-L22)
- [socket.ts](file://src/modules/chat/socket.ts#L26-L87)
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L31)
- [events/index.ts](file://src/modules/chat/events/index.ts#L26-L164)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L44-L116)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L8-L24)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L10-L37)

## Detailed Component Analysis

### Socket.IO Server Initialization and Lifecycle
- Initialization: Creates a Socket.IO server with CORS allowing credentials, restricting transports to WebSocket, and setting a 10 MB max payload size.
- Connection handling: Validates authenticated sockets, marks user online, registers event handlers, and sets up disconnect and error handlers.
- Disconnect: Marks user offline and logs disconnection.

```mermaid
flowchart TD
Start(["Initialize Socket.IO"]) --> Config["Apply CORS and Transport Settings"]
Config --> UseAuth["Use socketAuthMiddleware"]
UseAuth --> UsePayload["Use payloadSizeMiddleware"]
UsePayload --> OnConnect["On 'connection'"]
OnConnect --> Validate["Validate socket.userId"]
Validate --> |Invalid| EmitErr["Emit 'error' and disconnect"]
Validate --> |Valid| Online["markUserOnline"]
Online --> Register["registerHandlers(socket)"]
Register --> OnDisconnect["On 'disconnect'"]
OnDisconnect --> Offline["markUserOffline"]
```

**Diagram sources**
- [socket.ts](file://src/modules/chat/socket.ts#L11-L87)
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L31)

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L21-L98)
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L31)

### Authentication and Authorization
- Token extraction: Accepts token from handshake auth or Authorization header.
- Verification: Uses JWT secret from environment to decode and attach user identity to the socket.
- Authorization checks: Handlers enforce sender identity for message operations and apply blocking/removal checks.

```mermaid
sequenceDiagram
participant Client as "Client"
participant IO as "SocketManager"
participant MW as "socketAuthMiddleware"
participant Handler as "SocketEventHandler"
Client->>IO : "connect { auth : { token } }"
IO->>MW : "verify JWT"
MW-->>IO : "socket.userId, socket.user"
IO->>Handler : "registerHandlers(socket)"
Handler->>Handler : "authorize senderId vs socket.userId"
```

**Diagram sources**
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L31)
- [events/index.ts](file://src/modules/chat/events/index.ts#L95-L132)

**Section sources**
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L31)
- [events/index.ts](file://src/modules/chat/events/index.ts#L95-L132)

### Room Management Patterns
- User rooms: Each user joins a room named after their user ID (e.g., user:{userId}) for direct messaging.
- Conversation rooms: Clients join conversation-specific rooms identified by conversationId.
- Utilities: Check membership, enumerate users, and inspect room sizes.

```mermaid
classDiagram
class SocketRoomUtil {
+isUserInRoom(io, roomId, userId) boolean
+getUsersInRoom(io, roomId) string[]
+getRoomSize(io, roomId) number
+roomExists(io, roomId) boolean
}
```

**Diagram sources**
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L4-L64)

**Section sources**
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L8-L62)

### Conversation Events
- join-conversation: Validates user, marks all messages in the conversation as seen, joins the socket to the conversation room, and notifies others.
- leave-conversation: Leaves the conversation room.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Handler as "SocketEventHandler"
participant Conv as "ConversationEvent"
participant Room as "Socket.IO Rooms"
Client->>Handler : "join-conversation { conversationId }"
Handler->>Conv : "joinConversation(userId, payload)"
Conv-->>Handler : "{ conversationId }"
Handler->>Room : "socket.join(conversationId)"
Handler-->>Client : "conversation-seen { success, conversationId }"
```

**Diagram sources**
- [events/index.ts](file://src/modules/chat/events/index.ts#L32-L49)
- [events/conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L5-L16)

**Section sources**
- [events/index.ts](file://src/modules/chat/events/index.ts#L31-L63)
- [events/conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L4-L18)

### Message Events
- send-message: Validates sender identity, enforces media constraints, acknowledges immediately, checks removal/blocking, processes media, builds message data, enqueues for persistence, and emits live message if receiver is present; otherwise schedules a push notification.
- start-typing/stop-typing: Broadcasts typing indicators to the conversation room.
- message-seen: Updates message seen status and notifies the conversation room.
- delete-message: Deletes message and notifies the conversation room.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Handler as "SocketEventHandler"
participant Msg as "MessageEvent"
participant Room as "Socket.IO Rooms"
participant Queue as "MessageProducer"
participant Consumer as "MessageConsumer"
Client->>Handler : "send-message { conversationId, senderId, receiverId, message, media }"
Handler->>Msg : "sendMessage(socket.userId, payload, acknowledge)"
Msg-->>Client : "acknowledge { success, messageId, timestamp }"
Msg->>Queue : "produce(messageData)"
Msg->>Room : "emit 'new-message' if receiver present"
Consumer-->>Msg : "saveManyMessages(batch)"
Msg-->>Client : "'message-status-update' DELIVERED"
Client->>Handler : "message-seen { messageId }"
Handler-->>Room : "emit 'message-seen' { status, messageId }"
```

**Diagram sources**
- [events/index.ts](file://src/modules/chat/events/index.ts#L95-L164)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L44-L147)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L10-L37)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L25-L27)

**Section sources**
- [events/index.ts](file://src/modules/chat/events/index.ts#L65-L164)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L27-L147)
- [message.enums.ts](file://src/modules/chat/message/enums.ts#L1-L13)

### User Activity Status Events
- markUserOnline: Joins user-specific room, refreshes caches related to removals and blocks, sets online status in cache, and broadcasts user-online to other clients.
- markUserOffline: Clears caches and broadcasts user-offline.

```mermaid
sequenceDiagram
participant IO as "SocketManager"
participant Status as "UserActivityStatusEvent"
participant Cache as "UserActivityStatusCache"
participant Room as "Socket.IO Rooms"
IO->>Status : "markUserOnline(socket)"
Status->>Room : "socket.join('user : ' + userId)"
Status->>Cache : "setOnlineStatus(userId, true)"
Status-->>Room : "broadcast 'user-online' { userId }"
IO->>Status : "markUserOffline(socket)"
Status->>Cache : "setOnlineStatus(userId, false)"
Status-->>Room : "broadcast 'user-offline' { userId }"
```

**Diagram sources**
- [socket.ts](file://src/modules/chat/socket.ts#L70-L79)
- [events/user-activity-status.event.ts](file://src/modules/chat/events/user-activity-status.event.ts#L10-L48)
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L11-L28)

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L70-L79)
- [events/user-activity-status.event.ts](file://src/modules/chat/events/user-activity-status.event.ts#L9-L106)
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L3-L53)

### Event Payload Structures and Formats
- JoinConversationPayload: { conversationId: string }
- SendMessagePayload: { conversationId: string, senderId: string, receiverId: string, message: string, media?: MediaFile[] }
- MessageSeenPayload: { conversationId: string, messageId: string }
- MessageDeletePayload: { conversationId: string, messageId: string }
- MessageTypingPayload: { conversationId: string, senderName: string, receiverId: string }
- UserActivityStatusPayload: { userId: string }
- MessageData: { conversationId: string, senderId: string, receiverId: string, message: { id: string, type: MessageType, content?: string, createdAt: Date }, media?: string }
- MessageAcknowledgement: { success: boolean, timestamp: string, messageId?: string }

**Section sources**
- [types.ts](file://src/modules/chat/types.ts#L23-L118)
- [message.enums.ts](file://src/modules/chat/message/enums.ts#L7-L12)

### Client-Side Connection Examples and Listener Implementations
- Establishing a connection:
  - Connect to the server with a JWT token either via handshake auth or Authorization header.
  - Join user-specific room "user:{userId}" upon successful authentication.
- Listening for events:
  - Conversation: listen for "conversation-seen" after joining a conversation.
  - Messages: listen for "new-message", "message-seen", and "message-status-update".
  - Typing: listen for "typing" events.
  - Presence: listen for "user-online" and "user-offline".
- Emitting events:
  - Join/leave conversations: "join-conversation" and "leave-conversation".
  - Send messages: "send-message" with acknowledgment callback.
  - Typing indicators: "start-typing" and "stop-typing".
  - Seen/read: "message-seen" and "delete-message".

Note: The OpenAPI specification documents HTTP endpoints but does not define WebSocket endpoints. Clients should use the documented HTTP authentication to obtain a JWT and then pass it to the WebSocket connection.

**Section sources**
- [middleware.ts](file://src/modules/chat/middleware.ts#L12-L24)
- [events/index.ts](file://src/modules/chat/events/index.ts#L32-L164)
- [openapi.yaml](file://openapi.yaml#L1-L10)

### Error Handling Strategies
- Authentication errors: Emit "error" and disconnect unauthorized sockets.
- Payload too large: Emit "payload-error" and drop oversized events.
- Handler errors: Errors thrown inside event listeners are logged and surfaced to clients as "error" events.
- Acknowledgment failures: On message send failure, acknowledge with success=false and emit "error-message".

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L64-L86)
- [middleware.ts](file://src/modules/chat/middleware.ts#L33-L79)
- [events/index.ts](file://src/modules/chat/events/index.ts#L45-L131)

### Reconnection Mechanisms
- Transport: Only WebSocket transport is enabled, ensuring persistent, bidirectional communication.
- Payload size limit: Enforced at the engine level to prevent resource exhaustion.
- Client responsibility: Implement exponential backoff and jitter for automatic reconnection attempts; reconnect with the latest JWT if required.

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L11-L19)
- [middleware.ts](file://src/modules/chat/middleware.ts#L58-L79)

### Security Considerations
- Authentication: JWT verification occurs during handshake; socket.userId and socket.user are attached for downstream authorization.
- Authorization: Handlers validate sender identity and enforce blocking/removal checks before processing actions.
- Payload limits: Enforced at both Socket.IO engine and middleware layers.
- Environment secrets: JWT secret and other sensitive configuration are loaded from environment variables.

**Section sources**
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L31)
- [events/index.ts](file://src/modules/chat/events/index.ts#L95-L132)
- [env.config.ts](file://src/config/env.config.ts#L10-L49)

### Performance Optimization Techniques
- Batch persistence: MessageProducer batches and flushes jobs to reduce Redis overhead.
- Concurrency: MessageConsumer workers process jobs concurrently with lock renewal.
- Room checks: Efficiently determine presence before emitting live events to avoid unnecessary work.
- Payload limits: Prevent large payloads from overwhelming memory and network.

**Section sources**
- [message.producer.ts](file://src/queues/message/message.producer.ts#L3-L46)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L8-L48)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L161-L176)

## Dependency Analysis
```mermaid
graph LR
A["socket.ts"] --> B["events/index.ts"]
A --> C["middleware.ts"]
B --> D["events/message.event.ts"]
B --> E["events/conversation.event.ts"]
D --> F["utils/socket-room.util.ts"]
D --> G["queues/message/message.producer.ts"]
G --> H["queues/message/message.consumer.ts"]
A --> I["config/env.config.ts"]
D --> I
B --> I
```

**Diagram sources**
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)
- [events/index.ts](file://src/modules/chat/events/index.ts#L1-L166)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L1-L211)
- [events/conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L1-L18)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L1-L64)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [env.config.ts](file://src/config/env.config.ts#L83-L156)

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)
- [events/index.ts](file://src/modules/chat/events/index.ts#L1-L166)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L1-L211)
- [events/conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L1-L18)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L1-L64)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [env.config.ts](file://src/config/env.config.ts#L83-L156)

## Performance Considerations
- Use batching for message production to minimize Redis round-trips.
- Monitor queue backlog and adjust concurrency based on workload.
- Keep payload sizes reasonable; leverage media processing and CDN URLs.
- Avoid unnecessary broad emits; prefer targeted room emits.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Authentication failures:
  - Verify JWT token presence and validity.
  - Confirm JWT_SECRET matches server configuration.
- Payload errors:
  - Reduce payload size or split into smaller chunks.
  - Check middleware payload size thresholds.
- Missing live messages:
  - Ensure receiver is present in the conversation room.
  - Confirm producer/consumer are running and healthy.
- Presence issues:
  - Check user-specific room joins and cache entries.
  - Validate online/offline broadcasts.

**Section sources**
- [middleware.ts](file://src/modules/chat/middleware.ts#L15-L31)
- [middleware.ts](file://src/modules/chat/middleware.ts#L62-L75)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L168-L176)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L36-L42)
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L11-L28)

## Conclusion
The WebSocket implementation provides a robust, event-driven real-time layer for conversations, messages, and user presence. It enforces strong authentication and authorization, optimizes throughput via batching and queues, and offers clear room-based communication patterns. Clients should implement resilient reconnection and adhere to payload limits for optimal performance.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### WebSocket Event Reference
- Conversation
  - Client emits: join-conversation, leave-conversation
  - Server emits: conversation-seen
- Message
  - Client emits: send-message, start-typing, stop-typing, message-seen, delete-message
  - Server emits: new-message, typing, message-seen, message-status-update, message-deleted
- User Activity
  - Server emits: user-online, user-offline

**Section sources**
- [events/index.ts](file://src/modules/chat/events/index.ts#L32-L164)
- [events/message.event.ts](file://src/modules/chat/events/message.event.ts#L28-L147)
- [events/user-activity-status.event.ts](file://src/modules/chat/events/user-activity-status.event.ts#L50-L61)