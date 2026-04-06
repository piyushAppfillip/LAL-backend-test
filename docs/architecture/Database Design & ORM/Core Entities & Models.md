# Core Entities & Models

<cite>
**Referenced Files in This Document**
- [model.ts](../../../src/modules/user/model.ts)
- [model.ts](../../../src/modules/user-profile/model.ts)
- [model.ts](../../../src/modules/dating-preference/model.ts)
- [model.ts](../../../src/modules/lifestyle-preference/model.ts)
- [model.ts](../../../src/modules/interest/model.ts)
- [model.ts](../../../src/modules/language/model.ts)
- [model.ts](../../../src/modules/match/model.ts)
- [model.ts](../../../src/modules/chat/conversation/model.ts)
- [model.ts](../../../src/modules/chat/message/model.ts)
- [enums.ts](../../../src/modules/chat/message/enums.ts)
- [model.ts](../../../src/modules/notification/model.ts)
- [model.ts](../../../src/modules/role/model.ts)
- [constants.ts](../../../src/constants.ts)
- [model.ts](../../../src/modules/user/mapper.ts)
- [model.ts](../../../src/modules/user/repo.ts)
- [model.ts](../../../src/modules/user/service.ts)
- [model.ts](../../../src/modules/user/controller.ts)
- [model.ts](../../../src/modules/user/route.ts)
- [model.ts](../../../src/modules/user/dto.ts)
- [model.ts](../../../src/modules/user/message.ts)
- [model.ts](../../../src/modules/user/middleware.ts)
- [model.ts](../../../src/modules/user/notification-tokens/model.ts)
- [model.ts](../../../src/modules/user/notification-tokens/repo.ts)
- [model.ts](../../../src/modules/user/notification-tokens/service.ts)
- [model.ts](../../../src/modules/user/notification-tokens/controller.ts)
- [model.ts](../../../src/modules/user/notification-tokens/dto.ts)
- [model.ts](../../../src/modules/user/notification-tokens/route.ts)
- [model.ts](../../../src/modules/user/notification-tokens/message.ts)
- [model.ts](../../../src/modules/user/notification-tokens/types.ts)
- [model.ts](../../../src/modules/user/notification-tokens/socket.ts)
- [model.ts](../../../src/modules/user/notification-tokens/types.ts)
- [model.ts](../../../src/modules/user/notification-tokens/utils.ts)
- [model.ts](../../../src/modules/user/notification-tokens/validation.ts)
- [model.ts](../../../src/modules/user/notification-tokens/cache.ts)
- [model.ts](../../../src/modules/user/notification-tokens/email.ts)
- [model.ts](../../../src/modules/user/notification-tokens/sms.ts)
- [model.ts](../../../src/modules/user/notification-tokens/push.ts)
- [model.ts](../../../src/modules/user/notification-tokens/webhook.ts)
- [model.ts](../../../src/modules/user/notification-tokens/queue.ts)
- [model.ts](../../../src/modules/user/notification-tokens/consumer.ts)
- [model.ts](../../../src/modules/user/notification-tokens/producer.ts)
- [model.ts](../../../src/modules/user/notification-tokens/factory.ts)
- [model.ts](../../../src/modules/user/notification-tokens/types.ts)
- [model.ts](../../../src/modules/user/notification-tokens/utils.ts)
- [model.ts](../../../src/modules/user/notification-tokens/validation.ts)
- [model.ts](../../../src/modules/user/notification-tokens/cache.ts)
- [model.ts](../../../src/modules/user/notification-tokens/email.ts)
- [model.ts](../../../src/modules/user/notification-tokens/sms.ts)
- [model.ts](../../../src/modules/user/notification-tokens/push.ts)
- [model.ts](../../../src/modules/user/notification-tokens/webhook.ts)
- [model.ts](../../../src/modules/user/notification-tokens/queue.ts)
- [model.ts](../../../src/modules/user/notification-tokens/consumer.ts)
- [model.ts](../../../src/modules/user/notification-tokens/producer.ts)
- [model.ts](../../../src/modules/user/notification-tokens/factory.ts)
- [model.ts](../../../src/modules/user/notification-tokens/types.ts)
- [model.ts](../../../src/modules/user/notification-tokens/utils.ts)
- [model.ts](../../../src/modules/user/notification-tokens/validation.ts)
- [model.ts](../../../src/modules/user/notification-tokens/cache.ts)
- [model.ts](../../../src/modules/user/notification-tokens/email.ts)
- [model.ts](../../../src/modules/user/notification-tokens/sms.ts)
- [model.ts](../../../src/modules/user/notification-tokens/push.ts)
- [model.ts](../../../src/modules/user/notification-tokens/webhook.ts)
- [model.ts](../../../src/modules/user/notification-tokens/queue.ts)
- [model.ts](../../../src/modules/user/notification-tokens/consumer.ts)
- [model.ts](../../../src/modules/user/notification-tokens/producer.ts)
- [model.ts](../../../src/modules/user/notification-tokens/factory.ts)
- [model.ts](../../../src/modules/user/notification-tokens/types.ts)
- [model.ts](../../../src/modules/user/notification-tokens/utils.ts)
- [model.ts](../../../src/modules/user/notification-tokens/validation.ts)
- [model.ts](../../../src/modules/user/notification-tokens/cache.ts)
- [model.ts](../../../src/modules/user/notification-tokens/email.ts)
- [model.ts](../../../src/modules/user/notification-tokens/sms.ts)
- [model.ts](../../../src/modules/user/notification-tokens/push.ts)
- [model.ts](../../../src/modules/user/notification-tokens/webhook.ts)
- [model.ts](../../../src/modules/user/notification-tokens/queue.ts)
- [model.ts](../../../src/modules/user/notification-tokens/consumer.ts)
- [model.ts](../../../src/modules/user/notification-tokens/producer.ts)
- [model.ts](../../../src/modules/user/notification-tokens/factory.ts)
- [model.ts](../../../src/modules/user/notification-tokens/types.ts)
- [model.ts](../../../src/modules/user/notification-tokens/utils.ts)
- [model.ts](../../../src/modules/user/notification-tokens/validation.ts)
- [model.ts](../../../src/modules/user/notification-tokens/cache.ts)
- [model.ts](../../../src/modules/user/notification-tokens/email.ts)
- [model.ts](../../../src/modules/user/notification-tokens/sms.ts)
- [model.ts](../../../src/modules/user/notification-tokens/push.ts)
- [model.ts](../../../src/modules/user/notification-tokens/webhook.ts)
- [model.ts](../../../src/modules/user/notification-tokens/queue.ts)
- [model.ts](../../../src/modules/user/notification-tokens/consumer.ts)
- [model.ts](../../../src/modules/user/notification-tokens/producer.ts)
- [model.ts](../../../src/modules/user/notification-tokens/factory.ts)
- [model.ts](../../../src/modules/user/notification-tokens/types.ts)
- [model.ts](../../../src/modules/user/notification-tokens/utils.ts)
- [model.ts](../../../src/modules/user/notification-tokens/validation.ts)
- [model.ts](../../../src/modules/user/notification-tokens/cache.ts)
- [model.ts](../../../src/modules/user/notification-tokens/email.ts)
- [model.ts](../../../src/modules/user/notification-tokens/sms.ts)
- [model.ts](../../../src/modules/user/notification-tokens/push.ts)
- [model.ts](../../../src/modules/user/notification-tokens/webhook.ts)
- [model.ts](../../../src/modules/user/notification-tokens/queue.ts)
- [model.ts](../../../src/modules/user/notification-tokens/consumer.ts)
- [model.ts](../../../src/modules/user/notification-tokens/producer.ts)
- [model.ts](../../../src/modules/user/notification-tokens/factory.ts)
......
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

