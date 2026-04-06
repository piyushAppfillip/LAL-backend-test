# Content Moderation

<cite>
**Referenced Files in This Document**
- [admin/controller.ts](../../../src/modules/admin/controller.ts)
- [admin/service.ts](../../../src/modules/admin/service.ts)
- [admin/route.ts](../../../src/modules/admin/route.ts)
- [admin/dto.ts](../../../src/modules/admin/dto.ts)
- [reports/controller.ts](../../../src/modules/reports/controller.ts)
- [reports/service.ts](../../../src/modules/reports/service.ts)
- [reports/repo.ts](../../../src/modules/reports/repo.ts)
- [reports/model.ts](../../../src/modules/reports/model.ts)
- [reports/types.ts](../../../src/modules/reports/types.ts)
- [reports/message.ts](../../../src/modules/reports/message.ts)
- [user/service.ts](../../../src/modules/user/service.ts)
- [user/repo.ts](../../../src/modules/user/repo.ts)
- [annoucement/service.ts](../../../src/modules/annoucement/service.ts)
- [annoucement/repo.ts](../../../src/modules/annoucement/repo.ts)
- [annoucement/model.ts](../../../src/modules/annoucement/model.ts)
- [prompt/service.ts](../../../src/modules/prompt/service.ts)
- [prompt/repo.ts](../../../src/modules/prompt/repo.ts)
- [prompt/model.ts](../../../src/modules/prompt/model.ts)
- [queues/announcement/announcement.queue.ts](../../../src/queues/announcement/announcement.queue.ts)
- [queues/announcement/announcement.consumer.ts](../../../src/queues/announcement/announcement.consumer.ts)
- [queues/notification/notification.queue.ts](../../../src/queues/notification/notification.queue.ts)
- [queues/notification/notification.consumer.ts](../../../src/queues/notification/notification.consumer.ts)
- [notification/service.ts](../../../src/modules/notification/service.ts)
- [notification/repo.ts](../../../src/modules/notification/repo.ts)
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

This document provides comprehensive content moderation documentation for administrative oversight of platform content. It explains the reporting system for handling user complaints, content violations, and system abuse reports, and documents the moderation workflow including report triage, evidence collection, decision-making processes, and enforcement actions. It also details the content review interface, automated detection systems, and manual review procedures, along with moderation team management, escalation procedures, and quality assurance measures. Practical examples of common moderation scenarios, policy enforcement, and community guideline applications are included, alongside guidance on moderation bias prevention, consistency measures, and administrative training requirements.

## Project Structure

The content moderation subsystem is composed of:

- Admin module: routes, controllers, services, and DTOs for dashboard statistics, user listing, suspensions/un-suspensions, announcements, prompts, and report listing.
- Reports module: user-generated reports with validation, persistence, and listing with pagination and search.
- User module: user listing with filters, suspension toggles, and dashboard statistics used by admins.
- Announcement module: persistent announcements with scheduling and listing.
- Prompt module: centralized prompts for AI moderation and content guidance.
- Queues and workers: asynchronous broadcasting for announcements and general notification handling.

```mermaid
graph TB
subgraph "Admin Module"
AC["AdminController"]
AS["AdminService"]
DTO["DTOs"]
end
subgraph "Reports Module"
RC["ReportsController"]
RS["ReportsService"]
RR["ReportsRepository"]
RM["Report Model"]
end
subgraph "User Module"
USvc["UserService"]
URepo["UserRepository"]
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
AS --> RS
AS --> USvc
AS --> ASvc
AS --> PSvc
AS --> AQ
RS --> RR
RR --> RM
AR --> AMS
PR --> PM
AQ --> AW
NQ --> NW
```

**Diagram sources**

