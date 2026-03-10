# Migrations & Schema Management

<cite>
**Referenced Files in This Document**
- [data-source.ts](file://src/config/data-source.ts)
- [env.config.ts](file://src/config/env.config.ts)
- [package.json](file://package.json)
- [1768558636088-InsertDefaultRoles.ts](file://migrations/1768558636088-InsertDefaultRoles.ts)
- [1768908760771-AddIndexesToUserRelations.ts](file://migrations/1768908760771-AddIndexesToUserRelations.ts)
- [1768977983637-InsertInitialPrompts.ts](file://migrations/1768977983637-InsertInitialPrompts.ts)
- [model.ts (Role)](file://src/modules/role/model.ts)
- [model.ts (Prompt)](file://src/modules/prompt/model.ts)
- [model.ts (UserPrompt)](file://src/modules/user-prompt/model.ts)
- [repo.ts (Language)](file://src/modules/language/repo.ts)
- [DEVELOPMENT.md](file://DEVELOPMENT.md)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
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
This document explains the database migration and schema evolution strategy for the project. It covers how migrations are executed, how version control and rollbacks are handled, how initial data is seeded, indexing strategies for performance, and operational best practices for production deployments. It also provides guidance on testing and validating migrations across environments.

## Project Structure
The migration system is implemented with TypeORM and organized under the migrations directory. The TypeORM data source configuration defines entity mappings, connection settings, and migration discovery. Environment variables control runtime behavior, including whether migrations are loaded from TypeScript or JavaScript sources.

```mermaid
graph TB
subgraph "Application"
DS["Data Source<br/>src/config/data-source.ts"]
ENV["Environment Config<br/>src/config/env.config.ts"]
end
subgraph "Migrations"
M1["InsertDefaultRoles.ts"]
M2["AddIndexesToUserRelations.ts"]
M3["InsertInitialPrompts.ts"]
end
subgraph "Entities"
E1["Role Model"]
E2["Prompt Model"]
E3["UserPrompt Model"]
end
DS --> M1
DS --> M2
DS --> M3
DS --> E1
DS --> E2
DS --> E3
ENV --> DS
```

**Diagram sources**
- [data-source.ts](file://src/config/data-source.ts#L27-L69)
- [env.config.ts](file://src/config/env.config.ts#L90-L98)
- [1768558636088-InsertDefaultRoles.ts](file://migrations/1768558636088-InsertDefaultRoles.ts#L1-L20)
- [1768908760771-AddIndexesToUserRelations.ts](file://migrations/1768908760771-AddIndexesToUserRelations.ts#L1-L46)
- [1768977983637-InsertInitialPrompts.ts](file://migrations/1768977983637-InsertInitialPrompts.ts#L1-L43)
- [model.ts (Role)](file://src/modules/role/model.ts#L1-L11)
- [model.ts (Prompt)](file://src/modules/prompt/model.ts#L1-L24)
- [model.ts (UserPrompt)](file://src/modules/user-prompt/model.ts#L1-L28)

**Section sources**
- [data-source.ts](file://src/config/data-source.ts#L27-L69)
- [env.config.ts](file://src/config/env.config.ts#L90-L98)

## Core Components
- TypeORM Data Source: Defines Postgres connection, entity list, pool size, SSL settings, and migration discovery path. Migration files are resolved from TypeScript or JavaScript depending on environment.
- Migration Scripts: Implement up/down functions to evolve schema and seed data safely.
- Entities: Role, Prompt, and UserPrompt define the schema and relationships used by migrations and repositories.

Key configuration highlights:
- Migration discovery path switches between TypeScript and JavaScript sources based on environment.
- Synchronize flag is present but should be reviewed for production-safe operation.
- SSL is configured with relaxed certificate enforcement.

**Section sources**
- [data-source.ts](file://src/config/data-source.ts#L27-L69)
- [model.ts (Role)](file://src/modules/role/model.ts#L1-L11)
- [model.ts (Prompt)](file://src/modules/prompt/model.ts#L1-L24)
- [model.ts (UserPrompt)](file://src/modules/user-prompt/model.ts#L1-L28)

## Architecture Overview
The migration lifecycle integrates with TypeORM’s CLI and the application’s data source configuration. During application startup or CI/CD, migrations are discovered and applied in timestamp order. Rollbacks revert changes in reverse order.

```mermaid
sequenceDiagram
participant Dev as "Developer"
participant CLI as "TypeORM CLI"
participant DS as "Data Source"
participant DB as "PostgreSQL"
Dev->>CLI : Run migration command
CLI->>DS : Load migration files
DS->>DB : Apply "up" migrations in timestamp order
DB-->>DS : Migration status
DS-->>CLI : Success/Failure
CLI-->>Dev : Report outcome
Dev->>CLI : Revert last migration
CLI->>DS : Load migration files
DS->>DB : Apply "down" migration
DB-->>DS : Migration status
DS-->>CLI : Success/Failure
CLI-->>Dev : Report outcome
```

**Diagram sources**
- [data-source.ts](file://src/config/data-source.ts#L67-L67)
- [package.json](file://package.json#L19-L24)

## Detailed Component Analysis

### Migration Execution and Version Control
- Discovery and Order: Migrations are discovered from a glob pattern that selects TypeScript or JavaScript files depending on environment. They are applied in ascending timestamp order.
- Version Control: Filenames encode timestamps and human-readable descriptions, ensuring deterministic ordering and readability.
- Rollback Procedures: Each migration implements a down function to reverse changes. Rollbacks are executed in reverse chronological order.

```mermaid
flowchart TD
Start(["Start Migration"]) --> Detect["Detect Migration Files<br/>by Glob Pattern"]
Detect --> Sort["Sort by Timestamp"]
Sort --> ApplyUp{"Apply 'up'?"}
ApplyUp --> |Yes| ExecuteUp["Execute Migration 'up'"]
ExecuteUp --> MarkApplied["Mark Applied"]
ApplyUp --> |No| Skip["Skip"]
MarkApplied --> Next["Next Migration"]
Skip --> Next
Next --> Done(["Done"])
```

**Diagram sources**
- [data-source.ts](file://src/config/data-source.ts#L67-L67)
- [package.json](file://package.json#L19-L24)

**Section sources**
- [data-source.ts](file://src/config/data-source.ts#L67-L67)
- [package.json](file://package.json#L19-L24)

### Initial Data Seeding: Roles and Prompts
- Default Roles: A dedicated migration inserts ADMIN and USER roles with conflict handling to avoid duplication.
- Initial Prompts: Another migration seeds multilingual prompts using UUID generation and conflict-safe insertions.

```mermaid
sequenceDiagram
participant Runner as "Migration Runner"
participant DB as "PostgreSQL"
Runner->>DB : Insert default roles with conflict handling
DB-->>Runner : Roles inserted or skipped
Runner->>DB : Insert initial prompts with UUIDs
DB-->>Runner : Prompts inserted
```

**Diagram sources**
- [1768558636088-InsertDefaultRoles.ts](file://migrations/1768558636088-InsertDefaultRoles.ts#L4-L11)
- [1768977983637-InsertInitialPrompts.ts](file://migrations/1768977983637-InsertInitialPrompts.ts#L4-L29)

**Section sources**
- [1768558636088-InsertDefaultRoles.ts](file://migrations/1768558636088-InsertDefaultRoles.ts#L1-L20)
- [1768977983637-InsertInitialPrompts.ts](file://migrations/1768977983637-InsertInitialPrompts.ts#L1-L43)

### Index Creation Strategies
- Planned Indexes: A migration script outlines indexes for user-interests and user-languages relationships, including unique composite indexes.
- Current Status: The script is currently commented out, indicating indexes are not yet applied.
- Recommendation: Uncomment and apply the migration in non-production environments first, then promote to production with careful monitoring.

```mermaid
flowchart TD
Plan["Plan Indexes<br/>user_interests, user_languages"] --> Create["Create Indexes<br/>Separate Index + Unique Index"]
Create --> Test["Test Query Performance"]
Test --> Approve{"Approved for Production?"}
Approve --> |Yes| Apply["Apply Migration 'up'"]
Approve --> |No| Iterate["Iterate on Design"]
Apply --> Monitor["Monitor Impact"]
Iterate --> Plan
```

**Diagram sources**
- [1768908760771-AddIndexesToUserRelations.ts](file://migrations/1768908760771-AddIndexesToUserRelations.ts#L3-L44)

**Section sources**
- [1768908760771-AddIndexesToUserRelations.ts](file://migrations/1768908760771-AddIndexesToUserRelations.ts#L1-L46)

### Data Preservation Patterns
- Conflict-Avoidance Inserts: Seed migrations use conflict handling to prevent duplicate writes while preserving existing data.
- Repository-Level Upserts: A language repository demonstrates safe upsert patterns using conflict handling and targeted deletions to maintain referential integrity.

```mermaid
flowchart TD
Start(["Upsert Languages"]) --> InsertLangs["Insert languages with conflict handling"]
InsertLangs --> DeleteOrphans["Delete orphaned user-language rows"]
DeleteOrphans --> InsertLinks["Insert user-language links with conflict handling"]
InsertLinks --> End(["Complete"])
```

**Diagram sources**
- [repo.ts (Language)](file://src/modules/language/repo.ts#L16-L44)

**Section sources**
- [1768558636088-InsertDefaultRoles.ts](file://migrations/1768558636088-InsertDefaultRoles.ts#L4-L11)
- [1768977983637-InsertInitialPrompts.ts](file://migrations/1768977983637-InsertInitialPrompts.ts#L4-L29)
- [repo.ts (Language)](file://src/modules/language/repo.ts#L16-L44)

### Schema Evolution Best Practices
- Idempotent Migrations: Use conflict handling and conditional DDL to avoid reapplication issues.
- Atomic Changes: Group related schema and data changes in single migrations.
- Validation: Verify entity relationships and indexes post-migration.
- Backward Compatibility: Ensure down migrations restore previous state reliably.

**Section sources**
- [data-source.ts](file://src/config/data-source.ts#L62-L62)
- [model.ts (Role)](file://src/modules/role/model.ts#L8-L9)
- [model.ts (Prompt)](file://src/modules/prompt/model.ts#L21-L22)
- [model.ts (UserPrompt)](file://src/modules/user-prompt/model.ts#L5-L5)

### Production Deployment Strategies
- Environment Awareness: Migration discovery path switches between TypeScript and JavaScript sources based on environment.
- CI/CD Readiness: The repository includes a commented deployment workflow that builds and starts the server using PM2.
- Operational Safety: Prefer explicit migration commands over auto-synchronization in production.

```mermaid
graph TB
subgraph "CI/CD"
WF["Workflow (Commented)<br/>.github/workflows/deploy.yml"]
end
subgraph "App Startup"
DS["Data Source<br/>src/config/data-source.ts"]
ENV["Environment<br/>src/config/env.config.ts"]
end
WF --> DS
ENV --> DS
```

**Diagram sources**
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml#L1-L101)
- [data-source.ts](file://src/config/data-source.ts#L25-L25)
- [data-source.ts](file://src/config/data-source.ts#L67-L67)

**Section sources**
- [data-source.ts](file://src/config/data-source.ts#L25-L25)
- [data-source.ts](file://src/config/data-source.ts#L67-L67)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml#L1-L101)

## Dependency Analysis
- Migration-to-Entity Dependencies: Migrations reference tables implied by entities (roles, prompts, user_prompts). The data source lists all entities, ensuring schema alignment.
- Environment-to-Migration Dependencies: The migration discovery path depends on environment variables to select source files.

```mermaid
graph LR
ENV["Environment Config"] --> DS["Data Source"]
DS --> MIG["Migrations"]
DS --> ENT["Entities"]
MIG --> DB["PostgreSQL"]
ENT --> DB
```

**Diagram sources**
- [env.config.ts](file://src/config/env.config.ts#L90-L98)
- [data-source.ts](file://src/config/data-source.ts#L35-L53)
- [data-source.ts](file://src/config/data-source.ts#L67-L67)

**Section sources**
- [env.config.ts](file://src/config/env.config.ts#L90-L98)
- [data-source.ts](file://src/config/data-source.ts#L35-L53)
- [data-source.ts](file://src/config/data-source.ts#L67-L67)

## Performance Considerations
- Indexing Strategy: The planned indexes target join-heavy relationships. Apply incrementally and measure query plans before promoting to production.
- Connection Pooling: The data source configures a moderate pool size suitable for typical workloads.
- Query Logging: Development environment supports enabling SQL logging to diagnose slow queries.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Migration Failures
  - Symptoms: Errors during migration execution.
  - Actions: Review migration logs, validate environment variables, confirm database connectivity, and rerun with explicit migration commands.
- Rollback Problems
  - Symptoms: Down migration fails or leaves inconsistent state.
  - Actions: Inspect down migration logic, ensure dependencies are satisfied, and test rollback in a staging environment.
- Data Integrity Concerns
  - Symptoms: Duplicate rows or constraint violations.
  - Actions: Confirm conflict-handling logic in migrations and repositories, validate uniqueness constraints, and re-run with corrected migrations.
- Environment Mismatch
  - Symptoms: Migrations not discovered or wrong source files loaded.
  - Actions: Verify environment selection and migration glob pattern, and ensure correct environment variables are set.

**Section sources**
- [DEVELOPMENT.md](file://DEVELOPMENT.md#L573-L693)
- [data-source.ts](file://src/config/data-source.ts#L67-L67)
- [package.json](file://package.json#L19-L24)

## Conclusion
The project employs a robust, TypeORM-driven migration system with clear separation between schema changes and data seeding. By leveraging timestamp-based ordering, conflict-aware inserts, and reversible down migrations, teams can evolve the schema safely. Production deployments should emphasize explicit migration commands, environment-aware discovery, and incremental index application with rigorous validation.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Migration Commands and Scripts
- Create a new migration: Use the provided script to generate a new migration file.
- Generate a migration from schema changes: Use the provided script to generate a migration based on entity changes.
- Run migrations: Use the provided script to apply pending migrations.
- Revert last migration: Use the provided script to rollback the most recent migration.

**Section sources**
- [package.json](file://package.json#L19-L24)

### Migration Naming Conventions and Execution Order
- Naming Convention: Filenames include a timestamp prefix followed by a descriptive name.
- Execution Order: Migrations are sorted by timestamp and applied in ascending order.
- Dependency Management: Keep migrations focused and additive; avoid cross-dependencies between unrelated migrations.

**Section sources**
- [data-source.ts](file://src/config/data-source.ts#L67-L67)

### Testing and Validation Strategies
- Local Testing: Apply migrations in a local environment, run integration tests, and validate data seeding.
- Staging Validation: Promote migrations to staging, run performance tests, and verify rollback capability.
- Production Readiness: Use canary deployments, monitor metrics, and keep rollback plans ready.

**Section sources**
- [DEVELOPMENT.md](file://DEVELOPMENT.md#L573-L693)