This document describes the core database entities and their relationships in the LAL platform. It covers the User entity (including profile, authentication, preferences), Match, Conversation, Message, Notification, and Role entities. For each entity, we define fields, data types, constraints, and validation rules. We explain relationships, foreign keys, referential integrity, and lifecycle/cascading behavior. We also provide usage patterns, common queries, and operational guidance grounded in the repository’s models and supporting constants.

## Project Structure

The core entities are implemented as TypeORM entities under the src/modules directory, grouped by domain (user, match, chat, notification, role). Supporting enumerations and constants are located under src/constants.ts and module-specific enums. Migrations define initial roles and indexes.

```mermaid
graph TB
subgraph "User Domain"
U["User<br/>users"]
UP["UserProfile<br/>user_profiles"]
DP["DatingPreference<br/>dating_preferences"]
LP["LifestylePreference<br/>lifestyle_preferences"]
INT["Interest<br/>interests"]
LANG["Language<br/>languages"]
R["Role<br/>roles"]
end
subgraph "Communication Domain"
M["Match<br/>matches"]
C["Conversation<br/>conversations"]
MSG["Message<br/>messages"]
N["Notification<br/>notifications"]
end
U --> R
UP --> U
DP --> U
LP --> U
U <- --> INT
U <- --> LANG
M --> U
C --> U
MSG --> C
MSG --> U
N --> U
```