- [admin/controller.ts:1-193](../../../src/modules/admin/controller.ts#L1-L193)
- [admin/service.ts:1-132](../../../src/modules/admin/service.ts#L1-L132)
- [reports/controller.ts:1-37](../../../src/modules/reports/controller.ts#L1-L37)
- [reports/service.ts:1-58](../../../src/modules/reports/service.ts#L1-L58)
- [reports/repo.ts:1-138](../../../src/modules/reports/repo.ts#L1-L138)
- [reports/model.ts:1-45](../../../src/modules/reports/model.ts#L1-L45)
- [user/service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [user/repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [annoucement/service.ts:1-47](../../../src/modules/annoucement/service.ts#L1-L47)
- [annoucement/repo.ts:1-50](../../../src/modules/annoucement/repo.ts#L1-L50)
- [annoucement/model.ts:1-28](../../../src/modules/annoucement/model.ts#L1-L28)
- [prompt/service.ts:1-54](../../../src/modules/prompt/service.ts#L1-L54)
- [prompt/repo.ts:1-66](../../../src/modules/prompt/repo.ts#L1-L66)
- [prompt/model.ts:1-24](../../../src/modules/prompt/model.ts#L1-L24)
- [queues/announcement/announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [queues/announcement/announcement.consumer.ts:1-121](../../../src/queues/announcement/announcement.consumer.ts#L1-L121)
- [queues/notification/notification.queue.ts:1-13](../../../src/queues/notification/notification.queue.ts#L1-L13)
- [queues/notification/notification.consumer.ts:1-52](../../../src/queues/notification/notification.consumer.ts#L1-L52)

**Section sources**

- [admin/controller.ts:1-193](../../../src/modules/admin/controller.ts#L1-L193)
- [admin/service.ts:1-132](../../../src/modules/admin/service.ts#L1-L132)
- [reports/controller.ts:1-37](../../../src/modules/reports/controller.ts#L1-L37)
- [reports/service.ts:1-58](../../../src/modules/reports/service.ts#L1-L58)
- [reports/repo.ts:1-138](../../../src/modules/reports/repo.ts#L1-L138)
- [reports/model.ts:1-45](../../../src/modules/reports/model.ts#L1-L45)
- [user/service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [user/repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [annoucement/service.ts:1-47](../../../src/modules/annoucement/service.ts#L1-L47)
- [annoucement/repo.ts:1-50](../../../src/modules/annoucement/repo.ts#L1-L50)
- [annoucement/model.ts:1-28](../../../src/modules/annoucement/model.ts#L1-L28)
- [prompt/service.ts:1-54](../../../src/modules/prompt/service.ts#L1-L54)
- [prompt/repo.ts:1-66](../../../src/modules/prompt/repo.ts#L1-L66)
- [prompt/model.ts:1-24](../../../src/modules/prompt/model.ts#L1-L24)
- [queues/announcement/announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [queues/announcement/announcement.consumer.ts:1-121](../../../src/queues/announcement/announcement.consumer.ts#L1-L121)
- [queues/notification/notification.queue.ts:1-13](../../../src/queues/notification/notification.queue.ts#L1-L13)
- [queues/notification/notification.consumer.ts:1-52](../../../src/queues/notification/notification.consumer.ts#L1-L52)

## Core Components

- Admin Controller: Exposes endpoints for dashboard statistics, user listing, suspend/unsuspend, announcement CRUD, prompt CRUD, and report listing.
- Admin Service: Orchestrates business logic, persists announcements, saves prompts, coordinates queues, manages suspensions/un-suspensions, and retrieves reports.
- Reports Controller/Service/Repository/Model: Handles report creation with validation, media uploads, uniqueness checks, and listing with pagination and search.
- User Service/Repository: Provides user listing with filters, suspension toggles, and dashboard statistics.
- Announcement Service/Repository/Model: Manages announcement persistence, listing, status updates, and deletion.
- Prompt Service/Repository/Model: Centralized prompts across languages with CRUD and listing.
- Queues and Workers: Announcement queue for batching and dispatching notifications; Notification queue for general notification handling.

**Section sources**

- [admin/controller.ts:1-193](../../../src/modules/admin/controller.ts#L1-L193)
- [admin/service.ts:1-132](../../../src/modules/admin/service.ts#L1-L132)
- [reports/controller.ts:1-37](../../../src/modules/reports/controller.ts#L1-L37)
- [reports/service.ts:1-58](../../../src/modules/reports/service.ts#L1-L58)
- [reports/repo.ts:1-138](../../../src/modules/reports/repo.ts#L1-L138)
- [reports/model.ts:1-45](../../../src/modules/reports/model.ts#L1-L45)
- [user/service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [user/repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [annoucement/service.ts:1-47](../../../src/modules/annoucement/service.ts#L1-L47)
- [annoucement/repo.ts:1-50](../../../src/modules/annoucement/repo.ts#L1-L50)
- [annoucement/model.ts:1-28](../../../src/modules/annoucement/model.ts#L1-L28)
- [prompt/service.ts:1-54](../../../src/modules/prompt/service.ts#L1-L54)
- [prompt/repo.ts:1-66](../../../src/modules/prompt/repo.ts#L1-L66)
- [prompt/model.ts:1-24](../../../src/modules/prompt/model.ts#L1-L24)
- [queues/announcement/announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [queues/announcement/announcement.consumer.ts:1-121](../../../src/queues/announcement/announcement.consumer.ts#L1-L121)
- [queues/notification/notification.queue.ts:1-13](../../../src/queues/notification/notification.queue.ts#L1-L13)
- [queues/notification/notification.consumer.ts:1-52](../../../src/queues/notification/notification.consumer.ts#L1-L52)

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
Admin->>Service : "addAnnouncement(title, description, scheduledTime)"
Service->>AnnQueue : "enqueue 'announcement' job"
Service->>AnnSvc : "save({name, description, scheduledTime})"
AnnSvc->>AnnRepo : "persist announcement"
AnnQueue-->>AnnWorker : "dispatch batched jobs"
AnnWorker->>NotifQueue : "enqueue 'send-announcement' per user"
```

**Diagram sources**

- [admin/controller.ts:67-78](../../../src/modules/admin/controller.ts#L67-L78)
- [admin/service.ts:71-89](../../../src/modules/admin/service.ts#L71-L89)
- [annoucement/service.ts:7-14](../../../src/modules/annoucement/service.ts#L7-L14)
- [annoucement/repo.ts:14-21](../../../src/modules/annoucement/repo.ts#L14-L21)
- [queues/announcement/announcement.queue.ts:4-12](../../../src/queues/announcement/announcement.queue.ts#L4-L12)
- [queues/announcement/announcement.consumer.ts:12-32](../../../src/queues/announcement/announcement.consumer.ts#L12-L32)
- [queues/notification/notification.queue.ts:4-12](../../../src/queues/notification/notification.queue.ts#L4-L12)

## Detailed Component Analysis

### Reporting System for User Complaints, Content Violations, and System Abuse

- Submission: Users submit reports with a target user, reason, description, and media evidence. Validation ensures media presence, prevents self-reports, and enforces uniqueness per reporter-reported pair.
- Persistence: Reports are stored with foreign keys to reporter and reported users, reason, description, and media array.
- Listing: Admins list reports with pagination and search across reporter/full name, reported/full name, and reason.

```mermaid
sequenceDiagram
participant Client as "Client"
participant RC as "ReportsController"
participant RS as "ReportsService"
participant RR as "ReportsRepository"
participant RM as "Report Model"
Client->>RC : "POST /reports (reporterId, reportedId, reason, description, media[])"
RC->>RS : "createReport({reporterId, reportedId, reason, description, media}, languageCode)"
RS->>RR : "findByReporterIdAndReportedId(reporterId, reportedId)"
RR-->>RS : "existing report?"
alt Already reported
RS-->>RC : "BadRequestException"
else Valid
RS->>RR : "save({reporter, reported, reason, description, media})"
RR->>RM : "create/save"
RM-->>RR : "persisted report"
RR-->>RS : "Report"
RS-->>RC : "Report"
RC-->>Client : "201 Created"
end
```

**Diagram sources**

- [reports/controller.ts:7-33](../../../src/modules/reports/controller.ts#L7-L33)
- [reports/service.ts:9-46](../../../src/modules/reports/service.ts#L9-L46)
- [reports/repo.ts:14-30](../../../src/modules/reports/repo.ts#L14-L30)
- [reports/model.ts:12-44](../../../src/modules/reports/model.ts#L12-L44)

**Section sources**

- [reports/controller.ts:1-37](../../../src/modules/reports/controller.ts#L1-L37)
- [reports/service.ts:1-58](../../../src/modules/reports/service.ts#L1-L58)
- [reports/repo.ts:1-138](../../../src/modules/reports/repo.ts#L1-L138)
- [reports/model.ts:1-45](../../../src/modules/reports/model.ts#L1-L45)
- [reports/types.ts:1-5](../../../src/modules/reports/types.ts#L1-L5)
- [reports/message.ts:1-30](../../../src/modules/reports/message.ts#L1-L30)

### Moderation Workflow: Triage, Evidence Collection, Decision-Making, Enforcement

- Triage: Admins list reports and filter/search to prioritize high-risk cases. Evidence includes media links resolved via CloudFront URL.
- Evidence Collection: Media keys are stored and reconstructed into public URLs for review.
- Decision-Making: Admins suspend reported users and unsuspend when appropriate; unsuspension can be coupled with report deletion in a transaction.
- Enforcement Actions: Suspension toggles are applied atomically; unsuspension removes the report record.

```mermaid
flowchart TD
Start(["Admin Action"]) --> ListReports["GET /admin/report/all?page&search"]
ListReports --> Review["Review Evidence (media, reporter, reported)"]
Review --> Decide{"Decision"}
Decide --> |Suspend| Suspend["PATCH /admin/user/{userId}/suspend"]
Decide --> |Unsuspend| UnSuspend["PATCH /admin/user/{userId}/unsuspend/{reportId}"]
Suspend --> End(["Response"])
UnSuspend --> End
```

**Diagram sources**

- [admin/controller.ts:147-165](../../../src/modules/admin/controller.ts#L147-L165)
- [admin/service.ts:28-41](../../../src/modules/admin/service.ts#L28-L41)
- [reports/repo.ts:132-134](../../../src/modules/reports/repo.ts#L132-L134)

**Section sources**

- [admin/controller.ts:147-165](../../../src/modules/admin/controller.ts#L147-L165)
- [admin/service.ts:28-41](../../../src/modules/admin/service.ts#L28-L41)
- [reports/repo.ts:132-134](../../../src/modules/reports/repo.ts#L132-L134)

### Content Review Interface and Manual Review Procedures

- Admin endpoints provide paginated lists of reports and users, enabling manual triage and review.
- User listing supports filtering by verification and suspension status, aiding targeted reviews.
- Suspensions can be toggled per user; unsuspension can be paired with report deletion to close the loop.

```mermaid
sequenceDiagram
participant Admin as "Admin Controller"
participant AdminSvc as "AdminService"
participant USvc as "UserService"
participant URepo as "UserRepository"
participant RSvc as "ReportsService"
participant RRepo as "ReportsRepository"
Admin->>AdminSvc : "getUsers({page,isVerified,isSuspended,search})"
AdminSvc->>USvc : "getUsers(filters)"
USvc->>URepo : "findUsers(filters)"
URepo-->>USvc : "users + pagination"
USvc-->>AdminSvc : "users"
AdminSvc-->>Admin : "users"
Admin->>AdminSvc : "suspendUser(userId)"
AdminSvc->>USvc : "updateSuspendStatus(userId, true)"
Admin->>AdminSvc : "unsuspendUser(userId, reportId)"
AdminSvc->>RRepo : "deleteById(reportId, manager)"
RRepo-->>AdminSvc : "deleted"
AdminSvc->>USvc : "updateSuspendStatus(userId, false, manager)"
```

**Diagram sources**

- [admin/controller.ts:21-65](../../../src/modules/admin/controller.ts#L21-L65)
- [admin/service.ts:19-41](../../../src/modules/admin/service.ts#L19-L41)
- [user/service.ts:56-90](../../../src/modules/user/service.ts#L56-L90)
- [user/repo.ts:14-91](../../../src/modules/user/repo.ts#L14-L91)
- [reports/service.ts:52-54](../../../src/modules/reports/service.ts#L52-L54)
- [reports/repo.ts:132-134](../../../src/modules/reports/repo.ts#L132-L134)

**Section sources**

- [admin/controller.ts:21-65](../../../src/modules/admin/controller.ts#L21-L65)
- [admin/service.ts:19-41](../../../src/modules/admin/service.ts#L19-L41)
- [user/service.ts:56-90](../../../src/modules/user/service.ts#L56-L90)
- [user/repo.ts:14-91](../../../src/modules/user/repo.ts#L14-L91)
- [reports/service.ts:52-54](../../../src/modules/reports/service.ts#L52-L54)
- [reports/repo.ts:132-134](../../../src/modules/reports/repo.ts#L132-L134)

### Automated Detection Systems and Notification Integration

- Announcement broadcasting: Announcement queue enqueues jobs; consumer batches users and enqueues per-user send jobs for delivery.
- Notification service: Retrieves paginated notifications grouped by date, enriched with sender metadata and match scores, and marks as read upon access.
- Notification queue and worker: General-purpose pipeline for notification handlers.

```mermaid
sequenceDiagram
participant Admin as "Admin Controller"
participant AdminSvc as "AdminService"
participant AnnSvc as "AnnouncementService"
participant AnnRepo as "AnnouncementRepository"
participant AnnQueue as "AnnouncementQueue"
participant AnnWorker as "AnnouncementConsumer"
participant NotifQueue as "NotificationQueue"
participant NotifSvc as "NotificationService"
participant NotifRepo as "NotificationRepository"
Admin->>AdminSvc : "addAnnouncement(dto)"
AdminSvc->>AnnQueue : "add('announcement', {announcementId,title,body,scheduledTime})"
AdminSvc->>AnnSvc : "save({name,description,scheduledTime})"
AnnSvc->>AnnRepo : "save()"
AnnQueue-->>AnnWorker : "dispatch batched jobs"
AnnWorker->>NotifQueue : "enqueue 'send-announcement' per user"
Client->>NotifSvc : "getNotifications(userId, lang, {page})"
NotifSvc->>NotifRepo : "findNotificationsByUserId(userId, page)"
NotifRepo-->>NotifSvc : "notifications + totalCount"
NotifSvc-->>Client : "grouped notifications + pagination"
```

**Diagram sources**

- [admin/controller.ts:67-78](../../../src/modules/admin/controller.ts#L67-L78)
- [admin/service.ts:71-89](../../../src/modules/admin/service.ts#L71-L89)
- [annoucement/service.ts:7-14](../../../src/modules/annoucement/service.ts#L7-L14)
- [annoucement/repo.ts:14-21](../../../src/modules/annoucement/repo.ts#L14-L21)
- [queues/announcement/announcement.queue.ts:4-12](../../../src/queues/announcement/announcement.queue.ts#L4-L12)
- [queues/announcement/announcement.consumer.ts:12-32](../../../src/queues/announcement/announcement.consumer.ts#L12-L32)
- [notification/service.ts:18-108](../../../src/modules/notification/service.ts#L18-L108)
- [notification/repo.ts:20-68](../../../src/modules/notification/repo.ts#L20-L68)
- [queues/notification/notification.queue.ts:4-12](../../../src/queues/notification/notification.queue.ts#L4-L12)
- [queues/notification/notification.consumer.ts:9-31](../../../src/queues/notification/notification.consumer.ts#L9-L31)

**Section sources**

- [admin/service.ts:71-89](../../../src/modules/admin/service.ts#L71-L89)
- [queues/announcement/announcement.consumer.ts:12-88](../../../src/queues/announcement/announcement.consumer.ts#L12-L88)
- [notification/service.ts:18-148](../../../src/modules/notification/service.ts#L18-L148)
- [notification/repo.ts:20-103](../../../src/modules/notification/repo.ts#L20-L103)
- [queues/notification/notification.queue.ts:4-12](../../../src/queues/notification/notification.queue.ts#L4-L12)
- [queues/notification/notification.consumer.ts:9-51](../../../src/queues/notification/notification.consumer.ts#L9-L51)

### Moderation Team Management, Escalation, and Quality Assurance

- Team Management: Admin endpoints enable user listing with filters and suspension toggles; unsuspension can be coupled with report deletion to resolve cases.
- Escalation: High-risk reports can be prioritized via search and pagination; suspensions act as immediate enforcement while investigations proceed.
- Quality Assurance: Transactions ensure atomicity for unsuspension and report deletion; DTO validation and repository queries maintain data integrity.

```mermaid
flowchart TD
A["Admin Lists Reports"] --> B["Filter/Search"]
B --> C{"Risk Level"}
C --> |High| D["Suspend Reported User"]
C --> |Medium| E["Manual Review"]
C --> |Low| F["Monitor/Close Case"]
D --> G["Unsuspend + Delete Report (Txn)"]
E --> H["Evidence Review + Decision"]
H --> I["Action: Warn/Suspend/Ban"]
I --> J["Update Records + Notify"]
```

**Diagram sources**

- [admin/controller.ts:147-165](../../../src/modules/admin/controller.ts#L147-L165)
- [admin/service.ts:37-41](../../../src/modules/admin/service.ts#L37-L41)
- [reports/repo.ts:132-134](../../../src/modules/reports/repo.ts#L132-L134)

**Section sources**

- [admin/controller.ts:147-165](../../../src/modules/admin/controller.ts#L147-L165)
- [admin/service.ts:37-41](../../../src/modules/admin/service.ts#L37-L41)
- [reports/repo.ts:132-134](../../../src/modules/reports/repo.ts#L132-L134)

### Practical Examples of Common Moderation Scenarios

- Impersonation: Reporter submits evidence (photos) with reason and description; Admin suspends reported user after review.
- Harassment: Multiple reports with media; Admin suspends user and deletes offending content; unsuspension requires report deletion.
- System Abuse: Automated bot behavior detected; Admin suspends user and escalates to anti-abuse team; monitoring continues.

[No sources needed since this section provides general guidance]

### Policy Enforcement and Community Guideline Applications

- Enforcement actions: Suspension toggles and unsuspension with report deletion ensure consistent policy application.
- Evidence handling: Media keys stored and reconstructed into public URLs for transparency and auditability.
- Consistency: Transactions and DTO validation reduce variability in outcomes.

[No sources needed since this section provides general guidance]

### Moderation Bias Prevention and Consistency Measures

- Consistency: Use transactions for related actions (unsuspension + report deletion); enforce DTO validation and repository constraints.
- Transparency: Store and present media URLs for evidence; paginate and search reports for reproducible triage.
- Training: Admins should be trained on policy interpretation, evidence evaluation, and escalation protocols.

[No sources needed since this section provides general guidance]

## Dependency Analysis

- Admin module depends on:
  - Reports service for report CRUD and listing
  - User service for user listing and suspension toggles
  - Announcement service for announcement persistence
  - Announcement queue for asynchronous broadcasting
- Reports module depends on:
  - Reports repository for persistence and search
  - TypeORM for entity mapping and queries
- User module depends on:
  - UserRepository for user listing and stats
  - Notification producer/consumer for user communications
- Announcement module depends on:
  - Announcement repository for persistence and listing
  - Announcement queue and consumer for broadcasting
- Notification module depends on:
  - Notification repository for retrieval and grouping
  - Notification queue and consumer for processing

```mermaid
graph LR
AdminCtrl["AdminController"] --> AdminSvc["AdminService"]
AdminSvc --> ReportsSvc["ReportsService"]
AdminSvc --> UserSvc["UserService"]
AdminSvc --> AnnSvc["AnnouncementService"]
AdminSvc --> AnnQueue["AnnouncementQueue"]
ReportsSvc --> ReportsRepo["ReportsRepository"]
ReportsRepo --> ReportModel["Report Model"]
UserSvc --> UserRepository["UserRepository"]
AnnSvc --> AnnRepo["AnnouncementRepository"]
AnnRepo --> AnnModel["Announcement Model"]
AnnQueue --> AnnWorker["AnnouncementConsumer"]
AnnWorker --> NotifQueue["NotificationQueue"]
NotifSvc["NotificationService"] --> NotifRepo["NotificationRepository"]
NotifRepo --> NotifQueue
```

**Diagram sources**

- [admin/controller.ts:1-193](../../../src/modules/admin/controller.ts#L1-L193)
- [admin/service.ts:1-132](../../../src/modules/admin/service.ts#L1-L132)
- [reports/service.ts:1-58](../../../src/modules/reports/service.ts#L1-L58)
- [reports/repo.ts:1-138](../../../src/modules/reports/repo.ts#L1-L138)
- [reports/model.ts:1-45](../../../src/modules/reports/model.ts#L1-L45)
- [user/service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [user/repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [annoucement/service.ts:1-47](../../../src/modules/annoucement/service.ts#L1-L47)
- [annoucement/repo.ts:1-50](../../../src/modules/annoucement/repo.ts#L1-L50)
- [annoucement/model.ts:1-28](../../../src/modules/annoucement/model.ts#L1-L28)
- [queues/announcement/announcement.queue.ts:1-13](../../../src/queues/announcement/announcement.queue.ts#L1-L13)
- [queues/announcement/announcement.consumer.ts:1-121](../../../src/queues/announcement/announcement.consumer.ts#L1-L121)
- [queues/notification/notification.queue.ts:1-13](../../../src/queues/notification/notification.queue.ts#L1-L13)
- [queues/notification/notification.consumer.ts:1-52](../../../src/queues/notification/notification.consumer.ts#L1-L52)
- [notification/service.ts:1-151](../../../src/modules/notification/service.ts#L1-L151)
- [notification/repo.ts:1-106](../../../src/modules/notification/repo.ts#L1-L106)

**Section sources**

- [admin/service.ts:1-132](../../../src/modules/admin/service.ts#L1-L132)
- [reports/service.ts:1-58](../../../src/modules/reports/service.ts#L1-L58)
- [reports/repo.ts:1-138](../../../src/modules/reports/repo.ts#L1-L138)
- [user/service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [user/repo.ts:1-800](../../../src/modules/user/repo.ts#L1-L800)
- [annoucement/service.ts:1-47](../../../src/modules/annoucement/service.ts#L1-L47)
- [annoucement/repo.ts:1-50](../../../src/modules/annoucement/repo.ts#L1-L50)
- [queues/announcement/announcement.consumer.ts:12-32](../../../src/queues/announcement/announcement.consumer.ts#L12-L32)
- [notification/service.ts:18-108](../../../src/modules/notification/service.ts#L18-L108)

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
- Reports listing:
  - Window functions and pagination for efficient large-volume queries
  - Search across multiple fields with ILIKE and parameter binding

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
  - Reports service validates media presence, self-reporting, and uniqueness
- Suspension/Unsuspension anomalies:
  - Use transactional unsuspension to ensure report deletion and status update occur together

**Section sources**

- [queues/announcement/announcement.consumer.ts:112-119](../../../src/queues/announcement/announcement.consumer.ts#L112-L119)
- [queues/notification/notification.consumer.ts:38-50](../../../src/queues/notification/notification.consumer.ts#L38-L50)
- [admin/dto.ts:3-27](../../../src/modules/admin/dto.ts#L3-L27)
- [reports/service.ts:21-43](../../../src/modules/reports/service.ts#L21-L43)
- [admin/service.ts:111-128](../../../src/modules/admin/service.ts#L111-L128)

## Conclusion

The content moderation subsystem provides a robust foundation for administrative oversight:

- Reports are validated, persisted, and listed efficiently with pagination and search
- Admin endpoints expose straightforward workflows for moderation tasks
- Suspensions/un-suspensions are enforced consistently, with optional report deletion in transactions
- Announcement broadcasting and notification infrastructure support scalable, observable moderation operations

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
    - search: string (optional)
  - Response: paginated user list

- Suspend User
  - Method: PATCH
  - Path: /admin/user/{userId}/suspend
  - Response: success message

- Unsuspend User
  - Method: PATCH
  - Path: /admin/user/{userId}/unsuspend/{reportId}
  - Response: success message

- Add Announcement
  - Method: POST
  - Path: /admin/announcement
  - Body: AnnouncementDto
    - title: string (min 10, max 50)
    - description: string (min 10, max 150)
    - scheduledTime: string (ISO 8601 date)
  - Response: created announcement

- List Announcements
  - Method: GET
  - Path: /admin/announcement/all
  - Query parameters:
    - page: number (default: 1)
    - search: string (optional)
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
  - Response: paginated prompts

- Get Reports
  - Method: GET
  - Path: /admin/report/all
  - Query parameters:
    - page: number (default: 1)
    - search: string (optional)
  - Response: paginated reports

**Section sources**

- [admin/route.ts:8-31](../../../src/modules/admin/route.ts#L8-L31)
- [admin/dto.ts:3-27](../../../src/modules/admin/dto.ts#L3-L27)
- [admin/controller.ts:6-193](../../../src/modules/admin/controller.ts#L6-L193)
