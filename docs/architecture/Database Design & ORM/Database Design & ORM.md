# Database Design & ORM

<cite>
**Referenced Files in This Document**
- [data-source.ts](../../../src/config/data-source.ts)
- [user.model.ts](../../../src/modules/user/model.ts)
- [match.model.ts](../../../src/modules/match/model.ts)
- [conversation.model.ts](../../../src/modules/chat/conversation/model.ts)
- [message.model.ts](../../../src/modules/chat/message/model.ts)
- [notification.model.ts](../../../src/modules/notification/model.ts)
- [user.repo.ts](../../../src/modules/user/repo.ts)
- [match.repo.ts](../../../src/modules/match/repo.ts)
- [conversation.repo.ts](../../../src/modules/chat/conversation/repo.ts)
- [message.repo.ts](../../../src/modules/chat/message/repo.ts)
- [notification.repo.ts](../../../src/modules/notification/repo.ts)
- [1768558636088-InsertDefaultRoles.ts](../../../migrations/1768558636088-InsertDefaultRoles.ts)
- [1768908760771-AddIndexesToUserRelations.ts](../../../migrations/1768908760771-AddIndexesToUserRelations.ts)
- [1768977983637-InsertInitialPrompts.ts](../../../migrations/1768977983637-InsertInitialPrompts.ts)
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

This document provides comprehensive database design and ORM documentation for the LAL platform. It covers TypeORM configuration, entity relationships, and the PostgreSQL schema design. It documents the core entities (User, Match, Conversation, Message, Notification) and their relationships and constraints. It also explains the migration system for schema evolution, indexing strategies, query optimization, and performance considerations tailored to a dating platform’s data access patterns. Finally, it details the repository pattern implementation for data access abstraction and business logic encapsulation, and outlines security, connection pooling, and scaling considerations.

## Project Structure

The database layer is organized around:

- TypeORM DataSource configuration pointing to PostgreSQL
- Entities under module-specific folders
- Repositories implementing the repository pattern per domain module
- Migrations for schema evolution

```mermaid
graph TB
DS["AppDataSource<br/>PostgreSQL"] --> ENT_USERS["User"]
DS --> ENT_MATCH["Match"]
DS --> ENT_CONV["Conversation"]
DS --> ENT_MSG["Message"]
DS --> ENT_NOTIF["Notification"]
subgraph "Repositories"
REPO_USER["UserRepository"]
REPO_MATCH["MatchRepository"]
REPO_CONV["ConversationRepository"]
REPO_MSG["MessageRepository"]
REPO_NOTIF["NotificationRepository"]
end
REPO_USER --> DS
REPO_MATCH --> DS
REPO_CONV --> DS
REPO_MSG --> DS
REPO_NOTIF --> DS
```

**Diagram sources**

