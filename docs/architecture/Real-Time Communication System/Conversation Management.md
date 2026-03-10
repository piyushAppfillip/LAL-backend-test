# Conversation Management

<cite>
**Referenced Files in This Document**
- [controller.ts](file://src/modules/chat/conversation/controller.ts)
- [service.ts](file://src/modules/chat/conversation/service.ts)
- [repo.ts](file://src/modules/chat/conversation/repo.ts)
- [dto.ts](file://src/modules/chat/conversation/dto.ts)
- [route.ts](file://src/modules/chat/conversation/route.ts)
- [types.ts](file://src/modules/chat/conversation/types.ts)
- [model.ts](file://src/modules/chat/conversation/model.ts)
- [message.controller.ts](file://src/modules/chat/message/controller.ts)
- [message.service.ts](file://src/modules/chat/message/service.ts)
- [message.repo.ts](file://src/modules/chat/message/repo.ts)
- [message.model.ts](file://src/modules/chat/message/model.ts)
- [conversation.event.ts](file://src/modules/chat/events/conversation.event.ts)
- [socket.ts](file://src/modules/chat/socket.ts)
- [middleware.ts](file://src/modules/chat/middleware.ts)
- [blocked-user.model.ts](file://src/modules/blocked-user/model.ts)
- [blocked-user.repo.ts](file://src/modules/blocked-user/repo.ts)
- [removed-user.model.ts](file://src/modules/removed-user/model.ts)
- [removed-user.repo.ts](file://src/modules/removed-user/repo.ts)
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
This document explains the conversation management functionality in the chat module. It covers conversation creation, participant management, lifecycle, metadata handling, last message tracking, unread counters, search and filtering, pagination, deletion, and restoration semantics. It also documents participant invitation workflows via conversation creation and state management during live sessions.

## Project Structure
The conversation management feature spans the following modules:
- Conversation domain: controller, service, repository, DTO, route, types, and entity
- Message domain: controller, service, repository, and entity
- Events and real-time: conversation join event and Socket.IO integration
- Participant state: blocked users and removed users
- Middleware: Socket.IO authentication and payload size guards

```mermaid
graph TB
subgraph "HTTP Layer"
CTR["Conversation Controller<br/>controller.ts"]
MCTR["Message Controller<br/>message.controller.ts"]
RT["Routes<br/>route.ts"]
end
subgraph "Domain Services"
CSVC["Conversation Service<br/>service.ts"]
MSVC["Message Service<br/>message.service.ts"]
end
subgraph "Persistence"
CR["Conversation Repo<br/>repo.ts"]
MR["Message Repo<br/>repo.ts"]
CE["Conversation Model<br/>model.ts"]
ME["Message Model<br/>model.ts"]
end
subgraph "Realtime & Events"
EVT["Conversation Event<br/>conversation.event.ts"]
SOCK["Socket Manager<br/>socket.ts"]
MW["Socket Middleware<br/>middleware.ts"]
end
subgraph "Participant State"
BUM["BlockedUser Model<br/>blocked-user.model.ts"]
BR["BlockedUser Repo<br/>blocked-user.repo.ts"]
RUM["RemovedUser Model<br/>removed-user.model.ts"]
RR["RemovedUser Repo<br/>removed-user.repo.ts"]
end
RT --> CTR
RT --> MCTR
CTR --> CSVC
MCTR --> MSVC
CSVC --> CR
MSVC --> MR
CR --> CE
MR --> ME
EVT --> MSVC
SOCK --> MW
CSVC -. uses caches .-> BR
CSVC -. uses caches .-> RR
```

**Diagram sources**
- [controller.ts](file://src/modules/chat/conversation/controller.ts#L1-L49)
- [service.ts](file://src/modules/chat/conversation/service.ts#L1-L150)
- [repo.ts](file://src/modules/chat/conversation/repo.ts#L1-L252)
- [model.ts](file://src/modules/chat/conversation/model.ts#L1-L35)
- [message.controller.ts](file://src/modules/chat/message/controller.ts#L1-L33)
- [message.service.ts](file://src/modules/chat/message/service.ts#L1-L139)
- [message.repo.ts](file://src/modules/chat/message/repo.ts#L1-L159)
- [message.model.ts](file://src/modules/chat/message/model.ts#L1-L45)
- [conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L1-L18)
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)
- [middleware.ts](file://src/modules/chat/middleware.ts#L1-L79)
- [blocked-user.model.ts](file://src/modules/blocked-user/model.ts#L1-L39)
- [blocked-user.repo.ts](file://src/modules/blocked-user/repo.ts#L1-L81)
- [removed-user.model.ts](file://src/modules/removed-user/model.ts#L1-L30)
- [removed-user.repo.ts](file://src/modules/removed-user/repo.ts#L1-L83)

**Section sources**
- [controller.ts](file://src/modules/chat/conversation/controller.ts#L1-L49)
- [route.ts](file://src/modules/chat/conversation/route.ts#L1-L13)

## Core Components
- Conversation Controller: Exposes endpoints for creating, listing, and deleting conversations.
- Conversation Service: Orchestrates conversation creation, retrieval, and response formatting including pagination and metadata.
- Conversation Repository: Implements SQL queries to fetch conversations with last message, unseen counts, and participant flags.
- Conversation DTO: Validates incoming request bodies for conversation creation.
- Conversation Types: Defines filters for listing conversations (pagination and optional name filter).
- Conversation Model: TypeORM entity representing a two-person conversation with soft-delete-aware timestamps per user.
- Message Service/Repository/Controller: Provides message retrieval, grouping, status updates, and deletion.
- Real-time Integration: Socket.IO initialization, authentication, and middleware; conversation join event triggers seen-updates.

**Section sources**
- [controller.ts](file://src/modules/chat/conversation/controller.ts#L1-L49)
- [service.ts](file://src/modules/chat/conversation/service.ts#L1-L150)
- [repo.ts](file://src/modules/chat/conversation/repo.ts#L1-L252)
- [dto.ts](file://src/modules/chat/conversation/dto.ts#L1-L8)
- [types.ts](file://src/modules/chat/conversation/types.ts#L1-L5)
- [model.ts](file://src/modules/chat/conversation/model.ts#L1-L35)
- [message.controller.ts](file://src/modules/chat/message/controller.ts#L1-L33)
- [message.service.ts](file://src/modules/chat/message/service.ts#L1-L139)
- [message.repo.ts](file://src/modules/chat/message/repo.ts#L1-L159)
- [conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L1-L18)
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)
- [middleware.ts](file://src/modules/chat/middleware.ts#L1-L79)

## Architecture Overview
The conversation lifecycle integrates HTTP endpoints, domain services, repositories, and real-time events:
- Creation: Validates DTO, checks blocking/removed states, persists conversation, and returns normalized response.
- Listing: Fetches conversations with last message, unseen counts, and flags; paginates results.
- Deletion: Soft-deletes by setting user-specific chat-cleared timestamps.
- Real-time: On joining a conversation, marks messages as seen and updates user activity.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route<br/>route.ts"
participant Ctrl as "Conversation Controller<br/>controller.ts"
participant Svc as "Conversation Service<br/>service.ts"
participant Repo as "Conversation Repository<br/>repo.ts"
Client->>Route : POST /chat/conversations
Route->>Ctrl : createConversation(req)
Ctrl->>Svc : createConversation(userId, body)
Svc->>Repo : save(userId, recipientId)
Repo-->>Svc : new Conversation
Svc-->>Ctrl : normalized conversation
Ctrl-->>Client : 201 JSON
Note over Client,Repo : Subsequent listing includes last message and unseen counts
```

**Diagram sources**
- [route.ts](file://src/modules/chat/conversation/route.ts#L1-L13)
- [controller.ts](file://src/modules/chat/conversation/controller.ts#L1-L49)
- [service.ts](file://src/modules/chat/conversation/service.ts#L16-L51)
- [repo.ts](file://src/modules/chat/conversation/repo.ts#L64-L71)

## Detailed Component Analysis

### Conversation Domain

#### Conversation Controller
- Responsibilities:
  - Create a conversation with validated DTO.
  - List conversations with pagination and optional name filter.
  - Delete a conversation by ID.
- Behavior:
  - Extracts user ID from request context.
  - Uses localization helpers for success messages.
  - Delegates to service layer for business logic.

**Section sources**
- [controller.ts](file://src/modules/chat/conversation/controller.ts#L7-L45)

#### Conversation Service
- Responsibilities:
  - Retrieve conversation IDs for a user.
  - Find a conversation by two user IDs.
  - Create a conversation ensuring no duplicates and applying blocking/removed checks.
  - List conversations with last message and pagination.
  - Delete a conversation by ID.
- Response Formatting:
  - Builds item-level metadata including participant flags (blocked, removed) and last message details.
  - Computes pagination with fixed page size and total counts.

**Section sources**
- [service.ts](file://src/modules/chat/conversation/service.ts#L8-L64)
- [service.ts](file://src/modules/chat/conversation/service.ts#L100-L146)

#### Conversation Repository
- Responsibilities:
  - Save a new conversation between two users.
  - Find a conversation by user details or by user IDs.
  - List conversations with last message, unseen message count, and flags.
  - Delete a conversation by updating user-specific chat-cleared timestamps.
- Key Features:
  - Last message computed via lateral subquery with soft-delete and block-window filtering.
  - Unseen message count considers soft-delete cutoff and active blocks.
  - Name filtering via ILIKE on user full name.
  - Pagination via LIMIT/OFFSET with totalCount derived from window function.

**Section sources**
- [repo.ts](file://src/modules/chat/conversation/repo.ts#L64-L71)
- [repo.ts](file://src/modules/chat/conversation/repo.ts#L73-L225)
- [repo.ts](file://src/modules/chat/conversation/repo.ts#L236-L248)

#### Conversation DTO and Types
- DTO enforces a valid UUID for recipient ID.
- Filters define page number and optional name filter for listing.

**Section sources**
- [dto.ts](file://src/modules/chat/conversation/dto.ts#L3-L7)
- [types.ts](file://src/modules/chat/conversation/types.ts#L1-L5)

#### Conversation Model
- Enforces that participants are distinct via a CHECK constraint.
- Stores user-specific timestamps for clearing chat history.

**Section sources**
- [model.ts](file://src/modules/chat/conversation/model.ts#L12-L34)

#### Routes
- Exposes:
  - POST /chat/conversations for creation with DTO validation.
  - GET /chat/conversations for listing with pagination and optional name filter.
  - DELETE /chat/conversations/:conversationId for deletion.

**Section sources**
- [route.ts](file://src/modules/chat/conversation/route.ts#L8-L10)

### Message Domain

#### Message Controller
- Retrieves messages for a conversation and deletes a message by ID.

**Section sources**
- [message.controller.ts](file://src/modules/chat/message/controller.ts#L7-L29)

#### Message Service
- Retrieves messages for a conversation, groups them by date, and determines receiver’s online status and removal/block flags.
- Saves single or batch messages and updates message statuses.

**Section sources**
- [message.service.ts](file://src/modules/chat/message/service.ts#L20-L91)
- [message.service.ts](file://src/modules/chat/message/service.ts#L93-L135)

#### Message Repository
- Persists messages and updates statuses.
- Queries messages for a conversation with soft-delete and block-window filtering, and computes flags for removal/block.

**Section sources**
- [message.repo.ts](file://src/modules/chat/message/repo.ts#L14-L21)
- [message.repo.ts](file://src/modules/chat/message/repo.ts#L41-L151)

#### Message Model
- Links messages to conversation and users, supports text and media, and tracks status and seen timestamps.

**Section sources**
- [message.model.ts](file://src/modules/chat/message/model.ts#L6-L44)

### Real-time and Events

#### Socket Integration
- Initializes Socket.IO with CORS, transport, and payload limits.
- Applies authentication and payload-size middleware.
- Registers connection handlers and disconnect/error callbacks.

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L21-L87)
- [middleware.ts](file://src/modules/chat/middleware.ts#L6-L31)
- [middleware.ts](file://src/modules/chat/middleware.ts#L58-L78)

#### Conversation Join Event
- On joining a conversation, marks all messages as seen for the current user and receiver.

**Section sources**
- [conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L4-L16)

### Participant State Management

#### Blocked Users
- Tracks active blocks between users with unique constraint on active block.
- Supports lookup of blocker IDs and blocked IDs.

**Section sources**
- [blocked-user.model.ts](file://src/modules/blocked-user/model.ts#L13-L38)
- [blocked-user.repo.ts](file://src/modules/blocked-user/repo.ts#L21-L48)

#### Removed Users
- Tracks removals between users with uniqueness constraint.
- Supports checking mutual removal status.

**Section sources**
- [removed-user.model.ts](file://src/modules/removed-user/model.ts#L12-L29)
- [removed-user.repo.ts](file://src/modules/removed-user/repo.ts#L53-L79)

### Conversation Lifecycle and State Management

#### Creation Workflow
- Validates recipient ID.
- Checks existing conversation between users.
- Applies blocking/removed checks via caches and participant state.
- Persists and returns normalized conversation with flags.

```mermaid
flowchart TD
Start(["Create Conversation"]) --> Validate["Validate DTO<br/>recipientId"]
Validate --> Exists{"Existing conversation?"}
Exists --> |Yes| ReturnExisting["Return existing normalized"]
Exists --> |No| BlockChecks["Check blocking/removed states"]
BlockChecks --> Persist["Save conversation"]
Persist --> LoadNew["Load new conversation"]
LoadNew --> Normalize["Build normalized response"]
ReturnExisting --> End(["Done"])
Normalize --> End
```

**Diagram sources**
- [service.ts](file://src/modules/chat/conversation/service.ts#L16-L51)
- [repo.ts](file://src/modules/chat/conversation/repo.ts#L64-L71)

#### Deletion/Restoration Semantics
- Deletion is implemented as soft-delete by updating user-specific chat-cleared timestamps.
- Restoration occurs implicitly by clearing the user’s chat-cleared timestamp (not exposed as a separate endpoint).

```mermaid
flowchart TD
DStart(["Delete Conversation"]) --> Update["UPDATE chat_cleared_at for user"]
Update --> DEnd(["Done"])
```

**Diagram sources**
- [repo.ts](file://src/modules/chat/conversation/repo.ts#L236-L248)

#### Real-time Seen Updates
- On joining a conversation, marks all messages as seen for the current user.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Event as "ConversationEvent"
participant MsgSvc as "MessageService"
participant MsgRepo as "MessageRepository"
Client->>Event : joinConversation(userId, {conversationId})
Event->>MsgSvc : markAllMessagesAsSeenOfConversation(conversationId, userId)
MsgSvc->>MsgRepo : updateAllMessagesStatusByConversationId(...)
MsgRepo-->>MsgSvc : ok
MsgSvc-->>Event : ok
Event-->>Client : {conversationId}
```

**Diagram sources**
- [conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L5-L16)
- [message.service.ts](file://src/modules/chat/message/service.ts#L125-L131)
- [message.repo.ts](file://src/modules/chat/message/repo.ts#L27-L39)

## Dependency Analysis
- Controllers depend on services.
- Services depend on repositories and cache utilities.
- Repositories depend on TypeORM and shared data source.
- Real-time layer depends on Socket.IO and middleware.
- Conversation listing and messaging queries rely on participant state tables (blocked_users, removed_users) and soft-delete semantics.

```mermaid
graph LR
CTRL["Conversation Controller"] --> SVC["Conversation Service"]
MSGCTRL["Message Controller"] --> MSVC["Message Service"]
SVC --> REPO["Conversation Repository"]
MSVC --> MSGREPO["Message Repository"]
REPO --> MODEL["Conversation Model"]
MSGREPO --> MSGMODEL["Message Model"]
EVT["Conversation Event"] --> MSVC
SOCK["Socket Manager"] --> MW["Socket Middleware"]
SVC -. uses .-> BUREPO["BlockedUser Repo"]
SVC -. uses .-> RUREPO["RemovedUser Repo"]
```

**Diagram sources**
- [controller.ts](file://src/modules/chat/conversation/controller.ts#L1-L49)
- [service.ts](file://src/modules/chat/conversation/service.ts#L1-L10)
- [repo.ts](file://src/modules/chat/conversation/repo.ts#L1-L12)
- [message.controller.ts](file://src/modules/chat/message/controller.ts#L1-L33)
- [message.service.ts](file://src/modules/chat/message/service.ts#L1-L5)
- [message.repo.ts](file://src/modules/chat/message/repo.ts#L1-L6)
- [conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L1-L18)
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)
- [middleware.ts](file://src/modules/chat/middleware.ts#L1-L79)
- [blocked-user.repo.ts](file://src/modules/blocked-user/repo.ts#L1-L10)
- [removed-user.repo.ts](file://src/modules/removed-user/repo.ts#L1-L10)

**Section sources**
- [controller.ts](file://src/modules/chat/conversation/controller.ts#L1-L49)
- [service.ts](file://src/modules/chat/conversation/service.ts#L1-L10)
- [repo.ts](file://src/modules/chat/conversation/repo.ts#L1-L12)
- [message.controller.ts](file://src/modules/chat/message/controller.ts#L1-L33)
- [message.service.ts](file://src/modules/chat/message/service.ts#L1-L5)
- [message.repo.ts](file://src/modules/chat/message/repo.ts#L1-L6)
- [conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L1-L18)
- [socket.ts](file://src/modules/chat/socket.ts#L1-L98)
- [middleware.ts](file://src/modules/chat/middleware.ts#L1-L79)
- [blocked-user.repo.ts](file://src/modules/blocked-user/repo.ts#L1-L10)
- [removed-user.repo.ts](file://src/modules/removed-user/repo.ts#L1-L10)

## Performance Considerations
- Pagination: Fixed page size of 10 with totalCount derived from window function; suitable for moderate traffic.
- Last message and unseen counts: Computed via lateral subqueries and correlated subqueries; ensure appropriate indexing on messages and conversations.
- Soft-delete filters: Use of chat-cleared timestamps avoids scanning entire history post-clear.
- Blocking windows: EXISTS checks against blocked_users reduce visibility of messages during active blocks.
- Payload limits: Socket.IO payload size guard prevents oversized events.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Authentication errors in Socket.IO:
  - Ensure a valid token is provided in handshake auth or Authorization header.
  - Token verification failures will trigger authentication errors.
- Payload too large:
  - Socket.IO emits a payload-error event when payload exceeds configured limit.
- Conversation creation fails:
  - Verify recipientId is a valid UUID.
  - Check blocking/removed states; blocked users or removed recipients will affect visibility.
- Messages not appearing:
  - Confirm chat was not cleared by the user (soft-delete cutoff).
  - Check active blocks that may hide messages.
- Unseen counters incorrect:
  - Ensure message statuses are properly updated and not filtered by soft-delete or block windows.

**Section sources**
- [middleware.ts](file://src/modules/chat/middleware.ts#L10-L31)
- [middleware.ts](file://src/modules/chat/middleware.ts#L58-L78)
- [dto.ts](file://src/modules/chat/conversation/dto.ts#L3-L7)
- [repo.ts](file://src/modules/chat/conversation/repo.ts#L113-L124)
- [message.repo.ts](file://src/modules/chat/message/repo.ts#L129-L143)

## Conclusion
The conversation management feature provides robust CRUD-like operations for conversations, integrates real-time seen updates, and enforces privacy via blocking and removal states. Last message tracking and unread counters are computed efficiently with SQL-level filters for soft-delete and block windows. Pagination and search capabilities enable scalable browsing of conversation lists.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Endpoints Summary
- POST /chat/conversations
  - Description: Create a conversation with a recipient.
  - Body: recipientId (UUID).
  - Response: Normalized conversation with participant flags and metadata.
- GET /chat/conversations
  - Description: List conversations for a user.
  - Query: page (number, default 1), name (optional text filter).
  - Response: data (list of conversations), pagination (page, pageSize, total, totalPages, hasNextPage, hasPrevPage).
- DELETE /chat/conversations/:conversationId
  - Description: Delete a conversation (soft-delete by clearing user chat history).
  - Response: Success message.

**Section sources**
- [route.ts](file://src/modules/chat/conversation/route.ts#L8-L10)
- [controller.ts](file://src/modules/chat/conversation/controller.ts#L7-L45)
- [service.ts](file://src/modules/chat/conversation/service.ts#L100-L123)
- [repo.ts](file://src/modules/chat/conversation/repo.ts#L236-L248)

### Conversation Metadata and Flags
- Conversation-level:
  - conversationId, user.id, user.name, user.profilePicture, createdAt.
  - Flags: isBlocked, isBlockedByReceiver, isRemoved, isRemovedByReceiver.
- Last message:
  - id, message, type, status, createdAt, unseenMessageCount.
- Pagination:
  - page, pageSize=10, total, totalPages, hasNextPage, hasPrevPage.

**Section sources**
- [service.ts](file://src/modules/chat/conversation/service.ts#L71-L98)
- [service.ts](file://src/modules/chat/conversation/service.ts#L125-L146)

### Search, Filtering, and Pagination
- Name filter: ILIKE on user full name.
- Pagination: LIMIT 10, OFFSET calculated from page.
- Ordering: Last message created_at descending (nulls last).

**Section sources**
- [repo.ts](file://src/modules/chat/conversation/repo.ts#L204-L216)

### Deletion, Archiving, and Restoration
- Deletion: Soft-delete via UPDATE chat_cleared_at for the user.
- Restoration: Not exposed as a dedicated endpoint; implicit when chat-cleared timestamps are cleared at the persistence layer.

**Section sources**
- [repo.ts](file://src/modules/chat/conversation/repo.ts#L236-L248)

### Real-time Integration Notes
- Socket.IO initialization with authentication and payload guards.
- On join, messages are marked as seen and user activity status is updated.

**Section sources**
- [socket.ts](file://src/modules/chat/socket.ts#L21-L87)
- [conversation.event.ts](file://src/modules/chat/events/conversation.event.ts#L5-L16)