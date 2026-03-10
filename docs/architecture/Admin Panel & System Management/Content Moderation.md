# Content Moderation

<cite>
**Referenced Files in This Document**
- [admin/service.ts](file://src/modules/admin/service.ts)
- [admin/controller.ts](file://src/modules/admin/controller.ts)
- [admin/dto.ts](file://src/modules/admin/dto.ts)
- [admin/route.ts](file://src/modules/admin/route.ts)
- [annoucement/service.ts](file://src/modules/annoucement/service.ts)
- [annoucement/repo.ts](file://src/modules/annoucement/repo.ts)
- [annoucement/model.ts](file://src/modules/annoucement/model.ts)
- [prompt/service.ts](file://src/modules/prompt/service.ts)
- [prompt/repo.ts](file://src/modules/prompt/repo.ts)
- [prompt/model.ts](file://src/modules/prompt/model.ts)
- [queues/announcement/announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts)
- [queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts)
- [queues/notification/notification.queue.ts](file://src/queues/notification/notification.queue.ts)
- [queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts)
- [notification/service.ts](file://src/modules/notification/service.ts)
- [notification/repo.ts](file://src/modules/notification/repo.ts)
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
This document provides comprehensive content moderation documentation for administrative oversight. It covers:
- Announcement management: creation, listing, and persistence
- Prompt management for moderation and AI-generated content oversight
- Admin service methods for dashboard statistics, user listings, and moderation-related workflows
- API specifications for content moderation endpoints
- Automated content screening and notification integrations via queues and workers

The goal is to enable administrators to manage platform-wide announcements, curate prompts guiding AI behavior, and oversee moderation workflows while ensuring scalable, reliable, and observable operations.

## Project Structure
The content moderation features are organized around modular services, repositories, models, queues, and controllers. The admin module exposes endpoints for announcements and prompts, delegates persistence to dedicated services, and integrates with asynchronous queues for broadcasting and notifications.

```mermaid
graph TB
subgraph "Admin Module"
AC["AdminController<br/>routes -> controller"]
AS["AdminService<br/>orchestrates calls"]
DTO["DTOs<br/>validation"]
end
subgraph "Announcement Module"
AMS["Announcement Model"]
AR["Announcement Repo"]
ASvc["Announcement Service"]
end
subgraph "Prompt Module"
PM["Prompt Model"]
PR["Prompt Repo"]
PSvc["Prompt Service"]
end
subgraph "Queues & Workers"
AQ["Announcement Queue"]
AW["Announcement Consumer"]
NQ["Notification Queue"]
NW["Notification Consumer"]
end
AC --> AS
AS --> ASvc
AS --> PSvc
AS --> AQ
ASvc --> AR
PSvc --> PR
AR --> AMS
PR --> PM
AQ --> AW
NQ --> NW
```

**Diagram sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [admin/service.ts](file://src/modules/admin/service.ts#L1-L53)
- [admin/dto.ts](file://src/modules/admin/dto.ts#L1-L24)
- [annoucement/service.ts](file://src/modules/annoucement/service.ts#L1-L29)
- [annoucement/repo.ts](file://src/modules/annoucement/repo.ts#L1-L32)
- [annoucement/model.ts](file://src/modules/annoucement/model.ts#L1-L17)
- [prompt/service.ts](file://src/modules/prompt/service.ts#L1-L54)
- [prompt/repo.ts](file://src/modules/prompt/repo.ts#L1-L66)
- [prompt/model.ts](file://src/modules/prompt/model.ts#L1-L24)
- [queues/announcement/announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L13)
- [queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L121)
- [queues/notification/notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L13)
- [queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)

**Section sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [admin/service.ts](file://src/modules/admin/service.ts#L1-L53)
- [admin/dto.ts](file://src/modules/admin/dto.ts#L1-L24)
- [admin/route.ts](file://src/modules/admin/route.ts#L1-L23)
- [annoucement/service.ts](file://src/modules/annoucement/service.ts#L1-L29)
- [annoucement/repo.ts](file://src/modules/annoucement/repo.ts#L1-L32)
- [annoucement/model.ts](file://src/modules/annoucement/model.ts#L1-L17)
- [prompt/service.ts](file://src/modules/prompt/service.ts#L1-L54)
- [prompt/repo.ts](file://src/modules/prompt/repo.ts#L1-L66)
- [prompt/model.ts](file://src/modules/prompt/model.ts#L1-L24)
- [queues/announcement/announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L13)
- [queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L121)
- [queues/notification/notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L13)
- [queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)

## Core Components
- Admin Controller: Exposes endpoints for dashboard statistics, user listing, announcement creation, announcement listing, prompt creation, and prompt listing.
- Admin Service: Orchestrates business logic, persists announcements, saves prompts, and coordinates queues.
- Announcement Service/Repo/Model: Persist and paginate announcements.
- Prompt Service/Repo/Model: Manage prompts across languages and support search and pagination.
- Queues and Workers: Announcement queue for batching and dispatching notifications; Notification queue for general notification handling.

**Section sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [admin/service.ts](file://src/modules/admin/service.ts#L1-L53)
- [annoucement/service.ts](file://src/modules/annoucement/service.ts#L1-L29)
- [annoucement/repo.ts](file://src/modules/annoucement/repo.ts#L1-L32)
- [annoucement/model.ts](file://src/modules/annoucement/model.ts#L1-L17)
- [prompt/service.ts](file://src/modules/prompt/service.ts#L1-L54)
- [prompt/repo.ts](file://src/modules/prompt/repo.ts#L1-L66)
- [prompt/model.ts](file://src/modules/prompt/model.ts#L1-L24)
- [queues/announcement/announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L13)
- [queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L121)
- [queues/notification/notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L13)
- [queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L1-L52)

## Architecture Overview
The system separates concerns across controllers, services, repositories, and queues. Admin actions trigger synchronous persistence and asynchronous broadcasting. Notifications leverage a separate queue and worker pipeline.

```mermaid
sequenceDiagram
participant Admin as "Admin Controller"
participant Service as "Admin Service"
participant AnnSvc as "Announcement Service"
participant AnnRepo as "Announcement Repo"
participant AnnQueue as "Announcement Queue"
participant AnnWorker as "Announcement Consumer"
participant NotifQueue as "Notification Queue"
Admin->>Service : "addAnnouncement(title, description)"
Service->>AnnQueue : "enqueue 'announcement' job"
Service->>AnnSvc : "save(name, description)"
AnnSvc->>AnnRepo : "persist announcement"
AnnQueue-->>AnnWorker : "dispatch batched jobs"
AnnWorker->>NotifQueue : "enqueue 'send-announcement' per user"
```

**Diagram sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L42-L53)
- [admin/service.ts](file://src/modules/admin/service.ts#L35-L45)
- [annoucement/service.ts](file://src/modules/annoucement/service.ts#L4-L7)
- [annoucement/repo.ts](file://src/modules/annoucement/repo.ts#L12-L15)
- [queues/announcement/announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L4-L12)
- [queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L12-L32)
- [queues/notification/notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L12)

## Detailed Component Analysis

### Announcement Management
- Creation: Admin posts title and description; the system enqueues an announcement job and persists the record synchronously.
- Listing: Paginated retrieval of announcements sorted by creation time.
- Broadcasting: Announcement consumer batches users and enqueues per-user send jobs for delivery.

```mermaid
sequenceDiagram
participant Client as "Client"
participant AdminCtrl as "AdminController"
participant AdminSvc as "AdminService"
participant AnnSvc as "AnnouncementService"
participant AnnRepo as "AnnouncementRepository"
participant AnnQueue as "AnnouncementQueue"
participant AnnWorker as "AnnouncementConsumer"
Client->>AdminCtrl : "POST /admin/announcement"
AdminCtrl->>AdminSvc : "addAnnouncement(dto)"
AdminSvc->>AnnQueue : "add('announcement', {title, body})"
AdminSvc->>AnnSvc : "save({name, description})"
AnnSvc->>AnnRepo : "save()"
Note over AnnQueue : "Worker consumes and batches users"
AnnWorker-->>AnnQueue : "addBulk('send-announcement', users)"
```

**Diagram sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L42-L53)
- [admin/service.ts](file://src/modules/admin/service.ts#L35-L45)
- [annoucement/service.ts](file://src/modules/annoucement/service.ts#L4-L7)
- [annoucement/repo.ts](file://src/modules/annoucement/repo.ts#L12-L15)
- [queues/announcement/announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L4-L12)
- [queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L44-L88)

**Section sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L42-L68)
- [admin/service.ts](file://src/modules/admin/service.ts#L35-L49)
- [annoucement/service.ts](file://src/modules/annoucement/service.ts#L9-L25)
- [annoucement/repo.ts](file://src/modules/annoucement/repo.ts#L17-L28)
- [annoucement/model.ts](file://src/modules/annoucement/model.ts#L3-L16)
- [queues/announcement/announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L4-L12)
- [queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L12-L88)

### Prompt Management for Moderation and AI Oversight
- Saving prompts: Admin creates prompts; the system stores localized questions across supported languages.
- Listing prompts: Admin retrieves paginated lists filtered by optional search term and language-specific column selection.

```mermaid
sequenceDiagram
participant Client as "Client"
participant AdminCtrl as "AdminController"
participant AdminSvc as "AdminService"
participant PSvc as "PromptService"
participant PRepo as "PromptRepository"
Client->>AdminCtrl : "POST /admin/prompt"
AdminCtrl->>AdminSvc : "savePrompt(dto)"
AdminSvc->>PSvc : "save({questionEn|Fr|Es|Ar})"
PSvc->>PRepo : "save()"
Client->>AdminCtrl : "GET /admin/prompt/all?page&search"
AdminCtrl->>AdminSvc : "getPrompts(lang, filters)"
AdminSvc->>PSvc : "getPrompts(lang, filters)"
PSvc->>PRepo : "findAll(lang, filters)"
PRepo-->>PSvc : "formatted rows with totalCount"
PSvc-->>AdminCtrl : "paginated response"
```

**Diagram sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L70-L103)
- [admin/service.ts](file://src/modules/admin/service.ts#L16-L33)
- [prompt/service.ts](file://src/modules/prompt/service.ts#L6-L14)
- [prompt/repo.ts](file://src/modules/prompt/repo.ts#L19-L62)
- [prompt/model.ts](file://src/modules/prompt/model.ts#L4-L23)

**Section sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L70-L103)
- [admin/service.ts](file://src/modules/admin/service.ts#L16-L33)
- [prompt/service.ts](file://src/modules/prompt/service.ts#L10-L50)
- [prompt/repo.ts](file://src/modules/prompt/repo.ts#L19-L62)
- [prompt/model.ts](file://src/modules/prompt/model.ts#L4-L23)

### Admin Service Methods for Moderation Workflows
- Dashboard statistics: Aggregated metrics for timeframes.
- User listing: Filterable listing of users by verification and suspension status.
- Announcement orchestration: Enqueue broadcast job and persist announcement.
- Prompt management: Save and list prompts with pagination and search.

```mermaid
flowchart TD
Start(["Admin Action"]) --> Dash["getDashboardStats(filter)"]
Start --> Users["getUsers(filters)"]
Start --> Ann["addAnnouncement(dto)"]
Start --> Prompts["getPrompts(lang, filters)"]
Start --> SavePrompt["savePrompt(dto)"]
Dash --> End(["Response"])
Users --> End
Ann --> End
Prompts --> End
SavePrompt --> End
```

**Diagram sources**
- [admin/service.ts](file://src/modules/admin/service.ts#L8-L49)

**Section sources**
- [admin/service.ts](file://src/modules/admin/service.ts#L8-L49)

### Notification Integration for User Communications
- Notification service: Retrieves paginated notifications grouped by date, enriches with sender metadata and match scores, and marks as read upon access.
- Notification repository: Executes SQL queries to join users, photos, and reactions; supports marking all as read.
- Notification queue and worker: General-purpose pipeline for notification handlers.

```mermaid
sequenceDiagram
participant Client as "Client"
participant NotifSvc as "NotificationService"
participant NotifRepo as "NotificationRepository"
participant NotifQueue as "NotificationQueue"
participant NotifWorker as "NotificationConsumer"
Client->>NotifSvc : "getNotifications(userId, lang, {page})"
NotifSvc->>NotifRepo : "findNotificationsByUserId(userId, page)"
NotifRepo-->>NotifSvc : "notifications + totalCount"
NotifSvc-->>Client : "grouped notifications + pagination"
Note over NotifQueue,NotifWorker : "Other notification jobs enqueue and process via handler factory"
```

**Diagram sources**
- [notification/service.ts](file://src/modules/notification/service.ts#L18-L108)
- [notification/repo.ts](file://src/modules/notification/repo.ts#L20-L68)
- [queues/notification/notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L12)
- [queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L31)

**Section sources**
- [notification/service.ts](file://src/modules/notification/service.ts#L18-L148)
- [notification/repo.ts](file://src/modules/notification/repo.ts#L20-L103)
- [queues/notification/notification.queue.ts](file://src/queues/notification/notification.queue.ts#L4-L12)
- [queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L9-L51)

## Dependency Analysis
- Admin module depends on:
  - Announcement service for persistence and listing
  - Prompt service for prompt CRUD
  - Announcement queue for asynchronous broadcasting
- Announcement consumer depends on:
  - Announcement queue for ingestion
  - Notification queue for per-user dispatch
- Notification service/repository depend on:
  - Notification queue and worker for processing
  - AWS CloudFront URL for image URLs
  - Rekognition similarity scoring for match scores

```mermaid
graph LR
AdminCtrl["AdminController"] --> AdminSvc["AdminService"]
AdminSvc --> AnnSvc["AnnouncementService"]
AdminSvc --> PSvc["PromptService"]
AdminSvc --> AnnQueue["AnnouncementQueue"]
AnnSvc --> AnnRepo["AnnouncementRepository"]
PSvc --> PRepo["PromptRepository"]
AnnQueue --> AnnWorker["AnnouncementConsumer"]
AnnWorker --> NotifQueue["NotificationQueue"]
NotifSvc["NotificationService"] --> NotifRepo["NotificationRepository"]
NotifRepo --> NotifQueue
```

**Diagram sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [admin/service.ts](file://src/modules/admin/service.ts#L1-L53)
- [annoucement/service.ts](file://src/modules/annoucement/service.ts#L1-L29)
- [annoucement/repo.ts](file://src/modules/annoucement/repo.ts#L1-L32)
- [prompt/service.ts](file://src/modules/prompt/service.ts#L1-L54)
- [prompt/repo.ts](file://src/modules/prompt/repo.ts#L1-L66)
- [queues/announcement/announcement.queue.ts](file://src/queues/announcement/announcement.queue.ts#L1-L13)
- [queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L1-L121)
- [queues/notification/notification.queue.ts](file://src/queues/notification/notification.queue.ts#L1-L13)
- [notification/service.ts](file://src/modules/notification/service.ts#L1-L151)
- [notification/repo.ts](file://src/modules/notification/repo.ts#L1-L106)

**Section sources**
- [admin/service.ts](file://src/modules/admin/service.ts#L1-L53)
- [queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L12-L32)
- [notification/service.ts](file://src/modules/notification/service.ts#L18-L108)

## Performance Considerations
- Announcement broadcasting:
  - Batching users in fixed-size chunks to avoid memory pressure
  - Rate limiting per time window to prevent downstream overload
  - Retries with exponential backoff for resilience
- Prompt listing:
  - SQL window functions for accurate totalCount
  - Pagination with constant page size for predictable load
- Notification retrieval:
  - Single pass grouping by date keys
  - Asynchronous marking of unread notifications to reduce contention

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Announcement job failures:
  - Review worker logs for “failed” events and job names
  - Confirm Redis connectivity and queue configuration
- Notification delivery:
  - Verify NotificationConsumer readiness and handler factory execution
  - Check CloudFront URL configuration for image paths
- Validation errors:
  - DTO validation ensures minimum/maximum lengths and non-empty fields for prompts and announcements

**Section sources**
- [queues/announcement/announcement.consumer.ts](file://src/queues/announcement/announcement.consumer.ts#L112-L119)
- [queues/notification/notification.consumer.ts](file://src/queues/notification/notification.consumer.ts#L38-L50)
- [admin/dto.ts](file://src/modules/admin/dto.ts#L3-L23)

## Conclusion
The content moderation subsystem provides a robust foundation for administrative oversight:
- Announcements are persisted reliably and broadcast asynchronously with rate control and retries
- Prompts are managed centrally with multi-language support and search
- Admin endpoints expose straightforward workflows for moderation tasks
- Notification infrastructure supports user communication and moderation-related alerts

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Specifications

- Dashboard Statistics
  - Method: GET
  - Path: /admin/dashboard/stats
  - Query parameters:
    - filter: monthly | annually
  - Response: aggregated stats

- Users Listing
  - Method: GET
  - Path: /admin/user/all
  - Query parameters:
    - page: number (default: 1)
    - isVerified: boolean (optional)
    - isSuspended: boolean (optional)
  - Response: paginated user list

- Add Announcement
  - Method: POST
  - Path: /admin/announcement
  - Body: AnnouncementDto
    - title: string (min 10, max 50)
    - description: string (min 10, max 150)
  - Response: created announcement

- List Announcements
  - Method: GET
  - Path: /admin/announcement/all
  - Query parameters:
    - page: number (default: 1)
  - Response: paginated announcements

- Save Prompt
  - Method: POST
  - Path: /admin/prompt
  - Body: PromptDto
    - question: string (min 10, max 150)
  - Response: saved prompt

- List Prompts
  - Method: GET
  - Path: /admin/prompt/all
  - Query parameters:
    - page: number (default: 1)
    - search: string (optional)
  - Headers:
    - Accept-Language: en | fr | es | ar
  - Response: paginated prompts

**Section sources**
- [admin/route.ts](file://src/modules/admin/route.ts#L8-L21)
- [admin/dto.ts](file://src/modules/admin/dto.ts#L3-L23)
- [admin/controller.ts](file://src/modules/admin/controller.ts#L6-L103)