- [data-source.ts:31-80](../../../src/config/data-source.ts#L31-L80)
- [user.model.ts:18-94](../../../src/modules/user/model.ts#L18-L94)
- [match.model.ts:12-30](../../../src/modules/match/model.ts#L12-L30)
- [conversation.model.ts:13-37](../../../src/modules/chat/conversation/model.ts#L13-L37)
- [message.model.ts:6-45](../../../src/modules/chat/message/model.ts#L6-L45)
- [notification.model.ts:12-46](../../../src/modules/notification/model.ts#L12-L46)

**Section sources**

- [data-source.ts:31-80](../../../src/config/data-source.ts#L31-L80)

## Core Components

This section documents the core entities and their relationships, constraints, and indexes.

- User
  - Columns include identifiers, credentials, profile metadata, and notification preferences.
  - Many-to-one relationship to Role via role_id.
  - Many-to-many relationships to Interest and Language via join tables.
  - Index hints are present in code comments indicating potential future indexing.

- Match
  - Self-referencing pair of Users with a uniqueness constraint on the pair.
  - Cascade deletion on either user.

- Conversation
  - Pair of Users with a unique constraint on the pair.
  - Soft-delete-like timestamps per user to support chat clearing.
  - Cascade deletion on users.

- Message
  - Belongs to a Conversation and two Users (sender and receiver).
  - Enumerated type and status fields.
  - Timestamps for creation and seen state.

- Notification
  - Belongs to a Recipient User and optionally a Sender User.
  - Enumerated type field and read state with timestamps.

```mermaid
erDiagram
ROLES {
int id PK
varchar name
}
USERS {
uuid id PK
uuid role_id FK
text email
varchar full_name
varchar auth_type
varchar apple_sub
boolean is_onboarded
boolean is_verified
boolean is_suspended
boolean is_profile_view_notification_enabled
boolean is_like_notification_enabled
boolean is_match_notification_enabled
boolean is_message_notification_enabled
boolean is_subscription_notification_enabled
timestamptz created_at
}
MATCHES {
uuid id PK
uuid user1_id FK
uuid user2_id FK
timestamptz matched_at
}
CONVERSATIONS {
uuid id PK
uuid user_1_id FK
uuid user_2_id FK
timestamptz user_1_chat_cleared_at
timestamptz user_2_chat_cleared_at
timestamptz created_at
}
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
NOTIFICATIONS {
uuid id PK
uuid recipient_id FK
uuid sender_id FK
varchar title
text description
enum type
boolean is_read
timestamptz created_at
timestamptz read_at
}
USERS }o--|| ROLES : "belongs to"
MATCHES }o--|| USERS : "user1"
MATCHES }o--|| USERS : "user2"
CONVERSATIONS }o--|| USERS : "user1"
CONVERSATIONS }o--|| USERS : "user2"
MESSAGES }o--|| CONVERSATIONS : "conversation"
MESSAGES }o--|| USERS : "sender"
MESSAGES }o--|| USERS : "receiver"
NOTIFICATIONS }o--|| USERS : "recipient"
NOTIFICATIONS }o--|| USERS : "sender"
```

**Diagram sources**

- [user.model.ts:18-94](../../../src/modules/user/model.ts#L18-L94)
- [match.model.ts:12-30](../../../src/modules/match/model.ts#L12-L30)
- [conversation.model.ts:13-37](../../../src/modules/chat/conversation/model.ts#L13-L37)
- [message.model.ts:6-45](../../../src/modules/chat/message/model.ts#L6-L45)
- [notification.model.ts:12-46](../../../src/modules/notification/model.ts#L12-L46)

**Section sources**

- [user.model.ts:18-94](../../../src/modules/user/model.ts#L18-L94)
- [match.model.ts:12-30](../../../src/modules/match/model.ts#L12-L30)
- [conversation.model.ts:13-37](../../../src/modules/chat/conversation/model.ts#L13-L37)
- [message.model.ts:6-45](../../../src/modules/chat/message/model.ts#L6-L45)
- [notification.model.ts:12-46](../../../src/modules/notification/model.ts#L12-L46)

## Architecture Overview

The LAL platform uses TypeORM with a PostgreSQL backend. The DataSource defines connection parameters, entity registration, SSL settings, synchronization mode, and migration paths. Repositories encapsulate queries and business logic, while entities define schema and relationships.

```mermaid
graph TB
subgraph "Config"
CFG["AppDataSource"]
end
subgraph "Entities"
E_USER["User"]
E_MATCH["Match"]
E_CONV["Conversation"]
E_MSG["Message"]
E_NOTIF["Notification"]
end
subgraph "Repositories"
R_USER["UserRepository"]
R_MATCH["MatchRepository"]
R_CONV["ConversationRepository"]
R_MSG["MessageRepository"]
R_NOTIF["NotificationRepository"]
end
CFG --> E_USER
CFG --> E_MATCH
CFG --> E_CONV
CFG --> E_MSG
CFG --> E_NOTIF
R_USER --> CFG
R_MATCH --> CFG
R_CONV --> CFG
R_MSG --> CFG
R_NOTIF --> CFG
```

**Diagram sources**

- [data-source.ts:31-80](../../../src/config/data-source.ts#L31-L80)
- [user.repo.ts:7-12](../../../src/modules/user/repo.ts#L7-L12)
- [match.repo.ts:6-11](../../../src/modules/match/repo.ts#L6-L11)
- [conversation.repo.ts:7-12](../../../src/modules/chat/conversation/repo.ts#L7-L12)
- [message.repo.ts:7-12](../../../src/modules/chat/message/repo.ts#L7-L12)
- [notification.repo.ts:7-12](../../../src/modules/notification/repo.ts#L7-L12)

**Section sources**

- [data-source.ts:31-80](../../../src/config/data-source.ts#L31-L80)

## Detailed Component Analysis

### TypeORM Configuration and Connection

- DataSource type is PostgreSQL.
- Host, port, username, password, and database are loaded from environment configuration.
- Entities registered include User, Match, Conversation, Message, Notification, and related domain entities.
- Pool size is configured; optional extra pool settings are commented out.
- Synchronize is enabled for development convenience.
- SSL is configured with rejectUnauthorized disabled and extra.ssl set to false.
- Migrations path is dynamically resolved based on environment, targeting TypeScript or JavaScript migration files depending on production state.

Practical implications:

- Development vs production migration resolution ensures correct file extension usage.
- Synchronize simplifies local development but should be disabled in production for controlled schema evolution.

**Section sources**

- [data-source.ts:29-79](../../../src/config/data-source.ts#L29-L79)

### User Entity and Relationships

- Single-table inheritance via Role via ManyToOne.
- Many-to-many relationships to Interest and Language via dedicated join tables.
- Notification preference flags for various event types.
- Index hints are present in code comments indicating potential future indexing.

Common usage patterns:

- Fetching user with profile and preferences via joins.
- Aggregating interests and languages into JSON for presentation.

**Section sources**

- [user.model.ts:18-94](../../../src/modules/user/model.ts#L18-L94)

### Match Entity and Constraints

- Enforces that user1_id differs from user2_id.
- Unique composite index on user1 and user2 to prevent duplicate pairs.
- Cascade delete on either user.

Typical operations:

- Insert match with OR IGNORE semantics.
- Delete match by either ordering of user IDs.
- Retrieve matches for a user ordered by matched_at.

**Section sources**

- [match.model.ts:12-30](../../../src/modules/match/model.ts#L12-L30)
- [match.repo.ts:13-63](../../../src/modules/match/repo.ts#L13-L63)

### Conversation Entity and Soft Deletion Semantics

- Enforces that user_1_id differs from user_2_id.
- Unique constraint on the pair of users.
- Two per-user timestamps representing chat clearing events.

Operations:

- Upsert conversation by sorting user IDs.
- Retrieve conversations with last message and counts.
- Soft delete by updating per-user cleared timestamps.

**Section sources**

- [conversation.model.ts:13-37](../../../src/modules/chat/conversation/model.ts#L13-L37)
- [conversation.repo.ts:64-79](../../../src/modules/chat/conversation/repo.ts#L64-L79)
- [conversation.repo.ts:81-243](../../../src/modules/chat/conversation/repo.ts#L81-L243)
- [conversation.repo.ts:254-266](../../../src/modules/chat/conversation/repo.ts#L254-L266)

### Message Entity and Status Tracking

- Belongs to a Conversation and two Users (sender and receiver).
- Enumerated type and status fields.
- Media column stores serialized references; computed retrieval expands to CDN URLs.

Operations:

- Save single or bulk messages.
- Update statuses by message ID or by conversation and receiver.
- Retrieve paginated messages with blocking and removal checks.

**Section sources**

- [message.model.ts:6-45](../../../src/modules/chat/message/model.ts#L6-L45)
- [message.repo.ts:14-42](../../../src/modules/chat/message/repo.ts#L14-L42)
- [message.repo.ts:44-155](../../../src/modules/chat/message/repo.ts#L44-L155)

### Notification Entity and Read Tracking

- Belongs to a Recipient and optionally a Sender.
- Enumerated type and read state with timestamps.
- Repository supports pagination, read marking, and filtering.

**Section sources**

- [notification.model.ts:12-46](../../../src/modules/notification/model.ts#L12-L46)
- [notification.repo.ts:20-68](../../../src/modules/notification/repo.ts#L20-L68)
- [notification.repo.ts:70-81](../../../src/modules/notification/repo.ts#L70-L81)

### Repository Pattern Implementation

Each module exposes a singleton repository class that:

- Holds a TypeORM Repository instance bound to AppDataSource.
- Provides CRUD and complex queries leveraging SQL for performance.
- Uses parameterized queries to avoid injection.
- Implements pagination and aggregation via raw SQL where needed.

```mermaid
classDiagram
class UserRepository {
+findUsers(filters)
+findDashboardStats(filter)
+findActiveUserById(userId, lang)
+findByAppleSub(sub)
+findActiveUsersById(userId, ids, filters, lang)
+findByEmail(email)
+findById(id)
+findActiveUserByEmail(email)
+findActiveUserByEmailAndRole(email, role)
}
class MatchRepository {
+saveMatch(matchData, manager)
+deleteMatchByUserId(data, manager)
+findMatchByUserIds(user1Id, user2Id)
+findMatchesByUserId(userId)
+findMyMatches(userId)
}
class ConversationRepository {
+findConversationByUserDetails(userId, recipientId)
+findConversationByUserIds(user1Id, user2Id)
+save(user1Id, user2Id)
+findConversationsWithLastMessageByUserId(userId, filters)
+findConversationIdsByUserId(userId)
+deleteConversationById(userId, conversationId)
+isUserParticipant(userId, conversationId)
}
class MessageRepository {
+save(data)
+saveMany(data[])
+updateMessageStatusByMessageId(id, status)
+updateAllMessagesStatusByConversationId(conversationId, receiverId, status)
+findMessagesByConversationId(userId, conversationId)
+deleteById(id)
}
class NotificationRepository {
+save(data)
+findNotificationsByUserId(userId, filters)
+markAllAsRead(userId)
+findBy(options)
+updateCreatedAt(id)
}
UserRepository --> AppDataSource : "uses"
MatchRepository --> AppDataSource : "uses"
ConversationRepository --> AppDataSource : "uses"
MessageRepository --> AppDataSource : "uses"
NotificationRepository --> AppDataSource : "uses"
```

**Diagram sources**

- [user.repo.ts:7-12](../../../src/modules/user/repo.ts#L7-L12)
- [match.repo.ts:6-11](../../../src/modules/match/repo.ts#L6-L11)
- [conversation.repo.ts:7-12](../../../src/modules/chat/conversation/repo.ts#L7-L12)
- [message.repo.ts:7-12](../../../src/modules/chat/message/repo.ts#L7-L12)
- [notification.repo.ts:7-12](../../../src/modules/notification/repo.ts#L7-L12)

**Section sources**

- [user.repo.ts:7-12](../../../src/modules/user/repo.ts#L7-L12)
- [match.repo.ts:6-11](../../../src/modules/match/repo.ts#L6-L11)
- [conversation.repo.ts:7-12](../../../src/modules/chat/conversation/repo.ts#L7-L12)
- [message.repo.ts:7-12](../../../src/modules/chat/message/repo.ts#L7-L12)
- [notification.repo.ts:7-12](../../../src/modules/notification/repo.ts#L7-L12)

### Migration System

The platform uses TypeORM migrations for schema evolution:

- Roles initialization migration inserts ADMIN and USER roles with conflict handling.
- Prompts initialization migration seeds multilingual prompts.
- Indexing migration scaffolding exists for user-interests and user-languages join tables.

Migration lifecycle:

- Creation: Generate new migration files via TypeORM CLI.
- Execution: Run migrations to apply schema changes.
- Rollback: Revert migrations to previous states when necessary.

```mermaid
flowchart TD
Start(["Start"]) --> Create["Create Migration"]
Create --> Edit["Edit Migration.up/down"]
Edit --> Exec["Run Migration"]
Exec --> Verify["Verify Schema Changes"]
Verify --> Done(["Done"])
Exec --> Rollback["Rollback Migration"]
Rollback --> Verify
```

**Section sources**

- [1768558636088-InsertDefaultRoles.ts:3-19](../../../migrations/1768558636088-InsertDefaultRoles.ts#L3-L19)
- [1768977983637-InsertInitialPrompts.ts:3-42](../../../migrations/1768977983637-InsertInitialPrompts.ts#L3-L42)
- [1768908760771-AddIndexesToUserRelations.ts:3-45](../../../migrations/1768908760771-AddIndexesToUserRelations.ts#L3-L45)

## Dependency Analysis

The repositories depend on AppDataSource to obtain typed repositories. Entities are registered in the DataSource and referenced by repositories. Migrations evolve the schema independently of runtime code.

```mermaid
graph LR
DS["AppDataSource"] --> U["User"]
DS --> M["Match"]
DS --> C["Conversation"]
DS --> Msg["Message"]
DS --> N["Notification"]
RU["UserRepository"] --> DS
RM["MatchRepository"] --> DS
RC["ConversationRepository"] --> DS
RMsg["MessageRepository"] --> DS
RN["NotificationRepository"] --> DS
```

**Diagram sources**

- [data-source.ts:38-60](../../../src/config/data-source.ts#L38-L60)
- [user.repo.ts:7-12](../../../src/modules/user/repo.ts#L7-L12)
- [match.repo.ts:6-11](../../../src/modules/match/repo.ts#L6-L11)
- [conversation.repo.ts:7-12](../../../src/modules/chat/conversation/repo.ts#L7-L12)
- [message.repo.ts:7-12](../../../src/modules/chat/message/repo.ts#L7-L12)
- [notification.repo.ts:7-12](../../../src/modules/notification/repo.ts#L7-L12)

**Section sources**

- [data-source.ts:38-60](../../../src/config/data-source.ts#L38-L60)

## Performance Considerations

- Prefer raw SQL for complex aggregations and dashboards to leverage database optimizations.
- Use LIMIT/OFFSET for pagination; consider keyset pagination for large datasets.
- Apply selective indexes on frequently filtered columns (e.g., user email, match pairs).
- Use EXISTS checks for presence flags to short-circuit expensive joins.
- Minimize eager loading; load associations only when needed.
- Batch writes for bulk operations (e.g., insertMany).
- Soft-deletion filters should be applied consistently to avoid scanning full tables.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Connection failures: Verify host, port, username, password, and database values from environment configuration. Confirm SSL settings align with provider requirements.
- Synchronization issues: Disable synchronize in production and rely on migrations.
- Query performance: Review repository queries for missing indexes and unnecessary joins.
- Data integrity: Ensure unique constraints and check constraints are enforced at the database level.

**Section sources**

- [data-source.ts:29-79](../../../src/config/data-source.ts#L29-L79)

## Conclusion

The LAL platform employs a clean separation of concerns with TypeORM, PostgreSQL, and a robust repository pattern. Entities capture core domain concepts with explicit relationships and constraints. Migrations enable controlled schema evolution. Repositories encapsulate complex queries and business logic, enabling scalable and maintainable data access. By applying sound indexing strategies, query optimization, and operational best practices, the platform can achieve reliable performance and data integrity.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Practical Examples and Patterns

- Entity definitions and relationship mappings are implemented via decorators and join tables.
- Common query patterns include:
  - Aggregated user profiles with interests and languages.
  - Paginated match lists with computed scores and images.
  - Conversations with last message and unread counts.
  - Messages with media expansion and blocking checks.
  - Notifications with sender photo and read tracking.

**Section sources**

- [user.repo.ts:34-91](../../../src/modules/user/repo.ts#L34-L91)
- [match.repo.ts:66-126](../../../src/modules/match/repo.ts#L66-L126)
- [conversation.repo.ts:89-243](../../../src/modules/chat/conversation/repo.ts#L89-L243)
- [message.repo.ts:44-155](../../../src/modules/chat/message/repo.ts#L44-L155)
- [notification.repo.ts:25-68](../../../src/modules/notification/repo.ts#L25-L68)
