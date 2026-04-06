# Real-time Communication System

<cite>
**Referenced Files in This Document**
- [server.ts](../../../src/server.ts)
- [app.ts](../../../src/app.ts)
- [socket.ts](../../../src/modules/chat/socket.ts)
- [middleware.ts](../../../src/modules/chat/middleware.ts)
- [types.ts](../../../src/modules/chat/types.ts)
- [events/index.ts](../../../src/modules/chat/events/index.ts)
- [events/message.event.ts](../../../src/modules/chat/events/message.event.ts)
- [events/conversation.event.ts](../../../src/modules/chat/events/conversation.event.ts)
- [events/user-activity-status.event.ts](../../../src/modules/chat/events/user-activity-status.event.ts)
- [socket-room.util.ts](../../../src/utils/socket-room.util.ts)
- [message.service.ts](../../../src/modules/chat/message/service.ts)
- [conversation.service.ts](../../../src/modules/chat/conversation/service.ts)
- [message.producer.ts](../../../src/queues/message/message.producer.ts)
- [message.consumer.ts](../../../src/queues/message/message.consumer.ts)
- [user-activity-status.cache.ts](../../../src/cache/user-activity-status.cache.ts)
- [media.util.ts](../../../src/utils/media.util.ts)
- [conversation.repo.ts](../../../src/modules/chat/conversation/repo.ts)
- [message.repo.ts](../../../src/modules/chat/message/repo.ts)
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

This document describes the real-time communication system powering the Look-A-Like Match platform. It focuses on the Socket.IO implementation for real-time messaging, connection management, and event-driven architecture. It documents the chat system architecture, message handling workflows, conversation management, user activity status broadcasting, and room management. It also explains WebSocket connection protocols, message serialization formats, and client-server communication patterns, along with practical guidance for client-side implementation and error handling.

## Project Structure

The real-time system spans several modules:

- HTTP server bootstrap initializes Express and Socket.IO.
- Socket manager configures Socket.IO, middleware, and connection lifecycle.
- Event handlers manage conversation and message events.
- Message producer/consumer pipeline persists messages asynchronously.
- Room utilities and caches support presence and broadcast semantics.

```mermaid
graph TB
subgraph "HTTP Layer"
APP["Express App<br/>routes, middleware"]
SRV["HTTP Server"]
end
subgraph "Realtime Layer"
SM["Socket Manager<br/>Socket.IO server"]
MW["Middlewares<br/>auth, payload-size"]
EH["Event Handlers<br/>conversation, message"]
UA["User Activity Events<br/>online/offline"]
end
subgraph "Messaging Pipeline"
MP["Message Producer<br/>buffer + batch"]
MQ["BullMQ Queue"]
MC["Message Consumer<br/>worker"]
MS["Message Service<br/>save, group, status"]
end
subgraph "Caching & Rooms"
RSU["Room Utils<br/>presence checks"]
UAC["User Activity Cache<br/>online set"]
end
APP --> SRV
SRV --> SM
SM --> MW
SM --> EH
SM --> UA
EH --> MP
MP --> MQ
MQ --> MC
MC --> MS
SM --> RSU
UA --> UAC
```

**Diagram sources**

