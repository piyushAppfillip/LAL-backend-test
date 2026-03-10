# Core Entities

<cite>
**Referenced Files in This Document**
- [model.ts](file://src/modules/user/model.ts)
- [dto.ts](file://src/modules/user/dto.ts)
- [enums.ts](file://src/modules/user/enums.ts)
- [model.ts](file://src/modules/match/model.ts)
- [model.ts](file://src/modules/user-profile/model.ts)
- [enums.ts](file://src/modules/user-profile/enums.ts)
- [model.ts](file://src/modules/user-photo/model.ts)
- [model.ts](file://src/modules/role/model.ts)
- [model.ts](file://src/modules/interest/model.ts)
- [model.ts](file://src/modules/language/model.ts)
- [constants.ts](file://src/constants.ts)
- [1768558636088-InsertDefaultRoles.ts](file://migrations/1768558636088-InsertDefaultRoles.ts)
- [1768908760771-AddIndexesToUserRelations.ts](file://migrations/1768908760771-AddIndexesToUserRelations.ts)
- [model.ts](file://src/modules/reaction/model.ts)
- [model.ts](file://src/modules/dating-preference/model.ts)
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
This document describes the core data model for the Look-A-Like Match platform. It focuses on the User, Match, UserProfile, UserPhoto, and Role entities, along with supporting entities and constraints. It explains field definitions, data types, constraints, relationships, validation rules, indexing strategies, and performance considerations for frequently accessed fields.

## Project Structure
The core entities are implemented as TypeORM entities under the src/modules directory, with supporting enums and constants. Migrations define initial roles and optional indexes for user relations.

```mermaid
graph TB
subgraph "Core Entities"
U["User<br/>users"]
R["Role<br/>roles"]
UP["UserProfile<br/>user_profiles"]
UPH["UserPhoto<br/>user_photos"]
M["Match<br/>matches"]
I["Interest<br/>interests"]
L["Language<br/>languages"]
end
U --> R
U -- "many-to-many" --> I
U -- "many-to-many" --> L
UP --> U
UPH --> U
M --> U
M --> U
```

**Diagram sources**
- [model.ts](file://src/modules/user/model.ts#L19-L84)
- [model.ts](file://src/modules/role/model.ts#L3-L10)
- [model.ts](file://src/modules/user-profile/model.ts#L6-L47)
- [model.ts](file://src/modules/user-photo/model.ts#L4-L21)
- [model.ts](file://src/modules/match/model.ts#L12-L29)
- [model.ts](file://src/modules/interest/model.ts#L4-L14)
- [model.ts](file://src/modules/language/model.ts#L4-L14)

**Section sources**
- [model.ts](file://src/modules/user/model.ts#L19-L84)
- [model.ts](file://src/modules/role/model.ts#L3-L10)
- [model.ts](file://src/modules/user-profile/model.ts#L6-L47)
- [model.ts](file://src/modules/user-photo/model.ts#L4-L21)
- [model.ts](file://src/modules/match/model.ts#L12-L29)
- [model.ts](file://src/modules/interest/model.ts#L4-L14)
- [model.ts](file://src/modules/language/model.ts#L4-L14)

## Core Components
This section documents each core entity’s structure, fields, constraints, and relationships.

- User
  - Purpose: Represents platform users, including profile metadata, authentication method, location, verification, and notifications.
  - Primary key: id (UUID)
  - Foreign keys: role_id -> Role.id
  - Many-to-many relationships: interests via user_interests, languages via user_languages
  - Notable constraints:
    - Unique email
    - Defaults for onboarded, verified, suspended, and notification flags
    - Optional password hash for non-native auth
  - Lifecycle fields: created_at (timestamp)
  - Validation rules (DTO):
    - LocationDTO enforces non-empty country and validates string types
    - ProfileDTO enforces non-empty bio length and date of birth format
    - GenderEnum restricted set
    - Interests array validated and normalized

- Match
  - Purpose: Records a confirmed pairing between two users.
  - Primary key: id (UUID)
  - Foreign keys: user1_id -> User.id, user2_id -> User.id
  - Constraints:
    - Self-pairing prohibited via check constraint
    - Unique composite index on user1, user2
  - Lifecycle fields: matched_at (timestamp)

- UserProfile
  - Purpose: Stores detailed demographic and preference-related attributes per user.
  - Primary key: id (UUID)
  - Foreign key: user_id -> User.id (one-to-one, cascade delete)
  - Enums: gender, bodyType, relationshipStatus, childrenPreference
  - Constraints:
    - Non-null date of birth and occupation
    - Optional height and unit
  - Notes: Height unit is supported but stored separately; conversion helpers exist in constants

- UserPhoto
  - Purpose: Manages user photos with S3 storage metadata and verification flags.
  - Primary key: id (UUID)
  - Foreign key: user_id -> User.id (cascade delete)
  - Flags: is_primary, is_verified
  - Fields: s3_key (object key)

- Role
  - Purpose: Authorization and access control classification.
  - Primary key: id (integer)
  - Unique constraint: name
  - Initial roles inserted by migration: ADMIN, USER

**Section sources**
- [model.ts](file://src/modules/user/model.ts#L19-L84)
- [dto.ts](file://src/modules/user/dto.ts#L18-L70)
- [constants.ts](file://src/constants.ts#L8-L14)
- [model.ts](file://src/modules/match/model.ts#L12-L29)
- [model.ts](file://src/modules/user-profile/model.ts#L6-L47)
- [enums.ts](file://src/modules/user-profile/enums.ts#L1-L31)
- [model.ts](file://src/modules/user-photo/model.ts#L4-L21)
- [model.ts](file://src/modules/role/model.ts#L3-L10)
- [1768558636088-InsertDefaultRoles.ts](file://migrations/1768558636088-InsertDefaultRoles.ts#L4-L11)

## Architecture Overview
The core entities form a cohesive relational model centered on User. User is linked to Role, has one UserProfile and zero or more UserPhotos, and participates in Matches as either user1 or user2. User also relates to Interest and Language via many-to-many tables.

```mermaid
erDiagram
ROLES {
int id PK
varchar name UK
}
USERS {
uuid id PK
varchar full_name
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
timestamp created_at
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
MATCHES {
uuid id PK
uuid user1_id FK
uuid user2_id FK
timestamp matched_at
}
INTERESTS {
uuid id PK
varchar name UK
}
LANGUAGES {
uuid id PK
varchar name UK
}
USERS ||--|| USER_PROFILES : "has one"
USERS ||--o{ USER_PHOTOS : "has many"
USERS ||--o{ MATCHES : "user1"
USERS ||--o{ MATCHES : "user2"
USERS }o--o{ INTERESTS : "interests"
USERS }o--o{ LANGUAGES : "languages"
USERS }o--|| ROLES : "has role"
```

**Diagram sources**
- [model.ts](file://src/modules/user/model.ts#L19-L84)
- [model.ts](file://src/modules/user-profile/model.ts#L6-L47)
- [model.ts](file://src/modules/user-photo/model.ts#L4-L21)
- [model.ts](file://src/modules/match/model.ts#L12-L29)
- [model.ts](file://src/modules/interest/model.ts#L4-L14)
- [model.ts](file://src/modules/language/model.ts#L4-L14)
- [model.ts](file://src/modules/role/model.ts#L3-L10)

## Detailed Component Analysis

### User Entity
- Identity and authentication
  - id: UUID primary key
  - fullName: string up to 32 characters
  - email: unique text
  - passwordHash: optional text for native auth
  - authType: string up to 32 characters
  - fcmToken: optional text for push notifications
- Location and profile
  - country, city, state: optional strings up to 32 characters
  - isOnboarded, isVerified, isSuspended: booleans with defaults
  - isProfileViewNotificationEnabled, isMatchNotificationEnabled: booleans with defaults
- Lifecycle
  - createdAt: timestamp
- Relationships
  - role: many-to-one to Role
  - interests: many-to-many via user_interests
  - languages: many-to-many via user_languages
- Validation
  - DTO enforces non-empty country and string trimming
  - Profile DTO enforces bio length and date of birth format
  - GenderEnum restricted set

```mermaid
classDiagram
class User {
+string id
+string fullName
+string email
+string passwordHash
+string authType
+string fcmToken
+string country
+string city
+string state
+boolean isOnboarded
+boolean isVerified
+boolean isSuspended
+boolean isProfileViewNotificationEnabled
+boolean isMatchNotificationEnabled
+Date createdAt
}
class Role {
+number id
+string name
}
User --> Role : "belongs to"
```

**Diagram sources**
- [model.ts](file://src/modules/user/model.ts#L19-L84)
- [model.ts](file://src/modules/role/model.ts#L3-L10)

**Section sources**
- [model.ts](file://src/modules/user/model.ts#L19-L84)
- [dto.ts](file://src/modules/user/dto.ts#L18-L70)
- [constants.ts](file://src/constants.ts#L8-L14)

### Match Entity
- Purpose: Store confirmed matches between two users.
- Constraints:
  - Self-pairing prevented via check constraint
  - Unique index on (user1, user2)
- Lifecycle: matchedAt timestamp

```mermaid
sequenceDiagram
participant S as "Service"
participant Repo as "MatchRepository"
participant DB as "Database"
S->>Repo : "createMatch(user1Id, user2Id)"
Repo->>DB : "INSERT INTO matches(user1_id, user2_id)"
DB-->>Repo : "id, matched_at"
Repo-->>S : "Match"
```

**Diagram sources**
- [model.ts](file://src/modules/match/model.ts#L12-L29)

**Section sources**
- [model.ts](file://src/modules/match/model.ts#L12-L29)

### UserProfile Entity
- Purpose: Detailed profile information and preferences.
- Enums:
  - GenderEnum: defined in constants
  - BodyTypeEnum, RelationshipStatusEnum, ChildrenEnum: defined in userProfile enums
- Constraints:
  - Non-null dateOfBirth and occupation
  - Optional height and unit
- Relationship: one-to-one with User via user_id

```mermaid
classDiagram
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
class User {
+string id
}
UserProfile --> User : "belongs to"
```

**Diagram sources**
- [model.ts](file://src/modules/user-profile/model.ts#L6-L47)
- [enums.ts](file://src/modules/user-profile/enums.ts#L1-L31)
- [constants.ts](file://src/constants.ts#L8-L14)

**Section sources**
- [model.ts](file://src/modules/user-profile/model.ts#L6-L47)
- [enums.ts](file://src/modules/user-profile/enums.ts#L1-L31)
- [constants.ts](file://src/constants.ts#L8-L14)

### UserPhoto Entity
- Purpose: Photo management with S3 key and verification flags.
- Flags: isPrimary, isVerified
- Relationship: belongs to User

```mermaid
classDiagram
class UserPhoto {
+string id
+string s3Key
+boolean isPrimary
+boolean isVerified
}
class User {
+string id
}
UserPhoto --> User : "belongs to"
```

**Diagram sources**
- [model.ts](file://src/modules/user-photo/model.ts#L4-L21)

**Section sources**
- [model.ts](file://src/modules/user-photo/model.ts#L4-L21)

### Role Entity
- Purpose: Authorization and access control.
- Constraints:
  - Unique name
- Initial roles: ADMIN, USER (inserted by migration)

```mermaid
classDiagram
class Role {
+number id
+string name UK
}
```

**Diagram sources**
- [model.ts](file://src/modules/role/model.ts#L3-L10)

**Section sources**
- [model.ts](file://src/modules/role/model.ts#L3-L10)
- [1768558636088-InsertDefaultRoles.ts](file://migrations/1768558636088-InsertDefaultRoles.ts#L4-L11)

### Supporting Entities and Relationships
- Interest and Language
  - Many-to-many with User via user_interests and user_languages
  - Names are unique
- DatingPreference (contextual)
  - One-to-one with User
  - Age range checks and enums for interested_in and looking_for
- Reaction (contextual)
  - Tracks match_score, reaction_type, status, and timestamps
  - Unique constraint on giver/receiver pair

```mermaid
classDiagram
class Interest {
+string id
+string name UK
}
class Language {
+string id
+string name UK
}
class User {
+string id
}
User "many" o--o "many" Interest
User "many" o--o "many" Language
```

**Diagram sources**
- [model.ts](file://src/modules/interest/model.ts#L4-L14)
- [model.ts](file://src/modules/language/model.ts#L4-L14)
- [model.ts](file://src/modules/user/model.ts#L70-L84)

**Section sources**
- [model.ts](file://src/modules/interest/model.ts#L4-L14)
- [model.ts](file://src/modules/language/model.ts#L4-L14)
- [model.ts](file://src/modules/user/model.ts#L70-L84)
- [model.ts](file://src/modules/dating-preference/model.ts#L13-L37)
- [model.ts](file://src/modules/reaction/model.ts#L14-L40)

## Dependency Analysis
- Coupling
  - User depends on Role (many-to-one)
  - User has many-to-many relationships with Interest and Language
  - UserProfile and UserPhoto depend on User (one-to-one and one-to-many)
  - Match depends on User twice (user1 and user2)
- Cohesion
  - Each entity encapsulates related fields and constraints
- Integrity
  - Unique constraints on email, role.name, interest.name, language.name
  - Cascade deletes on dependent relationships
  - Check constraints prevent invalid states (self-match, age ranges)

```mermaid
graph LR
Role --> User
Interest -.-> User
Language -.-> User
User --> UserProfile
User --> UserPhoto
User --> Match
User --> Match
```

**Diagram sources**
- [model.ts](file://src/modules/user/model.ts#L19-L84)
- [model.ts](file://src/modules/role/model.ts#L3-L10)
- [model.ts](file://src/modules/interest/model.ts#L4-L14)
- [model.ts](file://src/modules/language/model.ts#L4-L14)
- [model.ts](file://src/modules/user-profile/model.ts#L6-L47)
- [model.ts](file://src/modules/user-photo/model.ts#L4-L21)
- [model.ts](file://src/modules/match/model.ts#L12-L29)

**Section sources**
- [model.ts](file://src/modules/user/model.ts#L19-L84)
- [model.ts](file://src/modules/role/model.ts#L3-L10)
- [model.ts](file://src/modules/interest/model.ts#L4-L14)
- [model.ts](file://src/modules/language/model.ts#L4-L14)
- [model.ts](file://src/modules/user-profile/model.ts#L6-L47)
- [model.ts](file://src/modules/user-photo/model.ts#L4-L21)
- [model.ts](file://src/modules/match/model.ts#L12-L29)

## Performance Considerations
- Indexing strategies
  - Unique composite index on matches(user1, user2) prevents duplicates and supports fast lookups
  - Optional indexes for user_interests and user_languages are defined in migration scaffolding
- Frequently accessed fields
  - email (unique) and role_id are commonly used for authentication and authorization
  - created_at supports time-based queries for analytics and lifecycle events
- Cascading deletes
  - Dependent records (profiles, photos, matches) are removed when a user is deleted
- Enum storage
  - Enums reduce storage overhead and improve query performance compared to arbitrary strings
- Recommendations
  - Consider adding indexes on user_photos(user_id, is_primary) for primary photo retrieval
  - Monitor query patterns for user_interests and user_languages joins and add indexes accordingly

**Section sources**
- [model.ts](file://src/modules/match/model.ts#L12-L29)
- [1768908760771-AddIndexesToUserRelations.ts](file://migrations/1768908760771-AddIndexesToUserRelations.ts#L4-L44)
- [model.ts](file://src/modules/user/model.ts#L19-L84)

## Troubleshooting Guide
- Authentication and authorization
  - Ensure role.name uniqueness to avoid conflicts during role assignment
  - Verify that authType and passwordHash align with chosen authentication strategy
- Email uniqueness
  - Duplicate emails will fail inserts; normalize casing if applicable
- Match creation
  - Self-matches are prevented by check constraint; verify user1_id != user2_id
  - Unique index on (user1, user2) prevents duplicate matches
- Profile and photo integrity
  - UserProfile requires non-null dateOfBirth and occupation; ensure DTO validation passes
  - UserPhoto.s3Key must be present for valid uploads; isPrimary and isVerified flags should be managed carefully
- Enum validation
  - GenderEnum and other enums must match defined values; otherwise, insert/update will fail
- Age preferences
  - DatingPreference enforces min/max age bounds and min <= max; validate inputs before persistence

**Section sources**
- [model.ts](file://src/modules/role/model.ts#L3-L10)
- [model.ts](file://src/modules/user/model.ts#L19-L84)
- [model.ts](file://src/modules/match/model.ts#L12-L29)
- [model.ts](file://src/modules/user-profile/model.ts#L6-L47)
- [model.ts](file://src/modules/user-photo/model.ts#L4-L21)
- [model.ts](file://src/modules/dating-preference/model.ts#L13-L37)
- [constants.ts](file://src/constants.ts#L8-L14)

## Conclusion
The core data model centers on the User entity with clear relationships to Role, UserProfile, UserPhoto, and Match. Constraints and enums enforce data integrity, while indexes support efficient lookups. Validation rules in DTOs and check constraints protect against invalid states. The design supports scalable growth with cascading deletes and modular enums for preferences.