**Diagram sources**

- [model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [model.ts:6-47](../../../src/modules/user-profile/model.ts#L6-L47)
- [model.ts:17-37](../../../src/modules/dating-preference/model.ts#L17-L37)
- [model.ts:6-26](../../../src/modules/lifestyle-preference/model.ts#L6-L26)
- [model.ts:4-14](../../../src/modules/interest/model.ts#L4-L14)
- [model.ts:4-14](../../../src/modules/language/model.ts#L4-L14)
- [model.ts:3-10](../../../src/modules/role/model.ts#L3-L10)
- [model.ts:12-29](../../../src/modules/match/model.ts#L12-L29)
- [model.ts:13-36](../../../src/modules/chat/conversation/model.ts#L13-L36)
- [model.ts:6-44](../../../src/modules/chat/message/model.ts#L6-L44)
- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)

**Section sources**

- [model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [model.ts:6-47](../../../src/modules/user-profile/model.ts#L6-L47)
- [model.ts:17-37](../../../src/modules/dating-preference/model.ts#L17-L37)
- [model.ts:6-26](../../../src/modules/lifestyle-preference/model.ts#L6-L26)
- [model.ts:4-14](../../../src/modules/interest/model.ts#L4-L14)
- [model.ts:4-14](../../../src/modules/language/model.ts#L4-L14)
- [model.ts:3-10](../../../src/modules/role/model.ts#L3-L10)
- [model.ts:12-29](../../../src/modules/match/model.ts#L12-L29)
- [model.ts:13-36](../../../src/modules/chat/conversation/model.ts#L13-L36)
- [model.ts:6-44](../../../src/modules/chat/message/model.ts#L6-L44)
- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)

## Core Components

### User

- Purpose: Core identity and authentication record for each person.
- Fields and constraints:
  - id: UUID, primary key
  - fullName: varchar(32), required
  - email: text, unique, required
  - passwordHash: text, nullable
  - authType: varchar(32), required
  - appleSub: varchar(255), unique, nullable
  - country, city, state: varchar(32), nullable
  - isOnboarded: boolean, default false
  - isVerified: boolean, default false
  - isSuspended: boolean, default false
  - isProfileViewNotificationEnabled, isLikeNotificationEnabled, isMatchNotificationEnabled, isMessageNotificationEnabled, isSubscriptionNotificationEnabled: booleans, default true
  - createdAt: timestamptz, created automatically
  - role_id: integer, foreign key to roles.id (not null)
  - interests: many-to-many via user_interests
  - languages: many-to-many via user_languages
- Relationships:
  - Belongs to Role (many-to-one)
  - Many-to-many with Interest and Language
- Lifecycle and cascades:
  - Interests and languages configured with cascade on the join-side ManyToMany
  - Role is referenced but not cascaded here; referential integrity enforced by foreign key
- Validation rules:
  - Unique constraints on email, appleSub
  - Role must exist (foreign key constraint)
- Usage patterns:
  - Create user with role and optional auth provider identifiers
  - Attach interests and languages during onboarding
  - Toggle notification preferences per user

**Section sources**

- [model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [model.ts:3-10](../../../src/modules/role/model.ts#L3-L10)
- [model.ts:4-14](../../../src/modules/interest/model.ts#L4-L14)
- [model.ts:4-14](../../../src/modules/language/model.ts#L4-L14)

### UserProfile

- Purpose: Extended profile details linked one-to-one to User.
- Fields and constraints:
  - id: UUID, primary key
  - user_id: UUID, unique, foreign key to users.id with cascade
  - bio: text
  - height: number, nullable
  - unit: varchar(32), nullable
  - dateOfBirth: date
  - occupation: varchar(32)
  - gender: enum from GenderEnum
  - bodyType: enum, nullable
  - relationshipStatus: enum, nullable
  - childrenPreference: enum, nullable
- Relationships:
  - OneToOne with User (onDelete: CASCADE)
- Validation rules:
  - Unique constraint on user_id
- Usage patterns:
  - Create profile after user creation
  - Update profile fields independently of core account

**Section sources**

- [model.ts:6-47](../../../src/modules/user-profile/model.ts#L6-L47)
- [constants.ts:10-16](../../../src/constants.ts#L10-L16)

### DatingPreference

- Purpose: Stores matching preferences (age range, orientation, intent).
- Fields and constraints:
  - id: UUID, primary key
  - user_id: UUID, unique, foreign key to users.id with cascade
  - minAge: integer
  - maxAge: integer
  - interestedIn: enum
  - lookingFor: enum
- Validation rules:
  - Enforced via CHECK constraints: age range 18–100 and minAge ≤ maxAge
- Relationships:
  - OneToOne with User (onDelete: CASCADE)
- Usage patterns:
  - Set preferences during onboarding or update later
  - Use for discovery and recommendation filtering

**Section sources**

- [model.ts:17-37](../../../src/modules/dating-preference/model.ts#L17-L37)

### LifestylePreference

- Purpose: Captures lifestyle choices impacting compatibility.
- Fields and constraints:
  - id: UUID, primary key
  - user_id: UUID, unique, foreign key to users.id with cascade
  - smoking: enum, nullable
  - politicalViews: enum, nullable
  - diet: enum, nullable
  - workoutRoutine: enum, nullable
- Relationships:
  - OneToOne with User (onDelete: CASCADE)
- Usage patterns:
  - Optional; collected to refine matches

**Section sources**

- [model.ts:6-26](../../../src/modules/lifestyle-preference/model.ts#L6-L26)

### Interest

- Purpose: Tagging system for user interests.
- Fields and constraints:
  - id: UUID, primary key
  - name: unique, required
- Relationships:
  - Many-to-many with User via user_interests
- Usage patterns:
  - Create predefined interests and assign to users

**Section sources**

- [model.ts:4-14](../../../src/modules/interest/model.ts#L4-L14)

### Language

- Purpose: Multilingual capability tagging.
- Fields and constraints:
  - id: UUID, primary key
  - name: unique, required
- Relationships:
  - Many-to-many with User via user_languages
- Usage patterns:
  - Assign languages to users for communication preferences

**Section sources**

- [model.ts:4-14](../../../src/modules/language/model.ts#L4-L14)

### Role

- Purpose: Authorization and access control.
- Fields and constraints:
  - id: integer, primary key
  - name: unique, required
- Usage patterns:
  - Users belong to a role; migrations insert ADMIN and USER roles

**Section sources**

- [model.ts:3-10](../../../src/modules/role/model.ts#L3-L10)
- [1768558636088-InsertDefaultRoles.ts:4-11](../../../migrations/1768558636088-InsertDefaultRoles.ts#L4-L11)

### Match

- Purpose: Records compatible pairs.
- Fields and constraints:
  - id: UUID, primary key
  - user1_id: UUID, foreign key to users.id with cascade
  - user2_id: UUID, foreign key to users.id with cascade
  - matched_at: timestamptz
- Constraints:
  - CHECK ensuring user1_id ≠ user2_id
  - UNIQUE composite index on user1, user2
- Relationships:
  - ManyToOne to User (both directions)
- Lifecycle:
  - Cascade deletes on user removal
- Usage patterns:
  - Create when two users match
  - Query matches for a user

**Section sources**

- [model.ts:12-29](../../../src/modules/match/model.ts#L12-L29)

### Conversation

- Purpose: Encapsulates a 1-on-1 chat channel between users.
- Fields and constraints:
  - id: UUID, primary key
  - user_1_id: UUID, foreign key to users.id with cascade
  - user_2_id: UUID, foreign key to users.id with cascade
  - user1ChatClearedAt: timestamptz, nullable
  - user2ChatClearedAt: timestamptz, nullable
  - created_at: timestamptz
- Constraints:
  - CHECK ensuring user_1_id ≠ user_2_id
  - UNIQUE on user1, user2
- Relationships:
  - ManyToOne to User (both directions)
- Lifecycle:
  - Cascade deletes on user removal
- Usage patterns:
  - Create when initiating a chat
  - Track per-user clear timestamps

**Section sources**

- [model.ts:13-36](../../../src/modules/chat/conversation/model.ts#L13-L36)

### Message

- Purpose: Individual messages within a conversation.
- Fields and constraints:
  - id: UUID, primary key
  - conversation_id: UUID, foreign key to conversations.id with cascade
  - sender_id: UUID, foreign key to users.id with cascade
  - receiver_id: UUID, foreign key to users.id with cascade
  - message: text, nullable
  - media: text, nullable
  - type: enum MessageType (TEXT, IMAGE, AUDIO, VIDEO)
  - status: enum MessageStatus (SENT, DELIVERED, SEEN)
  - seen_at: timestamptz, nullable
  - created_at: timestamptz
- Relationships:
  - ManyToOne to Conversation, User (sender), User (receiver)
- Lifecycle:
  - Cascade deletes on user/conversation removal
- Usage patterns:
  - Send text or media messages
  - Update status and seen timestamps

**Section sources**

- [model.ts:6-44](../../../src/modules/chat/message/model.ts#L6-L44)
- [enums.ts:1-12](../../../src/modules/chat/message/enums.ts#L1-L12)

### Notification

- Purpose: System alerts and user-to-user notifications.
- Fields and constraints:
  - id: UUID, primary key
  - recipient_id: UUID, foreign key to users.id with cascade
  - sender_id: UUID, foreign key to users.id with cascade (nullable)
  - title: varchar(32)
  - description: text
  - type: enum NotificationType
  - is_read: boolean, default false
  - created_at: timestamptz
  - read_at: timestamp, nullable
- Relationships:
  - ManyToOne to User (recipient), ManyToOne to User (sender, optional)
- Usage patterns:
  - Create for profile views, likes, matches, messages, subscriptions
  - Mark as read when opened

**Section sources**

- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)
- [constants.ts:18-24](../../../src/constants.ts#L18-L24)

## Architecture Overview

The entities form a cohesive relational model:

- Users own profiles, preferences, and relationships (matches, conversations, messages, notifications).
- Roles govern authorization.
- Interests and languages are shared tag entities linked via many-to-many tables.
- Conversations group messages; matches connect users.

```mermaid
erDiagram
ROLES {
int id PK
string name UK
}
USERS {
uuid id PK
string full_name
text email UK
text password_hash
string auth_type
string apple_sub UK
string country
string city
string state
boolean is_onboarded
boolean is_verified
boolean is_suspended
boolean is_profile_view_notification_enabled
boolean is_like_notification_enabled
boolean is_match_notification_enabled
boolean is_message_notification_enabled
boolean is_subscription_notification_enabled
timestamptz created_at
int role_id FK
}
USER_PROFILES {
uuid id PK
uuid user_id UK FK
text bio
number height
string unit
date date_of_birth
string occupation
enum gender
enum body_type
enum relationship_status
enum children_preference
}
DATING_PREFERENCES {
uuid id PK
uuid user_id UK FK
number min_age
number max_age
enum interested_in
enum looking_for
}
LIFESTYLE_PREFERENCES {
uuid id PK
uuid user_id UK FK
enum smoking
enum political_views
enum diet
enum workout_routine
}
INTERESTS {
uuid id PK
string name UK
}
LANGUAGES {
uuid id PK
string name UK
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
timestamptz user1_chat_cleared_at
timestamptz user2_chat_cleared_at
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
string title
text description
enum type
boolean is_read
timestamptz created_at
timestamp read_at
}
USERS }o--|| ROLES : "has role"
USER_PROFILES }o--|| USERS : "belongs to"
DATING_PREFERENCES }o--|| USERS : "belongs to"
LIFESTYLE_PREFERENCES }o--|| USERS : "belongs to"
USERS }o|--o{ INTERESTS : "has"
USERS }o|--o{ LANGUAGES : "speaks"
MATCHES }o--|| USERS : "user1"
MATCHES }o--|| USERS : "user2"
CONVERSATIONS }o--|| USERS : "user1"
CONVERSATIONS }o--|| USERS : "user2"
MESSAGES }o--|| CONVERSATIONS : "in"
MESSAGES }o--|| USERS : "sender"
MESSAGES }o--|| USERS : "receiver"
NOTIFICATIONS }o--|| USERS : "recipient"
NOTIFICATIONS }o--o{ USERS : "sender"
```

**Diagram sources**

- [model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [model.ts:6-47](../../../src/modules/user-profile/model.ts#L6-L47)
- [model.ts:17-37](../../../src/modules/dating-preference/model.ts#L17-L37)
- [model.ts:6-26](../../../src/modules/lifestyle-preference/model.ts#L6-L26)
- [model.ts:4-14](../../../src/modules/interest/model.ts#L4-L14)
- [model.ts:4-14](../../../src/modules/language/model.ts#L4-L14)
- [model.ts:3-10](../../../src/modules/role/model.ts#L3-L10)
- [model.ts:12-29](../../../src/modules/match/model.ts#L12-L29)
- [model.ts:13-36](../../../src/modules/chat/conversation/model.ts#L13-L36)
- [model.ts:6-44](../../../src/modules/chat/message/model.ts#L6-L44)
- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)

## Detailed Component Analysis

### User Entity Analysis

- Data model highlights:
  - Strong separation of authentication (email/password hash, auth type, Apple subscription) and profile (linked via UserProfile).
  - Notification toggles per event type.
  - Role assignment for authorization.
- Relationships:
  - One-to-one with UserProfile
  - One-to-one with DatingPreference and LifestylePreference
  - Many-to-many with Interest and Language
  - Many-to-one with Role
- Cascading:
  - Interests and languages configured with cascade on join sides.
- Validation:
  - Unique email and Apple subscription identifiers.
  - Role presence enforced by foreign key.

```mermaid
classDiagram
class Role {
+number id
+string name
}
class User {
+string id
+string fullName
+string email
+string passwordHash
+string authType
+string appleSub
+string country
+string city
+string state
+boolean isOnboarded
+boolean isVerified
+boolean isSuspended
+boolean isProfileViewNotificationEnabled
+boolean isLikeNotificationEnabled
+boolean isMatchNotificationEnabled
+boolean isMessageNotificationEnabled
+boolean isSubscriptionNotificationEnabled
+Date createdAt
+Role role
}
class UserProfile {
+string id
+string bio
+number height
+string unit
+Date dateOfBirth
+string occupation
+GenderEnum gender
+BodyTypeEnum bodyType
+RelationshipStatusEnum relationshipStatus
+ChildrenEnum childrenPreference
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
class Interest {
+string id
+string name
}
class Language {
+string id
+string name
}
User --> Role : "belongs to"
UserProfile --> User : "belongs to"
DatingPreference --> User : "belongs to"
LifestylePreference --> User : "belongs to"
User --> Interest : "has many"
User --> Language : "has many"
```

**Diagram sources**

- [model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [model.ts:6-47](../../../src/modules/user-profile/model.ts#L6-L47)
- [model.ts:17-37](../../../src/modules/dating-preference/model.ts#L17-L37)
- [model.ts:6-26](../../../src/modules/lifestyle-preference/model.ts#L6-L26)
- [model.ts:4-14](../../../src/modules/interest/model.ts#L4-L14)
- [model.ts:4-14](../../../src/modules/language/model.ts#L4-L14)
- [model.ts:3-10](../../../src/modules/role/model.ts#L3-L10)

**Section sources**

- [model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [model.ts:6-47](../../../src/modules/user-profile/model.ts#L6-L47)
- [model.ts:17-37](../../../src/modules/dating-preference/model.ts#L17-L37)
- [model.ts:6-26](../../../src/modules/lifestyle-preference/model.ts#L6-L26)
- [model.ts:4-14](../../../src/modules/interest/model.ts#L4-L14)
- [model.ts:4-14](../../../src/modules/language/model.ts#L4-L14)
- [model.ts:3-10](../../../src/modules/role/model.ts#L3-L10)

### Match Entity Analysis

- Purpose and constraints:
  - Prevent self-matching via CHECK
  - Unique pair via composite unique index
- Lifecycle:
  - Cascade delete on user removal maintains referential integrity
- Typical usage:
  - After mutual interest, create a Match record
  - Query matches for a user to power discovery UI

```mermaid
sequenceDiagram
participant S as "Service"
participant Repo as "Repository"
participant DB as "Database"
S->>Repo : "createMatch(user1Id, user2Id)"
Repo->>DB : "INSERT INTO matches (user1_id, user2_id)"
DB-->>Repo : "id, matched_at"
Repo-->>S : "Match"
S-->>S : "Emit match event / create conversation"
```

**Diagram sources**

- [model.ts:12-29](../../../src/modules/match/model.ts#L12-L29)

**Section sources**

- [model.ts:12-29](../../../src/modules/match/model.ts#L12-L29)

### Conversation and Message Entities Analysis

- Conversation:
  - Unique pair constraint prevents duplicates
  - Per-user clear timestamps enable selective chat history visibility
- Message:
  - Supports text and media with explicit type and status
  - Status progression (sent → delivered → seen) tracked
- Relationships:
  - Messages belong to a single Conversation and involve two Users (sender/receiver)
- Lifecycle:
  - Cascade deletes on user/conversation removal

```mermaid
sequenceDiagram
participant Client as "Client"
participant ConvSvc as "Conversation Service"
participant MsgSvc as "Message Service"
participant Repo as "Repository"
participant DB as "Database"
Client->>ConvSvc : "Create Conversation(user1, user2)"
ConvSvc->>Repo : "Save Conversation"
Repo->>DB : "INSERT conversations"
DB-->>Repo : "Conversation"
Repo-->>ConvSvc : "Conversation"
Client->>MsgSvc : "Send Message(conversationId, senderId, receiverId, payload)"
MsgSvc->>Repo : "Save Message"
Repo->>DB : "INSERT messages"
DB-->>Repo : "Message"
Repo-->>MsgSvc : "Message"
MsgSvc-->>Client : "Message"
```

**Diagram sources**

- [model.ts:13-36](../../../src/modules/chat/conversation/model.ts#L13-L36)
- [model.ts:6-44](../../../src/modules/chat/message/model.ts#L6-L44)
- [enums.ts:1-12](../../../src/modules/chat/message/enums.ts#L1-L12)

**Section sources**

- [model.ts:13-36](../../../src/modules/chat/conversation/model.ts#L13-L36)
- [model.ts:6-44](../../../src/modules/chat/message/model.ts#L6-L44)
- [enums.ts:1-12](../../../src/modules/chat/message/enums.ts#L1-L12)

### Notification Entity Analysis

- Fields:
  - Recipient and optional sender
  - Title, description, type (profile_view, like, match, message, subscription)
  - Read state with timestamps
- Relationships:
  - ManyToOne to User for recipient and sender
- Usage:
  - Emit notifications for system and peer events
  - Mark as read upon user action

```mermaid
flowchart TD
Start(["Create Notification"]) --> SetRecipient["Set recipient_id"]
SetRecipient --> SetSender{"Has sender?"}
SetSender --> |Yes| SetSenderVal["Set sender_id"]
SetSender --> |No| SkipSender["Leave sender_id NULL"]
SetSenderVal --> SetType["Set type (PROFILE_VIEW/LIKE/MATCH/MESSAGE/SUBSCRIPTION)"]
SkipSender --> SetType
SetType --> Persist["Persist to notifications"]
Persist --> End(["Done"])
```

**Diagram sources**

- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)
- [constants.ts:18-24](../../../src/constants.ts#L18-L24)

**Section sources**

- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)
- [constants.ts:18-24](../../../src/constants.ts#L18-L24)

### Role Entity Analysis

- Purpose:
  - Authorization backbone; users belong to a role
- Defaults:
  - Migrations insert ADMIN and USER roles

```mermaid
classDiagram
class Role {
+number id
+string name
}
class User {
+string id
+Role role
}
User --> Role : "belongs to"
```

**Diagram sources**

- [model.ts:3-10](../../../src/modules/role/model.ts#L3-L10)
- [model.ts:74-76](../../../src/modules/user/model.ts#L74-L76)
- [1768558636088-InsertDefaultRoles.ts:4-11](../../../migrations/1768558636088-InsertDefaultRoles.ts#L4-L11)

**Section sources**

- [model.ts:3-10](../../../src/modules/role/model.ts#L3-L10)
- [model.ts:74-76](../../../src/modules/user/model.ts#L74-L76)
- [1768558636088-InsertDefaultRoles.ts:4-11](../../../migrations/1768558636088-InsertDefaultRoles.ts#L4-L11)

## Dependency Analysis

- Internal dependencies:
  - User depends on Role, UserProfile, DatingPreference, LifestylePreference, Interest, Language
  - Match and Conversation depend on User
  - Message depends on Conversation and User (sender/receiver)
  - Notification depends on User (recipient/sender)
- External dependencies:
  - Enumerations from constants and module enums
- Referential integrity:
  - Foreign keys enforce relationships; cascade deletes applied where appropriate

```mermaid
graph LR
Role --> User
User --> UserProfile
User --> DatingPreference
User --> LifestylePreference
User <- --> Interest
User <- --> Language
User --> Match
User --> Conversation
Conversation --> Message
User --> Message
User --> Notification
```

**Diagram sources**

- [model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [model.ts:6-47](../../../src/modules/user-profile/model.ts#L6-L47)
- [model.ts:17-37](../../../src/modules/dating-preference/model.ts#L17-L37)
- [model.ts:6-26](../../../src/modules/lifestyle-preference/model.ts#L6-L26)
- [model.ts:4-14](../../../src/modules/interest/model.ts#L4-L14)
- [model.ts:4-14](../../../src/modules/language/model.ts#L4-L14)
- [model.ts:12-29](../../../src/modules/match/model.ts#L12-L29)
- [model.ts:13-36](../../../src/modules/chat/conversation/model.ts#L13-L36)
- [model.ts:6-44](../../../src/modules/chat/message/model.ts#L6-L44)
- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)

**Section sources**

- [model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [model.ts:6-47](../../../src/modules/user-profile/model.ts#L6-L47)
- [model.ts:17-37](../../../src/modules/dating-preference/model.ts#L17-L37)
- [model.ts:6-26](../../../src/modules/lifestyle-preference/model.ts#L6-L26)
- [model.ts:4-14](../../../src/modules/interest/model.ts#L4-L14)
- [model.ts:4-14](../../../src/modules/language/model.ts#L4-L14)
- [model.ts:12-29](../../../src/modules/match/model.ts#L12-L29)
- [model.ts:13-36](../../../src/modules/chat/conversation/model.ts#L13-L36)
- [model.ts:6-44](../../../src/modules/chat/message/model.ts#L6-L44)
- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)

## Performance Considerations

- Indexes and uniqueness:
  - Unique indexes on user pairs for matches and conversations reduce duplicate creation overhead.
  - Unique constraints on user_id for profiles and preferences ensure fast lookups.
- Cascading:
  - Cascade deletes on user-related entities simplify cleanup but can trigger cascades; monitor during bulk deletions.
- Enums:
  - Using enums reduces storage and improves query performance compared to arbitrary strings.
- Notifications:
  - Separate sender and recipient fields support efficient filtering and delivery channels.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Duplicate matches or conversations:
  - Ensure unique constraints are respected; handle unique violation errors when creating pairs.
- Orphaned records after user deletion:
  - Verify cascade deletes are functioning; confirm foreign keys are set up correctly.
- Notification delivery:
  - Confirm recipient exists; sender may be optional; ensure type aligns with NotificationType.
- Preference validation failures:
  - Age boundaries and minAge ≤ maxAge are enforced by CHECK constraints; adjust inputs accordingly.

**Section sources**

- [model.ts:12-29](../../../src/modules/match/model.ts#L12-L29)
- [model.ts:13-36](../../../src/modules/chat/conversation/model.ts#L13-L36)
- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)
- [model.ts:17-37](../../../src/modules/dating-preference/model.ts#L17-L37)

## Conclusion

The LAL platform’s core entities form a robust relational model centered on User, with complementary profile, preference, communication, and authorization constructs. Constraints and enums ensure data integrity, while cascading and foreign keys maintain referential integrity. The documented relationships and lifecycle behaviors provide a strong foundation for building features like matching, messaging, and notifications.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Field Reference Summary

- User
  - Identity: fullName, email, authType, appleSub
  - Security: passwordHash
  - Location: country, city, state
  - Lifecycle: isOnboarded, isVerified, isSuspended
  - Preferences: notification toggles
  - Metadata: createdAt
  - Relationships: role, interests, languages
- UserProfile
  - Personal: bio, dateOfBirth, occupation
  - Physical: height, unit, gender, bodyType
  - Social: relationshipStatus, childrenPreference
- DatingPreference
  - Age: minAge, maxAge
  - Orientation/intent: interestedIn, lookingFor
- LifestylePreference
  - Smoking, politicalViews, diet, workoutRoutine
- Role
  - name (unique)
- Match
  - user1, user2, matchedAt
- Conversation
  - user1, user2, userXChatClearedAt, createdAt
- Message
  - conversation, sender, receiver, message/media, type, status, seenAt, createdAt
- Notification
  - recipient, sender?, title, description, type, isRead, createdAt, readAt

**Section sources**

- [model.ts:18-93](../../../src/modules/user/model.ts#L18-L93)
- [model.ts:6-47](../../../src/modules/user-profile/model.ts#L6-L47)
- [model.ts:17-37](../../../src/modules/dating-preference/model.ts#L17-L37)
- [model.ts:6-26](../../../src/modules/lifestyle-preference/model.ts#L6-L26)
- [model.ts:3-10](../../../src/modules/role/model.ts#L3-L10)
- [model.ts:12-29](../../../src/modules/match/model.ts#L12-L29)
- [model.ts:13-36](../../../src/modules/chat/conversation/model.ts#L13-L36)
- [model.ts:6-44](../../../src/modules/chat/message/model.ts#L6-L44)
- [model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)
