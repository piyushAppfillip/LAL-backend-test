# Communication Entities

<cite>
**Referenced Files in This Document**
- [conversation/model.ts](file://src/modules/chat/conversation/model.ts)
- [conversation/repo.ts](file://src/modules/chat/conversation/repo.ts)
- [conversation/types.ts](file://src/modules/chat/conversation/types.ts)
- [message/model.ts](file://src/modules/chat/message/model.ts)
- [message/repo.ts](file://src/modules/chat/message/repo.ts)
- [message/enums.ts](file://src/modules/chat/message/enums.ts)
- [blocked-user/model.ts](file://src/modules/blocked-user/model.ts)
- [blocked-user/repo.ts](file://src/modules/blocked-user/repo.ts)
- [blocked-user/dto.ts](file://src/modules/blocked-user/dto.ts)
- [removed-user/model.ts](file://src/modules/removed-user/model.ts)
- [removed-user/repo.ts](file://src/modules/removed-user/repo.ts)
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
This document describes the communication-related data models and repositories that power chat functionality in the messaging system. It covers:
- Conversation: two-party chat rooms and per-user conversation clearing
- Message: individual message storage, content/media, status, and timestamps
- BlockedUser: user-to-user blocking with active-window tracking
- RemovedUser: user removal tracking and mutual removal awareness
It also documents message threading, conversation history retrieval, real-time communication patterns, soft deletion via per-user clearing, message archiving considerations, privacy controls, and practical query patterns with pagination and performance guidance.

## Project Structure
The communication domain is organized under the chat module with separate folders for conversation and message entities, each containing models, repositories, DTOs, routes, and services. Blocking and removal are implemented as standalone modules with their own models and repositories.

```mermaid
graph TB
subgraph "Chat Module"
CModel["conversation/model.ts"]
CRepo["conversation/repo.ts"]
CTypes["conversation/types.ts"]
MModel["message/model.ts"]
MRepo["message/repo.ts"]
MEnums["message/enums.ts"]
end
subgraph "Blocking Module"
BModel["blocked-user/model.ts"]
BRepo["blocked-user/repo.ts"]
BDto["blocked-user/dto.ts"]
end
subgraph "Removed Module"
RModel["removed-user/model.ts"]
RRepo["removed-user/repo.ts"]
end
CModel --> CRepo
MModel --> MRepo
BModel --> BRepo
RModel --> RRepo
CRepo --> MRepo
CRepo --> BRepo
CRepo --> RRepo
MRepo --> BRepo
MRepo --> RRepo
```

**Diagram sources**
- [conversation/model.ts](file://src/modules/chat/conversation/model.ts#L1-L35)
- [conversation/repo.ts](file://src/modules/chat/conversation/repo.ts#L1-L252)
- [conversation/types.ts](file://src/modules/chat/conversation/types.ts#L1-L5)
- [message/model.ts](file://src/modules/chat/message/model.ts#L1-L45)
- [message/repo.ts](file://src/modules/chat/message/repo.ts#L1-L159)
- [message/enums.ts](file://src/modules/chat/message/enums.ts#L1-L13)
- [blocked-user/model.ts](file://src/modules/blocked-user/model.ts#L1-L39)
- [blocked-user/repo.ts](file://src/modules/blocked-user/repo.ts#L1-L81)
- [blocked-user/dto.ts](file://src/modules/blocked-user/dto.ts#L1-L14)
- [removed-user/model.ts](file://src/modules/removed-user/model.ts#L1-L30)
- [removed-user/repo.ts](file://src/modules/removed-user/repo.ts#L1-L83)

**Section sources**
- [conversation/model.ts](file://src/modules/chat/conversation/model.ts#L1-L35)
- [message/model.ts](file://src/modules/chat/message/model.ts#L1-L45)
- [blocked-user/model.ts](file://src/modules/blocked-user/model.ts#L1-L39)
- [removed-user/model.ts](file://src/modules/removed-user/model.ts#L1-L30)

## Core Components
- Conversation: A two-party chat room linking two Users. Supports per-user “chat cleared” timestamps to implement soft deletion semantics.
- Message: Individual communication entries with sender, receiver, conversation, content, media, type, status, and timestamps.
- BlockedUser: Tracks blocking relationships with active-window support and uniqueness constraints for active blocks.
- RemovedUser: Records removal actions with a unique constraint to prevent duplicates.

**Section sources**
- [conversation/model.ts](file://src/modules/chat/conversation/model.ts#L14-L34)
- [message/model.ts](file://src/modules/chat/message/model.ts#L6-L44)
- [blocked-user/model.ts](file://src/modules/blocked-user/model.ts#L13-L38)
- [removed-user/model.ts](file://src/modules/removed-user/model.ts#L12-L29)

## Architecture Overview
The repositories orchestrate data access and apply privacy and soft-deletion filters. Queries join conversations, messages, and auxiliary tables (blocked_users, removed_users) to compute derived fields such as last message, unread counts, and visibility flags.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Repo as "ConversationRepository"
participant DB as "PostgreSQL"
Client->>Repo : "List conversations with last message"
Repo->>DB : "SQL query with joins and LATERAL subquery"
DB-->>Repo : "Paginated rows with last message and flags"
Repo-->>Client : "Conversation list with unseen counts and privacy flags"
```

**Diagram sources**
- [conversation/repo.ts](file://src/modules/chat/conversation/repo.ts#L73-L225)

**Section sources**
- [conversation/repo.ts](file://src/modules/chat/conversation/repo.ts#L73-L225)

## Detailed Component Analysis

### Conversation Entity
- Purpose: Encapsulates a two-party chat room and per-user chat clearing timestamps.
- Key attributes:
  - id: UUID primary key
  - user1, user2: Many-to-one relations to User
  - user1ChatClearedAt, user2ChatClearedAt: timestamptz for soft deletion per user
  - createdAt: timestamptz creation timestamp
- Constraints:
  - Self-referential exclusion via CHECK on user IDs
- Behavior:
  - Soft deletion: Deleting a conversation for a user sets their chat cleared timestamp; subsequent queries filter out messages older than that timestamp for that user.

```mermaid
erDiagram
CONVERSATIONS {
uuid id PK
uuid user_1_id FK
uuid user_2_id FK
timestamptz user_1_chat_cleared_at
timestamptz user_2_chat_cleared_at
timestamptz created_at
}
USERS {
uuid id PK
}
USERS ||--o{ CONVERSATIONS : "user_1"
USERS ||--o{ CONVERSATIONS : "user_2"
```

**Diagram sources**
- [conversation/model.ts](file://src/modules/chat/conversation/model.ts#L12-L34)

**Section sources**
- [conversation/model.ts](file://src/modules/chat/conversation/model.ts#L12-L34)

### Message Entity
- Purpose: Stores individual messages exchanged between users within a conversation.
- Key attributes:
  - id: UUID primary key
  - conversation: Many-to-one to Conversation
  - sender, receiver: Many-to-one to User
  - message: text content
  - media: JSON or text for media keys
  - type: enum (text, image, audio, video)
  - status: enum (sent, delivered, seen)
  - seenAt: timestamptz when marked seen
  - createdAt: timestamptz creation timestamp
- Threading:
  - Messages are ordered by createdAt within a conversation.
- Privacy and soft deletion:
  - Visibility filtered by per-user chat cleared timestamps and active block windows.

```mermaid
erDiagram
MESSAGES {
uuid id PK
uuid conversation_id FK
uuid sender_id FK
uuid receiver_id FK
text message
text media
enum type
enum status
timestamptz seen_at
timestamptz created_at
}
CONVERSATIONS ||--o{ MESSAGES : "conversation"
USERS ||--o{ MESSAGES : "sender"
USERS ||--o{ MESSAGES : "receiver"
```

**Diagram sources**
- [message/model.ts](file://src/modules/chat/message/model.ts#L6-L44)

**Section sources**
- [message/model.ts](file://src/modules/chat/message/model.ts#L6-L44)
- [message/enums.ts](file://src/modules/chat/message/enums.ts#L1-L13)

### BlockedUser Entity
- Purpose: Implements user-to-user blocking with active-window tracking.
- Key attributes:
  - id: UUID primary key
  - blockerId, blockedId: Many-to-one to User
  - blockedAt: timestamptz when blocked
  - unblockedAt: timestamptz when unblocked (nullable)
  - isActive: boolean flag for active blocks
- Constraints:
  - Unique index on (blockerId, blockedId) where is_active is true
- Behavior:
  - Queries check the latest active block window to hide messages during that period.

```mermaid
erDiagram
BLOCKED_USERS {
uuid id PK
uuid blocker_id FK
uuid blocked_id FK
timestamptz blocked_at
timestamptz unblocked_at
boolean is_active
}
USERS ||--o{ BLOCKED_USERS : "blocker"
USERS ||--o{ BLOCKED_USERS : "blocked"
```

**Diagram sources**
- [blocked-user/model.ts](file://src/modules/blocked-user/model.ts#L13-L38)

**Section sources**
- [blocked-user/model.ts](file://src/modules/blocked-user/model.ts#L13-L38)
- [blocked-user/repo.ts](file://src/modules/blocked-user/repo.ts#L21-L27)

### RemovedUser Entity
- Purpose: Tracks user removal actions for audit and privacy.
- Key attributes:
  - id: UUID primary key
  - removerId, removedId: Many-to-one to User
  - removedAt: timestamptz when removed
- Constraints:
  - Unique constraint on (removerId, removedId)
  - Additional CHECK to normalize ordering
- Behavior:
  - Used to hide conversations/messages depending on removal status.

```mermaid
erDiagram
REMOVED_USERS {
uuid id PK
uuid remover_id FK
uuid removed_id FK
timestamptz removed_at
}
USERS ||--o{ REMOVED_USERS : "remover"
USERS ||--o{ REMOVED_USERS : "removed"
```

**Diagram sources**
- [removed-user/model.ts](file://src/modules/removed-user/model.ts#L12-L29)

**Section sources**
- [removed-user/model.ts](file://src/modules/removed-user/model.ts#L12-L29)
- [removed-user/repo.ts](file://src/modules/removed-user/repo.ts#L21-L31)

### Conversation History and Pagination
- Retrieval pattern:
  - Fetch conversations for a user, join with last message via LATERAL subquery
  - Compute unread counts per conversation using per-user chat cleared timestamps and active block windows
  - Apply optional name filtering and pagination
- Pagination:
  - Fixed limit with page offset
  - totalCount exposed via window function for client-side pagination

```mermaid
flowchart TD
Start(["Start"]) --> BuildQuery["Build SQL with joins<br/>and LATERAL last message"]
BuildQuery --> Filters["Apply user filter and optional name filter"]
Filters --> SoftDelete["Filter messages after per-user chat cleared timestamp"]
SoftDelete --> BlockWindow["Exclude messages inside active block windows"]
BlockWindow --> UnreadCount["Compute unread count per conversation"]
UnreadCount --> Paginate["Limit and Offset for pagination"]
Paginate --> End(["Return rows"])
```

**Diagram sources**
- [conversation/repo.ts](file://src/modules/chat/conversation/repo.ts#L73-L225)

**Section sources**
- [conversation/repo.ts](file://src/modules/chat/conversation/repo.ts#L73-L225)
- [conversation/types.ts](file://src/modules/chat/conversation/types.ts#L1-L5)

### Message Thread Retrieval and Privacy Controls
- Retrieval pattern:
  - List messages for a given conversation ID
  - Filter by per-user chat cleared timestamp and active block windows
  - Derive media URLs by prefixing stored keys
  - Compute privacy flags for each message (e.g., whether sender is blocked by receiver)
- Real-time patterns:
  - Status updates (sent/delivered/seen) are updated via repository methods
  - Clients can poll or subscribe to socket rooms for live updates

```mermaid
sequenceDiagram
participant Client as "Client"
participant Repo as "MessageRepository"
participant DB as "PostgreSQL"
Client->>Repo : "Get messages by conversationId"
Repo->>DB : "SQL query with privacy and soft-delete filters"
DB-->>Repo : "Ordered messages with derived flags"
Repo-->>Client : "Messages with media URLs and privacy flags"
```

**Diagram sources**
- [message/repo.ts](file://src/modules/chat/message/repo.ts#L41-L151)

**Section sources**
- [message/repo.ts](file://src/modules/chat/message/repo.ts#L41-L151)

### Soft Deletion and Message Archiving
- Soft deletion:
  - Implemented via per-user chat cleared timestamps on Conversation
  - On delete, the repository updates the appropriate user’s cleared timestamp
  - Subsequent queries exclude messages older than that timestamp for that user
- Message archiving:
  - No explicit archive table exists; archived messages can be inferred by cleared timestamps and block windows
  - Historical queries can be constructed by joining conversations and messages while applying the same filters

**Section sources**
- [conversation/repo.ts](file://src/modules/chat/conversation/repo.ts#L236-L248)
- [conversation/repo.ts](file://src/modules/chat/conversation/repo.ts#L104-L124)
- [message/repo.ts](file://src/modules/chat/message/repo.ts#L121-L127)

### Conversation Privacy Controls
- Active blocks:
  - Queries exclude messages that fall inside any active block window for the requesting user
- Removals:
  - Queries check removal relationships to decide visibility
- Derived flags:
  - Repositories compute booleans indicating whether the other party has blocked/unblocked the current user, or whether the current user has removed the other party

**Section sources**
- [conversation/repo.ts](file://src/modules/chat/conversation/repo.ts#L113-L124)
- [conversation/repo.ts](file://src/modules/chat/conversation/repo.ts#L144-L158)
- [message/repo.ts](file://src/modules/chat/message/repo.ts#L130-L143)
- [message/repo.ts](file://src/modules/chat/message/repo.ts#L92-L101)

### Real-Time Communication Patterns
- Status propagation:
  - Message status transitions (sent → delivered → seen) are updated via repository methods
- Presence and activity:
  - Related event handlers exist in the chat module for user activity and conversation events

**Section sources**
- [message/repo.ts](file://src/modules/chat/message/repo.ts#L23-L39)
- [message/enums.ts](file://src/modules/chat/message/enums.ts#L1-L5)

## Dependency Analysis
The repositories depend on shared database access and join auxiliary tables to enforce privacy and soft-deletion rules. There are no circular dependencies among the modules.

```mermaid
graph LR
CRepo["ConversationRepository"] --> DB["PostgreSQL"]
MRepo["MessageRepository"] --> DB
BRepo["BlockedUserRepository"] --> DB
RRepo["RemovedUserRepository"] --> DB
CRepo --> MRepo
CRepo --> BRepo
CRepo --> RRepo
MRepo --> BRepo
MRepo --> RRepo
```

**Diagram sources**
- [conversation/repo.ts](file://src/modules/chat/conversation/repo.ts#L1-L252)
- [message/repo.ts](file://src/modules/chat/message/repo.ts#L1-L159)
- [blocked-user/repo.ts](file://src/modules/blocked-user/repo.ts#L1-L81)
- [removed-user/repo.ts](file://src/modules/removed-user/repo.ts#L1-L83)

**Section sources**
- [conversation/repo.ts](file://src/modules/chat/conversation/repo.ts#L1-L252)
- [message/repo.ts](file://src/modules/chat/message/repo.ts#L1-L159)
- [blocked-user/repo.ts](file://src/modules/blocked-user/repo.ts#L1-L81)
- [removed-user/repo.ts](file://src/modules/removed-user/repo.ts#L1-L83)

## Performance Considerations
- Indexing and constraints:
  - BlockedUser has a unique partial index on (blockerId, blockedId) where is_active is true
  - RemovedUser has a unique constraint on (removerId, removedId)
  - Conversations enforce self-referential exclusion via CHECK
- Query patterns:
  - LATERAL subqueries compute last message efficiently per conversation
  - Window functions expose totalCount for pagination without extra round trips
- Media URL construction:
  - JSON array handling for media keys reduces client-side parsing overhead
- Recommendations:
  - Add indexes on messages(conversation_id, created_at) and blocked_users(blocker_id, blocked_id, is_active)
  - Consider partitioning messages by date for very large datasets
  - Use connection pooling and limit concurrent heavy queries

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Common issues:
  - Messages not appearing after soft deletion:
    - Verify the user’s chat cleared timestamp is set and filters are applied
  - Blocked messages hidden unexpectedly:
    - Confirm the active block window and blocker/blockee relationships
  - Removal visibility anomalies:
    - Check removal records and computed flags in queries
- Useful checks:
  - ConversationRepository: confirm per-user cleared timestamps and block window exclusions
  - MessageRepository: validate media URL prefixing and privacy flags
  - BlockedUserRepository: ensure unique active block constraints and latest block ordering
  - RemovedUserRepository: verify unique constraints and bidirectional removal checks

**Section sources**
- [conversation/repo.ts](file://src/modules/chat/conversation/repo.ts#L104-L124)
- [message/repo.ts](file://src/modules/chat/message/repo.ts#L130-L143)
- [blocked-user/repo.ts](file://src/modules/blocked-user/repo.ts#L14-L18)
- [removed-user/repo.ts](file://src/modules/removed-user/repo.ts#L53-L79)

## Conclusion
The communication data model centers on two-party conversations, per-message privacy and status tracking, and robust soft-deletion semantics through per-user chat clearing. Blocking and removal are modeled explicitly to enforce privacy and auditability. The repositories encapsulate complex joins and filters to deliver accurate conversation lists, last messages, unread counts, and privacy flags, enabling scalable and secure messaging experiences.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Example Queries and Patterns
- Get a conversation by user IDs:
  - Use the repository method that matches either order of user IDs and loads related users
- List conversations with last message and unread counts:
  - Use the LATERAL subquery pattern with pagination and optional name filter
- Retrieve message thread with privacy flags:
  - Query by conversation ID, apply per-user cleared timestamp and block window filters, and derive media URLs
- Update message status:
  - Use repository methods to update single or bulk statuses by conversation and receiver

**Section sources**
- [conversation/repo.ts](file://src/modules/chat/conversation/repo.ts#L54-L62)
- [conversation/repo.ts](file://src/modules/chat/conversation/repo.ts#L73-L225)
- [message/repo.ts](file://src/modules/chat/message/repo.ts#L41-L151)
- [message/repo.ts](file://src/modules/chat/message/repo.ts#L23-L39)

### DTOs and Validation
- CreateConversationDto: recipientId must be a non-empty UUID
- BlockUserDto / UnblockUserDto: blockedId must be a non-empty UUID

**Section sources**
- [conversation/dto.ts](file://src/modules/chat/conversation/dto.ts#L1-L8)
- [blocked-user/dto.ts](file://src/modules/blocked-user/dto.ts#L1-L14)