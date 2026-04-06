# Admin System API

<cite>
**Referenced Files in This Document**
- [controller.ts](../../../src/modules/admin/controller.ts)
- [service.ts](../../../src/modules/admin/service.ts)
- [route.ts](../../../src/modules/admin/route.ts)
- [dto.ts](../../../src/modules/admin/dto.ts)
- [controller.ts](../../../src/modules/blocked-user/controller.ts)
- [service.ts](../../../src/modules/blocked-user/service.ts)
- [route.ts](../../../src/modules/blocked-user/route.ts)
- [dto.ts](../../../src/modules/blocked-user/dto.ts)
- [controller.ts](../../../src/modules/removed-user/controller.ts)
- [service.ts](../../../src/modules/removed-user/service.ts)
- [route.ts](../../../src/modules/removed-user/route.ts)
- [controller.ts](../../../src/modules/reports/controller.ts)
- [service.ts](../../../src/modules/reports/service.ts)
- [route.ts](../../../src/modules/reports/route.ts)
- [auth.middleware.ts](../../../src/middlewares/auth.middleware.ts)
- [model.ts](../../../src/modules/role/model.ts)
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

This document provides comprehensive API documentation for the Admin System module and related administrative endpoints. It covers:

- Admin dashboard statistics
- User management operations (suspend, unsuspend)
- Announcement management (create, list, delete)
- Prompt management (list, create, update, delete)
- Reporting system for moderation
- Blocked user management and user removal workflows
- Authentication and authorization requirements
- Role-based access control and middleware enforcement
- Audit and operational considerations

The goal is to enable platform moderation teams and administrators to integrate with the backend securely and efficiently.

## Project Structure

The Admin System is organized into modular Express routes, controllers, services, DTOs, and supporting repositories/caches. Related administrative features (blocked users, removed users, reports) are implemented as separate modules but integrate closely with admin workflows.

```mermaid
graph TB
subgraph "Admin Module"
AR["admin/route.ts"]
AC["admin/controller.ts"]
AS["admin/service.ts"]
AD["admin/dto.ts"]
end
subgraph "Blocked User Module"
BR["blocked-user/route.ts"]
BC["blocked-user/controller.ts"]
BS["blocked-user/service.ts"]
BD["blocked-user/dto.ts"]
end
subgraph "Removed User Module"
RR["removed-user/route.ts"]
RC["removed-user/controller.ts"]
RS["removed-user/service.ts"]
end
subgraph "Reports Module"
RepR["reports/route.ts"]
RepC["reports/controller.ts"]
RepS["reports/service.ts"]
end
AMW["auth.middleware.ts"]
AR --> AC --> AS
BR --> BC --> BS
RR --> RC --> RS
RepR --> RepC --> RepS
AC -. uses .-> RepS
AC -. uses .-> BS
AC -. uses .-> RS
AC -. uses .-> AS
AMW -. protects .-> AR
AMW -. protects .-> BR
AMW -. protects .-> RR
AMW -. protects .-> RepR
```

**Diagram sources**

