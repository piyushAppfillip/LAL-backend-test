# Conversation Management

<cite>
**Referenced Files in This Document**
- [model.ts](../../../src/modules/chat/conversation/model.ts)
- [service.ts](../../../src/modules/chat/conversation/service.ts)
- [dto.ts](../../../src/modules/chat/conversation/dto.ts)
- [repo.ts](../../../src/modules/chat/conversation/repo.ts)
- [controller.ts](../../../src/modules/chat/conversation/controller.ts)
- [route.ts](../../../src/modules/chat/conversation/route.ts)
- [types.ts](../../../src/modules/chat/conversation/types.ts)
- [message.ts](../../../src/modules/chat/conversation/message.ts)
- [socket.ts](../../../src/modules/chat/socket.ts)
- [middleware.ts](../../../src/modules/chat/middleware.ts)
- [conversation.event.ts](../../../src/modules/chat/events/conversation.event.ts)
- [message.event.ts](../../../src/modules/chat/events/message.event.ts)
- [types.ts](../../../src/modules/chat/types.ts)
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

This document describes the conversation management system in the backend. It covers the conversation lifecycle (creation, participant checks, archival/deletion), the conversation service implementation (lookup, participant validation, message threading), the conversation model and participant relationships, metadata management, DTOs and validation, practical operation examples, privacy and access control, and real-time conversation updates via WebSocket.

## Project Structure

The conversation module is organized around a clean separation of concerns:

- Model: defines the conversation entity and its constraints.
- Repository: encapsulates data access and complex SQL queries.
- Service: orchestrates business logic, validation, and response formatting.
- Controller: handles HTTP requests and delegates to the service.
- Routes: define endpoint contracts and DTO validation.
- Events and Socket: manage real-time messaging and conversation joins.
- Types: define shared payload and acknowledgment types.

```mermaid
graph TB
subgraph "HTTP Layer"
R["Route: POST /, GET /, DELETE /:conversationId"]
C["Controller"]
end
subgraph "Domain Layer"
Svc["ConversationService"]
Repo["ConversationRepository"]
Model["Conversation Model"]
end
subgraph "Real-Time Layer"
WS["SocketManager"]
MEvt["MessageEvent"]
CEvt["ConversationEvent"]
end
R --> C
C --> Svc
Svc --> Repo
Repo --> Model
WS --> MEvt
WS --> CEvt
CEvt --> Svc
MEvt --> Repo
```

**Diagram sources**

