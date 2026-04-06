# User Management

<cite>
**Referenced Files in This Document**
- [docs/architecture/Admin Panel & System Management/User Management.md](../../../docs/architecture/Admin Panel & System Management/User Management.md)
- [src/modules/admin/route.ts](../../../src/modules/admin/route.ts)
- [src/modules/admin/controller.ts](../../../src/modules/admin/controller.ts)
- [src/modules/admin/service.ts](../../../src/modules/admin/service.ts)
- [src/modules/admin/dto.ts](../../../src/modules/admin/dto.ts)
- [src/modules/user/service.ts](../../../src/modules/user/service.ts)
- [src/modules/user/repo.ts](../../../src/modules/user/repo.ts)
- [src/modules/user/model.ts](../../../src/modules/user/model.ts)
- [src/modules/user/controller.ts](../../../src/modules/user/controller.ts)
- [src/modules/reports/service.ts](../../../src/modules/reports/service.ts)
- [src/middlewares/auth.middleware.ts](../../../src/middlewares/auth.middleware.ts)
- [openapi.yaml](../../../openapi.yaml)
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

This document provides comprehensive user management documentation for administrative operations. It focuses on the admin user listing system with filtering by verification and suspension status, search functionality, and pagination controls. It also documents administrative workflows for user suspension and unsuspension, including the integration with the reporting system and administrative approval flow. Additionally, it covers user verification processes, identity checks, account status monitoring, and practical examples of admin tasks. Privacy and audit trail considerations are addressed to support compliance requirements during user lifecycle management.

## Project Structure

The user management functionality spans the Admin module (routes, controller, service) and the User module (service, repository, model, controller). Access control is enforced via middleware that validates JWT tokens and role-based permissions. The Admin module delegates user listing to the User module and coordinates administrative actions such as suspension/unSuspension and report cleanup.

```mermaid
graph TB
subgraph "Admin Module"
AR["admin/route.ts"]
AC["admin/controller.ts"]
AS["admin/service.ts"]
AD["admin/dto.ts"]
end
subgraph "User Module"
UC["user/controller.ts"]
US["user/service.ts"]
UR["user/repo.ts"]
UM["user/model.ts"]
end
RS["reports/service.ts"]
AMW["auth.middleware.ts"]
AR --> AC
AC --> AS
AS --> US
US --> UR
UR --> UM
AS --> RS
AC -. "JWT + Role Validation" .-> AMW
UC -. "JWT + Role Validation" .-> AMW
```

**Diagram sources**

