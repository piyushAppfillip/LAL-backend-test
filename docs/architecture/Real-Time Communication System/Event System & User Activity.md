# Event System & User Activity

<cite>
**Referenced Files in This Document**
- [index.ts](../../../src/modules/chat/events/index.ts)
- [message.event.ts](../../../src/modules/chat/events/message.event.ts)
- [conversation.event.ts](../../../src/modules/chat/events/conversation.event.ts)
- [user-activity-status.event.ts](../../../src/modules/chat/events/user-activity-status.event.ts)
- [socket.ts](../../../src/modules/chat/socket.ts)
- [types.ts](../../../src/modules/chat/types.ts)
- [middleware.ts](../../../src/modules/chat/middleware.ts)
- [socket-room.util.ts](../../../src/utils/socket-room.util.ts)
- [conversation.service.ts](../../../src/modules/chat/conversation/service.ts)
- [message.service.ts](../../../src/modules/chat/message/service.ts)
- [message.queue.ts](../../../src/queues/message/message.queue.ts)
- [message.consumer.ts](../../../src/queues/message/message.consumer.ts)
- [notification.producer.ts](../../../src/queues/notification/notification.producer.ts)
- [user-activity-status.cache.ts](../../../src/cache/user-activity-status.cache.ts)
- [block.cache.ts](../../../src/cache/block.cache.ts)
- [remove.cache.ts](../../../src/cache/remove.cache.ts)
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

This document explains the event-driven architecture and user activity tracking system used for real-time messaging, conversation lifecycle, and user presence. It covers:

- Message event handling: sending, acknowledgment, delivery, read receipts, and real-time updates
- Conversation event system: joining, participant checks, and thread-aware updates
- User activity status: online/offline broadcasting and caching
- Event registration patterns, handler implementation, and lifecycle management
- Practical examples, error handling, and performance considerations

## Project Structure

The event system is centered around Socket.IO handlers and integrates with background queues, caches, and services.

```mermaid
graph TB
subgraph "Realtime Layer"
SM["SocketManager<br/>socket.ts"]
SEH["SocketEventHandler<br/>events/index.ts"]
ME["MessageEvent<br/>events/message.event.ts"]
CE["ConversationEvent<br/>events/conversation.event.ts"]
UASE["UserActivityStatusEvent<br/>events/user-activity-status.event.ts"]
end
subgraph "Utilities"
SRU["SocketRoomUtil<br/>utils/socket-room.util.ts"]
MW["Middleware<br/>middleware.ts"]
end
subgraph "Services"
MS["MessageService<br/>message/service.ts"]
CS["ConversationService<br/>conversation/service.ts"]
end
subgraph "Queues"
MQ["Message Queue<br/>queues/message/message.queue.ts"]
MC["Message Consumer<br/>queues/message/message.consumer.ts"]
NP["Notification Producer<br/>queues/notification/notification.producer.ts"]
end
subgraph "Caches"
UASC["UserActivityStatusCache<br/>cache/user-activity-status.cache.ts"]
BC["BlockCache<br/>cache/block.cache.ts"]
RC["RemovedCache<br/>cache/remove.cache.ts"]
end
SM --> SEH
SEH --> ME
SEH --> CE
SEH --> UASE
ME --> SRU
ME --> MS
CE --> CS
ME --> MQ
MC --> MS
ME --> NP
UASE --> UASC
UASE --> BC
UASE --> RC
SM --> MW
```

**Diagram sources**