- [route.ts:1-13](../../../src/modules/chat/conversation/route.ts#L1-L13)
- [controller.ts:1-69](../../../src/modules/chat/conversation/controller.ts#L1-L69)
- [service.ts:1-180](../../../src/modules/chat/conversation/service.ts#L1-L180)
- [repo.ts:1-282](../../../src/modules/chat/conversation/repo.ts#L1-L282)
- [model.ts:1-37](../../../src/modules/chat/conversation/model.ts#L1-L37)
- [socket.ts:1-111](../../../src/modules/chat/socket.ts#L1-L111)
- [message.event.ts:1-249](../../../src/modules/chat/events/message.event.ts#L1-L249)
- [conversation.event.ts:1-23](../../../src/modules/chat/events/conversation.event.ts#L1-L23)

**Section sources**

- [route.ts:1-13](../../../src/modules/chat/conversation/route.ts#L1-L13)
- [controller.ts:1-69](../../../src/modules/chat/conversation/controller.ts#L1-L69)
- [service.ts:1-180](../../../src/modules/chat/conversation/service.ts#L1-L180)
- [repo.ts:1-282](../../../src/modules/chat/conversation/repo.ts#L1-L282)
- [model.ts:1-37](../../../src/modules/chat/conversation/model.ts#L1-L37)
- [socket.ts:1-111](../../../src/modules/chat/socket.ts#L1-L111)
- [message.event.ts:1-249](../../../src/modules/chat/events/message.event.ts#L1-L249)
- [conversation.event.ts:1-23](../../../src/modules/chat/events/conversation.event.ts#L1-L23)

## Core Components

- Conversation Model: Defines the two-user chat relationship, uniqueness constraint, and per-user chat-cleared timestamps.
- Conversation Repository: Implements lookup by user IDs, creation with conflict handling, pagination-aware listing with last message and unread counts, participant checks, and soft-deletion-like archival via per-user cleared timestamps.
- Conversation Service: Validates DTOs, checks block/removed statuses via cache and services, creates or returns existing conversations, formats paginated lists with last message and unread counts, and builds lightweight user metadata for responses.
- Conversation Controller: Extracts user context from auth, applies pagination/name filters, and returns localized success messages.
- DTOs and Validation: Enforces UUID recipientId during conversation creation.
- Real-time Integration: Socket authentication and middleware, message and conversation events, and participant validation before joining.

**Section sources**

- [model.ts:13-37](../../../src/modules/chat/conversation/model.ts#L13-L37)
- [repo.ts:14-278](../../../src/modules/chat/conversation/repo.ts#L14-L278)
- [service.ts:19-176](../../../src/modules/chat/conversation/service.ts#L19-L176)
- [controller.ts:7-65](../../../src/modules/chat/conversation/controller.ts#L7-L65)
- [dto.ts:3-7](../../../src/modules/chat/conversation/dto.ts#L3-L7)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [message.event.ts:48-145](../../../src/modules/chat/events/message.event.ts#L48-L145)
- [conversation.event.ts:6-21](../../../src/modules/chat/events/conversation.event.ts#L6-L21)

## Architecture Overview

The system follows layered architecture:

- HTTP routes bind to a controller that invokes the service.
- The service coordinates repository access and external caches/services for block/removed checks.
- The repository executes optimized SQL queries to compute last messages, unread counts, and visibility filters (including block windows).
- Real-time updates are handled by Socket.IO with authentication and payload-size middleware, and events for sending, delivery, seen, typing, and joining conversations.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route"
participant Ctrl as "Controller"
participant Svc as "ConversationService"
participant Repo as "ConversationRepository"
Client->>Route : "POST /"
Route->>Ctrl : "createConversation()"
Ctrl->>Svc : "createConversation(userId, dto)"
Svc->>Repo : "findConversationByUserDetails(userId, recipientId)"
Repo-->>Svc : "existing conversation or null"
alt "exists"
Svc-->>Ctrl : "buildConversationResponse(existing)"
else "not found"
Svc->>Repo : "save(user1Id, user2Id)"
Repo-->>Svc : "new conversation"
Svc-->>Ctrl : "buildConversationResponse(new)"
end
Ctrl-->>Client : "201 Created + localized message"
```

**Diagram sources**

- [route.ts:8](../../../src/modules/chat/conversation/route.ts#L8)
- [controller.ts:11](../../../src/modules/chat/conversation/controller.ts#L11)
- [service.ts:19-75](../../../src/modules/chat/conversation/service.ts#L19-L75)
- [repo.ts:14-79](../../../src/modules/chat/conversation/repo.ts#L14-L79)

## Detailed Component Analysis

### Conversation Model

- Entity: conversations
- Participants: user1 and user2 via ManyToOne relations to User.
- Uniqueness: enforced by a composite unique constraint on user1 and user2.
- Integrity: self-cascade delete on user removal; per-user chat-cleared timestamps enable archival.
- Metadata: created_at timestamp.

```mermaid
classDiagram
class Conversation {
+string id
+User user1
+User user2
+Date user1ChatClearedAt
+Date user2ChatClearedAt
+Date createdAt
}
class User {
+string id
+string full_name
}
Conversation --> User : "user1"
Conversation --> User : "user2"
```

**Diagram sources**

- [model.ts:16-36](../../../src/modules/chat/conversation/model.ts#L16-L36)

**Section sources**

- [model.ts:13-37](../../../src/modules/chat/conversation/model.ts#L13-L37)

### Conversation Repository

- findConversationByUserDetails: Returns a single conversation with associated user metadata and primary photo URL.
- findConversationByUserIds: TypeORM-based lookup supporting bidirectional ordering.
- save: Inserts a conversation with conflict resolution returning the row.
- findConversationsWithLastMessageByUserId: Complex query computing:
  - Last message content (decrypted) and metadata.
  - Unread message count per user with soft-delete and block-window filtering.
  - Blocked/removed flags for both directions.
  - Pagination via limit/offset.
- findConversationIdsByUserId: Retrieves all conversation IDs for a user.
- deleteConversationById: Archives a conversation by setting per-user chat-cleared timestamps.
- isUserParticipant: Confirms membership for a given conversation.

```mermaid
flowchart TD
Start(["deleteConversationById(userId, conversationId)"]) --> Check["Verify user is participant"]
Check --> Update["UPDATE conversations SET user_1_chat_cleared_at / user_2_chat_cleared_at = NOW() WHERE id = ... AND user = userId"]
Update --> Done(["Archived for user"])
```

**Diagram sources**

- [repo.ts:254-266](../../../src/modules/chat/conversation/repo.ts#L254-L266)

**Section sources**

- [repo.ts:14-278](../../../src/modules/chat/conversation/repo.ts#L14-L278)

### Conversation Service

- getConversationIdsByUserId: Delegates to repository.
- getConversationByUserIds: Delegates to repository.
- createConversation:
  - Checks for existing conversation.
  - Validates block/removed status using cache-first strategy with fallback to services.
  - Returns a normalized response with conversationId, timestamps, and user metadata.
- getConversationsByUserId:
  - Fetches paginated list with last message and unread counts.
  - Builds pagination metadata (page, pageSize, total, totalPages, hasNextPage, hasPrevPage).
- deleteConversationById: Delegates to repository.
- isUserParticipant: Delegates to repository.
- Response builders:
  - buildConversationResponse: Lightweight DTO for a single conversation.
  - formatConversationsResponse: Applies pagination and computes totals.
  - buildConversationListItem: Formats list items with decrypted last message and unread counts.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Ctrl as "Controller"
participant Svc as "ConversationService"
participant Repo as "ConversationRepository"
participant Cache as "BlockCache/RemovedCache"
participant BUSSvc as "blockUserService/removeUserService"
Client->>Ctrl : "GET /?page&name"
Ctrl->>Svc : "getConversationsByUserId(userId, filters)"
Svc->>Repo : "findConversationsWithLastMessageByUserId(userId, filters)"
Repo-->>Svc : "rows with last message, unread counts, flags"
Svc->>Svc : "formatConversationsResponse(rows, filters)"
Svc-->>Ctrl : "data + pagination"
Ctrl-->>Client : "200 OK + localized message"
```

**Diagram sources**

- [controller.ts:25-44](../../../src/modules/chat/conversation/controller.ts#L25-L44)
- [service.ts:77-84](../../../src/modules/chat/conversation/service.ts#L77-L84)
- [repo.ts:81-243](../../../src/modules/chat/conversation/repo.ts#L81-L243)
- [service.ts:128-151](../../../src/modules/chat/conversation/service.ts#L128-L151)

**Section sources**

- [service.ts:10-176](../../../src/modules/chat/conversation/service.ts#L10-L176)

### Conversation Controller and Routes

- POST /: Validates DTO, extracts user from request, calls service, returns localized success message.
- GET /: Extracts page and optional name filters, calls service, returns data and pagination.
- DELETE /: Validates path param, calls service, returns localized success message.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route"
participant Ctrl as "Controller"
participant Svc as "ConversationService"
Client->>Route : "DELETE / : conversationId"
Route->>Ctrl : "deleteConversationById()"
Ctrl->>Svc : "deleteConversationById(userId, conversationId)"
Svc-->>Ctrl : "void"
Ctrl-->>Client : "200 OK + localized message"
```

**Diagram sources**

- [route.ts:10](../../../src/modules/chat/conversation/route.ts#L10)
- [controller.ts:50-65](../../../src/modules/chat/conversation/controller.ts#L50-L65)
- [service.ts:86-88](../../../src/modules/chat/conversation/service.ts#L86-L88)

**Section sources**

- [route.ts:1-13](../../../src/modules/chat/conversation/route.ts#L1-L13)
- [controller.ts:1-69](../../../src/modules/chat/conversation/controller.ts#L1-L69)

### DTOs and Validation

- CreateConversationDto: recipientId must be a non-empty UUID v4.

**Section sources**

- [dto.ts:3-7](../../../src/modules/chat/conversation/dto.ts#L3-L7)

### Real-Time Conversation Updates

- Socket initialization and middleware:
  - Authentication via JWT from handshake auth or Authorization header.
  - Payload size guard to prevent oversized events.
- MessageEvent:
  - Validates sender identity and room membership.
  - Checks removal/block status via cache and services.
  - Acknowledges immediately, encrypts content, and enqueues message processing.
  - Emits typing, delivered, seen, and new-message events.
- ConversationEvent:
  - Validates participantship before allowing a user to join a conversation.
  - Marks all messages as seen upon join.

```mermaid
sequenceDiagram
participant Client as "Client"
participant WS as "SocketManager"
participant ME as "MessageEvent"
participant MP as "MessageProducer"
participant IO as "Socket.IO"
Client->>WS : "Connect with JWT"
WS->>ME : "Register handlers"
Client->>ME : "sendMessage({conversationId, senderId, receiverId, message})"
ME->>ME : "Validate sender identity and room membership"
ME->>MP : "Produce encrypted message with status based on presence"
MP-->>ME : "Queued"
ME-->>IO : "Emit 'new-message' if receiver online"
IO-->>Client : "Receive message ack and live updates"
```

**Diagram sources**

- [socket.ts:35-83](../../../src/modules/chat/socket.ts#L35-L83)
- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [message.event.ts:48-145](../../../src/modules/chat/events/message.event.ts#L48-L145)

**Section sources**

- [socket.ts:1-111](../../../src/modules/chat/socket.ts#L1-L111)
- [middleware.ts:1-99](../../../src/modules/chat/middleware.ts#L1-L99)
- [message.event.ts:1-249](../../../src/modules/chat/events/message.event.ts#L1-L249)
- [conversation.event.ts:1-23](../../../src/modules/chat/events/conversation.event.ts#L1-L23)

## Dependency Analysis

- Controller depends on Service.
- Service depends on Repository and external caches/services for block/removed checks.
- Repository depends on TypeORM DataSource and environment configuration.
- Real-time components depend on Socket.IO, middleware, and event handlers.
- DTOs are consumed by routes and validated by middleware.

```mermaid
graph LR
Ctrl["Controller"] --> Svc["Service"]
Svc --> Repo["Repository"]
Repo --> DS["AppDataSource"]
Svc --> Cache["BlockCache/RemovedCache"]
Svc --> BUSSvc["blockUserService/removeUserService"]
WS["SocketManager"] --> ME["MessageEvent"]
WS --> CE["ConversationEvent"]
ME --> MP["MessageProducer"]
```

**Diagram sources**

- [controller.ts:1-69](../../../src/modules/chat/conversation/controller.ts#L1-L69)
- [service.ts:1-180](../../../src/modules/chat/conversation/service.ts#L1-L180)
- [repo.ts:1-282](../../../src/modules/chat/conversation/repo.ts#L1-L282)
- [socket.ts:1-111](../../../src/modules/chat/socket.ts#L1-L111)
- [message.event.ts:1-249](../../../src/modules/chat/events/message.event.ts#L1-L249)
- [conversation.event.ts:1-23](../../../src/modules/chat/events/conversation.event.ts#L1-L23)

**Section sources**

- [controller.ts:1-69](../../../src/modules/chat/conversation/controller.ts#L1-L69)
- [service.ts:1-180](../../../src/modules/chat/conversation/service.ts#L1-L180)
- [repo.ts:1-282](../../../src/modules/chat/conversation/repo.ts#L1-L282)
- [socket.ts:1-111](../../../src/modules/chat/socket.ts#L1-L111)
- [message.event.ts:1-249](../../../src/modules/chat/events/message.event.ts#L1-L249)
- [conversation.event.ts:1-23](../../../src/modules/chat/events/conversation.event.ts#L1-L23)

## Performance Considerations

- Query optimization:
  - Repository uses a single complex SQL query to compute last message, unread counts, and flags in one pass.
  - Uses LATERAL JOIN for last message and EXISTS checks for block/removed flags to avoid N+1 patterns.
- Pagination:
  - Fixed page size of 10 with totalCount derived via window function.
- Archival:
  - Soft-archive via per-user cleared timestamps avoids data loss and supports efficient filtering.
- Caching:
  - Block/removed checks use cache first, falling back to services to reduce DB load.
- Real-time:
  - Immediate acknowledgments and conditional presence-based status minimize latency.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Authentication failures in WebSocket:
  - Ensure a valid JWT is provided in handshake auth or Authorization header.
  - Check token signature against configured secret.
- Unauthorized sender identity:
  - Message sending requires senderId to match authenticated userId.
- Not a participant:
  - Joining a conversation requires being a participant; otherwise throws an error.
- Payload too large:
  - Socket payload size guard emits a structured error; upload large media via HTTP endpoints.
- Conversation deletion:
  - Only participants can delete; deletion archives the conversation for the user.

**Section sources**

- [middleware.ts:6-31](../../../src/modules/chat/middleware.ts#L6-L31)
- [message.event.ts:58-63](../../../src/modules/chat/events/message.event.ts#L58-L63)
- [conversation.event.ts:7-15](../../../src/modules/chat/events/conversation.event.ts#L7-L15)
- [middleware.ts:58-99](../../../src/modules/chat/middleware.ts#L58-L99)
- [repo.ts:254-266](../../../src/modules/chat/conversation/repo.ts#L254-L266)

## Conclusion

The conversation management system integrates robust persistence, efficient query composition, strict access control, and real-time capabilities. It supports creation, participant validation, archival, and rich list views with last message and unread indicators. Real-time messaging ensures immediate feedback and seamless user experiences while maintaining strong privacy controls.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Practical Examples

- Create a conversation
  - Endpoint: POST /
  - Request body: { recipientId: "<uuid>" }
  - Behavior: Returns existing or newly created conversation with user metadata and flags.

- List conversations with pagination and filters
  - Endpoint: GET /
  - Query params: page (default 1), name (optional)
  - Behavior: Returns data array and pagination metadata.

- Archive/delete a conversation
  - Endpoint: DELETE /:conversationId
  - Behavior: Archives the conversation for the requesting user.

- Join a conversation (real-time)
  - Event: join-conversation
  - Payload: { conversationId }
  - Behavior: Validates participantship and marks messages as seen.

- Send a message (real-time)
  - Event: send-message
  - Payload: { conversationId, senderId, receiverId, message, media? }
  - Behavior: Validates identity and room membership, acknowledges immediately, and enqueues processing.

**Section sources**

- [route.ts:8-10](../../../src/modules/chat/conversation/route.ts#L8-L10)
- [controller.ts:7-65](../../../src/modules/chat/conversation/controller.ts#L7-L65)
- [conversation.event.ts:6-21](../../../src/modules/chat/events/conversation.event.ts#L6-L21)
- [message.event.ts:48-145](../../../src/modules/chat/events/message.event.ts#L48-L145)

### Privacy and Access Control

- Participant checks:
  - Repository enforces membership via user1/user2 conditions.
  - Service validates participantship before join operations.
- Visibility filters:
  - Repository excludes messages inside active block windows and before per-user chat-cleared timestamps.
- Archival:
  - Per-user chat-cleared timestamps effectively hide conversation history for that user without deleting data.

**Section sources**

- [repo.ts:214-234](../../../src/modules/chat/conversation/repo.ts#L214-L234)
- [repo.ts:254-266](../../../src/modules/chat/conversation/repo.ts#L254-L266)
- [conversation.event.ts:13-18](../../../src/modules/chat/events/conversation.event.ts#L13-L18)
