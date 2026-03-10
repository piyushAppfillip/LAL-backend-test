# Message Handling System

<cite>
**Referenced Files in This Document**
- [controller.ts](file://src/modules/chat/message/controller.ts)
- [service.ts](file://src/modules/chat/message/service.ts)
- [repo.ts](file://src/modules/chat/message/repo.ts)
- [model.ts](file://src/modules/chat/message/model.ts)
- [enums.ts](file://src/modules/chat/message/enums.ts)
- [route.ts](file://src/modules/chat/message/route.ts)
- [message.ts](file://src/modules/chat/message/message.ts)
- [message.event.ts](file://src/modules/chat/events/message.event.ts)
- [socket.ts](file://src/modules/chat/socket.ts)
- [middleware.ts](file://src/modules/chat/middleware.ts)
- [types.ts](file://src/modules/chat/types.ts)
- [message.util.ts](file://src/utils/message.util.ts)
- [message.producer.ts](file://src/queues/message/message.producer.ts)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts)
- [conversation.repo.ts](file://src/modules/chat/conversation/repo.ts)
- [conversation.model.ts](file://src/modules/chat/conversation/model.ts)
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
This document describes the message handling system within the real-time communication framework. It covers the message controller, service layer, and repository-backed persistence. It explains message creation, retrieval, and management workflows, details message DTOs, validation rules, and business logic, and documents message status tracking, delivery confirmation, and read receipts. Examples of message CRUD operations, bulk message retrieval, and message filtering by conversation or timestamp are included.

## Project Structure
The message handling system is organized around a layered architecture:
- Controller: HTTP endpoints for fetching messages and deleting messages by ID
- Service: Business logic for saving, grouping, marking as seen, and deleting messages
- Repository: Data access layer with SQL queries and TypeORM integration
- Model: ORM entity definition for the messages table
- Enums: Message types and statuses
- Routes: Express routes bound to the controller
- Events and Socket: Real-time message sending, acknowledgment, delivery, seen, and deletion
- Queue: Producer/consumer for batching message persistence
- Utilities: Localization helper for success messages

```mermaid
graph TB
subgraph "HTTP Layer"
R["Route: GET /:conversationId<br/>DELETE /:messageId"]
C["MessageController"]
end
subgraph "Service Layer"
S["MessageService"]
end
subgraph "Persistence"
Repo["MessageRepository"]
Model["Message Entity"]
end
subgraph "Realtime"
ME["MessageEvent"]
IO["SocketManager"]
end
subgraph "Queue"
MP["MessageProducer"]
MC["MessageConsumer"]
end
R --> C
C --> S
S --> Repo
Repo --> Model
IO --> ME
ME --> MP
MP --> MC
MC --> S
```

**Diagram sources**
- [route.ts](file://src/modules/chat/message/route.ts#L1-L10)
- [controller.ts](file://src/modules/chat/message/controller.ts#L1-L33)
- [service.ts](file://src/modules/chat/message/service.ts#L1-L139)
- [repo.ts](file://src/modules/chat/message/repo.ts#L1-L159)
- [model.ts](file://src/modules/chat/message/model.ts#L1-L45)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L1-L211)
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)

**Section sources**
- [route.ts](file://src/modules/chat/message/route.ts#L1-L10)
- [controller.ts](file://src/modules/chat/message/controller.ts#L1-L33)
- [service.ts](file://src/modules/chat/message/service.ts#L1-L139)
- [repo.ts](file://src/modules/chat/message/repo.ts#L1-L159)
- [model.ts](file://src/modules/chat/message/model.ts#L1-L45)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L1-L211)
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)

## Core Components
- MessageController: Exposes endpoints to fetch messages by conversation and to delete a message by ID. It delegates to the service and localizes success messages.
- MessageService: Orchestrates message operations including retrieving grouped messages, saving single or multiple messages, marking as seen, and deleting by ID. It also checks receiver online status via cache.
- MessageRepository: Implements persistence using TypeORM and raw SQL. Provides methods to save, save many, update status, find by conversation with privacy and soft-delete filters, and delete by ID.
- Message Entity: Defines the messages table schema with foreign keys to conversations and users, message content/media/type/status, timestamps, and seenAt.
- Enums: MessageStatus (sent, seen, delivered) and MessageType (text, image, audio, video).
- Routes: Bind controller methods to HTTP endpoints.
- MessageEvent: Handles real-time message lifecycle: send acknowledgment, media processing, queue production, delivery notifications, seen updates, and deletions.
- SocketManager: Initializes Socket.IO with authentication and payload-size middleware, registers handlers, and manages connection lifecycle.
- MessageProducer/MessageConsumer: Batch message persistence using Redis queue with buffering and concurrency.
- Message Utility: Localized success message retrieval.

**Section sources**
- [controller.ts](file://src/modules/chat/message/controller.ts#L1-L33)
- [service.ts](file://src/modules/chat/message/service.ts#L1-L139)
- [repo.ts](file://src/modules/chat/message/repo.ts#L1-L159)
- [model.ts](file://src/modules/chat/message/model.ts#L1-L45)
- [enums.ts](file://src/modules/chat/message/enums.ts#L1-L13)
- [route.ts](file://src/modules/chat/message/route.ts#L1-L10)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L1-L211)
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [message.util.ts](file://src/utils/message.util.ts#L1-L9)

## Architecture Overview
The system integrates HTTP, queue-based persistence, and real-time sockets:
- HTTP requests trigger controller actions that delegate to the service.
- Service operations persist or query the database via the repository.
- Real-time events originate from Socket.IO, validated by middleware, processed by MessageEvent, and queued for persistence.
- The queue consumer saves batches of messages to the database.
- Retrieval endpoints group messages by date and enrich with privacy and soft-delete context.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Express Route"
participant Ctrl as "MessageController"
participant Svc as "MessageService"
participant Repo as "MessageRepository"
Client->>Route : GET /chat/messages/ : conversationId
Route->>Ctrl : getMessagesByConversationId()
Ctrl->>Svc : getMessagesByConversationId(userId, conversationId)
Svc->>Repo : findMessagesByConversationId(userId, conversationId)
Repo-->>Svc : messages[]
Svc-->>Ctrl : {isReceiverOnline, isRemovedByReceiver, messages(grouped)}
Ctrl-->>Client : 200 JSON
Client->>Route : DELETE /chat/messages/ : messageId
Route->>Ctrl : deleteById()
Ctrl->>Svc : deleteById(messageId)
Svc->>Repo : deleteById(messageId)
Repo-->>Svc : void
Svc-->>Ctrl : result
Ctrl-->>Client : 200 JSON
```

**Diagram sources**
- [route.ts](file://src/modules/chat/message/route.ts#L1-L10)
- [controller.ts](file://src/modules/chat/message/controller.ts#L1-L33)
- [service.ts](file://src/modules/chat/message/service.ts#L1-L139)
- [repo.ts](file://src/modules/chat/message/repo.ts#L1-L159)

## Detailed Component Analysis

### Message Controller
Responsibilities:
- Fetch messages by conversation ID and return localized success messages.
- Delete a message by ID and return localized success messages.

Key behaviors:
- Extracts user ID from request and language code from headers.
- Delegates to messageService and wraps response with localized messages.

**Section sources**
- [controller.ts](file://src/modules/chat/message/controller.ts#L1-L33)
- [message.util.ts](file://src/utils/message.util.ts#L1-L9)
- [message.ts](file://src/modules/chat/message/message.ts#L1-L33)

### Message Service
Responsibilities:
- Retrieve messages by conversation with privacy and soft-delete filters, group by date (today/yesterday/date), and enrich with receiver presence and removal/block flags.
- Save a single message or a batch of messages.
- Mark a message as seen or all messages in a conversation as seen.
- Delete a message by ID.

Important logic:
- Groups messages by date using midnight-aligned comparisons.
- Uses UserActivityStatusCache to determine receiver online status.
- Applies soft-delete and block-window filters during retrieval.

**Section sources**
- [service.ts](file://src/modules/chat/message/service.ts#L1-L139)
- [repo.ts](file://src/modules/chat/message/repo.ts#L41-L151)

### Message Repository
Responsibilities:
- Persist single and multiple messages.
- Update message status by message ID or by conversation and receiver.
- Find messages by conversation with:
  - Soft-delete filter based on per-user chat-cleared timestamps in the conversation.
  - Block-window exclusion logic.
  - Media URL enrichment for non-text types.
- Delete a message by ID.

SQL highlights:
- Uses CASE expressions to compute media URLs and flags for blocks/removals.
- Joins with conversations and applies per-user chat-clear thresholds.
- Excludes messages that fall inside active block windows.

**Section sources**
- [repo.ts](file://src/modules/chat/message/repo.ts#L1-L159)
- [conversation.model.ts](file://src/modules/chat/conversation/model.ts#L1-L35)
- [conversation.repo.ts](file://src/modules/chat/conversation/repo.ts#L236-L248)

### Message Entity
Schema:
- UUID primary key.
- Foreign keys to Conversation and User (sender/receiver).
- Text content, optional media JSON, message type enum, status enum, seenAt timestamp, created_at timestamp.

Constraints:
- Defaults for type and status.
- Cascading deletes for sender/receiver relationships.

**Section sources**
- [model.ts](file://src/modules/chat/message/model.ts#L1-L45)
- [enums.ts](file://src/modules/chat/message/enums.ts#L1-L13)

### Message DTOs and Validation
DTOs and payloads:
- SendMessagePayload: conversationId, senderId, receiverId, message text, optional media array.
- MessageData: normalized structure for message content, type, and metadata.
- AcknowledgeCallback: callback for immediate acknowledgment with success, messageId, and timestamp.
- Validation rules observed:
  - Sender identity must match authenticated user.
  - Conversation ID is required.
  - Media count must not exceed 5.

**Section sources**
- [types.ts](file://src/modules/chat/types.ts#L37-L118)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L44-L116)

### Real-Time Message Lifecycle
End-to-end flow:
- Authentication: socketAuthMiddleware validates JWT and attaches user info.
- Payload safety: payloadSizeMiddleware enforces maximum payload size.
- Send message:
  - MessageEvent.sendMessage validates payload, checks removal/block caches, processes media, builds message data, acknowledges immediately, and produces to queue.
  - Delivery: emits DELIVERED status to sender via Socket.IO (persistence pending).
  - Seen: marks message as seen and persists status via service.
  - Delete: deletes message by ID via service.
- SocketManager initializes Socket.IO, registers middleware, and handles connection lifecycle.

```mermaid
sequenceDiagram
participant Client as "Client"
participant IO as "SocketManager"
participant ME as "MessageEvent"
participant MP as "MessageProducer"
participant MC as "MessageConsumer"
participant Svc as "MessageService"
participant Repo as "MessageRepository"
Client->>IO : connect (JWT)
IO->>ME : register handlers
Client->>ME : sendMessage({conversationId,senderId,receiverId,message,media})
ME->>ME : validate sender identity, media count
ME->>ME : process media, build MessageData
ME->>MP : produce(batch)
MP->>MC : enqueue job
MC->>Svc : saveManyMessages(messages)
Svc->>Repo : insert
Repo-->>Svc : persisted
Svc-->>ME : ack (DELIVERED to sender)
Client->>ME : message-seen
ME->>Svc : markMessageAsSeen(messageId)
Svc->>Repo : update status=seen
Repo-->>Svc : ok
```

**Diagram sources**
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)
- [middleware.ts](file://src/modules/chat/middleware.ts#L1-L79)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L44-L147)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [service.ts](file://src/modules/chat/message/service.ts#L106-L135)
- [repo.ts](file://src/modules/chat/message/repo.ts#L19-L21)

### Message Status Tracking, Delivery Confirmation, and Read Receipts
- Status tracking: enums define sent, seen, delivered.
- Delivery confirmation: MessageEvent emits DELIVERED to the sender’s user room via Socket.IO.
- Read receipts: Client emits message-seen; MessageEvent invokes service to update status to seen.

Note: The repository currently lacks a delivered status column in the SQL query; delivery status persistence is indicated as a TODO in the event handler.

**Section sources**
- [enums.ts](file://src/modules/chat/message/enums.ts#L1-L13)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L118-L137)
- [repo.ts](file://src/modules/chat/message/repo.ts#L41-L151)

### Message CRUD Operations
- Create:
  - Real-time: MessageEvent.sendMessage builds payload, acknowledges immediately, and enqueues for persistence.
  - HTTP: Not exposed via controller; use real-time path.
- Retrieve:
  - By conversation: GET /chat/messages/:conversationId returns grouped messages with privacy and soft-delete context.
- Update:
  - Mark as seen: via message-seen event; service updates status.
- Delete:
  - By ID: DELETE /chat/messages/:messageId removes the message.

**Section sources**
- [route.ts](file://src/modules/chat/message/route.ts#L1-L10)
- [controller.ts](file://src/modules/chat/message/controller.ts#L7-L29)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L139-L147)
- [service.ts](file://src/modules/chat/message/service.ts#L121-L135)

### Bulk Message Retrieval and Filtering
- Bulk retrieval: MessageService.getMessagesByConversationId returns all messages for a conversation, grouped by date.
- Filtering:
  - Soft-delete: Messages after the user’s per-conversation chat-clear timestamp are shown.
  - Block windows: Messages sent while a block was active are excluded.
  - Privacy flags: Presence of removal/block flags are returned alongside messages.

**Section sources**
- [service.ts](file://src/modules/chat/message/service.ts#L20-L91)
- [repo.ts](file://src/modules/chat/message/repo.ts#L41-L151)

### Message DTOs and Validation Rules
- MessageData: normalized structure for message content, type, and metadata.
- SendMessagePayload: required fields and media count validation.
- Acknowledgment: Immediate ack with success, messageId, and timestamp.

**Section sources**
- [types.ts](file://src/modules/chat/types.ts#L88-L118)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L44-L116)

## Dependency Analysis
High-level dependencies:
- Controller depends on service and utilities for localization.
- Service depends on repository and cache for online status.
- Repository depends on TypeORM and raw SQL with conversation model.
- MessageEvent depends on socket utilities, queue producer, and service.
- SocketManager depends on middleware and event handlers.
- Producer/Consumer depend on Redis and service.

```mermaid
graph LR
Ctrl["MessageController"] --> Svc["MessageService"]
Svc --> Repo["MessageRepository"]
Repo --> Model["Message Entity"]
MEvt["MessageEvent"] --> Svc
MEvt --> Prod["MessageProducer"]
Prod --> Cons["MessageConsumer"]
Cons --> Svc
IO["SocketManager"] --> MEvt
Ctrl --> Util["MessageUtil"]
```

**Diagram sources**
- [controller.ts](file://src/modules/chat/message/controller.ts#L1-L33)
- [service.ts](file://src/modules/chat/message/service.ts#L1-L139)
- [repo.ts](file://src/modules/chat/message/repo.ts#L1-L159)
- [model.ts](file://src/modules/chat/message/model.ts#L1-L45)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L1-L211)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)
- [message.util.ts](file://src/utils/message.util.ts#L1-L9)

**Section sources**
- [controller.ts](file://src/modules/chat/message/controller.ts#L1-L33)
- [service.ts](file://src/modules/chat/message/service.ts#L1-L139)
- [repo.ts](file://src/modules/chat/message/repo.ts#L1-L159)
- [model.ts](file://src/modules/chat/message/model.ts#L1-L45)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L1-L211)
- [message.producer.ts](file://src/queues/message/message.producer.ts#L1-L46)
- [message.consumer.ts](file://src/queues/message/message.consumer.ts#L1-L49)
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)
- [message.util.ts](file://src/utils/message.util.ts#L1-L9)

## Performance Considerations
- Queue batching: Producer buffers up to a batch size and flushes after a short delay to reduce Redis load.
- Concurrency: Consumer worker runs with fixed concurrency and lock renewal to prevent duplicate processing.
- SQL efficiency: Repository uses indexed joins and CASE-based media URL building to minimize overhead.
- Soft-delete and block-window filtering: Applied at query time to avoid client-side filtering.
- Payload limits: Socket payload-size middleware prevents oversized events.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Authentication errors on socket: Ensure a valid JWT is provided; middleware verifies tokens and attaches user info.
- Payload too large: Socket payload-size middleware rejects events exceeding the configured maximum; reduce media count or size.
- Unauthorized sender identity: MessageEvent requires senderId to match authenticated user; mismatch throws an error.
- Media validation: Maximum 5 media files per message; exceeding this count triggers an error.
- Delivery status persistence: DELIVERED acknowledgments are emitted to the sender; database persistence is noted as a TODO in the event handler.
- Seen status not updating: Ensure the client emits message-seen; MessageEvent calls service to update status.

**Section sources**
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L31)
- [middleware.ts](file://src/modules/chat/middleware.ts#L58-L79)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L44-L116)
- [message.event.ts](file://src/modules/chat/events/message.event.ts#L118-L137)

## Conclusion
The message handling system combines HTTP endpoints, a robust service layer, and a repository with privacy-aware SQL queries. Real-time capabilities are integrated via Socket.IO and a Redis-backed queue for efficient batch persistence. Message status tracking supports seen receipts, and delivery acknowledgments are emitted to clients. The design emphasizes scalability, privacy, and reliability through soft-delete and block-window filtering.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Endpoints Summary
- GET /chat/messages/:conversationId
  - Description: Fetch messages for a conversation, grouped by date, with privacy and soft-delete context.
  - Response: JSON with localized success message and grouped messages.
- DELETE /chat/messages/:messageId
  - Description: Delete a message by ID.
  - Response: JSON with localized success message and result.

**Section sources**
- [route.ts](file://src/modules/chat/message/route.ts#L1-L10)
- [controller.ts](file://src/modules/chat/message/controller.ts#L7-L29)
- [message.ts](file://src/modules/chat/message/message.ts#L20-L31)

### Message DTO Reference
- MessageData
  - Fields: conversationId, senderId, receiverId, message (id, type, content, createdAt), media.
- SendMessagePayload
  - Fields: conversationId, senderId, receiverId, message, media[].

**Section sources**
- [types.ts](file://src/modules/chat/types.ts#L88-L118)
- [types.ts](file://src/modules/chat/types.ts#L37-L43)