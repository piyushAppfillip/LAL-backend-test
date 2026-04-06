# Message Handling System

<cite>
**Referenced Files in This Document**
- [model.ts](../../../src/modules/chat/message/model.ts)
- [repo.ts](../../../src/modules/chat/message/repo.ts)
- [service.ts](../../../src/modules/chat/message/service.ts)
- [controller.ts](../../../src/modules/chat/message/controller.ts)
- [route.ts](../../../src/modules/chat/message/route.ts)
- [enums.ts](../../../src/modules/chat/message/enums.ts)
- [message.ts](../../../src/modules/chat/message/message.ts)
- [conversation.model.ts](../../../src/modules/chat/conversation/model.ts)
- [conversation.repo.ts](../../../src/modules/chat/conversation/repo.ts)
- [conversation.types.ts](../../../src/modules/chat/conversation/types.ts)
- [socket.ts](../../../src/modules/chat/socket.ts)
- [message.event.ts](../../../src/modules/chat/events/message.event.ts)
- [types.ts](../../../src/modules/chat/types.ts)
- [message.producer.ts](../../../src/queues/message/message.producer.ts)
- [message.consumer.ts](../../../src/queues/message/message.consumer.ts)
- [message.queue.ts](../../../src/queues/message/message.queue.ts)
- [socket-room.util.ts](../../../src/utils/socket-room.util.ts)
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
10. [Appendices](#appendices)

## Introduction

This document describes the message handling system responsible for end-to-end message lifecycle management: creation, validation, persistence, retrieval, grouping, real-time delivery, and background processing. It covers the message domain model, repository pattern implementation, service orchestration, queue-backed batch processing, and real-time communication via WebSockets. It also documents DTO-like structures for request/response formatting, threading semantics, pagination, and performance optimization techniques.

## Project Structure

The message handling system is organized around a dedicated chat module with a clear separation of concerns:

- Domain model and relationships
- Repository for persistence and complex queries
- Service layer for orchestration and business logic
- Controller and routing for HTTP endpoints
- Real-time events and WebSocket infrastructure
- Queue producers/consumers for asynchronous persistence
- Utilities for localization, media URLs, and socket rooms

```mermaid
graph TB
subgraph "HTTP Layer"
R["Route '/message'"]
C["MessageController"]
end
subgraph "Service Layer"
S["MessageService"]
end
subgraph "Persistence"
Repo["MessageRepository"]
ConvRepo["ConversationRepository"]
DS["AppDataSource"]
end
subgraph "Real-Time"
WS["SocketManager"]
ME["MessageEvent"]
SRU["SocketRoomUtil"]
end
subgraph "Background Jobs"
MP["MessageProducer"]
MQ["messageQueue"]
MC["MessageConsumer"]
end
subgraph "Models"
Msg["Message (Entity)"]
Conv["Conversation (Entity)"]
end
R --> C --> S --> Repo
S --> ConvRepo
Repo --> DS
ConvRepo --> DS
WS --> ME --> MP --> MQ --> MC --> S
ME --> SRU
S --> WS
Msg --> Repo
Conv --> Repo
```

**Diagram sources**

- [route.ts:1-10](../../../src/modules/chat/message/route.ts#L1-L10)
- [controller.ts:1-41](../../../src/modules/chat/message/controller.ts#L1-L41)
- [service.ts:1-143](../../../src/modules/chat/message/service.ts#L1-L143)
- [repo.ts:1-163](../../../src/modules/chat/message/repo.ts#L1-L163)
- [conversation.repo.ts:1-282](../../../src/modules/chat/conversation/repo.ts#L1-L282)
- [socket.ts:1-111](../../../src/modules/chat/socket.ts#L1-L111)
- [message.event.ts:1-249](../../../src/modules/chat/events/message.event.ts#L1-L249)
- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [model.ts:1-45](../../../src/modules/chat/message/model.ts#L1-L45)
- [conversation.model.ts:1-37](../../../src/modules/chat/conversation/model.ts#L1-L37)

**Section sources**

- [route.ts:1-10](../../../src/modules/chat/message/route.ts#L1-L10)
- [controller.ts:1-41](../../../src/modules/chat/message/controller.ts#L1-L41)
- [service.ts:1-143](../../../src/modules/chat/message/service.ts#L1-L143)
- [repo.ts:1-163](../../../src/modules/chat/message/repo.ts#L1-L163)
- [conversation.repo.ts:1-282](../../../src/modules/chat/conversation/repo.ts#L1-L282)
- [socket.ts:1-111](../../../src/modules/chat/socket.ts#L1-L111)
- [message.event.ts:1-249](../../../src/modules/chat/events/message.event.ts#L1-L249)
- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [model.ts:1-45](../../../src/modules/chat/message/model.ts#L1-L45)
- [conversation.model.ts:1-37](../../../src/modules/chat/conversation/model.ts#L1-L37)

## Core Components

- Message entity defines fields for content, media, type, status, timestamps, and relationships to Conversation and Users.
- MessageRepository encapsulates persistence and complex SQL queries, including soft-delete filtering, blocking checks, and media URL augmentation.
- MessageService orchestrates retrieval, grouping by date, online presence detection, and batch persistence via queue.
- MessageController exposes HTTP endpoints for fetching messages and deleting by ID.
- MessageEvent handles real-time messaging, validation, acknowledgment, media processing, and dispatch to WebSocket rooms or background jobs.
- MessageProducer batches messages and enqueues them; MessageConsumer persists them asynchronously.
- SocketManager initializes WebSocket connections and middleware; SocketRoomUtil provides room membership checks.

**Section sources**

- [model.ts:1-45](../../../src/modules/chat/message/model.ts#L1-L45)
- [repo.ts:1-163](../../../src/modules/chat/message/repo.ts#L1-L163)
- [service.ts:1-143](../../../src/modules/chat/message/service.ts#L1-L143)
- [controller.ts:1-41](../../../src/modules/chat/message/controller.ts#L1-L41)
- [message.event.ts:1-249](../../../src/modules/chat/events/message.event.ts#L1-L249)
- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [socket.ts:1-111](../../../src/modules/chat/socket.ts#L1-L111)
- [socket-room.util.ts:1-64](../../../src/utils/socket-room.util.ts#L1-L64)

## Architecture Overview

The system integrates HTTP, WebSocket, and background queues to support immediate acknowledgment, real-time delivery, and reliable persistence.

```mermaid
sequenceDiagram
participant Client as "Client"
participant WS as "SocketManager"
participant ME as "MessageEvent"
participant MP as "MessageProducer"
participant MQ as "messageQueue"
participant MC as "MessageConsumer"
participant Svc as "MessageService"
participant Repo as "MessageRepository"
Client->>WS : "Connect"
Client->>ME : "sendMessage(payload, ack)"
ME->>ME : "Validate sender, room, media limits"
ME->>MP : "produce({message with status})"
MP->>MQ : "add batch"
MQ-->>MC : "dispatch job"
MC->>Svc : "saveManyMessages(batch)"
Svc->>Repo : "insert messages"
ME-->>Client : "ack {success, messageId, timestamp}"
alt Receiver online
ME->>WS : "emit 'new-message' to room"
else Receiver offline
ME->>Client : "emit 'message-status delivered'"
end
```

**Diagram sources**

- [socket.ts:1-111](../../../src/modules/chat/socket.ts#L1-L111)
- [message.event.ts:1-249](../../../src/modules/chat/events/message.event.ts#L1-L249)
- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [service.ts:109-123](../../../src/modules/chat/message/service.ts#L109-L123)
- [repo.ts:19-21](../../../src/modules/chat/message/repo.ts#L19-L21)

## Detailed Component Analysis

### Message Model and Relationships

The Message entity captures the core attributes and relationships:

- UUID primary key
- Enumerations for type and status
- Timestamps for creation and seen
- Many-to-one relationships to Conversation and Users (sender and receiver)
- Optional text content and media JSON field

```mermaid
classDiagram
class Message {
+string id
+string message
+string media
+MessageType type
+MessageStatus status
+Date seenAt
+Date createdAt
+conversation : Conversation
+sender : User
+receiver : User
}
class Conversation {
+string id
+User user1
+User user2
+Date user1ChatClearedAt
+Date user2ChatClearedAt
+Date createdAt
}
class User
Message --> Conversation : "belongs to"
Message --> User : "sender"
Message --> User : "receiver"
```

**Diagram sources**

- [model.ts:6-44](../../../src/modules/chat/message/model.ts#L6-L44)
- [conversation.model.ts:13-36](../../../src/modules/chat/conversation/model.ts#L13-L36)

**Section sources**

- [model.ts:1-45](../../../src/modules/chat/message/model.ts#L1-L45)
- [conversation.model.ts:1-37](../../../src/modules/chat/conversation/model.ts#L1-L37)
- [enums.ts:1-13](../../../src/modules/chat/message/enums.ts#L1-L13)

### Repository Pattern Implementation

MessageRepository provides:

- Save single and batch insert
- Update message status by ID and by conversation
- Complex SQL query to fetch messages with:
  - Soft-delete filtering per user
  - Blocking window checks
  - Media URL augmentation
  - Presence of removal/block flags
  - Ordering by creation time descending

ConversationRepository complements with:

- Finding conversations by user pair or IDs
- Upsert-style save with conflict resolution
- Pagination-aware listing with last message and unread counts
- Room-like soft-deletion by updating cleared timestamps

```mermaid
flowchart TD
Start(["findMessagesByConversationId(userId, conversationId)"]) --> BuildSQL["Build SQL with joins<br/>and filters"]
BuildSQL --> ApplySoftDelete["Apply soft-delete filter per user"]
ApplySoftDelete --> ApplyBlockWindow["Exclude messages during block windows"]
ApplyBlockWindow --> SelectFields["Select message fields and flags"]
SelectFields --> OrderBy["ORDER BY created_at DESC"]
OrderBy --> Return(["Return hydrated rows"])
```

**Diagram sources**

- [repo.ts:44-155](../../../src/modules/chat/message/repo.ts#L44-L155)

**Section sources**

- [repo.ts:1-163](../../../src/modules/chat/message/repo.ts#L1-L163)
- [conversation.repo.ts:14-282](../../../src/modules/chat/conversation/repo.ts#L14-L282)

### Service Orchestration

MessageService:

- Retrieves grouped messages by date (today/yesterday/date labels)
- Decrypts message content before returning
- Detects receiver online/offline status
- Provides flags for removal/block states
- Saves single and batch messages
- Marks messages as seen and updates statuses by conversation

```mermaid
sequenceDiagram
participant Ctrl as "MessageController"
participant Svc as "MessageService"
participant Repo as "MessageRepository"
participant Cache as "UserActivityStatusCache"
Ctrl->>Svc : "getMessagesByConversationId(userId, conversationId)"
Svc->>Repo : "findMessagesByConversationId(...)"
Repo-->>Svc : "rows with flags and media"
Svc->>Cache : "isUserOnline(receiverId)"
Cache-->>Svc : "boolean"
Svc->>Svc : "group by today/yesterday/date"
Svc-->>Ctrl : "{flags, grouped messages}"
```

**Diagram sources**

- [service.ts:22-93](../../../src/modules/chat/message/service.ts#L22-L93)
- [repo.ts:44-155](../../../src/modules/chat/message/repo.ts#L44-L155)

**Section sources**

- [service.ts:1-143](../../../src/modules/chat/message/service.ts#L1-L143)

### HTTP Endpoints and DTOs

- GET /chat/messages/:conversationId returns grouped messages and flags
- DELETE /chat/messages/:messageId deletes a message by ID
- Localization helper supports multi-language success messages

DTO-like structures:

- SendMessagePayload, MessageData, MessageSeenPayload, MessageDeletePayload, MessageTypingPayload, and related interfaces define request/response shapes.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Router as "Express Router"
participant Ctrl as "MessageController"
participant Svc as "MessageService"
participant Util as "MessageUtil"
Client->>Router : "GET /chat/messages/ : conversationId"
Router->>Ctrl : "getMessagesByConversationId"
Ctrl->>Svc : "getMessagesByConversationId"
Svc-->>Ctrl : "result"
Ctrl->>Util : "getLocalizedMessage"
Util-->>Ctrl : "localized message"
Ctrl-->>Client : "200 JSON"
```

**Diagram sources**

- [route.ts:6-7](../../../src/modules/chat/message/route.ts#L6-L7)
- [controller.ts:7-23](../../../src/modules/chat/message/controller.ts#L7-L23)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)
- [message.ts:1-33](../../../src/modules/chat/message/message.ts#L1-L33)

**Section sources**

- [route.ts:1-10](../../../src/modules/chat/message/route.ts#L1-L10)
- [controller.ts:1-41](../../../src/modules/chat/message/controller.ts#L1-L41)
- [types.ts:37-68](../../../src/modules/chat/types.ts#L37-L68)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)
- [message.ts:1-33](../../../src/modules/chat/message/message.ts#L1-L33)

### Real-Time Delivery and Threading

MessageEvent:

- Validates sender identity and room membership
- Enforces media constraints
- Acknowledges immediately with message ID and timestamp
- Checks removal/block states via caches/services
- Produces message to queue with appropriate initial status (seen if receiver online)
- Emits real-time events to the conversation room or triggers push notifications
- Supports typing indicators and message deletion

SocketManager:

- Initializes Socket.IO with tuned keep-alive and transport settings
- Registers authentication and payload size middleware
- Handles connection, disconnect, and error events
- Integrates user activity status updates

```mermaid
sequenceDiagram
participant Client as "Client"
participant WS as "SocketManager"
participant ME as "MessageEvent"
participant SRU as "SocketRoomUtil"
participant MP as "MessageProducer"
Client->>WS : "connect"
Client->>ME : "sendMessage({conversationId, senderId, receiverId, message, media}, ack)"
ME->>SRU : "isUserInRoom(conversationId, senderId)"
ME->>ME : "validate payload and constraints"
ME->>MP : "produce({message with encrypted content})"
MP-->>ME : "queued"
ME-->>Client : "ack {success, messageId, timestamp}"
alt Receiver in room
ME->>WS : "emit 'new-message' to conversation room"
else Receiver not in room
ME->>Client : "emit 'message-status delivered'"
end
```

**Diagram sources**

- [message.event.ts:48-145](../../../src/modules/chat/events/message.event.ts#L48-L145)
- [socket.ts:30-101](../../../src/modules/chat/socket.ts#L30-L101)
- [socket-room.util.ts:8-24](../../../src/utils/socket-room.util.ts#L8-L24)

**Section sources**

- [message.event.ts:1-249](../../../src/modules/chat/events/message.event.ts#L1-L249)
- [socket.ts:1-111](../../../src/modules/chat/socket.ts#L1-L111)
- [socket-room.util.ts:1-64](../../../src/utils/socket-room.util.ts#L1-L64)
- [types.ts:88-99](../../../src/modules/chat/types.ts#L88-L99)

### Batch Processing and Persistence

MessageProducer:

- Buffers messages and flushes when reaching BATCH_SIZE or after BATCH_DELAY_MS
- Adds a batch job to the queue

MessageConsumer:

- Processes jobs with concurrency and lock renewal
- Persists batched messages via service

```mermaid
flowchart TD
A["produce(messageData)"] --> B{"buffer length >= BATCH_SIZE?"}
B --> |Yes| C["flush()"]
B --> |No| D["scheduleFlush() after delay"]
C --> E["clear timer"]
E --> F["splice buffer -> batch"]
F --> G["queue.add('messages', {messages: batch})"]
D --> H["on timeout -> flush()"]
```

**Diagram sources**

- [message.producer.ts:10-38](../../../src/queues/message/message.producer.ts#L10-L38)
- [message.consumer.ts:25-28](../../../src/queues/message/message.consumer.ts#L25-L28)
- [message.queue.ts:4-12](../../../src/queues/message/message.queue.ts#L4-L12)

**Section sources**

- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [message.queue.ts:1-13](../../../src/queues/message/message.queue.ts#L1-L13)
- [service.ts:109-123](../../../src/modules/chat/message/service.ts#L109-L123)

### Pagination and Filtering

ConversationRepository implements pagination for listing conversations with last message metadata and unread counts. Filters include optional name search and page number.

```mermaid
flowchart TD
Start(["findConversationsWithLastMessageByUserId(userId, filters)"]) --> Calc["Compute limit/page/offset"]
Calc --> Build["Build SQL with window functions and joins"]
Build --> Filter["Apply name filter (ILIKE)"]
Filter --> Order["Order by last message desc"]
Order --> Limit["LIMIT and OFFSET"]
Limit --> Return(["Return rows with totalCount via COUNT(*) OVER()"])
```

**Diagram sources**

- [conversation.repo.ts:81-243](../../../src/modules/chat/conversation/repo.ts#L81-L243)
- [conversation.types.ts:1-5](../../../src/modules/chat/conversation/types.ts#L1-L5)

**Section sources**

- [conversation.repo.ts:81-243](../../../src/modules/chat/conversation/repo.ts#L81-L243)
- [conversation.types.ts:1-5](../../../src/modules/chat/conversation/types.ts#L1-L5)

## Dependency Analysis

- Controllers depend on Services
- Services depend on Repositories and external caches/services
- Repositories depend on TypeORM DataSource
- MessageEvent depends on Socket.IO, Producer, MediaUtil, and caches/services
- Producer/Consumer depend on Redis via BullMQ

```mermaid
graph LR
Ctrl["MessageController"] --> Svc["MessageService"]
Svc --> Repo["MessageRepository"]
Svc --> ConvRepo["ConversationRepository"]
Repo --> DS["AppDataSource"]
ConvRepo --> DS
MEvt["MessageEvent"] --> Svc
MEvt --> Prod["MessageProducer"]
Prod --> Q["messageQueue"]
Q --> Cons["MessageConsumer"]
Cons --> Svc
WS["SocketManager"] --> MEvt
```

**Diagram sources**

- [controller.ts:1-41](../../../src/modules/chat/message/controller.ts#L1-L41)
- [service.ts:1-143](../../../src/modules/chat/message/service.ts#L1-L143)
- [repo.ts:1-163](../../../src/modules/chat/message/repo.ts#L1-L163)
- [conversation.repo.ts:1-282](../../../src/modules/chat/conversation/repo.ts#L1-L282)
- [message.event.ts:1-249](../../../src/modules/chat/events/message.event.ts#L1-L249)
- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [socket.ts:1-111](../../../src/modules/chat/socket.ts#L1-L111)

**Section sources**

- [controller.ts:1-41](../../../src/modules/chat/message/controller.ts#L1-L41)
- [service.ts:1-143](../../../src/modules/chat/message/service.ts#L1-L143)
- [repo.ts:1-163](../../../src/modules/chat/message/repo.ts#L1-L163)
- [conversation.repo.ts:1-282](../../../src/modules/chat/conversation/repo.ts#L1-L282)
- [message.event.ts:1-249](../../../src/modules/chat/events/message.event.ts#L1-L249)
- [message.producer.ts:1-46](../../../src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts:1-49](../../../src/queues/message/message.consumer.ts#L1-L49)
- [socket.ts:1-111](../../../src/modules/chat/socket.ts#L1-L111)

## Performance Considerations

- Asynchronous persistence: Use MessageProducer to batch and enqueue messages, reducing HTTP latency and database load.
- Concurrency control: MessageConsumer runs with controlled concurrency and lock renewal to avoid duplicate processing.
- Efficient retrieval: MessageRepository’s SQL query precomputes flags and augments media URLs to minimize post-processing overhead.
- Soft-delete and blocking filters: Applied at query time to avoid unnecessary client-side filtering.
- Real-time delivery: Immediate acknowledgment plus targeted emit to the conversation room reduces round-trips.
- Pagination: Conversation listing uses LIMIT/OFFSET with totalCount to support efficient client-side pagination.
- Payload size limits: Socket middleware and explicit media count checks prevent oversized payloads.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and remedies:

- Unauthorized sender identity: Ensure the authenticated user matches the sender ID in the payload.
- Not in conversation room: Verify the user is joined to the conversation room before sending.
- Media constraints exceeded: Respect the maximum allowed media items per message.
- Removal/block states: If either party has removed or blocked the other, prevent sending or receiving further messages.
- Queue failures: Inspect consumer logs for job failures and retry policies.
- Missing receiver online flag: Confirm user activity cache is populated and recent.

**Section sources**

- [message.event.ts:58-111](../../../src/modules/chat/events/message.event.ts#L58-L111)
- [message.consumer.ts:40-42](../../../src/queues/message/message.consumer.ts#L40-L42)

## Conclusion

The message handling system combines robust persistence, real-time communication, and background processing to provide a scalable and responsive messaging experience. Its layered architecture ensures clear separation of concerns, while DTO-like structures and utilities standardize request/response formatting and localization. Pagination and filtering enable efficient browsing, and batching optimizes throughput.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Practical Examples of Message Operations

- Sending a text message:
  - Client emits sendMessage with conversationId, senderId, receiverId, and message content.
  - Server acknowledges immediately and enqueues the message.
  - If receiver is online, the message is emitted to the room; otherwise, a delivered status is emitted to the sender.
- Fetching conversation messages:
  - Client calls GET /chat/messages/:conversationId.
  - Server returns grouped messages by date along with flags for removal/block and online presence.
- Deleting a message:
  - Client calls DELETE /chat/messages/:messageId.
  - Server removes the message and responds with a localized success message.

**Section sources**

- [message.event.ts:48-145](../../../src/modules/chat/events/message.event.ts#L48-L145)
- [controller.ts:7-37](../../../src/modules/chat/message/controller.ts#L7-L37)
- [route.ts:6-7](../../../src/modules/chat/message/route.ts#L6-L7)

### Error Handling and Validation

- Validation occurs in MessageEvent for sender identity, room membership, and media constraints.
- Repository queries enforce soft-delete and blocking window rules.
- HTTP controller wraps operations and forwards errors to centralized handlers.
- Queue consumer logs failures and retries according to configured backoff.

**Section sources**

- [message.event.ts:58-111](../../../src/modules/chat/events/message.event.ts#L58-L111)
- [repo.ts:121-147](../../../src/modules/chat/message/repo.ts#L121-L147)
- [controller.ts:20-22](../../../src/modules/chat/message/controller.ts#L20-L22)
- [message.consumer.ts:36-42](../../../src/queues/message/message.consumer.ts#L36-L42)

### Performance Optimization Techniques

- Batch enqueueing with configurable batch size and delay.
- Controlled concurrency and lock renewal in consumers.
- Precomputed flags and media URL augmentation in SQL.
- Pagination with totalCount for efficient client-side navigation.
- Socket transport tuning and middleware to prevent overload.

**Section sources**

- [message.producer.ts:3-18](../../../src/queues/message/message.producer.ts#L3-L18)
- [message.consumer.ts:14-19](../../../src/queues/message/message.consumer.ts#L14-L19)
- [repo.ts:44-155](../../../src/modules/chat/message/repo.ts#L44-L155)
- [conversation.repo.ts:81-243](../../../src/modules/chat/conversation/repo.ts#L81-L243)
- [socket.ts:11-28](../../../src/modules/chat/socket.ts#L11-L28)
