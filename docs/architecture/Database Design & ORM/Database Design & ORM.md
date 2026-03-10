# Database Design & ORM

<cite>
**Referenced Files in This Document**
- [data-source.ts](file://src/config/data-source.ts)
- [1768558636088-InsertDefaultRoles.ts](file://migrations/1768558636088-InsertDefaultRoles.ts)
- [1768908760771-AddIndexesToUserRelations.ts](file://migrations/1768908760771-AddIndexesToUserRelations.ts)
- [1768977983637-InsertInitialPrompts.ts](file://migrations/1768977983637-InsertInitialPrompts.ts)
- [model.ts](file://src/modules/user/model.ts)
- [model.ts](file://src/modules/match/model.ts)
- [model.ts](file://src/modules/chat/message/model.ts)
- [model.ts](file://src/modules/chat/conversation/model.ts)
- [model.ts](file://src/modules/role/model.ts)
- [model.ts](file://src/modules/user-photo/model.ts)
- [model.ts](file://src/modules/user-profile/model.ts)
- [model.ts](file://src/modules/interest/model.ts)
- [model.ts](file://src/modules/language/model.ts)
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
This document describes the database design and TypeORM configuration for the Look-A-Like Match platform. It covers entity relationships, field definitions, data types, primary and foreign keys, indexes, constraints, and referential integrity. It also documents TypeORM initialization, connection pooling, migration strategies, validation rules, and common query patterns. The goal is to provide a clear understanding of the data model for developers and operators.

## Project Structure
The database layer is configured via a single TypeORM DataSource and a set of migrations. Entities are grouped under module-specific model files. The DataSource registers all entities and points to the appropriate migration directory depending on environment.

```mermaid
graph TB
DS["AppDataSource<br/>PostgreSQL, poolSize=20"] --> ENT_USERS["users"]
DS --> ENT_MATCHES["matches"]
DS --> ENT_CONVS["conversations"]
DS --> ENT_MSGS["messages"]
DS --> ENT_PROFILES["user_profiles"]
DS --> ENT_PHOTOS["user_photos"]
DS --> ENT_ROLES["roles"]
DS --> ENT_INTERESTS["interests"]
DS --> ENT_LANGS["languages"]
DS --> MIGS["Migrations<br/>InsertDefaultRoles.ts<br/>AddIndexesToUserRelations.ts<br/>InsertInitialPrompts.ts"]
```

**Diagram sources**
- [data-source.ts](file://src/config/data-source.ts#L27-L69)
- [1768558636088-InsertDefaultRoles.ts](file://migrations/1768558636088-InsertDefaultRoles.ts#L3-L19)
- [1768908760771-AddIndexesToUserRelations.ts](file://migrations/1768908760771-AddIndexesToUserRelations.ts#L3-L45)
- [1768977983637-InsertInitialPrompts.ts](file://migrations/1768977983637-InsertInitialPrompts.ts#L3-L42)

**Section sources**
- [data-source.ts](file://src/config/data-source.ts#L1-L70)

## Core Components
This section outlines the core entities and their relationships, focusing on primary keys, foreign keys, indexes, and constraints.

- Roles
  - Purpose: Define user roles (e.g., ADMIN, USER).
  - Primary key: auto-generated integer.
  - Unique constraint: name.
  - Relationships: Users belong to a Role.

- Users
  - Purpose: Application users.
  - Primary key: UUID.
  - Unique constraints: email.
  - Enum-like column: auth_type.
  - Boolean flags: is_onboarded, is_verified, is_suspended, notification toggles.
  - Relationships: belongs to Role; many-to-many with Interests and Languages; one-to-one with UserProfile; one-to-many with UserPhotos; participants in Conversations and Matches.

- User Profiles
  - Purpose: Extended profile data per user.
  - Primary key: UUID.
  - Foreign key: user_id -> users.id (one-to-one).
  - Enum columns: gender, body_type, relationship_status, children_preference.
  - Dates and numbers: date_of_birth, height, numeric unit.

- User Photos
  - Purpose: User media stored on S3.
  - Primary key: UUID.
  - Foreign key: user_id -> users.id.
  - Flags: is_primary, is_verified.

- Interests
  - Purpose: User interests.
  - Primary key: UUID.
  - Unique constraint: name.
  - Many-to-many with Users.

- Languages
  - Purpose: User languages.
  - Primary key: UUID.
  - Unique constraint: name.
  - Many-to-many with Users.

- Matches
  - Purpose: Record of matches between two users.
  - Primary key: UUID.
  - Foreign keys: user1_id, user2_id -> users.id.
  - Constraint: user1_id != user2_id.
  - Unique composite index: (user1, user2).

- Conversations
  - Purpose: Chat conversations between two users.
  - Primary key: UUID.
  - Foreign keys: user_1_id, user_2_id -> users.id.
  - Constraint: user_1_id != user_2_id.
  - Timestamps: user_1_chat_cleared_at, user_2_chat_cleared_at, created_at.

- Messages
  - Purpose: Individual chat messages.
  - Primary key: UUID.
  - Foreign keys: conversation_id -> conversations.id; sender_id, receiver_id -> users.id.
  - Enum columns: type (default TEXT), status (default SENT).
  - Timestamps: seen_at, created_at.

**Section sources**
- [model.ts](file://src/modules/role/model.ts#L3-L10)
- [model.ts](file://src/modules/user/model.ts#L19-L85)
- [model.ts](file://src/modules/user-profile/model.ts#L6-L47)
- [model.ts](file://src/modules/user-photo/model.ts#L4-L21)
- [model.ts](file://src/modules/interest/model.ts#L4-L14)
- [model.ts](file://src/modules/language/model.ts#L4-L14)
- [model.ts](file://src/modules/match/model.ts#L12-L29)
- [model.ts](file://src/modules/chat/conversation/model.ts#L12-L34)
- [model.ts](file://src/modules/chat/message/model.ts#L6-L44)

## Architecture Overview
The database architecture centers around a central DataSource that loads all entities and applies migrations. Users are linked to roles and extended profiles, while social and communication features rely on many-to-many associations and dedicated conversation/message tables.

```mermaid
erDiagram
ROLES {
int id PK
varchar name UK
}
USERS {
uuid id PK
text email UK
text password_hash
varchar auth_type
text fcm_token
varchar country
varchar city
varchar state
boolean is_onboarded
boolean is_verified
boolean is_suspended
boolean is_profile_view_notification_enabled
boolean is_match_notification_enabled
timestamptz created_at
int role_id FK
}
USER_PROFILES {
uuid id PK
uuid user_id UK, FK
text bio
number height
varchar unit
date date_of_birth
varchar occupation
enum gender
enum body_type
enum relationship_status
enum children_preference
}
USER_PHOTOS {
uuid id PK
uuid user_id FK
text s3_key
boolean is_primary
boolean is_verified
}
INTERESTS {
uuid id PK
text name UK
}
LANGUAGES {
uuid id PK
text name UK
}
USER_INTERESTS {
uuid user_id FK
uuid interest_id FK
}
USER_LANGUAGES {
uuid user_id FK
uuid language_id FK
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
ROLES ||--o{ USERS : "has"
USERS ||--|| USER_PROFILES : "profile"
USERS ||--o{ USER_PHOTOS : "photos"
USERS ||--o{ USER_INTERESTS : "interests"
INTERESTS ||--o{ USER_INTERESTS : "users"
USERS ||--o{ USER_LANGUAGES : "languages"
LANGUAGES ||--o{ USER_LANGUAGES : "users"
USERS ||--o{ MATCHES : "match1"
USERS ||--o{ MATCHES : "match2"
USERS ||--o{ CONVERSATIONS : "participates as 1"
USERS ||--o{ CONVERSATIONS : "participates as 2"
CONVERSATIONS ||--o{ MESSAGES : "contains"
```

**Diagram sources**
- [data-source.ts](file://src/config/data-source.ts#L35-L53)
- [model.ts](file://src/modules/role/model.ts#L3-L10)
- [model.ts](file://src/modules/user/model.ts#L19-L85)
- [model.ts](file://src/modules/user-profile/model.ts#L6-L47)
- [model.ts](file://src/modules/user-photo/model.ts#L4-L21)
- [model.ts](file://src/modules/interest/model.ts#L4-L14)
- [model.ts](file://src/modules/language/model.ts#L4-L14)
- [model.ts](file://src/modules/match/model.ts#L12-L29)
- [model.ts](file://src/modules/chat/conversation/model.ts#L12-L34)
- [model.ts](file://src/modules/chat/message/model.ts#L6-L44)

## Detailed Component Analysis

### TypeORM Configuration and Connection Pooling
- DataSource type: PostgreSQL.
- Entities registered: roles, users, user_profiles, user_photos, prompts, user_prompts, interests, lifestyle_preferences, dating_preferences, languages, reactions, matches, conversations, messages, notifications, blocked_users, removed_users.
- Pool size: 20.
- SSL: enabled with rejectUnauthorized disabled.
- Migrations path: dynamically resolved to TypeScript or JavaScript based on environment.
- Synchronize: enabled (development convenience).

Operational notes:
- Production vs development: migrations path switches between TS and JS.
- SSL configuration allows self-signed certificates.
- Synchronize simplifies local development but should be reviewed for production.

**Section sources**
- [data-source.ts](file://src/config/data-source.ts#L27-L69)

### Migrations
- InsertDefaultRoles: Seeds roles ADMIN and USER with conflict handling on name.
- AddIndexesToUserRelations: Demonstrates planned indexes for user_interests and user_languages (currently commented out).
- InsertInitialPrompts: Inserts initial prompts with localized questions using UUID generation.

Migration execution:
- Run automatically via TypeORM CLI or application bootstrap.
- Down methods support rollback of seeded data.

**Section sources**
- [1768558636088-InsertDefaultRoles.ts](file://migrations/1768558636088-InsertDefaultRoles.ts#L3-L19)
- [1768908760771-AddIndexesToUserRelations.ts](file://migrations/1768908760771-AddIndexesToUserRelations.ts#L3-L45)
- [1768977983637-InsertInitialPrompts.ts](file://migrations/1768977983637-InsertInitialPrompts.ts#L3-L42)

### User Entity and Relationships
- Primary key: UUID.
- Unique: email.
- Enum-like: auth_type.
- Flags: onboarded, verified, suspended, and notification preferences.
- Relationships:
  - Many-to-one with Role.
  - Many-to-many with Interests and Languages via join tables.
  - One-to-one with UserProfile.
  - One-to-many with UserPhotos.
  - Participants in Conversations and Matches.

Validation and constraints:
- Non-null role association.
- Non-null many-to-many collections (when cascaded).

**Section sources**
- [model.ts](file://src/modules/user/model.ts#L19-L85)

### Match Entity
- Purpose: Records a mutual match between two users.
- Primary key: UUID.
- Foreign keys: user1_id, user2_id referencing users.id.
- Business constraint: user1_id != user2_id enforced by CHECK.
- Index: unique composite index on (user1, user2).

Common queries:
- Find all matches for a user.
- Check if two users are matched.

**Section sources**
- [model.ts](file://src/modules/match/model.ts#L12-L29)

### Conversation and Message Entities
- Conversations:
  - Primary key: UUID.
  - Two participants (user_1_id, user_2_id) with CHECK ensuring inequality.
  - Optional timestamps for clearing chat per user.
- Messages:
  - Primary key: UUID.
  - Belongs to a Conversation.
  - Sender and Receiver are Users.
  - Enum fields: type (default TEXT), status (default SENT).
  - Timestamps: seen_at, created_at.

Constraints and indexes:
- Conversations: CHECK on participant inequality.
- Messages: foreign keys enforce referential integrity.

Common queries:
- List conversations for a user.
- Fetch messages in a conversation with ordering by created_at.

**Section sources**
- [model.ts](file://src/modules/chat/conversation/model.ts#L12-L34)
- [model.ts](file://src/modules/chat/message/model.ts#L6-L44)

### Preference Entities
- DatingPreference and LifestylePreference modules exist in the codebase. While their model files are not included here, they are registered in the DataSource and thus part of the schema. Typical usage would involve:
  - One-to-one or many-to-one relationships with User.
  - Enum or boolean fields representing preferences.
  - Constraints to ensure valid selections.

Note: For completeness, consult the respective model files in those modules.

**Section sources**
- [data-source.ts](file://src/config/data-source.ts#L35-L53)

## Dependency Analysis
The following diagram shows the main dependencies among entities and how they connect to the DataSource.

```mermaid
graph LR
DS["AppDataSource"] --> R["roles"]
DS --> U["users"]
DS --> UP["user_profiles"]
DS --> UPH["user_photos"]
DS --> I["interests"]
DS --> L["languages"]
DS --> M["matches"]
DS --> C["conversations"]
DS --> MSG["messages"]
U --> R
UP --> U
UPH --> U
U -- "many-to-many" --> I
U -- "many-to-many" --> L
M --> U
C --> U
MSG --> C
MSG --> U
```

**Diagram sources**
- [data-source.ts](file://src/config/data-source.ts#L35-L53)
- [model.ts](file://src/modules/user/model.ts#L19-L85)
- [model.ts](file://src/modules/user-profile/model.ts#L6-L47)
- [model.ts](file://src/modules/user-photo/model.ts#L4-L21)
- [model.ts](file://src/modules/interest/model.ts#L4-L14)
- [model.ts](file://src/modules/language/model.ts#L4-L14)
- [model.ts](file://src/modules/match/model.ts#L12-L29)
- [model.ts](file://src/modules/chat/conversation/model.ts#L12-L34)
- [model.ts](file://src/modules/chat/message/model.ts#L6-L44)

## Performance Considerations
Indexing and constraints:
- Unique composite index on matches (user1, user2) improves lookup performance for match existence checks.
- CHECK constraints on matches and conversations prevent invalid data and improve data integrity.
- Planned indexes for user_interests and user_languages are documented in the migration file; enabling them can improve join performance for user preferences.

Connection pooling:
- Pool size of 20 is configured. Adjust based on workload and database capacity.

Synchronization:
- synchronize: true is suitable for development. For production, manage schema changes via migrations and disable automatic synchronization.

SSL and migrations:
- SSL configuration avoids certificate verification issues during development.
- Migrations path selection supports both TS and JS builds.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Migration errors: Ensure migrations path matches the build environment (TS vs JS). Confirm database connectivity and credentials.
- Connection failures: Verify host, port, username, password, and database name in environment variables.
- Data integrity violations: CHECK constraints on matches and conversations prevent invalid rows; review inputs accordingly.
- Missing indexes: If queries on user preferences are slow, enable the indexes documented in the migration file.

**Section sources**
- [data-source.ts](file://src/config/data-source.ts#L27-L69)
- [1768908760771-AddIndexesToUserRelations.ts](file://migrations/1768908760771-AddIndexesToUserRelations.ts#L3-L45)

## Conclusion
The Look-A-Like Match platform employs a normalized relational schema with UUID primary keys, strong referential integrity via foreign keys, and explicit constraints for business rules. TypeORM manages entity registration, migrations, and connection pooling. The design supports user profiles, preferences, matches, and chat messaging. For production, consider disabling automatic synchronization, enabling recommended indexes, and validating performance with realistic workloads.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Sample Data Structures
- User
  - Keys: id (UUID), email (unique), role_id (FK), flags, timestamps.
  - Relationships: Role, UserProfile, UserPhotos, Interests, Languages, Matches, Conversations.
- Match
  - Keys: id (UUID), user1_id (FK), user2_id (FK), matched_at.
  - Constraints: user1_id != user2_id; unique (user1, user2).
- Conversation
  - Keys: id (UUID), user_1_id (FK), user_2_id (FK), timestamps.
  - Constraints: user_1_id != user_2_id.
- Message
  - Keys: id (UUID), conversation_id (FK), sender_id (FK), receiver_id (FK), timestamps.
  - Enums: type, status.

[No sources needed since this section provides general guidance]

### Common Query Patterns
- Retrieve a user’s matches:
  - Filter matches where user1_id or user2_id equals the target user ID.
- Check if two users are matched:
  - Query the unique composite index on (user1, user2) for equality.
- List a user’s conversations:
  - Filter conversations where user_1_id or user_2_id equals the user ID.
- Fetch messages in a conversation:
  - Order by created_at ascending; paginate as needed.

[No sources needed since this section provides general guidance]