- [socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)
- [index.ts:21-215](../../../src/modules/chat/events/index.ts#L21-L215)
- [message.event.ts:23-249](../../../src/modules/chat/events/message.event.ts#L23-L249)
- [conversation.event.ts:5-23](../../../src/modules/chat/events/conversation.event.ts#L5-L23)
- [user-activity-status.event.ts:9-106](../../../src/modules/chat/events/user-activity-status.event.ts#L9-L106)
- [socket-room.util.ts:4-64](../../../src/utils/socket-room.util.ts#L4-L64)
- [middleware.ts:6-99](../../../src/modules/chat/middleware.ts#L6-L99)
- [message.service.ts:21-143](../../../src/modules/chat/message/service.ts#L21-L143)
- [conversation.service.ts:10-180](../../../src/modules/chat/conversation/service.ts#L10-L180)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [message.consumer.ts:5-49](../../../src/queues/message/message.consumer.ts#L5-L49)
- [notification.producer.ts:16-22](../../../src/queues/notification/notification.producer.ts#L16-L22)
- [user-activity-status.cache.ts:3-54](../../../src/cache/user-activity-status.cache.ts#L3-L54)
- [block.cache.ts:3-153](../../../src/cache/block.cache.ts#L3-L153)
- [remove.cache.ts:3-153](../../../src/cache/remove.cache.ts#L3-L153)

**Section sources**

- [socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)
- [index.ts:21-215](../../../src/modules/chat/events/index.ts#L21-L215)

## Core Components

- SocketManager: Initializes Socket.IO, applies middleware, registers connection and disconnection handlers, and delegates to event handlers.
- SocketEventHandler: Registers conversation and message event handlers; orchestrates typing, send, seen, delete, and conversation join/leave events.
- MessageEvent: Implements message lifecycle: typing indicators, send with immediate acknowledgment, media processing, queue production, and seen/delete actions.
- ConversationEvent: Validates participant and marks messages as seen upon joining a conversation.
- UserActivityStatusEvent: Manages user online/offline status, refreshes/removes cached relationship sets, and broadcasts presence events.
- Middleware: Enforces authentication and payload size limits.
- Utilities: SocketRoomUtil for membership checks; Types for payloads and acknowledgments.
- Services: MessageService and ConversationService encapsulate persistence and status updates.
- Queues: BullMQ message queue and consumer for asynchronous persistence; NotificationProducer for push notifications.
- Caches: UserActivityStatusCache, BlockCache, RemovedCache for fast presence and relationship queries.

**Section sources**

- [socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)
- [index.ts:21-215](../../../src/modules/chat/events/index.ts#L21-L215)
- [message.event.ts:23-249](../../../src/modules/chat/events/message.event.ts#L23-L249)
- [conversation.event.ts:5-23](../../../src/modules/chat/events/conversation.event.ts#L5-L23)
- [user-activity-status.event.ts:9-106](../../../src/modules/chat/events/user-activity-status.event.ts#L9-L106)
- [middleware.ts:6-99](../../../src/modules/chat/middleware.ts#L6-L99)
- [socket-room.util.ts:4-64](../../../src/utils/socket-room.util.ts#L4-L64)
- [types.ts:9-118](../../../src/modules/chat/types.ts#L9-L118)
- [message.service.ts:21-143](../../../src/modules/chat/message/service.ts#L21-L143)
- [conversation.service.ts:10-180](../../../src/modules/chat/conversation/service.ts#L10-L180)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [message.consumer.ts:5-49](../../../src/queues/message/message.consumer.ts#L5-L49)
- [notification.producer.ts:16-22](../../../src/queues/notification/notification.producer.ts#L16-L22)
- [user-activity-status.cache.ts:3-54](../../../src/cache/user-activity-status.cache.ts#L3-L54)
- [block.cache.ts:3-153](../../../src/cache/block.cache.ts#L3-L153)
- [remove.cache.ts:3-153](../../../src/cache/remove.cache.ts#L3-L153)

## Architecture Overview

The system combines real-time events with asynchronous processing and caching:

- Real-time: Socket.IO handles connections, authentication, typing, send, seen, delete, and presence broadcasts.
- Asynchronous: Messages are acknowledged immediately and queued for persistence; consumers update the database.
- Caching: Online presence and relationship caches accelerate checks and reduce DB load.
- Services: Encapsulate domain logic for conversations and messages.

```mermaid
sequenceDiagram
participant Client as "Client"
participant IO as "SocketManager<br/>socket.ts"
participant Handler as "SocketEventHandler<br/>events/index.ts"
participant MsgEvt as "MessageEvent<br/>events/message.event.ts"
participant Ack as "Ack Callback"
participant Queue as "Message Queue<br/>queues/message/message.queue.ts"
participant Consumer as "Message Consumer<br/>queues/message/message.consumer.ts"
participant DB as "MessageService<br/>message/service.ts"
Client->>IO : "send-message"
IO->>Handler : "dispatch 'send-message'"
Handler->>MsgEvt : "sendMessage(userId, payload, ack)"
MsgEvt->>Ack : "acknowledge immediately"
MsgEvt->>Queue : "produce message job"
Queue-->>Consumer : "job delivered"
Consumer->>DB : "saveManyMessages(batch)"
DB-->>Consumer : "persisted"
Consumer-->>Client : "real-time 'new-message' (if receiver present)"
```

**Diagram sources**

- [socket.ts:64-100](../../../src/modules/chat/socket.ts#L64-L100)
- [index.ts:123-181](../../../src/modules/chat/events/index.ts#L123-L181)
- [message.event.ts:48-145](../../../src/modules/chat/events/message.event.ts#L48-L145)
- [message.queue.ts:4-12](../../../src/queues/message/message.queue.ts#L4-L12)
- [message.consumer.ts:25-28](../../../src/queues/message/message.consumer.ts#L25-L28)
- [message.service.ts:109-123](../../../src/modules/chat/message/service.ts#L109-L123)

## Detailed Component Analysis

### Message Event Handling

- Sending messages:
  - Immediate acknowledgment confirms receipt and assigns a message identifier.
  - Validates sender identity and room membership.
  - Checks removal and block relationships using cache-first, DB-fallback logic.
  - Processes media and builds message data.
  - Produces a job to the message queue with appropriate status depending on receiver presence.
  - Emits "new-message" to the conversation room if the receiver is present; otherwise, prepares a push notification.
- Delivery confirmation:
  - Reserved for future implementation; currently commented out.
- Read receipts:
  - Client emits "message-seen"; backend updates database and emits "message-status" with "seen".
- Deleting messages:
  - Client emits "delete-message"; backend deletes from DB and emits "message-deleted".

```mermaid
flowchart TD
Start(["Client 'send-message'"]) --> Ack["Acknowledge client immediately"]
Ack --> Validate["Validate sender identity<br/>and room membership"]
Validate --> CheckRel["Check removal/block via cache/DB"]
CheckRel --> Media["Process media (optional)"]
Media --> Build["Build message data"]
Build --> Queue["Produce to message queue"]
Queue --> ReceiverInRoom{"Receiver in room?"}
ReceiverInRoom --> |Yes| EmitLive["Emit 'new-message' live"]
ReceiverInRoom --> |No| PushNotif["Prepare push notification"]
EmitLive --> End(["Done"])
PushNotif --> End
```

**Diagram sources**

- [message.event.ts:48-145](../../../src/modules/chat/events/message.event.ts#L48-L145)
- [index.ts:123-181](../../../src/modules/chat/events/index.ts#L123-L181)
- [message.queue.ts:4-12](../../../src/queues/message/message.queue.ts#L4-L12)

**Section sources**

- [message.event.ts:31-177](../../../src/modules/chat/events/message.event.ts#L31-L177)
- [index.ts:69-213](../../../src/modules/chat/events/index.ts#L69-L213)
- [types.ts:37-58](../../../src/modules/chat/types.ts#L37-L58)

### Conversation Event System

- Joining a conversation:
  - Validates authentication and participant status.
  - Marks all messages in the conversation as seen for the user.
  - Joins the room and notifies others.
- Leaving a conversation:
  - Leaves the room.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Handler as "SocketEventHandler<br/>events/index.ts"
participant ConvEvt as "ConversationEvent<br/>events/conversation.event.ts"
participant MsgSvc as "MessageService<br/>message/service.ts"
Client->>Handler : "'join-conversation'"
Handler->>ConvEvt : "joinConversation(userId, payload)"
ConvEvt->>MsgSvc : "markAllMessagesAsSeenOfConversation(conversationId, userId)"
Handler-->>Client : "emit 'conversation-seen'"
Client->>Handler : "'leave-conversation'"
Handler-->>Client : "leave room"
```

**Diagram sources**

- [index.ts:35-67](../../../src/modules/chat/events/index.ts#L35-L67)
- [conversation.event.ts:6-21](../../../src/modules/chat/events/conversation.event.ts#L6-L21)
- [message.service.ts:129-135](../../../src/modules/chat/message/service.ts#L129-L135)

**Section sources**

- [conversation.event.ts:5-23](../../../src/modules/chat/events/conversation.event.ts#L5-L23)
- [index.ts:35-67](../../../src/modules/chat/events/index.ts#L35-L67)

### User Activity Status Event System

- Marking user online:
  - Joins user-specific room.
  - Refreshes caches for blocked, removed, and removals.
  - Sets online status in cache and broadcasts "user-online".
- Marking user offline:
  - Clears caches for blocked, removed, and removals.
  - Sets offline status and broadcasts "user-offline".

```mermaid
sequenceDiagram
participant Client as "Client"
participant IO as "SocketManager<br/>socket.ts"
participant UAct as "UserActivityStatusEvent<br/>events/user-activity-status.event.ts"
participant Cache as "UserActivityStatusCache<br/>cache/user-activity-status.cache.ts"
Client->>IO : "connect"
IO->>UAct : "markUserOnline(socket)"
UAct->>Cache : "setOnlineStatus(userId, true)"
UAct-->>Client : "broadcast 'user-online'"
Client-->>IO : "disconnect"
IO->>UAct : "markUserOffline(socket)"
UAct->>Cache : "setOnlineStatus(userId, false)"
UAct-->>Client : "broadcast 'user-offline'"
```

**Diagram sources**

- [socket.ts:70-94](../../../src/modules/chat/socket.ts#L70-L94)
- [user-activity-status.event.ts:10-48](../../../src/modules/chat/events/user-activity-status.event.ts#L10-L48)
- [user-activity-status.cache.ts:11-28](../../../src/cache/user-activity-status.cache.ts#L11-L28)

**Section sources**

- [user-activity-status.event.ts:9-106](../../../src/modules/chat/events/user-activity-status.event.ts#L9-L106)
- [user-activity-status.cache.ts:3-54](../../../src/cache/user-activity-status.cache.ts#L3-L54)
- [socket.ts:70-94](../../../src/modules/chat/socket.ts#L70-L94)

### Event Registration Patterns and Lifecycle

- Registration:
  - SocketManager initializes Socket.IO, installs middleware, and registers connection handlers.
  - On connection, user presence is set online, handlers are registered, and disconnect/error handlers are attached.
- Lifecycle:
  - Authentication middleware verifies tokens and attaches user identity.
  - Payload size middleware enforces limits and emits warnings.
  - Handlers manage typing, send, seen, delete, join/leave, and presence broadcasts.
  - Disconnection clears caches and marks user offline.

```mermaid
flowchart TD
Connect["Client connects"] --> Auth["Auth middleware"]
Auth --> Register["Register handlers"]
Register --> Online["markUserOnline"]
Online --> Events["Event loop:<br/>typing/send/seen/delete/join/leave"]
Events --> Disconnect["Client disconnects"]
Disconnect --> Offline["markUserOffline"]
```

**Diagram sources**

- [socket.ts:58-100](../../../src/modules/chat/socket.ts#L58-L100)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [user-activity-status.event.ts:10-48](../../../src/modules/chat/events/user-activity-status.event.ts#L10-L48)

**Section sources**

- [socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)
- [middleware.ts:6-99](../../../src/modules/chat/middleware.ts#L6-L99)

## Dependency Analysis

- SocketManager depends on SocketEventHandler and UserActivityStatusEvent.
- SocketEventHandler composes MessageEvent and ConversationEvent.
- MessageEvent depends on SocketRoomUtil, MessageService, Media processing utilities, and queues.
- UserActivityStatusEvent depends on caches and services for relationships.
- Queues and consumers depend on Redis connection and MessageService.

```mermaid
graph LR
SM["SocketManager"] --> SEH["SocketEventHandler"]
SM --> UASE["UserActivityStatusEvent"]
SEH --> ME["MessageEvent"]
SEH --> CE["ConversationEvent"]
ME --> SRU["SocketRoomUtil"]
ME --> MS["MessageService"]
ME --> MQ["Message Queue"]
MQ --> MC["Message Consumer"]
MC --> MS
UASE --> UASC["UserActivityStatusCache"]
UASE --> BC["BlockCache"]
UASE --> RC["RemovedCache"]
```

**Diagram sources**

- [socket.ts:30-111](../../../src/modules/chat/socket.ts#L30-L111)
- [index.ts:21-215](../../../src/modules/chat/events/index.ts#L21-L215)
- [message.event.ts:23-249](../../../src/modules/chat/events/message.event.ts#L23-L249)
- [socket-room.util.ts:4-64](../../../src/utils/socket-room.util.ts#L4-L64)
- [message.service.ts:21-143](../../../src/modules/chat/message/service.ts#L21-L143)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [message.consumer.ts:5-49](../../../src/queues/message/message.consumer.ts#L5-L49)
- [user-activity-status.cache.ts:3-54](../../../src/cache/user-activity-status.cache.ts#L3-L54)
- [block.cache.ts:3-153](../../../src/cache/block.cache.ts#L3-L153)
- [remove.cache.ts:3-153](../../../src/cache/remove.cache.ts#L3-L153)

**Section sources**

- [index.ts:21-215](../../../src/modules/chat/events/index.ts#L21-L215)
- [message.event.ts:23-249](../../../src/modules/chat/events/message.event.ts#L23-L249)
- [user-activity-status.event.ts:9-106](../../../src/modules/chat/events/user-activity-status.event.ts#L9-L106)

## Performance Considerations

- Real-time acknowledgment: Immediate acknowledgment reduces perceived latency and avoids duplicate sends.
- Caching: Relationship checks (block/removed) use cache-first strategy with DB fallback to minimize latency.
- Queue-based persistence: Offloads heavy writes to background workers, keeping the realtime path responsive.
- Room membership checks: Efficient lookup via Socket.IO adapter to decide live vs. push delivery.
- Transport tuning: Socket.IO configured for WebSocket-only with tuned keepalive and timeouts to prevent transport churn.
- Payload size limit: Middleware rejects oversized payloads to protect memory and throughput.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Authentication failures:
  - Ensure a valid token is provided in handshake; invalid or missing tokens cause connection rejection.
- Authorization failures:
  - Handlers check sender identity and room membership; mismatches lead to errors.
- Relationship conflicts:
  - Removal or block status throws explicit errors; verify caches/services for accurate state.
- Payload too large:
  - Over 10 MB payloads trigger a warning and an error event; upload media via HTTP instead.
- Delivery/read receipts:
  - Delivery confirmation is reserved; read receipts are handled via "message-seen" and "message-status".
- Disconnections:
  - Presence is cleared and caches refreshed on disconnect; verify cache keys and cleanup routines.

**Section sources**

- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [index.ts:70-121](../../../src/modules/chat/events/index.ts#L70-L121)
- [middleware.ts:58-99](../../../src/modules/chat/middleware.ts#L58-L99)
- [message.event.ts:148-167](../../../src/modules/chat/events/message.event.ts#L148-L167)
- [socket.ts:85-100](../../../src/modules/chat/socket.ts#L85-L100)

## Conclusion

The event-driven architecture couples real-time responsiveness with reliable asynchronous persistence and efficient caching. Message events provide immediate feedback and scalable storage, conversation events enforce participant rules and visibility, and user activity events maintain accurate presence state. Together, they form a robust foundation for real-time communication with clear separation of concerns and extensible patterns.
