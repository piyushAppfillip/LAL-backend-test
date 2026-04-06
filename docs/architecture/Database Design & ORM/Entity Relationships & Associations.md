# Entity Relationships & Associations

<cite>
**Referenced Files in This Document**
- [model.ts](../../../src/modules/user/model.ts)
- [model.ts](../../../src/modules/user-profile/model.ts)
- [model.ts](../../../src/modules/user-photo/model.ts)
- [model.ts](../../../src/modules/dating-preference/model.ts)
- [model.ts](../../../src/modules/lifestyle-preference/model.ts)
- [model.ts](../../../src/modules/interest/model.ts)
- [model.ts](../../../src/modules/language/model.ts)
- [model.ts](../../../src/modules/match/model.ts)
- [model.ts](../../../src/modules/reaction/model.ts)
- [model.ts](../../../src/modules/chat/conversation/model.ts)
- [model.ts](../../../src/modules/chat/message/model.ts)
- [model.ts](../../../src/modules/notification/model.ts)
- [model.ts](../../../src/modules/reports/model.ts)
- [model.ts](../../../src/modules/blocked-user/model.ts)
- [model.ts](../../../src/modules/removed-user/model.ts)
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

This document explains the entity relationships and associations in the LAL database schema. It focuses on one-to-one, one-to-many, and many-to-many relationships among core entities, foreign key constraints, cascade operations, and referential integrity enforcement. Special attention is given to the User-UserProfile relationship, User-UserPhoto associations, and preference entity connections. The guide also covers relationship mapping patterns, join strategies, query optimization techniques, complex relationship queries, eager loading strategies, performance considerations, circular dependencies, relationship validation, and data consistency maintenance.

## Project Structure

The LAL backend organizes relational entities under module-specific directories. Each entity is defined as a TypeORM entity with decorators indicating relationships, joins, and constraints. Core entities include User, UserProfile, UserPhoto, DatingPreference, LifestylePreference, Interest, Language, Match, Reaction, Conversation, Message, Notification, Reports, BlockedUser, and RemovedUser.

```mermaid
graph TB
subgraph "Users"
U["User"]
UP["UserProfile"]
UPH["UserPhoto"]
end
subgraph "Preferences"
DP["DatingPreference"]
LP["LifestylePreference"]
I["Interest"]
L["Language"]
end
subgraph "Social & Interactions"
M["Match"]
R["Reaction"]
C["Conversation"]
MSG["Message"]
N["Notification"]
BL["BlockedUser"]
RM["RemovedUser"]
RP["Report"]
end
U -- "1:1" --> UP
U -- "1:*" --> UPH
U -- "M:M" --> I
U -- "M:M" --> L
U -- "1:1" --> DP
U -- "1:1" --> LP
U -- "M:N" --> M
U -- "M:N" --> R
U -- "M:N" --> C
U -- "M:N" --> MSG
U -- "M:N" --> N
U -- "M:N" --> BL
U -- "M:N" --> RM
U -- "M:N" --> RP
```

**Diagram sources**

