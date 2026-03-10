# Dashboard & Analytics

<cite>
**Referenced Files in This Document**
- [admin/controller.ts](file://src/modules/admin/controller.ts)
- [admin/route.ts](file://src/modules/admin/route.ts)
- [admin/service.ts](file://src/modules/admin/service.ts)
- [admin/dto.ts](file://src/modules/admin/dto.ts)
- [user/service.ts](file://src/modules/user/service.ts)
- [user/repo.ts](file://src/modules/user/repo.ts)
- [match/service.ts](file://src/modules/match/service.ts)
- [match/repo.ts](file://src/modules/match/repo.ts)
- [reaction/service.ts](file://src/modules/reaction/service.ts)
- [chat/socket.ts](file://src/modules/chat/socket.ts)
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
This document describes the dashboard analytics system for the admin panel, focusing on how statistics are collected and exposed via the dashboard endpoint. It explains the monthly and annual filtering capabilities, the underlying data aggregation logic, and the API surface used to retrieve dashboard metrics. It also outlines how engagement data (likes, matches) and system performance indicators are computed and presented, along with practical guidance for configuring dashboard widgets, enabling real-time updates, and building performance monitoring dashboards.

## Project Structure
The dashboard analytics feature is implemented under the admin module and delegates to the user module for statistics computation. Engagement metrics leverage the reaction and match modules. Real-time capabilities are provided via Socket.IO.

```mermaid
graph TB
subgraph "Admin Module"
AC["AdminController<br/>GET /admin/dashboard/stats"]
AS["AdminService"]
AR["Route: /admin/dashboard/stats"]
end
subgraph "User Module"
US["UserService"]
UR["UserRepository<br/>findDashboardStats(filter)"]
end
subgraph "Engagement Modules"
RS["ReactionService"]
MS["MatchService"]
MR["MatchRepository"]
end
subgraph "Realtime"
CS["Chat Socket.IO"]
end
AC --> AS
AS --> US
US --> UR
RS --> MS
MS --> MR
CS --> AC
```

**Diagram sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L5-L19)
- [admin/service.ts](file://src/modules/admin/service.ts#L7-L10)
- [user/service.ts](file://src/modules/user/service.ts#L73-L75)
- [user/repo.ts](file://src/modules/user/repo.ts#L49-L195)
- [reaction/service.ts](file://src/modules/reaction/service.ts#L29-L57)
- [match/service.ts](file://src/modules/match/service.ts#L4-L27)
- [chat/socket.ts](file://src/modules/chat/socket.ts#L21-L87)

**Section sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [admin/route.ts](file://src/modules/admin/route.ts#L1-L23)
- [admin/service.ts](file://src/modules/admin/service.ts#L1-L53)
- [user/service.ts](file://src/modules/user/service.ts#L73-L75)
- [user/repo.ts](file://src/modules/user/repo.ts#L49-L195)
- [reaction/service.ts](file://src/modules/reaction/service.ts#L29-L57)
- [match/service.ts](file://src/modules/match/service.ts#L4-L27)
- [chat/socket.ts](file://src/modules/chat/socket.ts#L21-L87)

## Core Components
- AdminController: Exposes the GET /admin/dashboard/stats endpoint and parses the filter query parameter.
- AdminService: Delegates dashboard statistics retrieval to the UserService.
- UserService: Provides getDashboardStats(filter) which calls the UserRepository.
- UserRepository: Implements findDashboardStats(filter) with a PostgreSQL query that aggregates:
  - Total users and active users
  - Total matches
  - Popular countries (top 4 plus “Others”)
  - Occupation usage (top 3 plus “Others”)
  - Age and gender distribution with percentages
- Engagement pipeline: Likes and matches are tracked via ReactionService and persisted via MatchService/MatchRepository.
- Real-time layer: Socket.IO enables live presence and event-driven updates.

**Section sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L6-L19)
- [admin/service.ts](file://src/modules/admin/service.ts#L7-L10)
- [user/service.ts](file://src/modules/user/service.ts#L73-L75)
- [user/repo.ts](file://src/modules/user/repo.ts#L49-L195)
- [reaction/service.ts](file://src/modules/reaction/service.ts#L29-L57)
- [match/service.ts](file://src/modules/match/service.ts#L4-L27)

## Architecture Overview
The dashboard statistics flow is a straightforward request-to-database pipeline with minimal transformation in the backend.

```mermaid
sequenceDiagram
participant Admin as "AdminController"
participant Service as "AdminService"
participant UserSvc as "UserService"
participant Repo as "UserRepository"
participant DB as "PostgreSQL"
Admin->>Admin : Parse query param "filter"
Admin->>Service : getDashboardStats(filter)
Service->>UserSvc : getDashboardStats(filter)
UserSvc->>Repo : findDashboardStats(filter)
Repo->>DB : Execute SQL with filter
DB-->>Repo : Aggregated rows
Repo-->>UserSvc : JSON-like result
UserSvc-->>Service : Result
Service-->>Admin : Result
Admin-->>Admin : Return JSON { message, result }
```

**Diagram sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L6-L19)
- [admin/service.ts](file://src/modules/admin/service.ts#L7-L10)
- [user/service.ts](file://src/modules/user/service.ts#L73-L75)
- [user/repo.ts](file://src/modules/user/repo.ts#L49-L195)

## Detailed Component Analysis

### Dashboard Statistics Retrieval
- Endpoint: GET /admin/dashboard/stats
- Query parameter:
  - filter: "monthly" or "annually"
- Response shape:
  - message: success message
  - result: aggregated statistics object containing:
    - totalUsers
    - totalActiveUsers
    - totalMatches
    - popularCountries: array of { country, userCount, percentage }
    - occupationUsage: array of { occupation, userCount, percentage }
    - ageAndGender: array of { ageGroup, maleCount, femaleCount, malePercentage, femalePercentage, totalCount, percentage }

```mermaid
flowchart TD
Start(["Request: GET /admin/dashboard/stats?filter=monthly|annually"]) --> Parse["Parse filter"]
Parse --> CallSvc["Call AdminService.getDashboardStats"]
CallSvc --> CallUSvc["Call UserService.getDashboardStats"]
CallUSvc --> CallRepo["Call UserRepository.findDashboardStats"]
CallRepo --> SQL["Run SQL with filter"]
SQL --> Agg["Aggregate counts and percentages"]
Agg --> Return["Return result object"]
Return --> Respond["Respond with { message, result }"]
```

**Diagram sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L6-L19)
- [admin/service.ts](file://src/modules/admin/service.ts#L7-L10)
- [user/service.ts](file://src/modules/user/service.ts#L73-L75)
- [user/repo.ts](file://src/modules/user/repo.ts#L49-L195)

**Section sources**
- [admin/route.ts](file://src/modules/admin/route.ts#L8-L9)
- [admin/controller.ts](file://src/modules/admin/controller.ts#L6-L19)
- [admin/service.ts](file://src/modules/admin/service.ts#L7-L10)
- [user/service.ts](file://src/modules/user/service.ts#L73-L75)
- [user/repo.ts](file://src/modules/user/repo.ts#L49-L195)

### Statistical Calculations and Data Aggregation
The UserRepository query performs:
- Base user selection filtered by role, suspension status, and optional monthly boundary.
- Country popularity: top 4 countries plus “Others” with percentage of total.
- Occupation usage: top 3 occupations plus “Others” with percentage of total.
- Age and gender: grouped into buckets with counts and percentages per group and overall.
- Summary counts: total users, total active users, total matches.

These aggregations are computed in SQL with window functions and JSON aggregation for structured arrays.

**Section sources**
- [user/repo.ts](file://src/modules/user/repo.ts#L49-L195)

### API Endpoints for Dashboard Data
- GET /admin/dashboard/stats
  - Query parameters:
    - filter: "monthly" | "annually"
  - Response:
    - message: string
    - result: object with numeric and array fields as described above

- GET /admin/user/all
  - Query parameters:
    - page: number (default 1)
    - isVerified: boolean (string "true")
    - isSuspended: boolean (string "true")
  - Response:
    - message: string
    - result: paginated user list with fields userId, email, gender, occupation, age

- POST /admin/announcement
  - Body validated by AnnouncementDto
  - Response:
    - message: string
    - result: saved announcement

- GET /admin/announcement/all
  - Query parameters:
    - page: number (default 1)
  - Response:
    - message: string
    - result: paginated announcements

- POST /admin/prompt
  - Body validated by PromptDto
  - Response:
    - message: string
    - result: saved prompt (multi-language fields set to question value)

- GET /admin/prompt/all
  - Query parameters:
    - page: number (default 1)
    - search: string (optional)
  - Response:
    - message: string
    - result: paginated prompts

**Section sources**
- [admin/route.ts](file://src/modules/admin/route.ts#L8-L20)
- [admin/controller.ts](file://src/modules/admin/controller.ts#L6-L103)
- [admin/dto.ts](file://src/modules/admin/dto.ts#L3-L23)

### Engagement Data and System Performance Indicators
- Engagement metrics:
  - Matches: derived from the matches table and joined with reactions to compute mutual likes and match scores.
  - Likes: handled by ReactionService; mutual likes trigger match creation and notifications.
- System performance indicators:
  - Presence and activity: managed via Socket.IO connection lifecycle and user activity events.
  - Notifications: generated upon matches and profile views, supporting real-time UX.

```mermaid
sequenceDiagram
participant User as "User"
participant RS as "ReactionService"
participant MS as "MatchService"
participant MR as "MatchRepository"
participant Notif as "Notification Producer"
User->>RS : like(giver, { reactionReceiverId, matchScore })
RS->>RS : validate and check like
alt Mutual like
RS->>MS : createMatch(user1Id, user2Id)
MS->>MR : saveMatch(...)
MR-->>MS : match record
RS->>Notif : produce MATCH notification
else Non-mutual
RS-->>User : like created (status pending)
end
```

**Diagram sources**
- [reaction/service.ts](file://src/modules/reaction/service.ts#L29-L57)
- [match/service.ts](file://src/modules/match/service.ts#L4-L27)
- [match/repo.ts](file://src/modules/match/repo.ts#L13-L45)

**Section sources**
- [reaction/service.ts](file://src/modules/reaction/service.ts#L29-L57)
- [match/service.ts](file://src/modules/match/service.ts#L4-L27)
- [match/repo.ts](file://src/modules/match/repo.ts#L65-L126)
- [chat/socket.ts](file://src/modules/chat/socket.ts#L21-L87)

### Real-Time Data Updates and Performance Monitoring Dashboards
- Real-time presence and events:
  - Socket.IO initializes with strict transport and payload limits.
  - On connect/disconnect, user online/offline status is updated.
  - Message seen/delete events propagate to participants.
- Performance monitoring:
  - Use Socket.IO to stream presence metrics and event throughput.
  - Combine with dashboard stats to visualize trends over time.

```mermaid
sequenceDiagram
participant Client as "Client"
participant IO as "SocketManager"
participant Events as "UserActivityStatusEvent"
participant Handler as "SocketEventHandler"
Client->>IO : connect
IO->>Events : markUserOnline(socket)
IO->>Handler : registerHandlers(socket)
Client-->>Client : receive events (presence, messages)
Client->>IO : disconnect
IO->>Events : markUserOffline(socket)
```

**Diagram sources**
- [chat/socket.ts](file://src/modules/chat/socket.ts#L21-L87)

**Section sources**
- [chat/socket.ts](file://src/modules/chat/socket.ts#L21-L87)

### Widget Configuration Examples
- User acquisition widget:
  - Metric: totalUsers, totalActiveUsers
  - Filters: monthly vs annually
  - Visualization: stacked bar or KPI cards
- Country distribution widget:
  - Metric: popularCountries
  - Visualization: horizontal bar chart or treemap
- Occupation distribution widget:
  - Metric: occupationUsage
  - Visualization: pie or horizontal bar chart
- Demographics widget:
  - Metrics: ageAndGender (malePercentage, femalePercentage)
  - Visualization: grouped bar chart
- Engagement widget:
  - Metric: totalMatches
  - Visualization: line chart over time
- Real-time presence widget:
  - Metric: online users (derived from Socket.IO)
  - Visualization: gauge or timeline

[No sources needed since this section provides general guidance]

## Dependency Analysis
The admin dashboard depends on the user repository for statistics and on engagement services for match-related metrics. Real-time updates rely on Socket.IO.

```mermaid
graph LR
AC["AdminController"] --> AS["AdminService"]
AS --> US["UserService"]
US --> UR["UserRepository"]
RS["ReactionService"] --> MS["MatchService"]
MS --> MR["MatchRepository"]
CS["Chat Socket.IO"] -.-> AC
```

**Diagram sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [admin/service.ts](file://src/modules/admin/service.ts#L1-L53)
- [user/service.ts](file://src/modules/user/service.ts#L1-L561)
- [user/repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [reaction/service.ts](file://src/modules/reaction/service.ts#L1-L279)
- [match/service.ts](file://src/modules/match/service.ts#L1-L42)
- [match/repo.ts](file://src/modules/match/repo.ts#L1-L130)
- [chat/socket.ts](file://src/modules/chat/socket.ts#L1-L98)

**Section sources**
- [admin/controller.ts](file://src/modules/admin/controller.ts#L1-L107)
- [admin/service.ts](file://src/modules/admin/service.ts#L1-L53)
- [user/service.ts](file://src/modules/user/service.ts#L1-L561)
- [user/repo.ts](file://src/modules/user/repo.ts#L1-L866)
- [reaction/service.ts](file://src/modules/reaction/service.ts#L1-L279)
- [match/service.ts](file://src/modules/match/service.ts#L1-L42)
- [match/repo.ts](file://src/modules/match/repo.ts#L1-L130)
- [chat/socket.ts](file://src/modules/chat/socket.ts#L1-L98)

## Performance Considerations
- Database queries:
  - The dashboard query uses window functions and JSON aggregation; ensure appropriate indexing on user and profile tables.
  - Consider partitioning or materialized summaries for very large datasets.
- Pagination:
  - User listing endpoints use fixed page sizes; adjust as needed to balance latency and memory.
- Real-time:
  - Socket.IO buffer size is configured; monitor client-side payload sizes to avoid disconnects.
- Filtering:
  - The monthly filter truncates records at month boundaries; ensure timezone alignment and indexes on created_at.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Dashboard stats return null:
  - Verify filter parameter is either "monthly" or "annually".
  - Confirm base user conditions (role, suspension) and that the database has matching data.
- Unexpected zero totals:
  - Check that users are not suspended and that the role filter matches expected user roles.
- Engagement mismatch:
  - Ensure mutual likes are recorded and that matches are created via the reaction pipeline.
- Socket.IO errors:
  - Validate authentication middleware and payload size limits; inspect disconnect reasons.

**Section sources**
- [user/repo.ts](file://src/modules/user/repo.ts#L49-L195)
- [reaction/service.ts](file://src/modules/reaction/service.ts#L197-L219)
- [chat/socket.ts](file://src/modules/chat/socket.ts#L76-L87)

## Conclusion
The dashboard analytics system provides a concise, efficient way to surface key platform metrics. Monthly and annual filters are supported directly in the SQL aggregation, while engagement and real-time capabilities are integrated via the reaction/match services and Socket.IO. By leveraging the documented endpoints and response shapes, administrators can configure robust widgets and dashboards for monitoring growth, demographics, engagement, and system activity.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Reference: Dashboard Stats
- Method: GET
- Path: /admin/dashboard/stats
- Query parameters:
  - filter: "monthly" | "annually"
- Response fields:
  - message: string
  - result:
    - totalUsers: number
    - totalActiveUsers: number
    - totalMatches: number
    - popularCountries: array of { country, userCount, percentage }
    - occupationUsage: array of { occupation, userCount, percentage }
    - ageAndGender: array of { ageGroup, maleCount, femaleCount, malePercentage, femalePercentage, totalCount, percentage }

**Section sources**
- [admin/route.ts](file://src/modules/admin/route.ts#L8-L9)
- [admin/controller.ts](file://src/modules/admin/controller.ts#L6-L19)
- [user/repo.ts](file://src/modules/user/repo.ts#L49-L195)