- [route.ts:1-31](../../../src/modules/admin/route.ts#L1-L31)
- [controller.ts:1-193](../../../src/modules/admin/controller.ts#L1-L193)
- [service.ts:1-132](../../../src/modules/admin/service.ts#L1-L132)
- [dto.ts:1-28](../../../src/modules/admin/dto.ts#L1-L28)
- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [dto.ts:1-14](../../../src/modules/blocked-user/dto.ts#L1-L14)
- [route.ts:1-11](../../../src/modules/removed-user/route.ts#L1-L11)
- [controller.ts:1-28](../../../src/modules/removed-user/controller.ts#L1-L28)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [route.ts:1-21](../../../src/modules/reports/route.ts#L1-L21)
- [controller.ts:1-37](../../../src/modules/reports/controller.ts#L1-L37)
- [service.ts:1-58](../../../src/modules/reports/service.ts#L1-L58)
- [auth.middleware.ts:1-226](../../../src/middlewares/auth.middleware.ts#L1-L226)

**Section sources**

- [route.ts:1-31](../../../src/modules/admin/route.ts#L1-L31)
- [controller.ts:1-193](../../../src/modules/admin/controller.ts#L1-L193)
- [service.ts:1-132](../../../src/modules/admin/service.ts#L1-L132)
- [dto.ts:1-28](../../../src/modules/admin/dto.ts#L1-L28)
- [route.ts:1-13](../../../src/modules/blocked-user/route.ts#L1-L13)
- [controller.ts:1-69](../../../src/modules/blocked-user/controller.ts#L1-L69)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [dto.ts:1-14](../../../src/modules/blocked-user/dto.ts#L1-L14)
- [route.ts:1-11](../../../src/modules/removed-user/route.ts#L1-L11)
- [controller.ts:1-28](../../../src/modules/removed-user/controller.ts#L1-L28)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)
- [route.ts:1-21](../../../src/modules/reports/route.ts#L1-L21)
- [controller.ts:1-37](../../../src/modules/reports/controller.ts#L1-L37)
- [service.ts:1-58](../../../src/modules/reports/service.ts#L1-L58)
- [auth.middleware.ts:1-226](../../../src/middlewares/auth.middleware.ts#L1-L226)

## Core Components

- Admin Controller: Exposes endpoints for dashboard stats, user listing, suspend/unsuspend, announcements, prompts, and reports.
- Admin Service: Orchestrates business logic, integrates with user, prompt, announcement, and reports services, and manages transactions for atomic operations.
- Admin Routes: Define HTTP methods, URL patterns, and DTO validation for admin endpoints.
- DTOs: Validate and constrain request payloads for prompts and announcements.
- Auth Middleware: Enforces JWT-based authentication and role-based access control (RBAC) for admin routes.

Key responsibilities:

- Admin endpoints are protected by middleware that requires a valid Bearer token and admin role.
- Admin operations leverage shared services for user, prompt, announcement, and reports domains.
- Transactions ensure consistency for multi-step operations like unsuspend and remove.

**Section sources**

- [controller.ts:1-193](../../../src/modules/admin/controller.ts#L1-L193)
- [service.ts:1-132](../../../src/modules/admin/service.ts#L1-L132)
- [route.ts:1-31](../../../src/modules/admin/route.ts#L1-L31)
- [dto.ts:1-28](../../../src/modules/admin/dto.ts#L1-L28)
- [auth.middleware.ts:185-225](../../../src/middlewares/auth.middleware.ts#L185-L225)

## Architecture Overview

The admin system follows a layered architecture:

- HTTP Layer: Express routes define endpoints.
- Controller Layer: Handles requests, extracts parameters, and delegates to services.
- Service Layer: Implements business logic, coordinates external services, and manages transactions.
- Persistence Layer: Repositories and caches support data operations.
- Middleware Layer: Authentication and authorization enforce RBAC.

```mermaid
sequenceDiagram
participant Client as "Client"
participant MW as "Auth Middleware"
participant Route as "Admin Route"
participant Ctrl as "AdminController"
participant Svc as "AdminService"
participant UserSvc as "UserService"
participant PromptSvc as "PromptService"
participant AnnSvc as "AnnouncementService"
participant ReportSvc as "ReportsService"
Client->>MW : "HTTP Request with Bearer token"
MW-->>Route : "Authorized admin request"
Route->>Ctrl : "Dispatch to controller method"
Ctrl->>Svc : "Invoke service operation"
Svc->>UserSvc : "User operations"
Svc->>PromptSvc : "Prompt operations"
Svc->>AnnSvc : "Announcement operations"
Svc->>ReportSvc : "Reports operations"
Svc-->>Ctrl : "Result"
Ctrl-->>Client : "JSON response"
```

**Diagram sources**

- [auth.middleware.ts:112-183](../../../src/middlewares/auth.middleware.ts#L112-L183)
- [route.ts:1-31](../../../src/modules/admin/route.ts#L1-L31)
- [controller.ts:1-193](../../../src/modules/admin/controller.ts#L1-L193)
- [service.ts:1-132](../../../src/modules/admin/service.ts#L1-L132)

## Detailed Component Analysis

### Admin Endpoints

#### Dashboard Statistics

- Method: GET
- URL: /api/admin/dashboard/stats
- Query parameters:
  - occupationUsage: monthly | annually (optional; defaults to annually)
- Response: JSON object containing dashboard metrics
- Authentication: Admin required

**Section sources**

- [route.ts](../../../src/modules/admin/route.ts#L9)
- [controller.ts:6-19](../../../src/modules/admin/controller.ts#L6-L19)
- [service.ts:15-17](../../../src/modules/admin/service.ts#L15-L17)

#### User Management

- List Users
  - Method: GET
  - URL: /api/admin/user/all
  - Query parameters:
    - page: number (default: 1)
    - isVerified: boolean (optional)
    - isSuspended: boolean (optional)
    - search: string (optional)
  - Response: JSON object with paginated user list
  - Authentication: Admin required

- Suspend User
  - Method: PATCH
  - URL: /api/admin/user/:userId/suspend
  - Path parameters:
    - userId: string (UUID)
  - Response: JSON object confirming suspension
  - Authentication: Admin required

- Unsuspend User
  - Method: PATCH
  - URL: /api/admin/user/:userId/unsuspend/:reportId
  - Path parameters:
    - userId: string (UUID)
    - reportId: string (UUID)
  - Response: JSON object confirming unsuspension
  - Authentication: Admin required
  - Notes: Performs transactional update to unsuspend user and delete associated report.

**Section sources**

- [route.ts:12-14](../../../src/modules/admin/route.ts#L12-L14)
- [controller.ts:21-65](../../../src/modules/admin/controller.ts#L21-L65)
- [service.ts:19-41](../../../src/modules/admin/service.ts#L19-L41)

#### Announcement Management

- Add Announcement
  - Method: POST
  - URL: /api/admin/announcement
  - Body (validated via AnnouncementDto):
    - title: string (min 10, max 50)
    - description: string (min 10, max 150)
    - scheduledTime: string (ISO 8601 date)
  - Response: JSON object with created announcement
  - Authentication: Admin required
  - Notes: Queues announcement for delivery.

- List Announcements
  - Method: GET
  - URL: /api/admin/announcement/all
  - Query parameters:
    - page: number (default: 1)
    - search: string (optional)
  - Response: JSON object with paginated announcements
  - Authentication: Admin required

- Delete Announcement
  - Method: DELETE
  - URL: /api/admin/announcement/:id
  - Path parameters:
    - id: string (UUID)
  - Response: JSON object confirming deletion
  - Authentication: Admin required

**Section sources**

- [route.ts:16-19](../../../src/modules/admin/route.ts#L16-L19)
- [controller.ts:67-98](../../../src/modules/admin/controller.ts#L67-L98)
- [service.ts:71-93](../../../src/modules/admin/service.ts#L71-L93)
- [dto.ts:11-27](../../../src/modules/admin/dto.ts#L11-L27)

#### Prompt Management

- List Prompts
  - Method: GET
  - URL: /api/admin/prompt/all
  - Query parameters:
    - page: number (default: 1)
    - search: string (optional)
  - Response: JSON object with paginated prompts
  - Authentication: Admin required
  - Notes: Uses language code from request headers.

- Save Prompt
  - Method: POST
  - URL: /api/admin/prompt
  - Body (validated via PromptDto):
    - question: string (min 10, max 150)
  - Response: JSON object with created prompt
  - Authentication: Admin required
  - Notes: Creates prompt entries for multiple languages.

- Update Prompt
  - Method: PUT
  - URL: /api/admin/prompt/:id
  - Path parameters:
    - id: string (UUID)
  - Body (validated via PromptDto):
    - question: string (min 10, max 150)
  - Response: JSON object confirming update
  - Authentication: Admin required

- Delete Prompt
  - Method: DELETE
  - URL: /api/admin/prompt/:id
  - Path parameters:
    - id: string (UUID)
  - Response: JSON object confirming deletion
  - Authentication: Admin required

**Section sources**

- [route.ts:21-25](../../../src/modules/admin/route.ts#L21-L25)
- [controller.ts:100-177](../../../src/modules/admin/controller.ts#L100-L177)
- [service.ts:43-101](../../../src/modules/admin/service.ts#L43-L101)
- [dto.ts:3-9](../../../src/modules/admin/dto.ts#L3-L9)

#### Reports Management

- List Reports
  - Method: GET
  - URL: /api/admin/report/all
  - Query parameters:
    - page: number (default: 1)
    - search: string (optional)
  - Response: JSON object with paginated reports
  - Authentication: Admin required

**Section sources**

- [route.ts:27-28](../../../src/modules/admin/route.ts#L27-L28)
- [controller.ts:147-165](../../../src/modules/admin/controller.ts#L147-L165)
- [service.ts:95-97](../../../src/modules/admin/service.ts#L95-L97)

### Blocked User Management

- Block User
  - Method: POST
  - URL: /api/block-user
  - Body:
    - blockedId: string (UUID)
  - Response: JSON object confirming block
  - Authentication: Requires admin or user role depending on route protection; admin endpoints are protected by middleware.

- Unblock User
  - Method: PATCH
  - URL: /api/block-user/unblock
  - Body:
    - blockedId: string (UUID)
  - Response: JSON object confirming unblock
  - Authentication: Requires admin or user role depending on route protection; admin endpoints are protected by middleware.

- Get Blockers List
  - Method: GET
  - URL: /api/block-user/list
  - Query parameters:
    - page: number (default: 1)
  - Response: JSON object with paginated blockers list
  - Authentication: Requires admin or user role depending on route protection; admin endpoints are protected by middleware.

Validation rules:

- blockedId must be a valid UUID and non-empty.

**Section sources**

- [route.ts:8-10](../../../src/modules/blocked-user/route.ts#L8-L10)
- [controller.ts:7-65](../../../src/modules/blocked-user/controller.ts#L7-L65)
- [service.ts:9-41](../../../src/modules/blocked-user/service.ts#L9-L41)
- [dto.ts:3-13](../../../src/modules/blocked-user/dto.ts#L3-L13)

### Removed User Management

- Remove User
  - Method: POST
  - URL: /api/remove-user
  - Body:
    - removedId: string (UUID)
  - Response: JSON object confirming removal
  - Authentication: Requires admin or user role depending on route protection; admin endpoints are protected by middleware.
  - Notes: Removes matches and records removal in cache and repository.

Validation rules:

- removedId must be a valid UUID and non-empty.

**Section sources**

- [route.ts](../../../src/modules/removed-user/route.ts#L8)
- [controller.ts:7-24](../../../src/modules/removed-user/controller.ts#L7-L24)
- [service.ts:10-35](../../../src/modules/removed-user/service.ts#L10-L35)

### Reporting System Endpoints

- Create Report
  - Method: POST
  - URL: /api/reports
  - Body:
    - reportedId: string (UUID)
    - reason: string
    - description: string
  - Files:
    - screenshots: array of up to 5 images (uploaded to S3)
  - Response: JSON object with created report
  - Authentication: User required
  - Notes: Validates self-reporting prohibition, uniqueness, and presence of media.

Validation rules:

- reporterId must differ from reportedId.
- Only one report per reporter-reported pair.
- At least one screenshot required.

**Section sources**

- [route.ts:9-18](../../../src/modules/reports/route.ts#L9-L18)
- [controller.ts:7-33](../../../src/modules/reports/controller.ts#L7-L33)
- [service.ts:9-46](../../../src/modules/reports/service.ts#L9-L46)

## Dependency Analysis

Admin operations depend on shared services and repositories:

- Admin Service orchestrates:
  - User service for dashboard stats and user listing/suspend operations
  - Prompt service for prompt CRUD
  - Announcement service for announcement CRUD and queueing
  - Reports service for listing and report cleanup during unsuspend

```mermaid
classDiagram
class AdminController {
+getDashboardStats()
+getUsers()
+suspendUser()
+unsuspendUser()
+addAnnouncement()
+getAnnouncements()
+savePrompt()
+getPrompts()
+updatePrompt()
+getReports()
+deletePrompt()
+deleteAnnouncement()
}
class AdminService {
+getDashboardStats()
+getUsers()
+suspendUser()
+unsuspendUser()
+savePrompt()
+getPrompts()
+updatePrompt()
+addAnnouncement()
+getAnnouncements()
+getReports()
+deletePrompt()
+deleteAnnouncement()
-executeTransaction()
}
class ReportsService {
+createReport()
+findAllReports()
+deleteReport()
}
class BlockUserService {
+block()
+unblock()
+getBlockersList()
+isUserBlocked()
}
class RemoveUserService {
+remove()
+getRemoverIdsByRemovedId()
+getRemovedIdsByRemoverId()
+isUserRemoved()
}
AdminController --> AdminService : "calls"
AdminService --> ReportsService : "uses"
AdminService --> BlockUserService : "uses"
AdminService --> RemoveUserService : "uses"
```

**Diagram sources**

- [controller.ts:1-193](../../../src/modules/admin/controller.ts#L1-L193)
- [service.ts:1-132](../../../src/modules/admin/service.ts#L1-L132)
- [service.ts:1-58](../../../src/modules/reports/service.ts#L1-L58)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)

**Section sources**

- [service.ts:1-132](../../../src/modules/admin/service.ts#L1-L132)
- [service.ts:1-58](../../../src/modules/reports/service.ts#L1-L58)
- [service.ts:1-107](../../../src/modules/blocked-user/service.ts#L1-L107)
- [service.ts:1-75](../../../src/modules/removed-user/service.ts#L1-L75)

## Performance Considerations

- Use pagination parameters (page) for listing endpoints to limit payload sizes.
- Batch operations should leverage transactions to minimize partial states.
- Announcement scheduling uses a queue; ensure queue consumers are scaled appropriately.
- DTO validation prevents malformed payloads and reduces downstream errors.
- Middleware performs early exits for public routes to avoid unnecessary processing.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Missing or invalid Authorization header: Ensure clients send Authorization: Bearer <token>.
- JWT secret not configured: Confirm environment variables are set and loaded at startup.
- Invalid or expired token: Regenerate token with valid expiration; verify clock synchronization.
- Admin access required: Verify user role and route protection patterns.
- Self-block or self-remove: These operations are prohibited by validation rules.
- Already blocked/already removed: Attempts are rejected with appropriate messages.
- No images uploaded for reports: Ensure at least one screenshot is attached.

Operational checks:

- Confirm middleware registration order in the application bootstrap.
- Validate environment configuration loading and required variables.
- Review route protection patterns and admin route lists.

**Section sources**

- [auth.middleware.ts:112-183](../../../src/middlewares/auth.middleware.ts#L112-L183)
- [auth.middleware.ts:185-225](../../../src/middlewares/auth.middleware.ts#L185-L225)
- [service.ts:52-103](../../../src/modules/blocked-user/service.ts#L52-L103)
- [service.ts:42-54](../../../src/modules/removed-user/service.ts#L42-L54)
- [service.ts:21-43](../../../src/modules/reports/service.ts#L21-L43)

## Conclusion

The Admin System API provides a cohesive set of endpoints for dashboard analytics, user management, announcements, prompts, and moderation reporting. Admin access is enforced through robust middleware, ensuring secure operations. The modular design promotes maintainability and scalability, while transactions and queues support consistency and reliability.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Authentication and Authorization

- Authentication: Bearer token JWT verification with user info attached to request.
- Authorization: Admin routes require admin role; otherwise user role is required.
- Public routes: Explicitly exempt from authentication and authorization checks.
- Subscription exemptions: Certain routes are exempt from subscription checks.

**Section sources**

- [auth.middleware.ts:112-183](../../../src/middlewares/auth.middleware.ts#L112-L183)
- [auth.middleware.ts:185-225](../../../src/middlewares/auth.middleware.ts#L185-L225)

### Role Model

- Roles entity defines role names persisted in the database.
- Admin role is enforced for admin routes.

**Section sources**

- [model.ts:1-11](../../../src/modules/role/model.ts#L1-L11)

### Practical Admin Workflows

- Suspend a user:
  - Call PATCH /api/admin/user/:userId/suspend
  - Verify suspension status via user listing filters
- Unsuspend a user:
  - Call PATCH /api/admin/user/:userId/unsuspend/:reportId
  - Ensure report is cleared as part of transaction
- Manage announcements:
  - POST /api/admin/announcement with title, description, scheduledTime
  - GET /api/admin/announcement/all to review
  - DELETE /api/admin/announcement/:id to remove
- Manage prompts:
  - POST /api/admin/prompt to add
  - PUT /api/admin/prompt/:id to update
  - DELETE /api/admin/prompt/:id to remove
  - GET /api/admin/prompt/all to list
- Moderate reports:
  - GET /api/admin/report/all to review
  - Coordinate with user/block/remove flows as needed

[No sources needed since this section provides general guidance]