- [server.ts:18-35](../../../src/server.ts#L18-L35)
- [socket.ts:21-47](../../../src/modules/chat/socket.ts#L21-L47)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [events/index.ts:17-29](../../../src/modules/chat/events/index.ts#L17-L29)
- [events/message.event.ts:19-21](../../../src/modules/chat/events/message.event.ts#L19-L21)
- [message.producer.ts:6-19](../../../src/queues/message/message.producer.ts#L6-L19)
- [message.consumer.ts:5-23](../../../src/queues/message/message.consumer.ts#L5-L23)
- [message.service.ts:19-104](../../../src/modules/chat/message/service.ts#L19-L104)
- [socket-room.util.ts:4-24](../../../src/utils/socket-room.util.ts#L4-L24)
- [user-activity-status.cache.ts:3-19](../../../src/cache/user-activity-status.cache.ts#L3-L19)

**Section sources**

- [server.ts:18-35](../../../src/server.ts#L18-L35)
- [app.ts:24-67](../../../src/app.ts#L24-L67)

## Core Components

- Socket Manager: Initializes Socket.IO with CORS, transport, and payload limits; registers middleware and connection handlers; manages user presence and event registration.
- Middlewares: JWT-based authentication and payload size validation.
- Event Handlers: Conversation join/leave and message lifecycle (typing, send, seen, delete).
- Message Producer/Consumer: Asynchronous persistence via BullMQ with batching.
- Room Utilities: Presence checks and room metadata helpers.
- Caches: User online status stored in Redis-backed cache.

**Section sources**

- [socket.ts:21-47](../../../src/modules/chat/socket.ts#L21-L47)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [events/index.ts:17-29](../../../src/modules/chat/events/index.ts#L17-L29)
- [message.producer.ts:6-19](../../../src/queues/message/message.producer.ts#L6-L19)
- [message.consumer.ts:5-23](../../../src/queues/message/message.consumer.ts#L5-L23)
- [socket-room.util.ts:4-24](../../../src/utils/socket-room.util.ts#L4-L24)
- [user-activity-status.cache.ts:3-19](../../../src/cache/user-activity-status.cache.ts#L3-L19)

## Architecture Overview

The system integrates HTTP routes with Socket.IO for real-time features. On connection, the server authenticates the client, marks the user online, and registers event handlers. Messages are acknowledged immediately and enqueued for asynchronous persistence. Live delivery occurs when the receiver is present in the conversation room; otherwise, push notifications are produced.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Server as "HTTP Server"
participant IO as "Socket.IO Server"
participant MW as "Auth/Payload Middleware"
participant EH as "Event Handlers"
participant MP as "Message Producer"
participant MQ as "BullMQ Queue"
participant MC as "Message Consumer"
participant MS as "Message Service"
Client->>Server : "HTTP request (optional)"
Server-->>Client : "200 OK"
Client->>IO : "Connect with JWT token"
IO->>MW : "Run auth middleware"
MW-->>IO : "Attach user info"
IO->>EH : "Register handlers"
Client->>IO : "send-message {conversationId,senderId,receiverId,message}"
IO->>EH : "sendMessage()"
EH-->>Client : "acknowledge {success,messageId,timestamp}"
EH->>MP : "produce(messageData)"
MP->>MQ : "enqueue batch"
MQ-->>MC : "dequeue job"
MC->>MS : "saveManyMessages(batch)"
MS-->>MC : "persisted"
IO->>Client : "new-message {conversationId,...}"
```

**Diagram sources**

- [server.ts:20-35](../../../src/server.ts#L20-L35)
- [socket.ts:26-47](../../../src/modules/chat/socket.ts#L26-L47)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [events/index.ts:95-132](../../../src/modules/chat/events/index.ts#L95-L132)
- [events/message.event.ts:44-116](../../../src/modules/chat/events/message.event.ts#L44-L116)
- [message.producer.ts:10-19](../../../src/queues/message/message.producer.ts#L10-L19)
- [message.consumer.ts:25-27](../../../src/queues/message/message.consumer.ts#L25-L27)
- [message.service.ts:106-119](../../../src/modules/chat/message/service.ts#L106-L119)

## Detailed Component Analysis

### Socket Manager and Connection Lifecycle

- Initializes Socket.IO with CORS allowing all methods and WebSocket transport only.
- Enforces payload size limit matching the server's maxHttpBufferSize.
- Registers authentication middleware and payload size middleware.
- On connection:
  - Validates authenticated user.
  - Marks user online and emits broadcast presence update.
  - Registers event handlers for conversations and messages.
  - Sets up disconnect and error handlers.

```mermaid
flowchart TD
Start(["Client Connect"]) --> Auth["JWT Auth Middleware"]
Auth --> AuthOK{"Authenticated?"}
AuthOK --> |No| EmitErr["Emit 'error' and Disconnect"]
AuthOK --> |Yes| Online["Mark User Online<br/>Join 'user:{id}'"]
Online --> Register["Register Event Handlers"]
Register --> Rooms["Join Conversation Room(s)"]
Rooms --> Live["Live Messaging"]
Live --> Disconnect["Disconnect"]
Disconnect --> Offline["Mark User Offline<br/>Clear Caches"]
```

**Diagram sources**

- [socket.ts:26-47](../../../src/modules/chat/socket.ts#L26-L47)
- [socket.ts:61-87](../../../src/modules/chat/socket.ts#L61-L87)
- [events/user-activity-status.event.ts:9-29](../../../src/modules/chat/events/user-activity-status.event.ts#L9-L29)

**Section sources**

- [socket.ts:11-19](../../../src/modules/chat/socket.ts#L11-L19)
- [socket.ts:49-53](../../../src/modules/chat/socket.ts#L49-L53)
- [socket.ts:55-87](../../../src/modules/chat/socket.ts#L55-L87)

### Authentication and Payload Validation

- Token extraction from handshake auth or Authorization header.
- JWT verification attaches user identity to the socket.
- Payload size middleware blocks oversized events and emits a structured error.

```mermaid
flowchart TD
A["Incoming Packet"] --> B["Compute payload size"]
B --> C{"<= 10MB?"}
C --> |No| D["Emit 'payload-error'<br/>Block event"]
C --> |Yes| E["Pass to next middleware"]
E --> F["JWT Verify"]
F --> G{"Valid?"}
G --> |No| H["Reject with 'Authentication error'"]
G --> |Yes| I["Attach socket.userId/socket.user"]
```

**Diagram sources**

- [middleware.ts:58-78](../../../src/modules/chat/middleware.ts#L58-L78)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)

**Section sources**

- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [middleware.ts:58-78](../../../src/modules/chat/middleware.ts#L58-L78)

### Event-Driven Chat System

- Conversation events:
  - Join conversation: server-side marks all messages as seen and joins the room.
  - Leave conversation: leaves the room.
- Message events:
  - Typing indicators: start/stop typing broadcasts to the conversation room.
  - Send message: immediate acknowledgment, validation, media processing, enqueue, and live delivery if receiver is present; otherwise, push notification is produced.
  - Message seen: updates DB status and emits seen event to the room.
  - Delete message: removes from DB and emits deletion event to the room.

```mermaid
sequenceDiagram
participant C as "Client"
participant EH as "SocketEventHandler"
participant ME as "MessageEvent"
participant RU as "Room Utils"
participant NP as "Notification Producer"
C->>EH : "start-typing {conversationId,senderName,receiverId}"
EH->>ME : "handleStartTyping()"
ME-->>C : "typing {status : 'start'}"
C->>EH : "send-message {conversationId,senderId,receiverId,message,media}"
EH->>ME : "sendMessage(userId,payload,ack)"
ME-->>C : "ack {success,messageId,timestamp}"
ME->>RU : "isUserInRoom(conversationId,receiverId)"
alt Receiver Online
ME-->>C : "new-message {messageData,media}"
else Receiver Offline
ME->>NP : "produce(push notification)"
end
C->>EH : "message-seen {messageId}"
EH->>ME : "markMessageAsSeen()"
ME-->>C : "message-seen {status : 'seen',messageId}"
C->>EH : "delete-message {messageId}"
EH->>ME : "deleteMessage()"
ME-->>C : "message-deleted {messageId}"
```

**Diagram sources**

- [events/index.ts:65-164](../../../src/modules/chat/events/index.ts#L65-L164)
- [events/message.event.ts:28-116](../../../src/modules/chat/events/message.event.ts#L28-L116)
- [socket-room.util.ts:8-24](../../../src/utils/socket-room.util.ts#L8-L24)

**Section sources**

- [events/index.ts:31-63](../../../src/modules/chat/events/index.ts#L31-L63)
- [events/index.ts:65-164](../../../src/modules/chat/events/index.ts#L65-L164)
- [events/conversation.event.ts:4-17](../../../src/modules/chat/events/conversation.event.ts#L4-L17)
- [events/message.event.ts:28-116](../../../src/modules/chat/events/message.event.ts#L28-L116)

### Message Persistence Pipeline

- Producer buffers messages and flushes when batch size or delay threshold is reached.
- Consumer runs a worker with concurrency and lock renewal to persist batches to the database.

```mermaid
flowchart TD
PStart["sendMessage()"] --> Buffer["Append to buffer"]
Buffer --> Check{"Buffer >= BATCH_SIZE?"}
Check --> |Yes| Flush["flush()"]
Check --> |No| Schedule["scheduleFlush()"]
Flush --> Enqueue["Queue.add('messages',{messages})"]
Schedule --> Wait["setTimeout(BATCH_DELAY_MS)"]
Wait --> Flush
Enqueue --> Dequeue["Worker receives job"]
Dequeue --> Save["messageService.saveManyMessages()"]
```

**Diagram sources**

- [events/message.event.ts:108-116](../../../src/modules/chat/events/message.event.ts#L108-L116)
- [message.producer.ts:10-38](../../../src/queues/message/message.producer.ts#L10-L38)
- [message.consumer.ts:25-27](../../../src/queues/message/message.consumer.ts#L25-L27)

**Section sources**

- [message.producer.ts:6-19](../../../src/queues/message/message.producer.ts#L6-L19)
- [message.consumer.ts:5-23](../../../src/queues/message/message.consumer.ts#L5-L23)

### Room Management and Presence Tracking

- Rooms:
  - Users join rooms keyed by conversationId to receive live messages.
  - Presence checks determine whether to emit live or push notifications.
- Presence cache:
  - Online set tracks currently connected users.
  - Broadcasts user-online/user-offline to other clients.

```mermaid
classDiagram
class SocketRoomUtil {
+isUserInRoom(io,roomId,userId) boolean
+getUsersInRoom(io,roomId) string[]
+getRoomSize(io,roomId) number
+roomExists(io,roomId) boolean
}
class UserActivityStatusCache {
+setOnlineStatus(userId,isOnline) Promise<void>
+isUserOnline(userId) Promise<boolean|nil>
+getOnlineUsers() Promise<string[]>
+getOnlineUserCount() Promise<number>
+clearAllOnlineUsers() Promise<void>
}
class UserActivityStatusEvent {
+markUserOnline(socket) Promise<void>
+markUserOffline(socket) Promise<void>
}
SocketRoomUtil ..> Socket : "uses"
UserActivityStatusEvent --> UserActivityStatusCache : "reads/writes"
```

**Diagram sources**

- [socket-room.util.ts:4-63](../../../src/utils/socket-room.util.ts#L4-L63)
- [user-activity-status.cache.ts:3-53](../../../src/cache/user-activity-status.cache.ts#L3-L53)
- [events/user-activity-status.event.ts:9-48](../../../src/modules/chat/events/user-activity-status.event.ts#L9-L48)

**Section sources**

- [socket-room.util.ts:8-24](../../../src/utils/socket-room.util.ts#L8-L24)
- [user-activity-status.cache.ts:11-28](../../../src/cache/user-activity-status.cache.ts#L11-L28)
- [events/user-activity-status.event.ts:9-29](../../../src/modules/chat/events/user-activity-status.event.ts#L9-L29)

### Conversation Management

- Ensures conversations exist or are created between two users.
- Applies block/remove checks before returning conversation details.
- Formats paginated conversation lists with last message and counts.

**Section sources**

- [conversation.service.ts:16-51](../../../src/modules/chat/conversation/service.ts#L16-L51)
- [conversation.service.ts:53-64](../../../src/modules/chat/conversation/service.ts#L53-L64)
- [conversation.service.ts:100-146](../../../src/modules/chat/conversation/service.ts#L100-L146)

### Message Handling and Grouping

- Retrieves messages grouped by date (today, yesterday, or formatted date).
- Determines receiver presence and blocking/removed states for UI context.
- Saves single or batch messages to the database.

**Section sources**

- [message.service.ts:20-91](../../../src/modules/chat/message/service.ts#L20-L91)
- [message.service.ts:93-135](../../../src/modules/chat/message/service.ts#L93-L135)

## Dependency Analysis

The real-time system exhibits layered dependencies:

- Server bootstraps HTTP app, Socket.IO, Redis, and workers.
- Socket manager depends on middlewares and event handlers.
- Event handlers depend on services, room utilities, and caches.
- Producer/Consumer pipeline decouples persistence from real-time delivery.

```mermaid
graph LR
SRV["server.ts"] --> APP["app.ts"]
SRV --> SM["socket.ts"]
SM --> MW["middleware.ts"]
SM --> EH["events/index.ts"]
EH --> ME["events/message.event.ts"]
EH --> CE["events/conversation.event.ts"]
ME --> RU["socket-room.util.ts"]
ME --> MS["message.service.ts"]
ME --> MP["message.producer.ts"]
MP --> MQ["BullMQ"]
MQ --> MC["message.consumer.ts"]
MC --> MS
UA["events/user-activity-status.event.ts"] --> UAC["user-activity-status.cache.ts"]
```

**Diagram sources**

- [server.ts:20-35](../../../src/server.ts#L20-L35)
- [socket.ts:26-47](../../../src/modules/chat/socket.ts#L26-L47)
- [events/index.ts:17-29](../../../src/modules/chat/events/index.ts#L17-L29)
- [events/message.event.ts:19-21](../../../src/modules/chat/events/message.event.ts#L19-L21)
- [message.producer.ts:6-19](../../../src/queues/message/message.producer.ts#L6-L19)
- [message.consumer.ts:5-23](../../../src/queues/message/message.consumer.ts#L5-L23)
- [user-activity-status.cache.ts:3-19](../../../src/cache/user-activity-status.cache.ts#L3-L19)

**Section sources**

- [server.ts:20-35](../../../src/server.ts#L20-L35)
- [socket.ts:26-47](../../../src/modules/chat/socket.ts#L26-L47)
- [events/index.ts:17-29](../../../src/modules/chat/events/index.ts#L17-L29)

## Performance Considerations

- Transport and buffer sizing:
  - WebSocket-only transport reduces overhead.
  - 10 MB maxHttpBufferSize and matching payload size middleware prevent memory pressure.
- Batching and async persistence:
  - Producer batches up to a fixed size and flushes after a short delay to reduce Redis and DB load.
  - Consumer concurrency and lock duration balance throughput and reliability.
- Presence checks:
  - Room membership checks avoid unnecessary work when the receiver is offline.
- Caching:
  - Online user set enables efficient broadcast and UI updates.

## Troubleshooting Guide

Common issues and remedies:

- Authentication failures:
  - Ensure the client passes a valid JWT token in handshake auth or Authorization header.
  - On invalid token, the server emits an error and rejects the connection.
- Payload too large:
  - The server blocks events exceeding 10 MB and emits a structured payload-error event.
- Connection errors:
  - The server logs socket errors and disconnects unauthenticated sockets.
- Delivery confirmation:
  - Clients receive an immediate acknowledgment upon sending a message.
  - Live delivery occurs only when the receiver is present in the conversation room; otherwise, push notifications are produced.
- Presence updates:
  - User presence is broadcast on connect/disconnect; verify the user joined the correct room.

**Section sources**

- [middleware.ts:12-31](../../../src/modules/chat/middleware.ts#L12-L31)
- [middleware.ts:62-78](../../../src/modules/chat/middleware.ts#L62-L78)
- [socket.ts:64-68](../../../src/modules/chat/socket.ts#L64-L68)
- [events/message.event.ts:59-64](../../../src/modules/chat/events/message.event.ts#L59-L64)
- [events/message.event.ts:103-123](../../../src/modules/chat/events/message.event.ts#L103-L123)
- [events/user-activity-status.event.ts:50-61](../../../src/modules/chat/events/user-activity-status.event.ts#L50-L61)

## Conclusion

The Look-A-Like Match real-time system combines Socket.IO for live messaging, BullMQ for reliable persistence, and Redis-backed caching for presence. It provides robust event-driven features including typing indicators, message delivery acknowledgments, seen receipts, and room-based broadcasting. The architecture balances responsiveness with scalability through batching and asynchronous processing.

## Appendices

### WebSocket Protocol and Handshake

- Transport: WebSocket only.
- Handshake: Client must supply a JWT token either in handshake auth or Authorization header.
- Room naming: Conversation rooms identified by conversationId; user-specific rooms by user:{id}.

**Section sources**

- [socket.ts:11-19](../../../src/modules/chat/socket.ts#L11-L19)
- [middleware.ts:12-24](../../../src/modules/chat/middleware.ts#L12-L24)
- [events/user-activity-status.event.ts:13-13](../../../src/modules/chat/events/user-activity-status.event.ts#L13-L13)

### Message Serialization and Acknowledgment

- Send message payload includes conversationId, senderId, receiverId, message content, and optional media array.
- Immediate acknowledgment includes success flag, messageId, and timestamp.
- Media URLs are constructed server-side using CloudFront base URL.

**Section sources**

- [types.ts:37-43](../../../src/modules/chat/types.ts#L37-L43)
- [events/message.event.ts:59-64](../../../src/modules/chat/events/message.event.ts#L59-L64)
- [events/message.event.ts:149-154](../../../src/modules/chat/events/message.event.ts#L149-L154)

### Client Implementation Examples

- Connect:
  - Initialize Socket.IO client with the server URL and pass the JWT token in options.auth.
- Join conversation:
  - Emit join-conversation with conversationId.
- Typing:
  - Emit start-typing and stop-typing with conversationId and senderName.
- Send message:
  - Emit send-message with conversationId, senderId, receiverId, message, and optional media.
  - Handle acknowledgment and display immediate UI feedback.
- Receive live message:
  - Listen for new-message and render content; append media URLs if present.
- Mark seen:
  - Emit message-seen with messageId when the message becomes visible.
- Leave conversation:
  - Emit leave-conversation with conversationId.

**Section sources**

- [events/index.ts:32-62](../../../src/modules/chat/events/index.ts#L32-L62)
- [events/index.ts:66-164](../../../src/modules/chat/events/index.ts#L66-L164)
- [events/message.event.ts:28-41](../../../src/modules/chat/events/message.event.ts#L28-L41)
