# Event System & User Activity

<cite>
**Referenced Files in This Document**
- [socket.ts](file://src/modules/chat/socket.ts)
- [index.ts](file://src/modules/chat/events/index.ts)
- [user-activity-status.event.ts](file://src/modules/chat/events/user-activity-status.event.ts)
- [conversation.event.ts](file://src/modules/chat/events/conversation.event.ts)
- [message.event.ts](file://src/modules/chat/events/message.event.ts)
- [types.ts](file://src/modules/chat/types.ts)
- [middleware.ts](file://src/modules/chat/middleware.ts)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts)
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts)
- [block.cache.ts](file://src/cache/block.cache.ts)
- [remove.cache.ts](file://src/cache/remove.cache.ts)
- [message.producer.ts](file://src/queues/message/message.producer.ts)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts)
- [cache.util.ts](file://src/utils/cache.util.ts)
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
This document explains the event-driven architecture enabling real-time communication. It covers the event handler system, event registration, message broadcasting, user activity status (online/offline), conversation events (joining/leaving), and message events (real-time delivery, read receipts, typing indicators). It also provides examples for creating custom events, subscribing to events, and updating UI reactively.

## Project Structure
The real-time system centers around Socket.IO with modular event handlers and a queue-backed persistence pipeline. Middleware secures and validates connections. Caches maintain user presence and relationship states. A producer/consumer model persists messages asynchronously while emitting live events to connected clients.

```mermaid
graph TB
subgraph "Realtime Layer"
SM["SocketManager<br/>socket.ts"]
EH["SocketEventHandler<br/>events/index.ts"]
UA["UserActivityStatusEvent<br/>user-activity-status.event.ts"]
CE["ConversationEvent<br/>conversation.event.ts"]
ME["MessageEvent<br/>message.event.ts"]
end
subgraph "Utilities"
MW["Middleware<br/>middleware.ts"]
SRU["SocketRoomUtil<br/>socket-room.util.ts"]
UAC["UserActivityStatusCache<br/>user-activity-status.cache.ts"]
BC["BlockCache<br/>block.cache.ts"]
RC["RemovedCache<br/>remove.cache.ts"]
end
subgraph "Queues"
MP["MessageProducer<br/>message.producer.ts"]
MC["MessageConsumer<br/>message.consumer.ts"]
NP["NotificationProducer<br/>notification.producer.ts"]
NC["NotificationConsumer<br/>notification.consumer.ts"]
end
SM --> EH
SM --> UA
EH --> CE
EH --> ME
EH --> MW
ME --> MP
MP --> MC
ME --> SRU
UA --> UAC
ME --> BC
ME --> RC
ME --> NP
NP --> NC
```

**Diagram sources**
- [socket.ts](file://src/modules/chat/socket.ts#L21-L98)
- [index.ts](file://src/modules/chat/events/index.ts#L17-L166)
- [user-activity-status.event.ts](file://src/modules/chat/events/user-activity-status.event.ts#L9-L106)
- [conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L4-L18)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L19-L211)
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L79)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L4-L64)
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L3-L54)
- [block.cache.ts](file://src/cache/block.cache.ts#L3-L153)
- [remove.cache.ts](file://src/cache/remove.cache.ts#L3-L153)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L6-L46)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L5-L49)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L14-L20)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L6-L52)

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L21-L98)
- [index.ts](file://src/modules/chat/events/index.ts#L17-L166)

## Core Components
- SocketManager initializes Socket.IO, applies middleware, and registers connection lifecycle handlers for user presence and event registration.
- SocketEventHandler binds client events to domain actions (conversation joins/leaves, message send/read/delete, typing indicators).
- UserActivityStatusEvent manages online/offline broadcasts and maintains presence caches.
- MessageEvent encapsulates message lifecycle: typing indicators, send acknowledgment, delivery, seen, deletion, and media URL building.
- ConversationEvent updates conversation read status upon joining.
- Middleware enforces authentication and payload size limits.
- Utilities support room membership checks and cache operations.
- Queue producers/consumers persist messages and dispatch notifications asynchronously.

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L21-L98)
- [index.ts](file://src/modules/chat/events/index.ts#L17-L166)
- [user-activity-status.event.ts](file://src/modules/chat/events/user-activity-status.event.ts#L9-L106)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L19-L211)
- [conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L4-L18)
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L79)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L4-L64)
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L3-L54)
- [block.cache.ts](file://src/cache/block.cache.ts#L3-L153)
- [remove.cache.ts](file://src/cache/remove.cache.ts#L3-L153)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L6-L46)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L5-L49)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L14-L20)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L6-L52)

## Architecture Overview
The system integrates Socket.IO for real-time events with Redis-backed caching and BullMQ for asynchronous persistence and notifications.

```mermaid
sequenceDiagram
participant Client as "Client"
participant IO as "SocketManager<br/>socket.ts"
participant EH as "SocketEventHandler<br/>events/index.ts"
participant UA as "UserActivityStatusEvent<br/>user-activity-status.event.ts"
participant CE as "ConversationEvent<br/>conversation.event.ts"
participant ME as "MessageEvent<br/>message.event.ts"
participant SRU as "SocketRoomUtil<br/>socket-room.util.ts"
participant MP as "MessageProducer<br/>message.producer.ts"
participant MC as "MessageConsumer<br/>message.consumer.ts"
Client->>IO : Connect (JWT token)
IO->>UA : markUserOnline(socket)
UA-->>Client : Broadcast "user-online"
IO->>EH : registerHandlers(socket)
EH->>CE : join-conversation
CE-->>Client : conversation-seen
EH->>ME : send-message
ME->>MP : produce(messageData)
MP-->>MC : enqueue batch
MC-->>MC : saveManyMessages(batch)
ME->>SRU : isUserInRoom(conversationId, receiverId)
alt Receiver online
ME-->>Client : new-message
else Receiver offline
ME-->>Client : push notification via queue
end
Client-->>EH : message-seen
EH-->>Client : message-seen
```

**Diagram sources**
- [socket.ts](file://src/modules/chat/socket.ts#L55-L87)
- [index.ts](file://src/modules/chat/events/index.ts#L31-L164)
- [user-activity-status.event.ts](file://src/modules/chat/events/user-activity-status.event.ts#L10-L48)
- [conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L5-L16)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L44-L116)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L8-L24)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L10-L38)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L25-L28)

## Detailed Component Analysis

### Socket Manager and Lifecycle
- Initializes Socket.IO with CORS, transport, and payload limits.
- Applies authentication and payload-size middleware.
- On connect: marks user online, registers handlers, sets disconnect and error handlers.
- On disconnect: marks user offline.

```mermaid
flowchart TD
Start(["Initialize SocketManager"]) --> Config["Apply middleware<br/>auth + payload size"]
Config --> OnConnect["On 'connection'"]
OnConnect --> Auth{"Has userId?"}
Auth --> |No| Disconnect["Emit error + disconnect"]
Auth --> |Yes| Online["markUserOnline(socket)"]
Online --> Register["registerHandlers(socket)"]
Register --> OnDisconnect["On 'disconnect'"]
OnDisconnect --> Offline["markUserOffline(socket)"]
Offline --> End(["Ready"])
```

**Diagram sources**
- [socket.ts](file://src/modules/chat/socket.ts#L26-L87)

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L21-L98)

### Event Handler Registration and Broadcasting
- Registers conversation handlers: join-conversation and leave-conversation.
- Registers message handlers: start-typing, stop-typing, send-message, message-seen, delete-message.
- Emits events to rooms or globally, and acknowledges senders immediately.

```mermaid
sequenceDiagram
participant S as "Socket"
participant EH as "SocketEventHandler"
participant CE as "ConversationEvent"
participant ME as "MessageEvent"
S->>EH : join-conversation
EH->>CE : joinConversation(userId, payload)
CE-->>EH : {conversationId}
EH-->>S : conversation-seen
S->>EH : send-message
EH->>ME : sendMessage(userId, payload, ack)
ME-->>S : ack {success, messageId, timestamp}
alt shouldDeliver
ME-->>S : new-message
else receiver offline
ME-->>S : push notification via queue
end
S->>EH : message-seen
EH-->>S : message-seen
```

**Diagram sources**
- [index.ts](file://src/modules/chat/events/index.ts#L31-L164)
- [conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L5-L16)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L44-L116)

**Section sources**
- [index.ts](file://src/modules/chat/events/index.ts#L26-L164)

### User Activity Status Events
- Online: joins user-specific room, loads relationship caches, sets online status, broadcasts user-online.
- Offline: clears relationship caches, sets offline status, broadcasts user-offline.
- Presence indicators: emits to all other sockets except the sender.

```mermaid
flowchart TD
UStart(["User connects"]) --> JoinRoom["Join 'user:{userId}' room"]
JoinRoom --> LoadCaches["Load removed/blocked caches"]
LoadCaches --> SetOnline["Cache setOnlineStatus(userId, true)"]
SetOnline --> BroadcastOnline["Broadcast 'user-online'"]
UEnd(["User disconnects"]) --> ClearCaches["Clear caches"]
ClearCaches --> SetOffline["Cache setOnlineStatus(userId, false)"]
SetOffline --> BroadcastOffline["Broadcast 'user-offline'"]
```

**Diagram sources**
- [user-activity-status.event.ts](file://src/modules/chat/events/user-activity-status.event.ts#L10-L48)
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L11-L28)

**Section sources**
- [user-activity-status.event.ts](file://src/modules/chat/events/user-activity-status.event.ts#L9-L106)
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L3-L54)

### Conversation Events
- Joining a conversation marks all messages in that conversation as seen for the user.
- Participants receive a conversation-seen confirmation.

```mermaid
sequenceDiagram
participant C as "Client"
participant EH as "SocketEventHandler"
participant CE as "ConversationEvent"
C->>EH : join-conversation {conversationId}
EH->>CE : joinConversation(userId, payload)
CE-->>EH : {conversationId}
EH-->>C : conversation-seen
```

**Diagram sources**
- [index.ts](file://src/modules/chat/events/index.ts#L31-L63)
- [conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L5-L16)

**Section sources**
- [conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L4-L18)
- [index.ts](file://src/modules/chat/events/index.ts#L31-L63)

### Message Events: Real-Time Delivery, Read Receipts, Typing Indicators
- Typing indicators: start-typing and stop-typing emit a unified typing event to the conversation room.
- Send message: verifies sender identity, enforces media limits, acknowledges immediately, checks removal/blocked relationships, processes media, enqueues message, and emits new-message if receiver is present; otherwise, queues a push notification.
- Read receipts: message-seen updates database and emits message-seen to the room.
- Delete message: deletes from database and emits message-deleted to the room.

```mermaid
flowchart TD
A["Client sends 'send-message'"] --> V1["Verify senderId, conversationId, media count"]
V1 --> Ack["Acknowledge sender immediately"]
Ack --> CheckRel["Check removed/blocked relationships"]
CheckRel --> |Allowed| Media["Process media"]
CheckRel --> |Blocked| Deny["Throw error"]
Media --> Enqueue["MessageProducer.produce(messageData)"]
Enqueue --> RoomCheck["SocketRoomUtil.isUserInRoom(conversationId, receiverId)"]
RoomCheck --> |Present| EmitLive["Emit 'new-message'"]
RoomCheck --> |Absent| PushNotify["NotificationProducer.produce(...)"]
EmitLive --> Done(["Done"])
PushNotify --> Done
```

**Diagram sources**
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L44-L116)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L8-L24)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L10-L38)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L15-L18)

**Section sources**
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L19-L211)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L4-L64)
- [types.ts](file://src/modules/chat/types.ts#L37-L68)

### Middleware and Security
- Authentication middleware validates JWT from handshake auth or Authorization header and attaches user info to the socket.
- Payload size middleware rejects oversized events and emits a payload-error event.

```mermaid
flowchart TD
MStart(["Incoming socket event"]) --> Auth["socketAuthMiddleware"]
Auth --> Size["payloadSizeMiddleware"]
Size --> Proceed["Proceed to handler"]
Auth --> |Fail| E1["Emit 'error'"]
Size --> |Too large| E2["Emit 'payload-error'"]
```

**Diagram sources**
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L79)

**Section sources**
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L79)

### Queue-Based Persistence and Notifications
- MessageProducer batches messages and enqueues them; MessageConsumer saves batches to storage.
- NotificationProducer enqueues push notifications handled by NotificationConsumer.

```mermaid
sequenceDiagram
participant ME as "MessageEvent"
participant MP as "MessageProducer"
participant MQ as "Redis Queue"
participant MC as "MessageConsumer"
ME->>MP : produce(messageData)
MP->>MQ : add 'messages' batch
MQ-->>MC : process job
MC-->>MC : saveManyMessages(batch)
```

**Diagram sources**
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L109-L115)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L10-L38)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L25-L28)

**Section sources**
- [message.producer.ts](file://src/queues/message/message.producer.ts#L6-L46)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L5-L49)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L14-L20)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)

## Dependency Analysis
- SocketManager depends on SocketEventHandler and UserActivityStatusEvent.
- SocketEventHandler depends on ConversationEvent and MessageEvent.
- MessageEvent depends on SocketRoomUtil, BlockCache, RemovedCache, Media processing utilities, and queue producers.
- Caches (UserActivityStatusCache, BlockCache, RemovedCache) depend on CacheUtil for Redis operations.

```mermaid
graph LR
SM["SocketManager"] --> EH["SocketEventHandler"]
SM --> UA["UserActivityStatusEvent"]
EH --> CE["ConversationEvent"]
EH --> ME["MessageEvent"]
ME --> SRU["SocketRoomUtil"]
ME --> BC["BlockCache"]
ME --> RC["RemovedCache"]
UA --> UAC["UserActivityStatusCache"]
ME --> MP["MessageProducer"]
MP --> MC["MessageConsumer"]
ME --> NP["NotificationProducer"]
NP --> NC["NotificationConsumer"]
UAC --> CU["CacheUtil"]
BC --> CU
RC --> CU
```

**Diagram sources**
- [socket.ts](file://src/modules/chat/socket.ts#L21-L98)
- [index.ts](file://src/modules/chat/events/index.ts#L17-L24)
- [user-activity-status.event.ts](file://src/modules/chat/events/user-activity-status.event.ts#L3-L7)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L1-L17)
- [socket-room.util.ts](file://src/utils/socket-room.util.ts#L1-L3)
- [user-activity-status.cache.ts](file://src/cache/user-activity-status.cache.ts#L1-L2)
- [block.cache.ts](file://src/cache/block.cache.ts#L1-L2)
- [remove.cache.ts](file://src/cache/remove.cache.ts#L1-L2)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L2)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L3)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L2)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L4)
- [cache.util.ts](file://src/utils/cache.util.ts#L4-L5)

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L21-L98)
- [index.ts](file://src/modules/chat/events/index.ts#L17-L24)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L1-L17)

## Performance Considerations
- Batched message persistence reduces database load; tune batch size and delay for throughput vs latency.
- Concurrency settings for consumers balance speed and resource usage.
- Payload size limits prevent memory pressure on the server.
- Redis SET operations for presence and relationship caches offer O(1) membership checks and efficient counts.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and remedies:
- Authentication failures: ensure a valid JWT is passed; the auth middleware will emit an error and disconnect the socket.
- Oversized payloads: the payload-size middleware blocks events exceeding the configured limit and emits a payload-error event.
- Blocked users: sending messages to blocked users is prevented; verify BlockCache relationships.
- Removed users: mutual removals are enforced; verify RemovedCache relationships.
- Offline recipients: messages are queued for push notifications; confirm NotificationConsumer is running.

**Section sources**
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L79)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L66-L91)
- [block.cache.ts](file://src/cache/block.cache.ts#L105-L108)
- [remove.cache.ts](file://src/cache/remove.cache.ts#L59-L62)
- [notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L39-L45)

## Conclusion
The event-driven architecture combines Socket.IO for real-time messaging, Redis for presence and relationship caches, and BullMQ for reliable asynchronous processing. Handlers encapsulate business logic, ensuring robust user activity tracking, conversation participation, and message lifecycle management with immediate acknowledgments and eventual persistence.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Example: Custom Event Creation and Subscription
- Define a new event payload type in the shared types module.
- Add a handler in the event handler class to listen for the client event and emit a response.
- Optionally integrate with queues for persistence or notifications.

**Section sources**
- [types.ts](file://src/modules/chat/types.ts#L19-L118)
- [index.ts](file://src/modules/chat/events/index.ts#L26-L164)

### Example: Event-Driven UI Updates
- Subscribe to events on the client (e.g., new-message, message-seen, typing, user-online).
- Update UI state immediately upon receiving events.
- Debounce or coalesce frequent updates (e.g., typing) to reduce rendering churn.

[No sources needed since this section provides general guidance]