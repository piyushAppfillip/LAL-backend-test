# Reaction System

<cite>
**Referenced Files in This Document**
- [controller.ts](file://src/modules/reaction/controller.ts)
- [service.ts](file://src/modules/reaction/service.ts)
- [model.ts](file://src/modules/reaction/model.ts)
- [repo.ts](file://src/modules/reaction/repo.ts)
- [dto.ts](file://src/modules/reaction/dto.ts)
- [enums.ts](file://src/modules/reaction/enums.ts)
- [types.ts](file://src/modules/reaction/types.ts)
- [message.ts](file://src/modules/reaction/message.ts)
- [route.ts](file://src/modules/reaction/route.ts)
- [constants.ts](file://src/constants.ts)
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts)
- [match.service.ts](file://src/modules/match/service.ts)
- [removed-user.service.ts](file://src/modules/removed-user/service.ts)
</cite>

## Update Summary
**Changes Made**
- Enhanced mutual detection algorithms with sophisticated advisory locking mechanisms
- Improved transaction management with comprehensive error handling and rollback support
- Strengthened notification integration with multi-channel support and enhanced payload structure
- Added comprehensive validation layers including duplicate prevention and user removal checks
- Implemented advanced reaction processing flows with atomic operations and race condition prevention

## Table of Contents
1. [Introduction](#introduction)
2. [System Architecture](#system-architecture)
3. [Core Components](#core-components)
4. [Data Model](#data-model)
5. [Reaction Processing Flow](#reaction-processing-flow)
6. [Advanced Mutual Detection Algorithms](#advanced-mutual-detection-algorithms)
7. [Transaction Management and Atomic Operations](#transaction-management-and-atomic-operations)
8. [Notification System Integration](#notification-system-integration)
9. [Error Handling and Validation](#error-handling-and-validation)
10. [Performance Considerations](#performance-considerations)
11. [Security Implementation](#security-implementation)
12. [Integration Points](#integration-points)
13. [Troubleshooting Guide](#troubleshooting-guide)
14. [Conclusion](#conclusion)

## Introduction

The Reaction System is a core component of the dating platform that handles user interactions through like and dislike actions. This system manages user preferences, mutual matches, and integrates with the broader notification and matching infrastructure. The system is designed to handle concurrent user reactions safely while maintaining data consistency and providing real-time feedback through notifications.

The reaction system operates on a simple yet powerful concept: users can express interest in other profiles through likes, and when two users mutually like each other, a match is formed. The system supports both explicit likes and unlikes, with comprehensive validation and error handling to prevent duplicate actions and maintain system integrity.

**Updated** Enhanced with sophisticated mutual detection algorithms, advanced transaction management, and comprehensive notification integration supporting multiple channels and real-time feedback.

## System Architecture

The Reaction System follows a clean architecture pattern with clear separation of concerns across multiple layers:

```mermaid
graph TB
subgraph "Presentation Layer"
Controller[ReactionController]
Routes[Route Handlers]
end
subgraph "Service Layer"
Service[ReactionService]
MatchService[MatchService]
RemoveUserService[RemoveUserService]
end
subgraph "Data Access Layer"
Repo[ReactionRepository]
Model[Reaction Model]
DataSource[AppDataSource]
end
subgraph "Integration Layer"
NotificationProducer[NotificationProducer]
Constants[Notification Types]
end
subgraph "External Systems"
Database[(PostgreSQL Database)]
Redis[(Redis Cache)]
Messaging[Message Queue]
end
Controller --> Service
Routes --> Controller
Service --> Repo
Repo --> Model
Model --> DataSource
Service --> MatchService
Service --> RemoveUserService
Service --> NotificationProducer
NotificationProducer --> Constants
DataSource --> Database
NotificationProducer --> Messaging
MatchService --> Database
RemoveUserService --> Redis
```

**Diagram sources**
- [controller.ts](file://src/modules/reaction/controller.ts#L1-L59)
- [service.ts](file://src/modules/reaction/service.ts#L1-L263)
- [repo.ts](file://src/modules/reaction/repo.ts#L1-L155)
- [model.ts](file://src/modules/reaction/model.ts#L1-L41)

The architecture ensures loose coupling between components while maintaining clear data flow and responsibility boundaries. Each layer has specific responsibilities:

- **Controller Layer**: Handles HTTP requests and responses, validates input, and orchestrates service operations
- **Service Layer**: Implements business logic, coordinates transactions, and manages integrations
- **Repository Layer**: Manages database operations and maintains data consistency
- **Model Layer**: Defines data structures and relationships
- **Integration Layer**: Handles external system communications and notifications

## Core Components

### Reaction Controller

The Reaction Controller serves as the primary entry point for reaction operations, handling HTTP requests and coordinating with the service layer:

```mermaid
classDiagram
class ReactionController {
+like(req, res) Promise~void~
+dislike(req, res) Promise~void~
-buildReactionGiver(user) ReactionGiver
}
class ReactionGiver {
+string id
+string name
}
class Request {
+object user
+object body
+headers
}
class Response {
+json(object) void
+status(number) Response
}
ReactionController --> ReactionGiver : creates
ReactionController --> Request : processes
ReactionController --> Response : returns
```

**Diagram sources**
- [controller.ts](file://src/modules/reaction/controller.ts#L6-L58)

The controller implements two primary methods:
- **like()**: Processes user likes and unlikes with variant support
- **dislike()**: Handles user dislikes with validation and reverse interest checking

### Reaction Service

The Reaction Service contains the core business logic for reaction processing, implementing sophisticated transaction management and validation:

```mermaid
classDiagram
class ReactionService {
+like(giver, data, languageCode) Promise~any~
+dislike(giver, data, languageCode) Promise~any~
-validateUserNotRemoved(pair, languageCode) Promise~void~
-validateLikeNotDuplicate(pair, languageCode) Promise~void~
-validateDislikeAndCheckReverseInterest(pair, languageCode) Promise~boolean~
-insertLikeAndDetectMutual(pair, data, manager) Promise~{like, isMutual}~
-handleMutualLike(pair, manager) Promise~any~
-rejectReverseLike(pair, manager) Promise~void~
-saveDislike(pair, data, manager) Promise~any~
-buildLikeResponse(like, match) Object
-buildDislikeResponse(dislike) Object
-executeInTransaction(callback) Promise~T~
}
class ReactionPair {
+string giverId
+string giverName
+string receiverId
}
class EntityManager {
+connect() Promise~void~
+startTransaction() Promise~void~
+commitTransaction() Promise~void~
+rollbackTransaction() Promise~void~
+release() Promise~void~
}
ReactionService --> ReactionPair : uses
ReactionService --> EntityManager : manages
```

**Diagram sources**
- [service.ts](file://src/modules/reaction/service.ts#L20-L263)

The service implements comprehensive validation and processing logic:
- **Transaction Management**: Ensures atomic operations across multiple database writes
- **Duplicate Prevention**: Prevents users from liking the same profile multiple times
- **Mutual Detection**: Automatically detects and processes mutual likes
- **Reverse Interest Handling**: Manages scenarios where users dislike profiles that have liked them

**Section sources**
- [controller.ts](file://src/modules/reaction/controller.ts#L1-L59)
- [service.ts](file://src/modules/reaction/service.ts#L1-L263)

## Data Model

The Reaction System uses a comprehensive data model to represent user interactions and their states:

```mermaid
erDiagram
REACTIONS {
uuid id PK
uuid reaction_giver_id FK
uuid reaction_receiver_id FK
float match_score
enum reaction_type
enum status
timestamp created_at
}
USERS {
uuid id PK
string email UK
string name
string avatar_url
timestamp created_at
}
MATCHES {
uuid id PK
uuid user1_id FK
uuid user2_id FK
timestamp matched_at
}
REACTIONS ||--|| USERS : "reaction_giver"
REACTIONS ||--|| USERS : "reaction_receiver"
MATCHES ||--|| USERS : "user1"
MATCHES ||--|| USERS : "user2"
REACTIONS {
check "reaction_giver_id <> reaction_receiver_id"
unique "reaction_giver_id, reaction_receiver_id"
}
```

**Diagram sources**
- [model.ts](file://src/modules/reaction/model.ts#L14-L40)

The data model enforces several critical constraints:
- **Self-Reference Prevention**: Users cannot react to themselves through database checks
- **Uniqueness Constraint**: Prevents duplicate reactions between the same user pair
- **Foreign Key Relationships**: Maintains referential integrity with the user system
- **Status Tracking**: Supports pending, accepted, and rejected reaction states

**Section sources**
- [model.ts](file://src/modules/reaction/model.ts#L1-L41)
- [enums.ts](file://src/modules/reaction/enums.ts#L1-L16)

## Reaction Processing Flow

The reaction processing system implements sophisticated workflows to handle various user interaction scenarios:

```mermaid
sequenceDiagram
participant Client as "Client Application"
participant Controller as "ReactionController"
participant Service as "ReactionService"
participant Repo as "ReactionRepository"
participant Match as "MatchService"
participant Notify as "NotificationProducer"
Client->>Controller : POST /reaction/like
Controller->>Service : like(reactionGiver, data, languageCode)
Service->>Service : validateUserNotRemoved()
Service->>Service : validateLikeNotDuplicate()
Service->>Repo : saveOrUpdateReaction()
Repo->>Repo : acquirePairLock()
Repo-->>Service : Like Reaction
Service->>Repo : findReverseLike()
Repo-->>Service : Reverse Like Status
alt Mutual Like Detected
Service->>Repo : updateReactionStatusToAccepted()
Service->>Match : createMatch()
Match-->>Service : Match Created
Service->>Notify : produce(MATCH notification)
Notify-->>Service : Notification Queued
else Single Like
Service->>Notify : produce(LIKE notification)
Notify-->>Service : Notification Queued
end
Service-->>Controller : Reaction Response
Controller-->>Client : JSON Response
Note over Service,Repo : Transaction Boundary
```

**Diagram sources**
- [service.ts](file://src/modules/reaction/service.ts#L25-L82)
- [repo.ts](file://src/modules/reaction/repo.ts#L14-L58)

The processing flow includes several critical steps:
1. **User Validation**: Checks if users have been removed by each other
2. **Duplicate Prevention**: Ensures users haven't already reacted to the same profile
3. **Mutual Detection**: Identifies when both users have expressed interest
4. **Transaction Management**: Ensures atomic updates across multiple tables
5. **Notification Generation**: Creates appropriate notifications for user feedback

**Section sources**
- [service.ts](file://src/modules/reaction/service.ts#L25-L203)
- [repo.ts](file://src/modules/reaction/repo.ts#L14-L151)

## Advanced Mutual Detection Algorithms

The Reaction System implements sophisticated mutual detection algorithms designed to handle complex concurrent scenarios and prevent race conditions:

### Advisory Locking Mechanism

The system uses PostgreSQL advisory locks to prevent race conditions during mutual detection:

```mermaid
flowchart TD
Start([Reaction Received]) --> LockAcquire["Acquire Advisory Lock"]
LockAcquire --> SortIds["Sort User IDs Numerically"]
SortIds --> HashCalc["Calculate Hash Values"]
HashCalc --> LockQuery["Execute pg_advisory_xact_lock()"]
LockQuery --> InsertReaction["Insert/Update Reaction Record"]
InsertReaction --> CheckReverse["Check for Reverse Like"]
CheckReverse --> |Mutual Found| UpdateBoth["Update Both Reactions to Accepted"]
CheckReverse --> |Single Like| ReturnSingle["Return Single Reaction"]
UpdateBoth --> CreateMatch["Create Match Record"]
ReturnSingle --> End([Process Complete])
CreateMatch --> End
```

**Diagram sources**
- [repo.ts](file://src/modules/reaction/repo.ts#L145-L151)
- [service.ts](file://src/modules/reaction/service.ts#L137-L158)

### Race Condition Prevention

The advisory locking mechanism ensures thread-safe mutual detection:

- **Lock Ordering**: User IDs are sorted alphabetically before hashing to ensure consistent lock acquisition
- **Transaction-Level Locks**: Advisory locks are acquired within the same transaction as database operations
- **Timeout Handling**: PostgreSQL advisory locks automatically release when the transaction completes
- **Deadlock Prevention**: Consistent lock ordering prevents circular wait conditions

### Enhanced Mutual Detection Logic

The mutual detection algorithm includes sophisticated validation:

1. **Concurrent Safety**: Advisory locks prevent simultaneous reactions from interfering with each other
2. **Atomic Updates**: Both reactions are updated atomically when mutual likes are detected
3. **Race Condition Elimination**: The lock ensures no other process can interfere during the critical section
4. **Performance Optimization**: Locks are held only for the duration of the critical operation

**Section sources**
- [repo.ts](file://src/modules/reaction/repo.ts#L145-L151)
- [service.ts](file://src/modules/reaction/service.ts#L137-L183)

## Transaction Management and Atomic Operations

The Reaction System implements comprehensive transaction management to ensure data consistency and integrity:

### Transaction Boundary Implementation

```mermaid
flowchart TD
BeginTx["Start Transaction"] --> ValidateUser["Validate User Status"]
ValidateUser --> ValidateAction["Validate Action Type"]
ValidateAction --> AcquireLock["Acquire Advisory Lock"]
AcquireLock --> PerformOps["Perform Database Operations"]
PerformOps --> CheckResult{"Check Results"}
CheckResult --> |Mutual Like| UpdateMutual["Update Both Reactions"]
CheckResult --> |Single Like| UpdateSingle["Update Single Reaction"]
UpdateMutual --> CreateMatch["Create Match Record"]
UpdateSingle --> SendNotification["Send Notification"]
CreateMatch --> SendNotification
SendNotification --> CommitTx["Commit Transaction"]
CommitTx --> End([Success])
BeginTx --> RollbackTx["Rollback Transaction"]
RollbackTx --> End
```

**Diagram sources**
- [service.ts](file://src/modules/reaction/service.ts#L242-L259)
- [repo.ts](file://src/modules/reaction/repo.ts#L14-L29)

### Atomic Operation Guarantees

The transaction management system provides:

- **ACID Compliance**: All operations within a transaction maintain atomicity, consistency, isolation, and durability
- **Automatic Rollback**: Any error during processing triggers automatic rollback of all changes
- **Connection Pool Management**: Proper connection lifecycle management through TypeORM's query runner
- **Error Propagation**: Exceptions are properly propagated to maintain error context

### Error Handling and Recovery

The system implements comprehensive error handling:

- **Transaction-Level Errors**: All database errors trigger transaction rollback
- **Validation Errors**: Business logic validation errors are caught and rethrown appropriately
- **Resource Cleanup**: Database connections are always released in finally blocks
- **Logging and Monitoring**: Transaction boundaries are logged for debugging and monitoring

**Section sources**
- [service.ts](file://src/modules/reaction/service.ts#L242-L259)
- [repo.ts](file://src/modules/reaction/repo.ts#L14-L29)

## Notification System Integration

The Reaction System integrates seamlessly with the notification infrastructure to provide real-time user feedback:

```mermaid
flowchart TD
Start([Reaction Processed]) --> CheckType{"Reaction Type?"}
CheckType --> |Like| CheckMutual{"Mutual Like?"}
CheckType --> |Dislike| DislikeFlow["Save Dislike Reaction"]
CheckMutual --> |Yes| MatchNotify["Send MATCH Notification<br/>Channel: both"]
CheckMutual --> |No| LikeNotify["Send LIKE Notification<br/>Channel: list"]
MatchNotify --> QueueMatch["Queue Match Notification"]
LikeNotify --> QueueLike["Queue Like Notification"]
DislikeFlow --> DislikeResponse["Return Dislike Response"]
QueueMatch --> End([Process Complete])
QueueLike --> End
DislikeResponse --> End
```

**Diagram sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L15-L20)
- [constants.ts](file://src/constants.ts#L16-L24)

The notification system supports three distinct notification types:
- **LIKE Notifications**: Inform users when someone likes their profile (list channel)
- **MATCH Notifications**: Alert users when they've found a mutual connection (both channel)
- **PROFILE_VIEW Notifications**: Track and notify about profile views (when applicable)

### Multi-Channel Notification Support

The system supports flexible notification delivery channels:

- **Push Notifications**: Real-time mobile notifications via Firebase
- **List Notifications**: In-app notification lists for later viewing
- **Dual Channel Delivery**: Matches trigger notifications to both channels

### Enhanced Notification Payload Structure

Notifications include comprehensive metadata:

- **Sender Identification**: Clear identification of the user who triggered the action
- **Recipient Targeting**: Precise targeting of notification recipients
- **Localized Content**: Support for multiple languages in notification messages
- **Rich Content**: Structured data payloads for notification handlers

**Section sources**
- [notification.producer.ts](file://src/queues/notification/notification.producer.ts#L1-L21)
- [constants.ts](file://src/constants.ts#L16-L24)
- [service.ts](file://src/modules/reaction/service.ts#L44-L53)
- [service.ts](file://src/modules/reaction/service.ts#L172-L180)

## Error Handling and Validation

The Reaction System implements comprehensive error handling and validation to maintain system integrity:

```mermaid
flowchart TD
Input[User Input] --> ValidateDTO["Validate DTO Structure"]
ValidateDTO --> ValidateUser["Check User Removal Status"]
ValidateUser --> ValidateAction["Validate Action Type"]
ValidateDTO --> |Invalid| ErrorDTO["Return DTO Validation Error"]
ValidateUser --> |Removed| ErrorRemoved["Return Removal Error"]
ValidateAction --> |Duplicate Like| ErrorDuplicate["Return Duplicate Error"]
ValidateAction --> |Duplicate Dislike| ErrorDuplicateDislike["Return Duplicate Error"]
ValidateAction --> |Valid| ProcessReaction["Process Reaction"]
ProcessReaction --> Success["Return Success Response"]
ErrorDTO --> End([Error Response])
ErrorRemoved --> End
ErrorDuplicate --> End
ErrorDuplicateDislike --> End
Success --> End
```

**Diagram sources**
- [dto.ts](file://src/modules/reaction/dto.ts#L4-L25)
- [service.ts](file://src/modules/reaction/service.ts#L88-L131)

The validation system includes:
- **DTO Validation**: Ensures proper data structure and types
- **User Removal Checks**: Prevents reactions between removed users
- **Duplicate Prevention**: Blocks multiple reactions to the same profile
- **Variant Support**: Handles both like and unlike operations

### Comprehensive Error Messages

The system provides localized error messages for different scenarios:

- **Already Liked**: Clear indication when users attempt duplicate likes
- **Already Disliked**: Prevention of duplicate dislike actions
- **User Removed**: Informative messages when users have been removed
- **Self-Interaction**: Prevention of users interacting with themselves

**Section sources**
- [dto.ts](file://src/modules/reaction/dto.ts#L1-L26)
- [service.ts](file://src/modules/reaction/service.ts#L88-L131)
- [message.ts](file://src/modules/reaction/message.ts#L22-L49)

## Performance Considerations

The Reaction System is optimized for high-performance concurrent operations:

### Database Optimization
- **Advisory Locks**: Uses PostgreSQL advisory locks to prevent race conditions during mutual detection
- **Unique Constraints**: Enforces data integrity at the database level
- **Connection Pooling**: Leverages TypeORM's connection pooling for efficient database access
- **Batch Operations**: Optimizes database queries using bulk operations where possible

### Caching Strategy
- **Redis Integration**: Utilizes Redis for temporary data storage and caching
- **Rate Limiting**: Implements caching-based rate limiting for reaction operations
- **Cache Invalidation**: Maintains cache consistency through proper invalidation strategies

### Transaction Management
- **Atomic Operations**: Ensures all reaction-related changes are atomic
- **Rollback Safety**: Provides automatic rollback on failure conditions
- **Deadlock Prevention**: Uses lock ordering to prevent deadlocks

### Concurrency Control
- **Advisory Locking**: Prevents race conditions during mutual detection
- **Transaction Isolation**: Ensures proper isolation levels for concurrent operations
- **Connection Management**: Efficient connection lifecycle management

## Security Implementation

The Reaction System implements multiple layers of security:

### Authentication and Authorization
- **Middleware Integration**: Requires authenticated users for all reaction operations
- **User Context Validation**: Verifies user identity before processing reactions
- **Role-Based Access**: Restricts reaction operations based on user permissions

### Data Validation
- **Input Sanitization**: Validates and sanitizes all user inputs
- **Type Safety**: Enforces strict type checking at runtime
- **SQL Injection Prevention**: Uses parameterized queries and TypeORM's query builder

### Privacy Protection
- **Data Minimization**: Only collects necessary user data for reactions
- **Audit Logging**: Maintains logs for security monitoring
- **Secure Communication**: Encrypts sensitive data transmission

### Race Condition Security
- **Advisory Locks**: Prevents malicious timing attacks through proper locking
- **Transaction Boundaries**: Ensures atomic operations prevent partial state changes
- **Input Validation**: Comprehensive validation prevents injection attacks

## Integration Points

The Reaction System integrates with several other system components:

### Match System Integration
- **Automatic Match Creation**: Creates matches when mutual likes are detected
- **Match Persistence**: Stores match relationships in the database
- **Match Retrieval**: Provides APIs for retrieving match information

### Removed User Integration
- **Removal Status Checking**: Prevents reactions between removed users
- **Match Deletion**: Automatically removes matches when users are removed
- **Cache Synchronization**: Maintains consistency with removal caches

### Notification System Integration
- **Real-time Notifications**: Sends immediate notifications for reactions
- **Multi-channel Support**: Supports push, list, and both notification channels
- **Localization Support**: Provides notifications in multiple languages

### External System Integrations
- **Firebase Integration**: Push notifications via Firebase Admin SDK
- **Redis Caching**: Temporary data storage and user state management
- **Message Queues**: Asynchronous notification processing

**Section sources**
- [match.service.ts](file://src/modules/match/service.ts#L1-L42)
- [removed-user.service.ts](file://src/modules/removed-user/service.ts#L1-L75)

## Troubleshooting Guide

### Common Issues and Solutions

**Issue**: Users report receiving duplicate notifications
- **Cause**: Race condition in notification processing
- **Solution**: Verify transaction boundaries and notification queue processing

**Issue**: Reactions not appearing in database
- **Cause**: Transaction rollback due to validation errors
- **Solution**: Check validation logs and ensure proper error handling

**Issue**: Mutual likes not being detected
- **Cause**: Advisory lock timeout or race condition
- **Solution**: Review lock acquisition logic and database performance

**Issue**: Performance degradation under load
- **Cause**: Insufficient database indexing or connection pool limits
- **Solution**: Optimize database indexes and increase connection pool size

### Debugging Tools

The system provides several debugging capabilities:
- **Transaction Logs**: Detailed logs of all transaction operations
- **Validation Reports**: Information about validation failures
- **Performance Metrics**: Monitoring of reaction processing times
- **Error Tracking**: Comprehensive error reporting and categorization

### Monitoring and Observability

The system includes comprehensive monitoring:
- **Transaction Metrics**: Track transaction success rates and durations
- **Error Rates**: Monitor error patterns and frequency
- **Performance Benchmarks**: Track system performance under load
- **Notification Delivery**: Monitor notification queue processing

## Conclusion

The Reaction System represents a robust, scalable solution for handling user interactions in a dating platform. Its architecture emphasizes data integrity, performance, and user experience through careful design and implementation of business logic, validation, and integration patterns.

Key strengths of the system include:
- **Atomic Transaction Management**: Ensures data consistency across all operations
- **Comprehensive Validation**: Prevents edge cases and maintains system integrity
- **Real-time Notifications**: Provides immediate feedback to users
- **Scalable Architecture**: Designed to handle high concurrent loads
- **Extensible Design**: Easy to modify and extend for future requirements
- **Advanced Concurrency Control**: Sophisticated mutual detection algorithms prevent race conditions
- **Robust Error Handling**: Comprehensive error handling and recovery mechanisms

The system successfully balances complexity with maintainability, providing a solid foundation for user interaction features while supporting future growth and enhancement needs.

**Updated** The recent enhancements significantly improve the system's reliability, performance, and user experience through sophisticated mutual detection algorithms, comprehensive transaction management, and enhanced notification integration.