- [model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [model.ts:6-47](../../../src/modules/user-profile/model.ts#L6-L47)
- [model.ts:4-21](../../../src/modules/user-photo/model.ts#L4-L21)
- [model.ts:17-37](../../../src/modules/dating-preference/model.ts#L17-L37)
- [model.ts:6-26](../../../src/modules/lifestyle-preference/model.ts#L6-L26)
- [model.ts:4-14](../../../src/modules/interest/model.ts#L4-L14)
- [model.ts:4-14](../../../src/modules/language/model.ts#L4-L14)
- [model.ts:12-29](../../../src/modules/match/model.ts#L12-L29)
- [model.ts:14-40](../../../src/modules/reaction/model.ts#L14-L40)
- [model.ts:13-36](../../../src/modules/chat/conversation/model.ts#L13-L36)
- [model.ts:6-44](../../../src/modules/chat/message/model.ts#L6-L44)
- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)
- [model.ts:12-44](../../../src/modules/reports/model.ts#L12-L44)
- [model.ts:13-38](../../../src/modules/blocked-user/model.ts#L13-L38)
- [model.ts:12-29](../../../src/modules/removed-user/model.ts#L12-L29)

**Section sources**

- [model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [model.ts:6-47](../../../src/modules/user-profile/model.ts#L6-L47)
- [model.ts:4-21](../../../src/modules/user-photo/model.ts#L4-L21)
- [model.ts:17-37](../../../src/modules/dating-preference/model.ts#L17-L37)
- [model.ts:6-26](../../../src/modules/lifestyle-preference/model.ts#L6-L26)
- [model.ts:4-14](../../../src/modules/interest/model.ts#L4-L14)
- [model.ts:4-14](../../../src/modules/language/model.ts#L4-L14)
- [model.ts:12-29](../../../src/modules/match/model.ts#L12-L29)
- [model.ts:14-40](../../../src/modules/reaction/model.ts#L14-L40)
- [model.ts:13-36](../../../src/modules/chat/conversation/model.ts#L13-L36)
- [model.ts:6-44](../../../src/modules/chat/message/model.ts#L6-L44)
- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)
- [model.ts:12-44](../../../src/modules/reports/model.ts#L12-L44)
- [model.ts:13-38](../../../src/modules/blocked-user/model.ts#L13-L38)
- [model.ts:12-29](../../../src/modules/removed-user/model.ts#L12-L29)

## Core Components

- User: Central identity entity with profile preferences and associations.
- UserProfile: One-to-one profile details linked via foreign key with cascade delete.
- UserPhoto: One-to-many photos per user with cascade delete and verification flags.
- DatingPreference: One-to-one dating preferences with age range checks and cascade delete.
- LifestylePreference: One-to-one lifestyle attributes with cascade delete.
- Interest and Language: Many-to-many with User via join tables; cascading deletes enforced.
- Match: Many-to-many between users with uniqueness and self-reference checks.
- Reaction: Many-to-many between users with uniqueness and score/status tracking.
- Conversation and Message: Many-to-many between users via conversations; messages link to conversations and users.
- Notification: Many-to-one to recipient and optional sender.
- Reports, BlockedUser, RemovedUser: Many-to-many between users with constraints and activity tracking.

**Section sources**

- [model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [model.ts:6-47](../../../src/modules/user-profile/model.ts#L6-L47)
- [model.ts:4-21](../../../src/modules/user-photo/model.ts#L4-L21)
- [model.ts:17-37](../../../src/modules/dating-preference/model.ts#L17-L37)
- [model.ts:6-26](../../../src/modules/lifestyle-preference/model.ts#L6-L26)
- [model.ts:4-14](../../../src/modules/interest/model.ts#L4-L14)
- [model.ts:4-14](../../../src/modules/language/model.ts#L4-L14)
- [model.ts:12-29](../../../src/modules/match/model.ts#L12-L29)
- [model.ts:14-40](../../../src/modules/reaction/model.ts#L14-L40)
- [model.ts:13-36](../../../src/modules/chat/conversation/model.ts#L13-L36)
- [model.ts:6-44](../../../src/modules/chat/message/model.ts#L6-L44)
- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)
- [model.ts:12-44](../../../src/modules/reports/model.ts#L12-L44)
- [model.ts:13-38](../../../src/modules/blocked-user/model.ts#L13-L38)
- [model.ts:12-29](../../../src/modules/removed-user/model.ts#L12-L29)

## Architecture Overview

The schema enforces referential integrity through foreign keys and cascade operations. One-to-one relationships are mapped with explicit join columns and onDelete: 'CASCADE'. Many-to-many relationships leverage join tables or composite constraints to maintain uniqueness and validity. Constraints and indexes ensure data consistency and efficient lookups.

```mermaid
erDiagram
USERS {
uuid id PK
varchar full_name
text email UK
text password_hash
varchar auth_type
varchar apple_sub UK
varchar country
varchar city
varchar state
boolean is_onboarded
boolean is_verified
boolean is_suspended
boolean is_profile_view_notification_enabled
boolean is_like_notification_enabled
boolean is_match_notification_enabled
boolean is_message_notification_enabled
boolean is_subscription_notification_enabled
timestamptz created_at
uuid role_id FK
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
DATING_PREFERENCES {
uuid id PK
uuid user_id UK, FK
number min_age
number max_age
enum interested_in
enum looking_for
}
LIFESTYLE_PREFERENCES {
uuid id PK
uuid user_id UK, FK
enum smoking
enum political_views
enum diet
enum workout_routine
}
INTERESTS {
uuid id PK
varchar name UK
}
LANGUAGES {
uuid id PK
varchar name UK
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
REACTIONS {
uuid id PK
uuid reaction_giver_id FK
uuid reaction_receiver_id FK
number match_score
enum reaction_type
enum status
timestamptz created_at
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
BLOCKED_USERS {
uuid id PK
uuid blocker_id FK
uuid blocked_id FK
timestamptz blocked_at
timestamptz unblocked_at
boolean is_active
}
REMOVED_USERS {
uuid id PK
uuid remover_id FK
uuid removed_id FK
timestamptz removed_at
}
REPORTS {
uuid id PK
uuid reporter_id FK
uuid reported_id FK
varchar reason
text description
jsonb media
timestamptz reported_at
}
USERS ||--o| USER_PROFILES : "1:1"
USERS ||--o{ USER_PHOTOS : "1:*"
USERS ||--o{ DATING_PREFERENCES : "1:1"
USERS ||--o{ LIFESTYLE_PREFERENCES : "1:1"
USERS ||--o{ MATCHES : "M:N"
USERS ||--o{ REACTIONS : "M:N"
USERS ||--o{ CONVERSATIONS : "M:N"
USERS ||--o{ NOTIFICATIONS : "M:N"
USERS ||--o{ BLOCKED_USERS : "M:N"
USERS ||--o{ REMOVED_USERS : "M:N"
USERS ||--o{ REPORTS : "M:N"
USERS }o--o{ INTERESTS : "M:M"
USERS }o--o{ LANGUAGES : "M:M"
CONVERSATIONS ||--o{ MESSAGES : "1:*"
```

**Diagram sources**

- [model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [model.ts:6-47](../../../src/modules/user-profile/model.ts#L6-L47)
- [model.ts:4-21](../../../src/modules/user-photo/model.ts#L4-L21)
- [model.ts:17-37](../../../src/modules/dating-preference/model.ts#L17-L37)
- [model.ts:6-26](../../../src/modules/lifestyle-preference/model.ts#L6-L26)
- [model.ts:4-14](../../../src/modules/interest/model.ts#L4-L14)
- [model.ts:4-14](../../../src/modules/language/model.ts#L4-L14)
- [model.ts:12-29](../../../src/modules/match/model.ts#L12-L29)
- [model.ts:14-40](../../../src/modules/reaction/model.ts#L14-L40)
- [model.ts:13-36](../../../src/modules/chat/conversation/model.ts#L13-L36)
- [model.ts:6-44](../../../src/modules/chat/message/model.ts#L6-L44)
- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)
- [model.ts:12-44](../../../src/modules/reports/model.ts#L12-L44)
- [model.ts:13-38](../../../src/modules/blocked-user/model.ts#L13-L38)
- [model.ts:12-29](../../../src/modules/removed-user/model.ts#L12-L29)

## Detailed Component Analysis

### User-UserProfile Relationship (One-to-One)

- Mapping: UserProfile.user links to User.id via join column user_id.
- Cascade: onDelete: 'CASCADE' ensures deletion of profile when user is removed.
- Referential Integrity: Unique constraint on user_id in user_profiles.
- Notes: The join column is explicitly declared; no separate reverse relation property is defined on UserProfile.

```mermaid
classDiagram
class User {
+string id
+string fullName
+string email
+boolean isVerified
+boolean isSuspended
}
class UserProfile {
+string id
+string bio
+number height
+string unit
+date dateOfBirth
+string occupation
+GenderEnum gender
+BodyTypeEnum bodyType
+RelationshipStatusEnum relationshipStatus
+ChildrenEnum childrenPreference
}
User "1" o-- "1" UserProfile : "One-to-One"
```

**Diagram sources**

- [model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [model.ts:6-47](../../../src/modules/user-profile/model.ts#L6-L47)

**Section sources**

- [model.ts:12-14](../../../src/modules/user-profile/model.ts#L12-L14)

### User-UserPhoto Associations (One-to-Many)

- Mapping: User.photos collection relates to UserPhoto.user.
- Cascade: onDelete: 'CASCADE' deletes photos when user is removed.
- Additional Flags: is_primary and is_verified support primary photo selection and moderation.

```mermaid
classDiagram
class User {
+string id
}
class UserPhoto {
+string id
+string s3Key
+boolean isPrimary
+boolean isVerified
}
User "1" o-- "*" UserPhoto : "One-to-Many"
```

**Diagram sources**

- [model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [model.ts:4-21](../../../src/modules/user-photo/model.ts#L4-L21)

**Section sources**

- [model.ts:9-11](../../../src/modules/user-photo/model.ts#L9-L11)

### Preference Entity Connections (One-to-One)

- DatingPreference: OneToOne(User) with onDelete: 'CASCADE'; includes min_age and max_age with check constraints ensuring valid ranges.
- LifestylePreference: OneToOne(User) with onDelete: 'CASCADE'; includes lifestyle enums.

```mermaid
classDiagram
class User {
+string id
}
class DatingPreference {
+string id
+number minAge
+number maxAge
+InterestedInEnum interestedIn
+LookingForEnum lookingFor
}
class LifestylePreference {
+string id
+SmokingEnum smoking
+PoliticalEnum politicalViews
+DietEnum diet
+WorkoutEnum workoutRoutine
}
User "1" o-- "1" DatingPreference : "One-to-One"
User "1" o-- "1" LifestylePreference : "One-to-One"
```

**Diagram sources**

- [model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [model.ts:17-37](../../../src/modules/dating-preference/model.ts#L17-L37)
- [model.ts:6-26](../../../src/modules/lifestyle-preference/model.ts#L6-L26)

**Section sources**

- [model.ts:22-24](../../../src/modules/dating-preference/model.ts#L22-L24)
- [model.ts:11-13](../../../src/modules/lifestyle-preference/model.ts#L11-L13)

### Many-to-Many: User-Interest and User-Language

- Mapping: ManyToMany(User) via join tables user_interests and user_languages.
- Cascade: cascade: true on User.interests and User.languages; onDelete: 'CASCADE' on Interest.users and Language.users.
- Referential Integrity: Join tables define composite foreign keys linking user_id and interest_id/language_id.

```mermaid
erDiagram
USERS ||--o{ USER_INTERESTS : "join"
INTERESTS ||--o{ USER_INTERESTS : "join"
USERS ||--o{ USER_LANGUAGES : "join"
LANGUAGES ||--o{ USER_LANGUAGES : "join"
```

**Diagram sources**

- [model.ts:78-92](../../../src/modules/user/model.ts#L78-L92)
- [model.ts:12-13](../../../src/modules/interest/model.ts#L12-L13)
- [model.ts:12-13](../../../src/modules/language/model.ts#L12-L13)

**Section sources**

- [model.ts:78-92](../../../src/modules/user/model.ts#L78-L92)
- [model.ts:12-13](../../../src/modules/interest/model.ts#L12-L13)
- [model.ts:12-13](../../../src/modules/language/model.ts#L12-L13)

### Many-to-Many: User-Match and User-Reaction

- Match: ManyToOne(User) twice with onDelete: 'CASCADE'; unique composite index on user1 and user2; self-referencing check prevents equal ids.
- Reaction: ManyToOne(User) twice with onDelete: 'CASCADE'; unique constraint on giver and receiver; includes match score and status.

```mermaid
erDiagram
USERS ||--o{ MATCHES : "user1"
USERS ||--o{ MATCHES : "user2"
USERS ||--o{ REACTIONS : "giver"
USERS ||--o{ REACTIONS : "receiver"
```

**Diagram sources**

- [model.ts:19-25](../../../src/modules/match/model.ts#L19-L25)
- [model.ts:21-27](../../../src/modules/reaction/model.ts#L21-L27)

**Section sources**

- [model.ts:12-29](../../../src/modules/match/model.ts#L12-L29)
- [model.ts:14-40](../../../src/modules/reaction/model.ts#L14-L40)

### Conversations and Messages (Many-to-Many via Join Table)

- Conversation: ManyToOne(User) twice with onDelete: 'CASCADE'; unique constraint on user1 and user2; eager: true on both sides.
- Message: ManyToOne(Conversation), ManyToOne(User) for sender and receiver; eager: true on sender/receiver; onDelete: 'CASCADE'.

```mermaid
classDiagram
class User {
+string id
}
class Conversation {
+string id
+User user1
+User user2
}
class Message {
+string id
+Conversation conversation
+User sender
+User receiver
}
User "1" o-- "*" Conversation : "user1/user2"
Conversation "1" o-- "*" Message : "contains"
User "1" o-- "*" Message : "sender/receiver"
```

**Diagram sources**

- [model.ts:20-26](../../../src/modules/chat/conversation/model.ts#L20-L26)
- [model.ts:11-21](../../../src/modules/chat/message/model.ts#L11-L21)

**Section sources**

- [model.ts:13-36](../../../src/modules/chat/conversation/model.ts#L13-L36)
- [model.ts:6-44](../../../src/modules/chat/message/model.ts#L6-L44)

### Notifications, Reports, Blocked Users, Removed Users (Many-to-Many)

- Notification: ManyToOne(User) for recipient and optional ManyToOne(User) for sender; onDelete: 'CASCADE'.
- Report: ManyToOne(User) for reporter and reported; unique constraint on reporter/reporting pair.
- BlockedUser: ManyToOne(User) for blocker and blocked; unique partial index on active blocks.
- RemovedUser: ManyToOne(User) for remover and removed; unique constraint on remover/removed pair.

```mermaid
erDiagram
USERS ||--o{ NOTIFICATIONS : "recipient"
USERS ||--o{ NOTIFICATIONS : "sender"
USERS ||--o{ REPORTS : "reporter"
USERS ||--o{ REPORTS : "reported"
USERS ||--o{ BLOCKED_USERS : "blocker"
USERS ||--o{ BLOCKED_USERS : "blocked"
USERS ||--o{ REMOVED_USERS : "remover"
USERS ||--o{ REMOVED_USERS : "removed"
```

**Diagram sources**

- [model.ts:17-23](../../../src/modules/notification/model.ts#L17-L23)
- [model.ts:18-24](../../../src/modules/reports/model.ts#L18-L24)
- [model.ts:22-28](../../../src/modules/blocked-user/model.ts#L22-L28)
- [model.ts:19-25](../../../src/modules/removed-user/model.ts#L19-L25)

**Section sources**

- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)
- [model.ts:12-44](../../../src/modules/reports/model.ts#L12-L44)
- [model.ts:13-38](../../../src/modules/blocked-user/model.ts#L13-L38)
- [model.ts:12-29](../../../src/modules/removed-user/model.ts#L12-L29)

## Dependency Analysis

- Foreign Keys: Explicit @JoinColumn declarations define foreign keys across relationships.
- Cascade Operations: onDelete: 'CASCADE' consistently configured for dependent entities (UserProfile, UserPhoto, DatingPreference, LifestylePreference, Match, Reaction, Conversation, Message, Notification, Reports, BlockedUser, RemovedUser).
- Referential Integrity: Unique constraints on join columns (e.g., user_id in profiles) and composite unique constraints on pairs (e.g., matches, conversations, reports, removed users).
- Constraints: Check constraints enforce domain rules (e.g., age bounds, non-equal ids, ordering constraints).

```mermaid
flowchart TD
Start(["Load User"]) --> LoadProfile["Load UserProfile via join column"]
Start --> LoadPhotos["Load UserPhotos via user_id"]
Start --> LoadPrefs["Load DatingPreference and LifestylePreference"]
Start --> LoadInterests["Load Interests via user_interests"]
Start --> LoadLanguages["Load Languages via user_languages"]
Start --> LoadMatches["Load Matches via user1/user2"]
Start --> LoadReactions["Load Reactions via giver/receiver"]
Start --> LoadConversations["Load Conversations via user1/user2"]
Start --> LoadNotifications["Load Notifications via recipient/sender"]
Start --> LoadReports["Load Reports via reporter/reporter"]
Start --> LoadBlocked["Load BlockedUsers via blocker/blocked"]
Start --> LoadRemoved["Load RemovedUsers via remover/removed"]
LoadConversations --> LoadMessages["Load Messages via conversation_id"]
```

**Diagram sources**

- [model.ts:74-92](../../../src/modules/user/model.ts#L74-L92)
- [model.ts:12-14](../../../src/modules/user-profile/model.ts#L12-L14)
- [model.ts:9-11](../../../src/modules/user-photo/model.ts#L9-L11)
- [model.ts:22-24](../../../src/modules/dating-preference/model.ts#L22-L24)
- [model.ts:11-13](../../../src/modules/lifestyle-preference/model.ts#L11-L13)
- [model.ts:12-13](../../../src/modules/interest/model.ts#L12-L13)
- [model.ts:12-13](../../../src/modules/language/model.ts#L12-L13)
- [model.ts:19-25](../../../src/modules/match/model.ts#L19-L25)
- [model.ts:21-27](../../../src/modules/reaction/model.ts#L21-L27)
- [model.ts:20-26](../../../src/modules/chat/conversation/model.ts#L20-L26)
- [model.ts:11-13](../../../src/modules/chat/message/model.ts#L11-L13)
- [model.ts:17-23](../../../src/modules/notification/model.ts#L17-L23)
- [model.ts:18-24](../../../src/modules/reports/model.ts#L18-L24)
- [model.ts:22-28](../../../src/modules/blocked-user/model.ts#L22-L28)
- [model.ts:19-25](../../../src/modules/removed-user/model.ts#L19-L25)

**Section sources**

- [model.ts:74-92](../../../src/modules/user/model.ts#L74-L92)
- [model.ts:12-14](../../../src/modules/user-profile/model.ts#L12-L14)
- [model.ts:9-11](../../../src/modules/user-photo/model.ts#L9-L11)
- [model.ts:22-24](../../../src/modules/dating-preference/model.ts#L22-L24)
- [model.ts:11-13](../../../src/modules/lifestyle-preference/model.ts#L11-L13)
- [model.ts:12-13](../../../src/modules/interest/model.ts#L12-L13)
- [model.ts:12-13](../../../src/modules/language/model.ts#L12-L13)
- [model.ts:19-25](../../../src/modules/match/model.ts#L19-L25)
- [model.ts:21-27](../../../src/modules/reaction/model.ts#L21-L27)
- [model.ts:20-26](../../../src/modules/chat/conversation/model.ts#L20-L26)
- [model.ts:11-13](../../../src/modules/chat/message/model.ts#L11-L13)
- [model.ts:17-23](../../../src/modules/notification/model.ts#L17-L23)
- [model.ts:18-24](../../../src/modules/reports/model.ts#L18-L24)
- [model.ts:22-28](../../../src/modules/blocked-user/model.ts#L22-L28)
- [model.ts:19-25](../../../src/modules/removed-user/model.ts#L19-L25)

## Performance Considerations

- Eager Loading: Several relations use eager: true (e.g., Conversation.user1, Conversation.user2, Message.sender, Message.receiver) to reduce N+1 queries but may increase payload size.
- Indexes: Composite unique indexes on pairs (matches, conversations, removed users) and partial unique indexes (active blocks) improve lookup performance and enforce uniqueness efficiently.
- Constraints: Check constraints prevent invalid data at rest; combined with indexes, they reduce runtime validation overhead.
- Join Strategies: Prefer explicit joins with selectQueryBuilder for complex queries to avoid unnecessary field loading. Use limit and pagination for large result sets.
- Denormalization Awareness: While denormalized fields (e.g., notification flags on User) exist, keep them synchronized via service-layer updates to avoid stale reads.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Circular Dependencies: Ensure bidirectional relations are defined consistently. For example, User.interests and Interest.users must mirror each other to avoid orphaned rows.
- Relationship Validation: Use unique constraints on join columns and composite keys to prevent duplicates. For example, unique_match_pair on matches and unique_active_block on blocked_users.
- Cascade Behavior: Verify onDelete: 'CASCADE' aligns with business rules. For example, deleting a user cascades related preferences and photos, which may be desired but should be audited.
- Data Consistency: Enforce domain rules with check constraints (e.g., age bounds in DatingPreference). For reactions and matches, ensure non-equality checks prevent self-references.
- Query Patterns: When loading nested relations, prefer explicit joins and projections to avoid loading unused fields.

**Section sources**

- [model.ts:12-14](../../../src/modules/match/model.ts#L12-L14)
- [model.ts:14-15](../../../src/modules/chat/conversation/model.ts#L14-L15)
- [model.ts:13-15](../../../src/modules/dating-preference/model.ts#L13-L15)
- [model.ts:16-16](../../../src/modules/reaction/model.ts#L16-L16)
- [model.ts:14-17](../../../src/modules/blocked-user/model.ts#L14-L17)

## Conclusion

The LAL schema establishes robust entity relationships with clear foreign key constraints and cascade operations. One-to-one relationships (User-UserProfile, User-DatingPreference, User-LifestylePreference) rely on explicit join columns and onDelete: 'CASCADE'. Many-to-many relationships (User-Interest, User-Language) use join tables with cascading deletes. Social constructs (Match, Reaction, Conversation, Message) enforce uniqueness and integrity via composite constraints and indexes. Eager loading is applied selectively to optimize common read paths while maintaining awareness of payload size. Adhering to constraints and indexes ensures data consistency and efficient query performance.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Example Queries and Patterns

- Load a user with profile, photos, and preferences:
  - Use explicit joins to fetch UserProfile, UserPhotos, DatingPreference, and LifestylePreference.
  - Limit fields to essential ones to minimize bandwidth.
- Find all matches for a user:
  - Join Matches on user1_id or user2_id and filter by user id; apply pagination.
- Retrieve conversation threads with latest messages:
  - Join Conversations with Messages; order by created_at desc and group by conversation id.
- Enforce uniqueness for blocked users:
  - Use a partial unique index on blocker_id and blocked_id where is_active is true.

[No sources needed since this section provides general guidance]
