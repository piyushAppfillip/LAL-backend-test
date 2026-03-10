# Relational Entities

<cite>
**Referenced Files in This Document**
- [src/modules/user/model.ts](file://src/modules/user/model.ts)
- [src/modules/dating-preference/model.ts](file://src/modules/dating-preference/model.ts)
- [src/modules/dating-preference/enums.ts](file://src/modules/dating-preference/enums.ts)
- [src/modules/lifestyle-preference/model.ts](file://src/modules/lifestyle-preference/model.ts)
- [src/modules/lifestyle-preference/enums.ts](file://src/modules/lifestyle-preference/enums.ts)
- [src/modules/interest/model.ts](file://src/modules/interest/model.ts)
- [src/modules/reaction/model.ts](file://src/modules/reaction/model.ts)
- [src/modules/reaction/enums.ts](file://src/modules/reaction/enums.ts)
- [src/modules/notification/model.ts](file://src/modules/notification/model.ts)
- [src/constants.ts](file://src/constants.ts)
- [src/modules/prompt/model.ts](file://src/modules/prompt/model.ts)
- [src/modules/user-prompt/model.ts](file://src/modules/user-prompt/model.ts)
- [migrations/1768977983637-InsertInitialPrompts.ts](file://migrations/1768977983637-InsertInitialPrompts.ts)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts)
- [src/modules/dating-preference/repo.ts](file://src/modules/dating-preference/repo.ts)
- [src/modules/lifestyle-preference/repo.ts](file://src/modules/lifestyle-preference/repo.ts)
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
This document describes the relational entities that connect core user data with preferences, interactions, communications, and questionnaires. It focuses on:
- DatingPreference: romantic compatibility and matching criteria
- LifestylePreference: personal habits and lifestyle compatibility
- Interest: user hobbies and activities via a many-to-many relationship
- Reaction: user interactions and engagement tracking
- Notification: system alerts and user communications
- Prompt: questionnaire questions stored in multiple languages
- UserPrompt: a junction table linking users to prompts and answers

The document explains entity relationships, indexes and constraints, and demonstrates complex queries that combine these entities. It also highlights performance implications and best practices derived from the repository’s models, repositories, and migrations.

## Project Structure
The relevant entities are implemented as TypeORM entities under dedicated modules. Each module encapsulates:
- Model definition with decorators and relations
- Enums for enumerated fields
- Repository for persistence operations
- Optional migrations for initial data or indexes

```mermaid
graph TB
subgraph "Core"
U["User (users)"]
end
subgraph "Preferences"
DP["DatingPreference (dating_preferences)"]
LP["LifestylePreference (lifestyle_preferences)"]
I["Interest (interests)"]
end
subgraph "Engagement"
R["Reaction (reactions)"]
N["Notification (notifications)"]
end
subgraph "Questionnaire"
P["Prompt (prompts)"]
UP["UserPrompt (user_prompts)"]
end
U --> DP
U --> LP
U <- --> I
U --> R
U --> N
U --> UP
P --> UP
```

**Diagram sources**
- [src/modules/user/model.ts](file://src/modules/user/model.ts#L19-L85)
- [src/modules/dating-preference/model.ts](file://src/modules/dating-preference/model.ts#L17-L37)
- [src/modules/lifestyle-preference/model.ts](file://src/modules/lifestyle-preference/model.ts#L6-L26)
- [src/modules/interest/model.ts](file://src/modules/interest/model.ts#L4-L14)
- [src/modules/reaction/model.ts](file://src/modules/reaction/model.ts#L14-L40)
- [src/modules/notification/model.ts](file://src/modules/notification/model.ts#L12-L45)
- [src/modules/prompt/model.ts](file://src/modules/prompt/model.ts#L4-L23)
- [src/modules/user-prompt/model.ts](file://src/modules/user-prompt/model.ts#L6-L27)

**Section sources**
- [src/modules/user/model.ts](file://src/modules/user/model.ts#L19-L85)
- [src/modules/dating-preference/model.ts](file://src/modules/dating-preference/model.ts#L17-L37)
- [src/modules/lifestyle-preference/model.ts](file://src/modules/lifestyle-preference/model.ts#L6-L26)
- [src/modules/interest/model.ts](file://src/modules/interest/model.ts#L4-L14)
- [src/modules/reaction/model.ts](file://src/modules/reaction/model.ts#L14-L40)
- [src/modules/notification/model.ts](file://src/modules/notification/model.ts#L12-L45)
- [src/modules/prompt/model.ts](file://src/modules/prompt/model.ts#L4-L23)
- [src/modules/user-prompt/model.ts](file://src/modules/user-prompt/model.ts#L6-L27)

## Core Components
This section summarizes each entity’s purpose, primary keys, foreign keys, and constraints.

- DatingPreference
  - Purpose: Stores user’s romantic compatibility settings (min/max age, gender interest, relationship intent).
  - Keys and constraints:
    - Primary key: UUID id
    - Foreign key: user_id referencing users.id with cascade delete
    - Check constraints: min_age and max_age bounded and min_age ≤ max_age
  - Enumerations: InterestedInEnum, LookingForEnum

- LifestylePreference
  - Purpose: Stores user’s lifestyle choices (smoking, political views, diet, workout routine).
  - Keys and constraints:
    - Primary key: UUID id
    - Foreign key: user_id referencing users.id with cascade delete
    - Nullable enum fields

- Interest
  - Purpose: Hobby/activity taxonomy with many-to-many relationship to User.
  - Keys and constraints:
    - Primary key: UUID id
    - Unique constraint: name
    - Many-to-many with User via user_interests junction table

- Reaction
  - Purpose: Tracks user interactions (likes/dislikes), match score, and status.
  - Keys and constraints:
    - Primary key: UUID id
    - Foreign keys: reaction_giver_id and reaction_receiver_id both reference users.id with cascade delete
    - Unique constraint: (reaction_giver_id, reaction_receiver_id)
    - Check constraint: reaction_giver_id ≠ reaction_receiver_id
    - Enumerations: ReactionType, ReactionStatus

- Notification
  - Purpose: System alerts and user communications.
  - Keys and constraints:
    - Primary key: UUID id
    - Foreign keys: recipient_id and optional sender_id referencing users.id with cascade delete
    - Enumerations: NotificationType (PROFILE_VIEW, LIKE, MATCH, MESSAGE, SUBSCRIPTION)
    - Timestamps: created_at, optional read_at

- Prompt
  - Purpose: Questionnaire items in multiple languages.
  - Keys and constraints:
    - Primary key: UUID id
    - One-to-many with UserPrompt via userPrompts

- UserPrompt
  - Purpose: Junction table linking users to prompts and storing answers.
  - Keys and constraints:
    - Primary key: UUID id
    - Foreign keys: user_id and prompt_id referencing users.id and prompts.id with cascade delete
    - Unique constraint: (user, prompt)
    - Answer field: text

**Section sources**
- [src/modules/dating-preference/model.ts](file://src/modules/dating-preference/model.ts#L17-L37)
- [src/modules/dating-preference/enums.ts](file://src/modules/dating-preference/enums.ts#L1-L12)
- [src/modules/lifestyle-preference/model.ts](file://src/modules/lifestyle-preference/model.ts#L6-L26)
- [src/modules/lifestyle-preference/enums.ts](file://src/modules/lifestyle-preference/enums.ts#L1-L33)
- [src/modules/interest/model.ts](file://src/modules/interest/model.ts#L4-L14)
- [src/modules/reaction/model.ts](file://src/modules/reaction/model.ts#L14-L40)
- [src/modules/reaction/enums.ts](file://src/modules/reaction/enums.ts#L1-L15)
- [src/modules/notification/model.ts](file://src/modules/notification/model.ts#L12-L45)
- [src/constants.ts](file://src/constants.ts#L16-L22)
- [src/modules/prompt/model.ts](file://src/modules/prompt/model.ts#L4-L23)
- [src/modules/user-prompt/model.ts](file://src/modules/user-prompt/model.ts#L6-L27)

## Architecture Overview
The entities form a cohesive relational model around User. Preferences are one-to-one with User; Interests are many-to-many via a junction table; Reactions and Notifications are many-to-one or many-to-many depending on direction; Prompts and UserPrompt form a many-to-one relationship with a junction table.

```mermaid
classDiagram
class User {
+string id
+string email
+string fullName
+boolean isOnboarded
+boolean isVerified
+boolean isSuspended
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
class Reaction {
+string id
+number matchScore
+ReactionType reactionType
+ReactionStatus status
}
class Notification {
+string id
+NotificationType type
+boolean isRead
}
class Prompt {
+string id
+string questionEn
+string questionFr
+string questionEs
+string questionAr
}
class UserPrompt {
+string id
+string answer
}
User "1" --> "1" DatingPreference : "has"
User "1" --> "1" LifestylePreference : "has"
User "1" --> "0..*" Interest : "has"
Interest "0..*" --> "0..*" User : "belongs_to"
User "1" --> "0..*" Reaction : "gives"
User "1" --> "0..*" Reaction : "receives"
User "1" --> "0..*" Notification : "receives"
User "1" --> "0..*" UserPrompt : "answers"
Prompt "0..*" --> "1..*" UserPrompt : "has"
```

**Diagram sources**
- [src/modules/user/model.ts](file://src/modules/user/model.ts#L19-L85)
- [src/modules/dating-preference/model.ts](file://src/modules/dating-preference/model.ts#L17-L37)
- [src/modules/lifestyle-preference/model.ts](file://src/modules/lifestyle-preference/model.ts#L6-L26)
- [src/modules/interest/model.ts](file://src/modules/interest/model.ts#L4-L14)
- [src/modules/reaction/model.ts](file://src/modules/reaction/model.ts#L14-L40)
- [src/modules/notification/model.ts](file://src/modules/notification/model.ts#L12-L45)
- [src/modules/prompt/model.ts](file://src/modules/prompt/model.ts#L4-L23)
- [src/modules/user-prompt/model.ts](file://src/modules/user-prompt/model.ts#L6-L27)

## Detailed Component Analysis

### DatingPreference
- Relationship: One-to-one with User via user_id
- Constraints: Check constraints enforce age bounds and ordering
- Persistence: Upsert by user_id using repository insert-or-update

```mermaid
sequenceDiagram
participant Repo as "DatingPreferenceRepository"
participant DB as "dating_preferences"
Repo->>DB : "INSERT ... OR UPDATE (columns) ON CONFLICT (user_id)"
DB-->>Repo : "RETURNING *"
Repo-->>Repo : "Return saved entity"
```

**Diagram sources**
- [src/modules/dating-preference/repo.ts](file://src/modules/dating-preference/repo.ts#L20-L43)

**Section sources**
- [src/modules/dating-preference/model.ts](file://src/modules/dating-preference/model.ts#L17-L37)
- [src/modules/dating-preference/enums.ts](file://src/modules/dating-preference/enums.ts#L1-L12)
- [src/modules/dating-preference/repo.ts](file://src/modules/dating-preference/repo.ts#L12-L43)

### LifestylePreference
- Relationship: One-to-one with User via user_id
- Persistence: Upsert by user_id with selective column updates

```mermaid
sequenceDiagram
participant Repo as "LifestylePreferenceRepository"
participant DB as "lifestyle_preferences"
Repo->>DB : "INSERT ... OR UPDATE (columns) ON CONFLICT (user_id)"
DB-->>Repo : "RETURNING *"
Repo-->>Repo : "Return saved entity"
```

**Diagram sources**
- [src/modules/lifestyle-preference/repo.ts](file://src/modules/lifestyle-preference/repo.ts#L20-L43)

**Section sources**
- [src/modules/lifestyle-preference/model.ts](file://src/modules/lifestyle-preference/model.ts#L6-L26)
- [src/modules/lifestyle-preference/enums.ts](file://src/modules/lifestyle-preference/enums.ts#L1-L33)
- [src/modules/lifestyle-preference/repo.ts](file://src/modules/lifestyle-preference/repo.ts#L12-L43)

### Interest (Many-to-Many with User)
- Relationship: Many-to-many via user_interests junction table
- Uniqueness: Interest.name is unique
- Query pattern: Joined with user_interests to populate user’s interests

```mermaid
erDiagram
USERS ||--o{ USER_INTERESTS : "has_many"
INTERESTS ||--o{ USER_INTERESTS : "belongs_to"
USER_INTERESTS {
uuid user_id
uuid interest_id
}
```

**Diagram sources**
- [src/modules/user/model.ts](file://src/modules/user/model.ts#L70-L76)
- [src/modules/interest/model.ts](file://src/modules/interest/model.ts#L12-L13)

**Section sources**
- [src/modules/interest/model.ts](file://src/modules/interest/model.ts#L4-L14)
- [src/modules/user/model.ts](file://src/modules/user/model.ts#L70-L76)

### Reaction (Engagement Tracking)
- Relationship: Many-to-one to User for both giver and receiver
- Uniqueness: Composite unique index on (giver_id, receiver_id)
- Constraints: Giver and receiver must be different users
- Status and type: Enumerations track reaction type and status

```mermaid
flowchart TD
Start(["Reaction Creation"]) --> Validate["Validate giver_id != receiver_id"]
Validate --> UniqueCheck["Check unique (giver_id, receiver_id)"]
UniqueCheck --> Persist["Persist Reaction"]
Persist --> End(["Done"])
```

**Diagram sources**
- [src/modules/reaction/model.ts](file://src/modules/reaction/model.ts#L14-L40)

**Section sources**
- [src/modules/reaction/model.ts](file://src/modules/reaction/model.ts#L14-L40)
- [src/modules/reaction/enums.ts](file://src/modules/reaction/enums.ts#L1-L15)

### Notification (System Alerts)
- Relationship: Many-to-one to User for recipient and optional sender
- Enumerations: NotificationType defines alert categories
- Fields: Title, description, type, read flag, timestamps

```mermaid
classDiagram
class Notification {
+string id
+string title
+string description
+NotificationType type
+boolean isRead
+date created_at
+date read_at
}
User <.. Notification : "recipient"
User <.. Notification : "sender"
```

**Diagram sources**
- [src/modules/notification/model.ts](file://src/modules/notification/model.ts#L12-L45)
- [src/constants.ts](file://src/constants.ts#L16-L22)

**Section sources**
- [src/modules/notification/model.ts](file://src/modules/notification/model.ts#L12-L45)
- [src/constants.ts](file://src/constants.ts#L16-L22)

### Prompt and UserPrompt (Junction Table)
- Relationship: One-to-many from Prompt to UserPrompt
- Junction: UserPrompt links User and Prompt with a unique composite key
- Localization: Prompt stores questions in multiple languages
- Persistence: Upsert-like behavior maintained by unique constraint

```mermaid
sequenceDiagram
participant Repo as "UserPromptRepository"
participant DB as "user_prompts"
Repo->>DB : "INSERT ... ON CONFLICT (user_id, prompt_id) DO UPDATE"
DB-->>Repo : "RETURNING *"
Repo-->>Repo : "Return saved link with answer"
```

**Diagram sources**
- [src/modules/user-prompt/model.ts](file://src/modules/user-prompt/model.ts#L5-L27)
- [src/modules/prompt/model.ts](file://src/modules/prompt/model.ts#L21-L22)
- [migrations/1768977983637-InsertInitialPrompts.ts](file://migrations/1768977983637-InsertInitialPrompts.ts#L5-L29)

**Section sources**
- [src/modules/prompt/model.ts](file://src/modules/prompt/model.ts#L4-L23)
- [src/modules/user-prompt/model.ts](file://src/modules/user-prompt/model.ts#L6-L27)
- [migrations/1768977983637-InsertInitialPrompts.ts](file://migrations/1768977983637-InsertInitialPrompts.ts#L1-L42)

## Dependency Analysis
- User depends on:
  - DatingPreference (one-to-one)
  - LifestylePreference (one-to-one)
  - Interest (many-to-many via user_interests)
  - Reaction (two foreign keys)
  - Notification (recipient/sender)
  - Prompt/UserPrompt (answers)
- DatingPreference/LifestylePreference depend on User via foreign keys
- Interest depends on User via junction table
- Reaction depends on User for both sides
- Notification depends on User for recipient/sender
- Prompt depends on User via UserPrompt
- UserPrompt depends on both User and Prompt

```mermaid
graph LR
User --> DP["DatingPreference"]
User --> LP["LifestylePreference"]
User <- --> I["Interest"]
User --> R["Reaction"]
User --> N["Notification"]
User --> UP["UserPrompt"]
P["Prompt"] --> UP
```

**Diagram sources**
- [src/modules/user/model.ts](file://src/modules/user/model.ts#L19-L85)
- [src/modules/dating-preference/model.ts](file://src/modules/dating-preference/model.ts#L17-L37)
- [src/modules/lifestyle-preference/model.ts](file://src/modules/lifestyle-preference/model.ts#L6-L26)
- [src/modules/interest/model.ts](file://src/modules/interest/model.ts#L4-L14)
- [src/modules/reaction/model.ts](file://src/modules/reaction/model.ts#L14-L40)
- [src/modules/notification/model.ts](file://src/modules/notification/model.ts#L12-L45)
- [src/modules/prompt/model.ts](file://src/modules/prompt/model.ts#L4-L23)
- [src/modules/user-prompt/model.ts](file://src/modules/user-prompt/model.ts#L6-L27)

**Section sources**
- [src/modules/user/model.ts](file://src/modules/user/model.ts#L19-L85)
- [src/modules/dating-preference/model.ts](file://src/modules/dating-preference/model.ts#L17-L37)
- [src/modules/lifestyle-preference/model.ts](file://src/modules/lifestyle-preference/model.ts#L6-L26)
- [src/modules/interest/model.ts](file://src/modules/interest/model.ts#L4-L14)
- [src/modules/reaction/model.ts](file://src/modules/reaction/model.ts#L14-L40)
- [src/modules/notification/model.ts](file://src/modules/notification/model.ts#L12-L45)
- [src/modules/prompt/model.ts](file://src/modules/prompt/model.ts#L4-L23)
- [src/modules/user-prompt/model.ts](file://src/modules/user-prompt/model.ts#L6-L27)

## Performance Considerations
- Indexing and uniqueness:
  - DatingPreference and LifestylePreference rely on upsert by user_id; ensure user_id is indexed for efficient conflict resolution.
  - Reaction has a unique composite index on (giver_id, receiver_id); this prevents duplicates and supports fast lookups.
  - Interest.name is unique; consider indexing if frequent lookups by name occur.
  - A commented migration outlines indexes for user_interests and user_languages; enabling these would improve join performance for user profiles.
- Query complexity:
  - User repository executes complex SQL aggregations joining preferences, prompts, photos, and reactions. These queries benefit from appropriate indexes on join keys and filters (e.g., user_id, interest_id, prompt_id).
  - Filtering by age, height unit, and gender requires expressions on joined profile tables; ensure indexes on date_of_birth and unit fields where feasible.
- Upserts:
  - Upserts by user_id reduce write conflicts and simplify preference updates.
- Pagination:
  - Queries use LIMIT/OFFSET; ensure proper ordering and indexes to avoid expensive scans.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Age constraints violated:
  - DatingPreference enforces min_age and max_age bounds and ordering. Attempting to set invalid values triggers constraint failures.
- Duplicate reaction:
  - Reaction’s unique constraint prevents duplicate entries between the same pair of users. Attempting to insert a second reaction yields a unique violation.
- Upsert behavior:
  - Repositories for preferences use insert-or-update by user_id. If updates fail, verify that user_id is present and mapped correctly.
- Missing joins in queries:
  - Complex user queries rely on joins to preferences, prompts, and photos. Missing joins or incorrect aliases can cause missing data or errors.

**Section sources**
- [src/modules/dating-preference/model.ts](file://src/modules/dating-preference/model.ts#L13-L15)
- [src/modules/reaction/model.ts](file://src/modules/reaction/model.ts#L15-L16)
- [src/modules/dating-preference/repo.ts](file://src/modules/dating-preference/repo.ts#L34-L42)
- [src/modules/lifestyle-preference/repo.ts](file://src/modules/lifestyle-preference/repo.ts#L34-L42)
- [src/modules/user/repo.ts](file://src/modules/user/repo.ts#L320-L324)

## Conclusion
The relational model centers on User with clear associations to preferences, interests, reactions, notifications, and questionnaire answers. The design leverages one-to-one, many-to-one, and many-to-many relationships with junction tables where appropriate. Constraints and enums ensure data integrity, while repositories implement efficient upserts and complex SQL queries support rich user profiles and matching workflows.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Example Complex Queries and Their Implications
Below are representative query scenarios derived from the repository code. Replace placeholders with actual values when executing.

- Retrieve a user’s complete profile including preferences, interests, languages, lifestyle, prompts, and photos:
  - Query pattern: JOIN users with user_profiles, user_interests, interests, user_languages, languages, lifestyle_preferences, dating_preferences, user_prompts, prompts, and user_photos; GROUP BY user and related IDs; aggregate arrays/JSON for collections.
  - Performance tips: Ensure indexes on user_id in user_interests, user_languages, lifestyle_preferences, dating_preferences, user_prompts, and user_photos. Consider materialized summaries if read volume is high.

- Find active users near a user within specified filters (gender interest, age range, height):
  - Query pattern: JOIN users with user_profiles, user_interests, interests, user_languages, languages, lifestyle_preferences, user_prompts, prompts, and user_photos; apply filters on gender, age, and height; exclude blocked/removal records; order by provided array position; paginate with LIMIT/OFFSET.
  - Performance tips: Indexes on gender, date_of_birth, unit, height, and user_id are beneficial. Consider partial indexes for frequently filtered columns.

- Build user history of likes, liked-me, and matches:
  - Query pattern: CTE of reactions filtered by current user and type; left join matches; left join removed_users to exclude blocked users; group by target user; compute counts and totals; paginate.
  - Performance tips: Indexes on reaction_giver_id, reaction_receiver_id, and reaction_type; consider indexes on matches’ user1_id/user2_id.

- Upsert user preferences:
  - Query pattern: INSERT values OR UPDATE specific columns ON CONFLICT (user_id).
  - Performance tips: user_id must be indexed for efficient conflict detection.

[No sources needed since this section provides general guidance]