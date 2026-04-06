# Announcement & Prompt Management

<cite>
**Referenced Files in This Document**
- [model.ts](../../../src/modules/annoucement/model.ts)
- [service.ts](../../../src/modules/annoucement/service.ts)
- [repo.ts](../../../src/modules/annoucement/repo.ts)
- [types.ts](../../../src/modules/annoucement/types.ts)
- [enums.ts](../../../src/modules/annoucement/enums.ts)
- [controller.ts](../../../src/modules/prompt/controller.ts)
- [service.ts](../../../src/modules/prompt/service.ts)
- [repo.ts](../../../src/modules/prompt/repo.ts)
- [types.ts](../../../src/modules/prompt/types.ts)
- [model.ts](../../../src/modules/prompt/model.ts)
- [admin.service.ts](../../../src/modules/admin/service.ts)
- [announcement.queue.ts](../../../src/queues/announcement/announcement.queue.ts)
- [announcement.consumer.ts](../../../src/queues/announcement/announcement.consumer.ts)
- [firebase.config.ts](../../../src/config/firebase.config.ts)
- [redis.config.ts](../../../src/config/redis.config.ts)
- [notification.service.ts](../../../src/modules/notification/service.ts)
- [user.service.ts](../../../src/modules/user/service.ts)
- [user.notification-tokens.model.ts](../../../src/modules/user/notification-tokens/model.ts)
- [user.notification-tokens.service.ts](../../../src/modules/user/notification-tokens/service.ts)
- [google-translate.util.ts](../../../src/utils/google-translate.util.ts)
- [HeaderUtil.ts](../../../src/utils/header.util.ts)
- [MessageUtil.ts](../../../src/utils/message.util.ts)
- [prompt.message.ts](../../../src/modules/prompt/message.ts)
- [admin.dto.ts](../../../src/modules/admin/dto.ts)
- [admin.controller.ts](../../../src/modules/admin/controller.ts)
- [admin.route.ts](../../../src/modules/admin/route.ts)
- [prompt.controller.ts](../../../src/modules/prompt/controller.ts)
- [prompt.route.ts](../../../src/modules/prompt/route.ts)
- [announcement.route.ts](../../../src/modules/annoucement/route.ts)
- [announcement.controller.ts](../../../src/modules/annoucement/controller.ts)
- [app.ts](../../../src/app.ts)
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

This document explains the administrative content control system for announcements and prompts. It covers:

- Announcement lifecycle: creation, scheduling, broadcasting, and delivery via Firebase Cloud Messaging (FCM)
- Multi-language prompt management with translation support and version control
- Announcement queue system, broadcast mechanisms, and user notification integration
- Prompt template system, dynamic content generation, and A/B testing capabilities
- Practical examples, governance, approval workflows, and administrative automation

## Project Structure

The announcement and prompt management system spans modules, repositories, services, controllers, queues, and configuration. Administrative actions orchestrate announcements and prompts, while background workers handle mass delivery.

```mermaid
graph TB
subgraph "Admin Layer"
AdminSvc["AdminService<br/>(admin.service.ts)"]
AdminCtl["AdminController<br/>(admin.controller.ts)"]
AdminRoute["Admin Routes<br/>(admin.route.ts)"]
end
subgraph "Announcement Module"
AnnModel["Announcement Model<br/>(annoucement/model.ts)"]
AnnRepo["Announcement Repo<br/>(annoucement/repo.ts)"]
AnnSvc["Announcement Service<br/>(annoucement/service.ts)"]
AnnCtl["Announcement Controller<br/>(annoucement/controller.ts)"]
AnnRoute["Announcement Routes<br/>(annoucement/route.ts)"]
end
subgraph "Prompt Module"
PromptModel["Prompt Model<br/>(prompt/model.ts)"]
PromptRepo["Prompt Repo<br/>(prompt/repo.ts)"]
PromptSvc["Prompt Service<br/>(prompt/service.ts)"]
PromptCtl["Prompt Controller<br/>(prompt/controller.ts)"]
PromptRoute["Prompt Routes<br/>(prompt/route.ts)"]
end
subgraph "Queues & Workers"
AnnQueue["Announcement Queue<br/>(queues/announcement/announcement.queue.ts)"]
AnnWorker["Announcement Consumer<br/>(queues/announcement/announcement.consumer.ts)"]
end
subgraph "Integration"
FCM["Firebase Config<br/>(config/firebase.config.ts)"]
Redis["Redis Config<br/>(config/redis.config.ts)"]
UserSvc["User Service<br/>(modules/user/service.ts)"]
NotifSvc["Notification Service<br/>(modules/notification/service.ts)"]
end
AdminRoute --> AdminCtl
AdminCtl --> AdminSvc
AdminSvc --> AnnSvc
AdminSvc --> PromptSvc
AnnSvc --> AnnRepo
PromptSvc --> PromptRepo
AdminSvc --> AnnQueue
AnnQueue --> AnnWorker
AnnWorker --> FCM
AnnWorker --> UserSvc
PromptCtl --> PromptSvc
PromptSvc --> PromptRepo
NotifSvc --> UserSvc
```