- [src/modules/admin/route.ts:1-31](../../../src/modules/admin/route.ts#L1-L31)
- [src/modules/admin/controller.ts:1-193](../../../src/modules/admin/controller.ts#L1-L193)
- [src/modules/admin/service.ts:1-132](../../../src/modules/admin/service.ts#L1-L132)
- [src/modules/admin/dto.ts:1-28](../../../src/modules/admin/dto.ts#L1-L28)
- [src/modules/user/controller.ts:1-180](../../../src/modules/user/controller.ts#L1-L180)
- [src/modules/user/service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [src/modules/user/repo.ts:1-1301](../../../src/modules/user/repo.ts#L1-L1301)
- [src/modules/user/model.ts:1-86](../../../src/modules/user/model.ts#L1-L86)
- [src/modules/reports/service.ts:1-58](../../../src/modules/reports/service.ts#L1-L58)
- [src/middlewares/auth.middleware.ts:1-173](../../../src/middlewares/auth.middleware.ts#L1-L173)

**Section sources**

- [src/modules/admin/route.ts:1-31](../../../src/modules/admin/route.ts#L1-L31)
- [src/modules/admin/controller.ts:1-193](../../../src/modules/admin/controller.ts#L1-L193)
- [src/modules/admin/service.ts:1-132](../../../src/modules/admin/service.ts#L1-L132)
- [src/modules/admin/dto.ts:1-28](../../../src/modules/admin/dto.ts#L1-L28)
- [src/modules/user/controller.ts:1-180](../../../src/modules/user/controller.ts#L1-L180)
- [src/modules/user/service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [src/modules/user/repo.ts:1-1301](../../../src/modules/user/repo.ts#L1-L1301)
- [src/modules/user/model.ts:1-86](../../../src/modules/user/model.ts#L1-L86)
- [src/modules/reports/service.ts:1-58](../../../src/modules/reports/service.ts#L1-L58)
- [src/middlewares/auth.middleware.ts:1-173](../../../src/middlewares/auth.middleware.ts#L1-L173)

## Core Components

- Admin routes define endpoints for dashboard statistics, user listing, announcements, prompts, and reports.
- Admin controller parses query parameters, coerces types, and returns standardized JSON responses.
- Admin service orchestrates cross-module operations, including delegation to the User service for listing and to the Reports service for report cleanup during unsuspension.
- User service implements user listing, verification, and formatting logic, including pagination metadata computation.
- User repository executes SQL queries with pagination and optional filters for verification and suspension status, and integrates report data for listing.
- Authentication middleware enforces JWT validation and role-based access control for admin endpoints.

Key responsibilities:

- Admin routes: Define endpoint contracts and bind handlers.
- Admin controller: Parse query parameters, coerce types, and return standardized JSON responses.
- Admin service: Compose domain operations and coordinate with other services.
- User service: Implement user listing, verification, and formatting logic.
- User repository: Implement paginated queries with optional filters and report integration.
- Auth middleware: Enforce admin-only access for admin endpoints.

**Section sources**

- [src/modules/admin/route.ts:1-31](../../../src/modules/admin/route.ts#L1-L31)
- [src/modules/admin/controller.ts:21-41](../../../src/modules/admin/controller.ts#L21-L41)
- [src/modules/admin/service.ts:19-26](../../../src/modules/admin/service.ts#L19-L26)
- [src/modules/user/service.ts:56-90](../../../src/modules/user/service.ts#L56-L90)
- [src/modules/user/repo.ts:14-91](../../../src/modules/user/repo.ts#L14-L91)
- [src/middlewares/auth.middleware.ts:79-172](../../../src/middlewares/auth.middleware.ts#L79-L172)

## Architecture Overview

The Admin module delegates user listing to the User service, which queries the User repository. Responses are formatted with pagination metadata. Suspension and unsuspension workflows involve the Admin service updating user suspension status and coordinating with the Reports service to remove related reports upon unsuspension. Access control ensures only admins can access admin endpoints.

```mermaid
sequenceDiagram
participant Client as "Admin Client"
participant Route as "admin/route.ts"
participant Ctrl as "admin/controller.ts"
participant Svc as "admin/service.ts"
participant USvc as "user/service.ts"
participant Repo as "user/repo.ts"
participant RSvc as "reports/service.ts"
Client->>Route : GET /admin/user/all?page&isVerified&isSuspended&search
Route->>Ctrl : getUsers()
Ctrl->>Ctrl : parse and coerce query params
Ctrl->>Svc : getUsers(filters)
Svc->>USvc : getUsers(filters)
USvc->>Repo : findUsers(filters)
Repo-->>USvc : paginated rows + total_count
USvc->>USvc : compute pagination metadata
USvc-->>Svc : {data, pagination}
Svc-->>Ctrl : result
Ctrl-->>Client : 200 JSON with message and result
Client->>Route : PATCH /admin/user/ : userId/suspend
Route->>Ctrl : suspendUser()
Ctrl->>Svc : suspendUser(userId)
Svc->>USvc : isUserSuspended(userId)
USvc-->>Svc : boolean
Svc->>USvc : updateSuspendStatus(userId, true)
USvc-->>Svc : ok
Svc-->>Ctrl : ok
Ctrl-->>Client : 200 OK
Client->>Route : PATCH /admin/user/ : userId/unsuspend/ : reportId
Route->>Ctrl : unsuspendUser()
Ctrl->>Svc : unsuspendUser(userId, reportId)
Svc->>Svc : executeTransaction()
Svc->>USvc : updateSuspendStatus(userId, false, manager)
USvc-->>Svc : ok
Svc->>RSvc : deleteReport(reportId, manager)
RSvc-->>Svc : ok
Svc-->>Ctrl : ok
Ctrl-->>Client : 200 OK
```

**Diagram sources**

- [src/modules/admin/route.ts:11-14](../../../src/modules/admin/route.ts#L11-L14)
- [src/modules/admin/controller.ts:21-65](../../../src/modules/admin/controller.ts#L21-L65)
- [src/modules/admin/service.ts:19-41](../../../src/modules/admin/service.ts#L19-L41)
- [src/modules/user/service.ts:56-90](../../../src/modules/user/service.ts#L56-L90)
- [src/modules/user/repo.ts:14-91](../../../src/modules/user/repo.ts#L14-L91)
- [src/modules/reports/service.ts:52-54](../../../src/modules/reports/service.ts#L52-L54)

**Section sources**

- [src/modules/admin/route.ts:1-31](../../../src/modules/admin/route.ts#L1-L31)
- [src/modules/admin/controller.ts:21-65](../../../src/modules/admin/controller.ts#L21-L65)
- [src/modules/admin/service.ts:19-41](../../../src/modules/admin/service.ts#L19-L41)
- [src/modules/user/service.ts:56-90](../../../src/modules/user/service.ts#L56-L90)
- [src/modules/user/repo.ts:14-91](../../../src/modules/user/repo.ts#L14-L91)
- [src/modules/reports/service.ts:52-54](../../../src/modules/reports/service.ts#L52-L54)

## Detailed Component Analysis

### Admin Routes

- GET /admin/dashboard/stats: Retrieves dashboard statistics by month or year.
- GET /admin/user/all: Lists users with pagination and optional verification/suspension filters and search.
- PATCH /admin/user/:userId/suspend: Suspends a user.
- PATCH /admin/user/:userId/unsuspend/:reportId: Unsuspends a user and deletes the associated report.
- POST /admin/announcement: Creates a new announcement (validated by DTO).
- GET /admin/announcement/all: Lists announcements by page.
- DELETE /admin/announcement/:id: Deletes an announcement.
- GET /admin/report/all: Lists reports by page.
- GET /admin/prompt/all: Lists prompts by language and page with optional search.
- POST /admin/prompt: Creates a new prompt (validated by DTO).
- PUT /admin/prompt/:id: Updates a prompt (validated by DTO).
- DELETE /admin/prompt/:id: Deletes a prompt.

Access control:

- Admin routes are protected by middleware that checks JWT and role.

**Section sources**

- [src/modules/admin/route.ts:8-29](../../../src/modules/admin/route.ts#L8-L29)
- [src/middlewares/auth.middleware.ts:79-172](../../../src/middlewares/auth.middleware.ts#L79-L172)

### Admin Controller

- getUsers:
  - Parses query parameters page, isVerified, isSuspended, search.
  - Coerces page to number and booleans from string "true".
  - Calls admin service and returns standardized JSON response.
- suspendUser:
  - Calls admin service to suspend a user.
- unsuspendUser:
  - Calls admin service to unsuspend a user and delete the associated report.
- getReports:
  - Parses page and optional search query and delegates to admin service.
- Other endpoints:
  - getDashboardStats, addAnnouncement, getAnnouncements, savePrompt, getPrompts, updatePrompt, deletePrompt, deleteAnnouncement follow similar patterns.

**Section sources**

- [src/modules/admin/controller.ts:21-65](../../../src/modules/admin/controller.ts#L21-L65)
- [src/modules/admin/controller.ts:147-190](../../../src/modules/admin/controller.ts#L147-L190)
- [src/modules/admin/dto.ts:1-28](../../../src/modules/admin/dto.ts#L1-L28)

### Admin Service

- getUsers:
  - Delegates to user service with provided filters.
- suspendUser:
  - Checks if the user is already suspended; throws if so.
  - Updates suspension status to true via user service.
- unsuspendUser:
  - Executes a transaction to:
    - Update suspension status to false via user service.
    - Delete the report by reportId via reports service.
- getPrompts, savePrompt, updatePrompt, addAnnouncement, getAnnouncements, deleteAnnouncement:
  - Delegate to respective services with language code and filters.

**Section sources**

- [src/modules/admin/service.ts:19-41](../../../src/modules/admin/service.ts#L19-L41)
- [src/modules/admin/service.ts:43-97](../../../src/modules/admin/service.ts#L43-L97)
- [src/modules/admin/service.ts:111-128](../../../src/modules/admin/service.ts#L111-L128)

### User Service (User Listing)

- getUsers:
  - Calls repository with filters: page, isVerified, isSuspended, search.
  - Computes total pages from total_count and builds pagination metadata.
  - Formats data to include userId, name, email, gender, occupation, age, profilePicture, and report.
- getDashboardStats:
  - Returns aggregated statistics for dashboard.
- Verification and identity operations:
  - verifyUser: Validates uploaded image, compares faces, marks user as verified and onboarded, invalidates caches.
- Data formatting helpers:
  - formatUserWithPicture, formatProfileResponse, formatSimilarUsersResponse, formatUserHistoryResponse.

**Section sources**

- [src/modules/user/service.ts:56-90](../../../src/modules/user/service.ts#L56-L90)
- [src/modules/user/service.ts:248-292](../../../src/modules/user/service.ts#L248-L292)
- [src/modules/user/service.ts:415-421](../../../src/modules/user/service.ts#L415-L421)

### User Repository (SQL Implementation)

- findUsers:
  - Paginates with fixed page size of 10.
  - Filters by role (non-admin), isVerified, isSuspended, and search across name, email, and report reason.
  - Uses window function COUNT(\*) OVER() to compute total records.
  - Joins with reports to include report metadata per user.
- findDashboardStats:
  - Aggregates statistics by country, occupation, age/gender groups.
- Other user queries:
  - findActiveUserById, findUserAndProfilePictureById, findUserAndVerifiedPictureById, findActiveUsersById, findUserHistory, update operations.

**Section sources**

- [src/modules/user/repo.ts:14-91](../../../src/modules/user/repo.ts#L14-L91)
- [src/modules/user/repo.ts:93-200](../../../src/modules/user/repo.ts#L93-L200)
- [src/modules/user/repo.ts:1134-1141](../../../src/modules/user/repo.ts#L1134-L1141)
- [src/modules/user/repo.ts:1191-1198](../../../src/modules/user/repo.ts#L1191-L1198)

### User Model

- Defines user entity columns including identifiers, authentication, profile flags (onboarded, verified, suspended), and timestamps.
- Joined to Role and many-to-many relations for Interests and Languages.

**Section sources**

- [src/modules/user/model.ts:19-86](../../../src/modules/user/model.ts#L19-L86)

### API Specifications

#### Authentication and Authorization

- Security scheme: bearerAuth (JWT).
- Admin routes require role=admin; user routes require role=user.
- Middleware validates token presence, expiry, and role.

**Section sources**

- [openapi.yaml:493-497](../../../openapi.yaml#L493-L497)
- [src/middlewares/auth.middleware.ts:79-172](../../../src/middlewares/auth.middleware.ts#L79-L172)

#### Admin Endpoints

- GET /admin/dashboard/stats
  - Query parameters: filter (monthly | annually)
  - Response: message, result (stats object)
  - Access: admin-only
- GET /admin/user/all
  - Query parameters: page (number, default 1), isVerified (boolean string), isSuspended (boolean string), search (optional)
  - Response: message, result (data[], pagination)
  - Access: admin-only
- PATCH /admin/user/:userId/suspend
  - Path parameters: userId
  - Response: message
  - Access: admin-only
- PATCH /admin/user/:userId/unsuspend/:reportId
  - Path parameters: userId, reportId
  - Response: message
  - Access: admin-only
- POST /admin/announcement
  - Request body: AnnouncementDto (title, description, scheduledTime)
  - Response: message, result (announcement)
  - Access: admin-only
- GET /admin/announcement/all
  - Query parameters: page (number, default 1), search (optional)
  - Response: message, result (list)
  - Access: admin-only
- DELETE /admin/announcement/:id
  - Path parameters: id
  - Response: message
  - Access: admin-only
- GET /admin/report/all
  - Query parameters: page (number, default 1), search (optional)
  - Response: message, result (list)
  - Access: admin-only
- GET /admin/prompt/all
  - Query parameters: page (number, default 1), search (optional)
  - Response: message, result (list)
  - Access: admin-only
- POST /admin/prompt
  - Request body: PromptDto (question)
  - Response: message, result (prompt)
  - Access: admin-only
- PUT /admin/prompt/:id
  - Path parameters: id
  - Request body: PromptDto (question)
  - Response: message
  - Access: admin-only
- DELETE /admin/prompt/:id
  - Path parameters: id
  - Response: message
  - Access: admin-only

Notes:

- The OpenAPI spec currently documents /admin/prompt POST with PromptDto; the controller expects a question field. Ensure payload alignment.

**Section sources**

- [src/modules/admin/route.ts:8-29](../../../src/modules/admin/route.ts#L8-L29)
- [src/modules/admin/controller.ts:6-190](../../../src/modules/admin/controller.ts#L6-L190)
- [src/modules/admin/dto.ts:3-27](../../../src/modules/admin/dto.ts#L3-L27)
- [openapi.yaml:473-491](../../../openapi.yaml#L473-L491)

#### User Endpoints (Relevant to Admin Workflows)

- GET /user/details/{id}
  - Path parameter: id (string)
  - Response: message, result (user details)
  - Access: user-only
- POST /user/verify
  - Request: multipart/form-data with file
  - Response: message, result (similarity score)
  - Access: user-only
- GET /user/history
  - Query parameters: page, name, category
  - Response: message, result (history + counts + pagination)
  - Access: user-only

**Section sources**

- [src/modules/user/controller.ts:28-50](../../../src/modules/user/controller.ts#L28-L50)
- [src/modules/user/controller.ts:151-176](../../../src/modules/user/controller.ts#L151-L176)
- [src/modules/user/controller.ts:84-105](../../../src/modules/user/controller.ts#L84-L105)

### Query Parameter Handling and Result Formatting

- Admin controller coerces:
  - page: string to number
  - isVerified, isSuspended: "true" to boolean
- User service computes:
  - total pages from total_count
  - pagination metadata: page, pageSize=10, total, totalPages, hasNextPage, hasPrevPage
- Data shaping:
  - User listing returns minimal fields (userId, name, email, gender, occupation, age, profilePicture, report)
  - History listing returns counts and paginated data

**Section sources**

- [src/modules/admin/controller.ts:21-30](../../../src/modules/admin/controller.ts#L21-L30)
- [src/modules/user/service.ts:56-90](../../../src/modules/user/service.ts#L56-L90)
- [src/modules/user/service.ts:440-489](../../../src/modules/user/service.ts#L440-L489)

### User Search Functionality

- The user history endpoint supports:
  - name: partial match filter
  - category: all | matches | liked | like_me
  - Pagination: page, pageSize=10
- The admin prompt listing supports:
  - search: free-text filter
  - Pagination: page, pageSize=10
- The admin user listing supports:
  - search: free-text filter across name, email, and report reason
  - Pagination: page, pageSize=10

**Section sources**

- [src/modules/user/controller.ts:84-105](../../../src/modules/user/controller.ts#L84-L105)
- [src/modules/admin/controller.ts:83-103](../../../src/modules/admin/controller.ts#L83-L103)
- [src/modules/user/repo.ts:14-91](../../../src/modules/user/repo.ts#L14-L91)

### Administrative Actions

- User verification:
  - Uploads verification image, detects face, compares with profile, updates verification flags, invalidates caches.
- Announcement creation:
  - Queues announcement job and persists announcement.
- Prompt management:
  - Saves/updates prompts with localized questions.
- Suspension and unsuspension:
  - Suspension sets isSuspended to true after checking for duplicates.
  - Unsuspension clears suspension flag and deletes the associated report in a transaction.

Bulk operations:

- No explicit bulk user operations are exposed in the current routes. Administrators can list users and apply filters to narrow down target sets.

**Section sources**

- [src/modules/user/service.ts:248-292](../../../src/modules/user/service.ts#L248-L292)
- [src/modules/admin/service.ts:28-41](../../../src/modules/admin/service.ts#L28-L41)
- [src/modules/admin/service.ts:43-97](../../../src/modules/admin/service.ts#L43-L97)

### Administrative Audit Trails

- The repository includes a logs directory with audit logs. While not directly tied to user management code, administrators can review logs for audit trails.
- Recommendation: Integrate structured audit events for sensitive admin actions (e.g., verification approvals, suspensions).

[No sources needed since this section provides general guidance]

## Dependency Analysis

The Admin module depends on the User module for listing users and on the Reports module for report cleanup during unsuspension. The User module depends on the repository for SQL queries and the model for entity definitions. Authentication middleware enforces access control across both modules.

```mermaid
graph LR
AR["admin/route.ts"] --> AC["admin/controller.ts"]
AC --> AS["admin/service.ts"]
AS --> US["user/service.ts"]
AS --> RS["reports/service.ts"]
US --> UR["user/repo.ts"]
UR --> UM["user/model.ts"]
AC -. "auth.middleware.ts" .- AMW["auth.middleware.ts"]
UC["user/controller.ts"] -. "auth.middleware.ts" .- AMW
```

**Diagram sources**

- [src/modules/admin/route.ts:1-31](../../../src/modules/admin/route.ts#L1-L31)
- [src/modules/admin/controller.ts:1-193](../../../src/modules/admin/controller.ts#L1-L193)
- [src/modules/admin/service.ts:1-132](../../../src/modules/admin/service.ts#L1-L132)
- [src/modules/user/service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [src/modules/user/repo.ts:1-1301](../../../src/modules/user/repo.ts#L1-L1301)
- [src/modules/user/model.ts:1-86](../../../src/modules/user/model.ts#L1-L86)
- [src/modules/reports/service.ts:1-58](../../../src/modules/reports/service.ts#L1-L58)
- [src/middlewares/auth.middleware.ts:1-173](../../../src/middlewares/auth.middleware.ts#L1-L173)

**Section sources**

- [src/modules/admin/route.ts:1-31](../../../src/modules/admin/route.ts#L1-L31)
- [src/modules/admin/controller.ts:1-193](../../../src/modules/admin/controller.ts#L1-L193)
- [src/modules/admin/service.ts:1-132](../../../src/modules/admin/service.ts#L1-L132)
- [src/modules/user/service.ts:1-793](../../../src/modules/user/service.ts#L1-L793)
- [src/modules/user/repo.ts:1-1301](../../../src/modules/user/repo.ts#L1-L1301)
- [src/modules/user/model.ts:1-86](../../../src/modules/user/model.ts#L1-L86)
- [src/modules/reports/service.ts:1-58](../../../src/modules/reports/service.ts#L1-L58)
- [src/middlewares/auth.middleware.ts:1-173](../../../src/middlewares/auth.middleware.ts#L1-L173)

## Performance Considerations

- Fixed page size of 10 reduces payload size and simplifies pagination.
- COUNT(\*) OVER() in repository queries avoids second count query, improving performance.
- Face comparison and image detection are offloaded to external services; ensure timeouts and retries are configured appropriately.
- Consider adding database indexes on frequently filtered columns (e.g., role_id, is_verified, is_suspended) to optimize user listing queries.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

- Unauthorized access to admin endpoints:
  - Ensure a valid JWT with role=admin is included in the Authorization header.
- Invalid or expired token:
  - Regenerate token or refresh as appropriate.
- Missing or malformed parameters:
  - Verify page is numeric and isVerified/isSuspended are boolean strings ("true"/"false").
- Verification failures:
  - Confirm uploaded image contains a detectable face and matches the profile image.
- DTO validation errors:
  - Ensure AnnouncementDto and PromptDto fields meet length and type requirements.
- Suspension conflicts:
  - Attempting to suspend an already suspended user triggers a conflict; check suspension status first.

**Section sources**

- [src/middlewares/auth.middleware.ts:79-172](../../../src/middlewares/auth.middleware.ts#L79-L172)
- [src/modules/admin/controller.ts:21-30](../../../src/modules/admin/controller.ts#L21-L30)
- [src/modules/admin/dto.ts:1-28](../../../src/modules/admin/dto.ts#L1-L28)
- [src/modules/user/service.ts:489-543](../../../src/modules/user/service.ts#L489-L543)

## Conclusion

The Admin module provides a focused set of user management capabilities, centered around listing users with verification and suspension filters, along with administrative actions for prompts, announcements, and reports. The User module implements robust pagination, filtering, and verification workflows. Authentication middleware ensures strict access control. Administrators can leverage these endpoints to monitor and manage user accounts effectively while maintaining platform integrity.

## Appendices

### API Definitions

- GET /admin/dashboard/stats
  - Query: filter (monthly | annually)
  - Response: { message, result }
- GET /admin/user/all
  - Query: page (number), isVerified (boolean string), isSuspended (boolean string), search (string)
  - Response: { message, result: { data[], pagination } }
- PATCH /admin/user/:userId/suspend
  - Path: userId (string)
  - Response: { message }
- PATCH /admin/user/:userId/unsuspend/:reportId
  - Path: userId (string), reportId (string)
  - Response: { message }
- POST /admin/announcement
  - Body: AnnouncementDto
  - Response: { message, result }
- GET /admin/announcement/all
  - Query: page (number), search (string)
  - Response: { message, result }
- DELETE /admin/announcement/:id
  - Path: id (string)
  - Response: { message }
- GET /admin/report/all
  - Query: page (number), search (string)
  - Response: { message, result }
- GET /admin/prompt/all
  - Query: page (number), search (string)
  - Response: { message, result }
- POST /admin/prompt
  - Body: PromptDto
  - Response: { message, result }
- PUT /admin/prompt/:id
  - Path: id (string), Body: PromptDto
  - Response: { message }
- DELETE /admin/prompt/:id
  - Path: id (string)
  - Response: { message }
- GET /user/details/{id}
  - Path: id (string)
  - Response: { message, result }
- POST /user/verify
  - Form-Data: file
  - Response: { message, result }
- GET /user/history
  - Query: page (number), name (string), category (all | matches | liked | like_me)
  - Response: { message, result }

**Section sources**

- [src/modules/admin/route.ts:8-29](../../../src/modules/admin/route.ts#L8-L29)
- [src/modules/admin/controller.ts:6-190](../../../src/modules/admin/controller.ts#L6-L190)
- [src/modules/user/controller.ts:10-176](../../../src/modules/user/controller.ts#L10-L176)
- [openapi.yaml:473-491](../../../openapi.yaml#L473-L491)