**Diagram sources**

- [admin.service.ts:14-132](../../../src/modules/admin/service.ts#L14-L132)
- [admin.controller.ts](../../../src/modules/admin/controller.ts)
- [admin.route.ts](../../../src/modules/admin/route.ts)
- [model.ts:4-27](../../../src/modules/annoucement/model.ts#L4-L27)
- [repo.ts:7-49](../../../src/modules/annoucement/repo.ts#L7-L49)
- [service.ts:6-46](../../../src/modules/annoucement/service.ts#L6-L46)
- [controller.ts](../../../src/modules/annoucement/controller.ts)
- [route.ts](../../../src/modules/annoucement/route.ts)
- [model.ts:4-23](../../../src/modules/prompt/model.ts#L4-L23)
- [repo.ts:6-106](../../../src/modules/prompt/repo.ts#L6-L106)
- [service.ts:5-61](../../../src/modules/prompt/service.ts#L5-L61)
- [controller.ts:6-30](../../../src/modules/prompt/controller.ts#L6-L30)
- [route.ts](../../../src/modules/prompt/route.ts)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts:12-132](../../../src/queues/announcement/announcement.consumer.ts#L12-L132)
- [firebase.config.ts](../../../src/config/firebase.config.ts)
- [redis.config.ts](../../../src/config/redis.config.ts)
- [user.service.ts](../../../src/modules/user/service.ts)
- [notification.service.ts:17-151](../../../src/modules/notification/service.ts#L17-L151)

**Section sources**

- [admin.service.ts:14-132](../../../src/modules/admin/service.ts#L14-L132)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts:12-132](../../../src/queues/announcement/announcement.consumer.ts#L12-L132)
- [firebase.config.ts](../../../src/config/firebase.config.ts)
- [redis.config.ts](../../../src/config/redis.config.ts)
- [user.service.ts](../../../src/modules/user/service.ts)
- [notification.service.ts:17-151](../../../src/modules/notification/service.ts#L17-L151)

## Core Components

- Announcement module: entity, repository, service, and filtering for listing and pagination
- Prompt module: multi-language storage, dynamic selection by language, and user-specific filtering
- Admin orchestration: creates announcements and prompts, manages lists, and triggers background jobs
- Announcement queue and worker: batches users, schedules delivery, and sends FCM notifications
- Notification service: integrates with user tokens and supports grouping and pagination

**Section sources**

- [model.ts:4-27](../../../src/modules/annoucement/model.ts#L4-L27)
- [repo.ts:7-49](../../../src/modules/annoucement/repo.ts#L7-L49)
- [service.ts:6-46](../../../src/modules/annoucement/service.ts#L6-L46)
- [types.ts:1-5](../../../src/modules/annoucement/types.ts#L1-L5)
- [enums.ts:1-5](../../../src/modules/annoucement/enums.ts#L1-L5)
- [model.ts:4-23](../../../src/modules/prompt/model.ts#L4-L23)
- [repo.ts:6-106](../../../src/modules/prompt/repo.ts#L6-L106)
- [service.ts:5-61](../../../src/modules/prompt/service.ts#L5-L61)
- [types.ts:1-5](../../../src/modules/prompt/types.ts#L1-L5)
- [admin.service.ts:43-89](../../../src/modules/admin/service.ts#L43-L89)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts:12-132](../../../src/queues/announcement/announcement.consumer.ts#L12-L132)
- [notification.service.ts:17-151](../../../src/modules/notification/service.ts#L17-L151)

## Architecture Overview

The system separates concerns across modules and uses a queue-driven background worker for scalable broadcast delivery. Admin actions enqueue jobs that fan out to individual user tokens.

```mermaid
sequenceDiagram
participant Admin as "Admin Client"
participant AdminCtl as "AdminController"
participant AdminSvc as "AdminService"
participant AnnSvc as "AnnouncementService"
participant AnnRepo as "AnnouncementRepository"
participant AnnQueue as "AnnouncementQueue"
participant Worker as "AnnouncementConsumer"
participant UserSvc as "UserService"
participant FCM as "Firebase Admin"
Admin->>AdminCtl : "POST /admin/announcements"
AdminCtl->>AdminSvc : "addAnnouncement(dto)"
AdminSvc->>AnnSvc : "save({...})"
AnnSvc->>AnnRepo : "save()"
AdminSvc->>AnnQueue : "add('announcement', payload)"
Note over AnnQueue : "Persisted in Redis via BullMQ"
Worker->>AnnQueue : "consume()"
Worker->>UserSvc : "getUsersWithTokens(batch)"
loop "Batch until empty"
Worker->>AnnQueue : "addBulk('send-announcement', tokens)"
end
Worker->>FCM : "send(notification)"
Worker->>AnnSvc : "updateStatus(delivered)"
```

**Diagram sources**

- [admin.controller.ts](../../../src/modules/admin/controller.ts)
- [admin.service.ts:71-89](../../../src/modules/admin/service.ts#L71-L89)
- [service.ts:6-46](../../../src/modules/annoucement/service.ts#L6-L46)
- [repo.ts:7-49](../../../src/modules/annoucement/repo.ts#L7-L49)
- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts:15-132](../../../src/queues/announcement/announcement.consumer.ts#L15-L132)
- [user.service.ts](../../../src/modules/user/service.ts)
- [firebase.config.ts](../../../src/config/firebase.config.ts)

## Detailed Component Analysis

### Announcement System

- Entity: stores id, name, description, status, scheduled time, and created timestamp
- Repository: persists and queries announcements with pagination and search
- Service: orchestrates saving, listing with pagination, status updates, and deletion
- Status: pending and delivered states
- Filters: page and optional search term

```mermaid
classDiagram
class Announcement {
+string id
+string name
+string description
+AnnouncementStatus status
+Date scheduledTime
+Date createdAt
}
class AnnouncementRepository {
+save(data) Announcement
+findAll(filters) { data, total }
+updateStatus(id, status) void
+deleteById(id) void
}
class AnnouncementService {
+save(data) Announcement
+getAll(filters) paginated
+updateStatus(id, status) void
+deleteAnnouncement(id) void
}
AnnouncementService --> AnnouncementRepository : "uses"
```

**Diagram sources**

- [model.ts:4-27](../../../src/modules/annoucement/model.ts#L4-L27)
- [repo.ts:7-49](../../../src/modules/annoucement/repo.ts#L7-L49)
- [service.ts:6-46](../../../src/modules/annoucement/service.ts#L6-L46)

**Section sources**

- [model.ts:4-27](../../../src/modules/annoucement/model.ts#L4-L27)
- [repo.ts:23-38](../../../src/modules/annoucement/repo.ts#L23-L38)
- [service.ts:16-34](../../../src/modules/annoucement/service.ts#L16-L34)
- [enums.ts:1-5](../../../src/modules/annoucement/enums.ts#L1-L5)
- [types.ts:1-5](../../../src/modules/annoucement/types.ts#L1-L5)

### Announcement Queue and Broadcast Mechanism

- Queue: BullMQ with exponential backoff, completion/failure retention, and Redis connection
- Worker: processes two job types:
  - announcement: batches users, computes delay from scheduled time, enqueues send-announcement jobs per token
  - send-announcement: sends FCM notification and updates status on first delivery
- Safety: lock duration prevents overlapping processing, batch size bounds memory usage

```mermaid
flowchart TD
Start(["Worker Ready"]) --> JobType{"Job Type"}
JobType --> |announcement| Fetch["Fetch Users in Batches"]
Fetch --> HasMore{"Users Found?"}
HasMore --> |Yes| Enqueue["Enqueue send-announcement per FCM Token"]
Enqueue --> DelayCalc["Compute Delay from Scheduled Time"]
DelayCalc --> Enqueue --> Fetch
HasMore --> |No| Complete["Dispatch Complete"]
JobType --> |send-announcement| FirstCheck{"Is First Delivery?"}
FirstCheck --> |Yes| MarkDelivered["Update Status to Delivered"]
FirstCheck --> |No| SkipMark["Skip Status Update"]
MarkDelivered --> SendFCM["Send FCM Notification"]
SkipMark --> SendFCM
SendFCM --> Done(["Completed"])
```

**Diagram sources**

- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts:12-132](../../../src/queues/announcement/announcement.consumer.ts#L12-L132)
- [firebase.config.ts](../../../src/config/firebase.config.ts)
- [user.service.ts](../../../src/modules/user/service.ts)

**Section sources**

- [announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [announcement.consumer.ts:15-132](../../../src/queues/announcement/announcement.consumer.ts#L15-L132)

### Prompt Management System

- Entity: multi-language prompt fields (English, French, Spanish, Arabic) with user prompt relations
- Repository: dynamic SQL selects localized questions, excludes user-specific prompts, supports search and pagination
- Service: formats response with id and localized question, builds pagination metadata
- Controller: reads language from headers, page query param, and delegates to service

```mermaid
classDiagram
class Prompt {
+string id
+string questionEn
+string questionFr
+string questionEs
+string questionAr
+UserPrompt[] userPrompts
}
class PromptRepository {
+save(data) void
+findAll(languageCode, filters, userId?) rows
+updateById(id, data) row
+deleteById(id) void
}
class PromptService {
+save(prompt) void
+getPrompts(languageCode, filters, userId?) result
+updatePrompt(id, data) row
+deletePrompt(id) void
}
PromptService --> PromptRepository : "uses"
```

**Diagram sources**

- [model.ts:4-23](../../../src/modules/prompt/model.ts#L4-L23)
- [repo.ts:6-106](../../../src/modules/prompt/repo.ts#L6-L106)
- [service.ts:5-61](../../../src/modules/prompt/service.ts#L5-L61)

**Section sources**

- [model.ts:4-23](../../../src/modules/prompt/model.ts#L4-L23)
- [repo.ts:19-70](../../../src/modules/prompt/repo.ts#L19-L70)
- [service.ts:10-22](../../../src/modules/prompt/service.ts#L10-L22)
- [controller.ts:7-27](../../../src/modules/prompt/controller.ts#L7-L27)
- [types.ts:1-5](../../../src/modules/prompt/types.ts#L1-L5)

### Translation Support and Version Control

- Translation: SQL CASE selects localized question based on language code
- Version control: updates write to all language columns via partial updates
- Governance: minimum prompts enforced during deletion to preserve baseline prompts

```mermaid
flowchart TD
A["Select Language Code"] --> B["CASE WHEN lang='en' THEN question_en ... END AS question"]
B --> C["Filter/Search by localized field"]
C --> D["Paginate Results"]
D --> E["Return {id, question}"]
```

**Diagram sources**

- [repo.ts:24-61](../../../src/modules/prompt/repo.ts#L24-L61)

**Section sources**

- [repo.ts:24-61](../../../src/modules/prompt/repo.ts#L24-L61)
- [repo.ts:72-93](../../../src/modules/prompt/repo.ts#L72-L93)
- [repo.ts:95-103](../../../src/modules/prompt/repo.ts#L95-L103)

### Dynamic Content Generation and A/B Testing

- Dynamic content: prompts are selected per user locale and filtered to avoid duplicates based on user prompts
- A/B testing: can be layered on top of the prompt selection pipeline by introducing variants and assigning users to buckets; current implementation focuses on localization and exclusion logic

[No sources needed since this section provides conceptual guidance]

### Administrative Automation and Approval Workflows

- Admin actions:
  - Create/update/delete prompts
  - Create announcements with scheduling
  - List announcements and prompts
- Approval workflows: not implemented in code; can be introduced by extending status transitions and requiring approvals before moving from pending to delivered

**Section sources**

- [admin.service.ts:43-105](../../../src/modules/admin/service.ts#L43-L105)
- [admin.dto.ts](../../../src/modules/admin/dto.ts)
- [enums.ts:1-5](../../../src/modules/annoucement/enums.ts#L1-L5)

### User Notification Integration

- Announcement delivery uses FCM tokens retrieved from user service
- Notification service aggregates and paginates notifications with grouping by date and match scores

**Section sources**

- [announcement.consumer.ts:52-106](../../../src/queues/announcement/announcement.consumer.ts#L52-L106)
- [user.service.ts](../../../src/modules/user/service.ts)
- [notification.service.ts:17-151](../../../src/modules/notification/service.ts#L17-L151)

## Dependency Analysis

- AdminService depends on AnnouncementService, PromptService, AnnouncementQueue, and DTOs
- AnnouncementConsumer depends on Redis connection, Firebase Admin, AnnouncementService, and UserService
- PromptRepository depends on AppDataSource for raw SQL and language-based CASE selection
- Controllers depend on services and utilities for localization and messaging

```mermaid
graph LR
AdminService --> AnnouncementService
AdminService --> PromptService
AdminService --> AnnouncementQueue
AnnouncementConsumer --> RedisConfig
AnnouncementConsumer --> FirebaseConfig
AnnouncementConsumer --> AnnouncementService
AnnouncementConsumer --> UserService
PromptRepository --> AppDataSource
PromptController --> PromptService
NotificationService --> UserService
```

**Diagram sources**

- [admin.service.ts:14-132](../../../src/modules/admin/service.ts#L14-L132)
- [announcement.consumer.ts:12-132](../../../src/queues/announcement/announcement.consumer.ts#L12-L132)
- [redis.config.ts](../../../src/config/redis.config.ts)
- [firebase.config.ts](../../../src/config/firebase.config.ts)
- [repo.ts:6-106](../../../src/modules/prompt/repo.ts#L6-L106)
- [controller.ts:6-30](../../../src/modules/prompt/controller.ts#L6-L30)
- [notification.service.ts:17-151](../../../src/modules/notification/service.ts#L17-L151)

**Section sources**

- [admin.service.ts:14-132](../../../src/modules/admin/service.ts#L14-L132)
- [announcement.consumer.ts:12-132](../../../src/queues/announcement/announcement.consumer.ts#L12-L132)
- [repo.ts:6-106](../../../src/modules/prompt/repo.ts#L6-L106)
- [controller.ts:6-30](../../../src/modules/prompt/controller.ts#L6-L30)
- [notification.service.ts:17-151](../../../src/modules/notification/service.ts#L17-L151)

## Performance Considerations

- Batch processing: AnnouncementConsumer fetches users in fixed-size batches to bound memory usage
- Queue backoff: Exponential backoff reduces thundering herd on downstream systems
- Completion/failure retention: Limits disk usage by pruning old jobs after successful or failed completion
- SQL pagination: Repository uses LIMIT/OFFSET with window functions for accurate counts
- Lock duration: Prevents overlapping job processing and improves reliability

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- Announcement not delivered:
  - Verify scheduled time delay calculation and queue consumption
  - Check FCM token validity and device registration
- No users receiving announcements:
  - Confirm batch retrieval and token presence per user
- Prompt not localized:
  - Validate language code extraction and CASE selection logic
- Minimum prompts constraint:
  - Deletion fails if remaining prompts would drop below threshold

**Section sources**

- [announcement.consumer.ts:40-106](../../../src/queues/announcement/announcement.consumer.ts#L40-L106)
- [repo.ts:95-103](../../../src/modules/prompt/repo.ts#L95-L103)
- [firebase.config.ts](../../../src/config/firebase.config.ts)

## Conclusion

The announcement and prompt management system provides a robust foundation for administrative content control:

- Scalable broadcast delivery via queue and worker
- Multi-language prompt storage and dynamic selection
- Administrative automation for creation, scheduling, and governance
- Room for enhancement with formal approval workflows and A/B testing integrations

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Practical Examples

- Announcement campaign
  - Admin creates an announcement with a future scheduled time
  - Worker batches users and enqueues per-token send jobs with computed delay
  - First delivery updates status to delivered

- Prompt customization
  - Admin saves a prompt; all language columns initialized with the same value
  - Users receive prompts localized to their language preference
  - Admin updates prompts; all languages updated atomically

- Content distribution strategies
  - Use search filters to target announcements by name or description
  - Exclude previously seen prompts per user to reduce repetition

[No sources needed since this section provides conceptual guidance]
