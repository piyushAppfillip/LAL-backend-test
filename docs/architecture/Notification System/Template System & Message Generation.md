# Template System & Message Generation

<cite>
**Referenced Files in This Document**
- [email-template.util.ts](../../../src/utils/email-template.util.ts)
- [message.util.ts](../../../src/utils/message.util.ts)
- [google-translate.util.ts](../../../src/utils/google-translate.util.ts)
- [constants.ts](../../../src/constants.ts)
- [notification.model.ts](../../../src/modules/notification/model.ts)
- [notification.service.ts](../../../src/modules/notification/service.ts)
- [notification.controller.ts](../../../src/modules/notification/controller.ts)
- [notification.message.ts](../../../src/modules/notification/message.ts)
- [notification.repo.ts](../../../src/modules/notification/repo.ts)
- [notification.producer.ts](../../../src/queues/notification/notification.producer.ts)
- [notification.consumer.ts](../../../src/queues/notification/notification.consumer.ts)
- [notification.factory.ts](../../../src/queues/notification/factory.ts)
- [notification.handlers.ts](../../../src/queues/notification/notification.handlers.ts)
- [firebase.config.ts](../../../src/config/firebase.config.ts)
- [language.model.ts](../../../src/modules/language/model.ts)
- [language.service.ts](../../../src/modules/language/service.ts)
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

This document explains the notification template system and message generation in the LAL platform. It focuses on how localized notification messages are generated across channels, how templates are structured and processed, and how dynamic content is assembled. It also covers message formatting utilities, localization support, integration with notification triggers, conditional generation, user preference filtering, and content security considerations.

## Project Structure

The notification system spans several layers:

- Templates and formatting utilities for emails and localized messages
- Notification persistence and retrieval
- Producer/consumer pipeline for asynchronous delivery across channels
- Handlers for push notifications and list storage
- Language and user preferences integration

```mermaid
graph TB
subgraph "Templates & Localization"
ETL["email-template.util.ts"]
MTU["message.util.ts"]
GTU["google-translate.util.ts"]
LM["language.model.ts"]
LS["language.service.ts"]
end
subgraph "Notification Domain"
NM["notification.model.ts"]
NS["notification.service.ts"]
NR["notification.repo.ts"]
NC["notification.controller.ts"]
NMSG["notification.message.ts"]
end
subgraph "Queue & Delivery"
NP["notification.producer.ts"]
NF["notification.factory.ts"]
NCON["notification.consumer.ts"]
NH["notification.handlers.ts"]
FC["firebase.config.ts"]
end
ETL --> NC
MTU --> NC
GTU --> NC
LM --> LS
LS --> NS
NC --> NS
NS --> NR
NS --> NP
NP --> NCON
NCON --> NF
NF --> NH
NH --> FC
```

**Diagram sources**

- [email-template.util.ts:1-70](../../../src/utils/email-template.util.ts#L1-L70)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)
- [google-translate.util.ts:1-11](../../../src/utils/google-translate.util.ts#L1-L11)
- [language.model.ts:1-15](../../../src/modules/language/model.ts#L1-L15)
- [language.service.ts:1-17](../../../src/modules/language/service.ts#L1-L17)
- [notification.model.ts:1-46](../../../src/modules/notification/model.ts#L1-L46)
- [notification.service.ts:1-151](../../../src/modules/notification/service.ts#L1-L151)
- [notification.repo.ts:1-106](../../../src/modules/notification/repo.ts#L1-L106)
- [notification.controller.ts:1-33](../../../src/modules/notification/controller.ts#L1-L33)
- [notification.message.ts:1-9](../../../src/modules/notification/message.ts#L1-L9)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)
- [firebase.config.ts:1-20](../../../src/config/firebase.config.ts#L1-L20)

**Section sources**

- [email-template.util.ts:1-70](../../../src/utils/email-template.util.ts#L1-L70)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)
- [google-translate.util.ts:1-11](../../../src/utils/google-translate.util.ts#L1-L11)
- [language.model.ts:1-15](../../../src/modules/language/model.ts#L1-L15)
- [language.service.ts:1-17](../../../src/modules/language/service.ts#L1-L17)
- [notification.model.ts:1-46](../../../src/modules/notification/model.ts#L1-L46)
- [notification.service.ts:1-151](../../../src/modules/notification/service.ts#L1-L151)
- [notification.repo.ts:1-106](../../../src/modules/notification/repo.ts#L1-L106)
- [notification.controller.ts:1-33](../../../src/modules/notification/controller.ts#L1-L33)
- [notification.message.ts:1-9](../../../src/modules/notification/message.ts#L1-L9)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)
- [firebase.config.ts:1-20](../../../src/config/firebase.config.ts#L1-L20)

## Core Components

- Email template utilities: Provide HTML templates for OTP and customer support notifications, wrapped with a consistent layout.
- Message localization utility: Selects localized strings based on a language code.
- Translation utility: Provides optional translation via an external API.
- Notification domain: Defines the notification entity, persistence, retrieval, and conditional save logic.
- Queue producer/consumer: Encapsulates payload structure and asynchronous processing across channels.
- Channel handlers: Push notifications via Firebase and list storage in the database.
- Language model and service: Manage user language preferences for localization.

**Section sources**

- [email-template.util.ts:1-70](../../../src/utils/email-template.util.ts#L1-L70)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)
- [google-translate.util.ts:1-11](../../../src/utils/google-translate.util.ts#L1-L11)
- [notification.model.ts:1-46](../../../src/modules/notification/model.ts#L1-L46)
- [notification.service.ts:1-151](../../../src/modules/notification/service.ts#L1-L151)
- [notification.repo.ts:1-106](../../../src/modules/notification/repo.ts#L1-L106)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [notification.factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)
- [language.model.ts:1-15](../../../src/modules/language/model.ts#L1-L15)
- [language.service.ts:1-17](../../../src/modules/language/service.ts#L1-L17)

## Architecture Overview

The notification pipeline supports multiple channels and localization. At a high level:

- Controllers and services assemble localized messages and payloads.
- Producers enqueue jobs with channel selection.
- Consumers dispatch to handlers based on channel.
- Handlers deliver via push or persist to the notification list.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Controller as "NotificationController"
participant Service as "NotificationService"
participant Repo as "NotificationRepository"
participant Producer as "NotificationProducer"
participant Consumer as "NotificationConsumer"
participant Factory as "NotificationHandlerFactory"
participant Handler as "Push/List Handlers"
participant Firebase as "Firebase Cloud Messaging"
Client->>Controller : "GET /notifications?page=..."
Controller->>Service : "getNotifications(userId, lang, filters)"
Service->>Repo : "findNotificationsByUserId(userId, page)"
Repo-->>Service : "{ notifications, total }"
Service-->>Controller : "grouped notifications"
Controller-->>Client : "localized success message"
Note over Client,Repo : "Triggered elsewhere in app"
Client->>Producer : "produce({type, channel, data : {title,body}})"
Producer->>Consumer : "enqueue job"
Consumer->>Factory : "execute(payload)"
Factory->>Handler : "resolve(channel)"
alt "push/list/both"
Handler->>Firebase : "sendEachForMulticast(...)"
Handler-->>Factory : "done"
end
```

**Diagram sources**

- [notification.controller.ts:1-33](../../../src/modules/notification/controller.ts#L1-L33)
- [notification.service.ts:1-151](../../../src/modules/notification/service.ts#L1-L151)
- [notification.repo.ts:1-106](../../../src/modules/notification/repo.ts#L1-L106)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [notification.factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)
- [firebase.config.ts:1-20](../../../src/config/firebase.config.ts#L1-L20)

## Detailed Component Analysis

### Email Template Processing System

- Purpose: Build HTML email bodies for specific use cases (OTP and customer support).
- Structure: Base wrapper provides consistent layout; individual builders inject content and variables.
- Variables: OTP code, expiry minutes, user message.
- Output: Complete HTML suitable for email transport.

```mermaid
flowchart TD
Start(["buildOtpEmailHtml(options)"]) --> Wrap["Apply base wrapper"]
Wrap --> Inject["Inject OTP, expiry, description"]
Inject --> ReturnOTP["Return OTP HTML"]
Start2(["buildCustomerSupportEmailHtml(options)"]) --> CSWrap["Apply base wrapper"]
CSWrap --> InjectCS["Inject user message"]
InjectCS --> ReturnCS["Return Support HTML"]
```

**Diagram sources**

- [email-template.util.ts:14-36](../../../src/utils/email-template.util.ts#L14-L36)
- [email-template.util.ts:41-69](../../../src/utils/email-template.util.ts#L41-L69)

**Section sources**

- [email-template.util.ts:1-70](../../../src/utils/email-template.util.ts#L1-L70)

### Message Formatting Utilities

- Localized message retrieval: Selects a language-specific string from a dictionary.
- Translation utility: Optional translation via an external API with fallback to original text.

```mermaid
flowchart TD
A["getLocalizedMessage(messages, lang)"] --> B{"lang exists?"}
B -- Yes --> C["Return messages[lang]"]
B -- No --> D["Return default or empty"]
T["translateText(text, targetLang)"] --> Try["Call translate API"]
Try --> Ok{"Success?"}
Ok -- Yes --> Ret["Return translated text"]
Ok -- No --> Fallback["Return original text"]
```

**Diagram sources**

- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)
- [google-translate.util.ts:1-11](../../../src/utils/google-translate.util.ts#L1-L11)

**Section sources**

- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)
- [google-translate.util.ts:1-11](../../../src/utils/google-translate.util.ts#L1-L11)

### Notification Model and Persistence

- Entity fields: identifiers, recipient/sender relations, title, description, type, read state, timestamps.
- Repository methods: save, paginated retrieval with grouping and totals, mark all as read, find by criteria, update timestamps.

```mermaid
erDiagram
NOTIFICATIONS {
uuid id PK
uuid recipient_id FK
uuid sender_id FK
varchar title
text description
enum type
boolean is_read
timestamp created_at
timestamp read_at
}
USERS {
uuid id PK
string full_name
}
NOTIFICATIONS }o--|| USERS : "recipient"
NOTIFICATIONS }o--|| USERS : "sender"
```

**Diagram sources**

- [notification.model.ts:12-45](../../../src/modules/notification/model.ts#L12-L45)

**Section sources**

- [notification.model.ts:1-46](../../../src/modules/notification/model.ts#L1-L46)
- [notification.repo.ts:1-106](../../../src/modules/notification/repo.ts#L1-L106)

### Notification Service and Conditional Generation

- Retrieves user and verified picture for similarity scoring.
- Groups notifications by date and flattens with separators.
- Conditional save for profile view notifications to avoid duplicates within a time window.
- Uses localized success messages and language-aware validation.

```mermaid
sequenceDiagram
participant Svc as "NotificationService"
participant U as "UserService"
participant Rec as "RekognitionUtil"
participant Repo as "NotificationRepository"
Svc->>U : "getUserAndVerifiedPictureById(userId)"
U-->>Svc : "user with verified picture"
Svc->>Rec : "searchSimilarFaces(userId, s3Key)"
Rec-->>Svc : "similarity scores"
Svc->>Repo : "findNotificationsByUserId(userId, page)"
Repo-->>Svc : "notifications + total"
Svc->>Svc : "group by Today/Yesterday/Date"
Svc-->>Svc : "insert separators"
Svc-->>Caller : "grouped notifications"
```

**Diagram sources**

- [notification.service.ts:17-108](../../../src/modules/notification/service.ts#L17-L108)
- [notification.repo.ts:20-68](../../../src/modules/notification/repo.ts#L20-L68)

**Section sources**

- [notification.service.ts:1-151](../../../src/modules/notification/service.ts#L1-L151)
- [notification.controller.ts:1-33](../../../src/modules/notification/controller.ts#L1-L33)
- [notification.message.ts:1-9](../../../src/modules/notification/message.ts#L1-L9)

### Queue Payload and Channel Dispatch

- Payload structure: sender/recipients, type, channel, and arbitrary data (title/body plus extras).
- Channel resolution: push, list, or both handled concurrently.
- Consumer worker: processes jobs with concurrency and logs lifecycle events.

```mermaid
classDiagram
class NotificationPayload {
+string? senderId
+string recipientId
+NotificationType type
+NotificationChannel channel
+object data
}
class NotificationProducer {
+produce(payload) Promise~void~
}
class NotificationConsumer {
+consume() void
+stop() Promise~void~
-processJob(job) Promise~void~
}
class NotificationHandlerFactory {
+resolve(channel) INotificationHandler[]
+execute(payload) Promise~void~
}
NotificationProducer --> NotificationPayload : "creates"
NotificationConsumer --> NotificationHandlerFactory : "executes"
```

**Diagram sources**

- [notification.producer.ts:4-14](../../../src/queues/notification/notification.producer.ts#L4-L14)
- [notification.consumer.ts:6-29](../../../src/queues/notification/notification.consumer.ts#L6-L29)
- [notification.factory.ts:9-46](../../../src/queues/notification/factory.ts#L9-L46)

**Section sources**

- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [notification.factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [constants.ts:18-26](../../../src/constants.ts#L18-L26)

### Channel Handlers: Push and List

- Push handler: Fetches device tokens and sends push notifications via Firebase.
- List handler: Persists notifications to the database with title/body/type mapping.

```mermaid
sequenceDiagram
participant Factory as "NotificationHandlerFactory"
participant Push as "PushNotificationHandler"
participant List as "ListNotificationHandler"
participant Tokens as "NotificationTokenService"
participant Firebase as "FCM"
Factory->>Push : "handle(payload)"
Push->>Tokens : "findTokensByUserId(recipientId)"
Tokens-->>Push : "tokens[]"
Push->>Firebase : "sendEachForMulticast(tokens, notification, data)"
Firebase-->>Push : "response"
Factory->>List : "handle(payload)"
List->>Service : "save({senderId, recipientId, title, description, type})"
Service-->>List : "saved"
```

**Diagram sources**

- [notification.factory.ts:24-45](../../../src/queues/notification/factory.ts#L24-L45)
- [notification.handlers.ts:11-51](../../../src/queues/notification/notification.handlers.ts#L11-L51)
- [firebase.config.ts:1-20](../../../src/config/firebase.config.ts#L1-L20)

**Section sources**

- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)
- [firebase.config.ts:1-20](../../../src/config/firebase.config.ts#L1-L20)

### Localization and Multi-Language Support

- Localized success messages for notifications keyed by language code.
- Message retrieval utility selects the appropriate string for the current language.
- Optional translation utility can translate arbitrary text to a target language.

```mermaid
flowchart TD
L["HeaderUtil.getLanguageCode(req)"] --> G["MessageUtil.getLocalizedMessage(messages, lang)"]
G --> R["Localized string"]
T["Optional: translateText(text, targetLang)"] --> RT["Translated text or fallback"]
```

**Diagram sources**

- [notification.controller.ts:10](../../../src/modules/notification/controller.ts#L10)
- [notification.message.ts:1-9](../../../src/modules/notification/message.ts#L1-L9)
- [message.util.ts:2-7](../../../src/utils/message.util.ts#L2-L7)
- [google-translate.util.ts:3-10](../../../src/utils/google-translate.util.ts#L3-L10)

**Section sources**

- [notification.controller.ts:1-33](../../../src/modules/notification/controller.ts#L1-L33)
- [notification.message.ts:1-9](../../../src/modules/notification/message.ts#L1-L9)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)
- [google-translate.util.ts:1-11](../../../src/utils/google-translate.util.ts#L1-L11)

### Dynamic Content Generation and Variable Substitution

- Email templates accept variables (e.g., OTP, expiry, user message) and render consistent HTML.
- Notification payloads carry dynamic title/body and optional extras (e.g., conversationId).
- Localization keys are resolved per request to tailor messages.

**Section sources**

- [email-template.util.ts:14-69](../../../src/utils/email-template.util.ts#L14-L69)
- [notification.producer.ts:9-13](../../../src/queues/notification/notification.producer.ts#L9-L13)
- [notification.controller.ts:20-23](../../../src/modules/notification/controller.ts#L20-L23)

### Template Versioning and Validation

- Versioning: Not implemented in the analyzed files; templates are simple functions returning HTML.
- Validation: No explicit validation utilities found; consider adding schema validation for payloads and sanitization for HTML/email content.

[No sources needed since this section provides general guidance]

### Content Security Considerations

- Prefer sanitized HTML/email content; avoid inline scripts and untrusted user input.
- Use CSP headers and safe templating libraries if templates become more complex.
- Validate and escape dynamic variables before insertion into HTML.

[No sources needed since this section provides general guidance]

### Integration Between Templates and Triggers

- Triggers enqueue notification jobs with channel and payload.
- Handlers consume jobs and either send push notifications or persist to the list.
- Localization is applied at the controller level using the request’s language code.

**Section sources**

- [notification.producer.ts:16-21](../../../src/queues/notification/notification.producer.ts#L16-L21)
- [notification.consumer.ts:31-37](../../../src/queues/notification/notification.consumer.ts#L31-L37)
- [notification.factory.ts:24-45](../../../src/queues/notification/factory.ts#L24-L45)
- [notification.handlers.ts:37-51](../../../src/queues/notification/notification.handlers.ts#L37-L51)

### Conditional Message Generation and User Preference Filtering

- Conditional save prevents duplicate profile view notifications within a time window.
- Channel selection allows targeting push, list, or both.
- User language preferences can be used to select localized content.

**Section sources**

- [notification.service.ts:110-134](../../../src/modules/notification/service.ts#L110-L134)
- [notification.factory.ts:13-22](../../../src/queues/notification/factory.ts#L13-L22)
- [language.model.ts:1-15](../../../src/modules/language/model.ts#L1-L15)
- [language.service.ts:1-17](../../../src/modules/language/service.ts#L1-L17)

## Dependency Analysis

- Notification service depends on user service, repository, and message utilities.
- Producer/Consumer depend on the payload interface and handler factory.
- Handlers depend on Firebase configuration and token service.
- Localization relies on controller-provided language code and message dictionaries.

```mermaid
graph LR
NC["notification.controller.ts"] --> NS["notification.service.ts"]
NS --> NR["notification.repo.ts"]
NC --> NMSG["notification.message.ts"]
NS --> MTU["message.util.ts"]
NP["notification.producer.ts"] --> NCON["notification.consumer.ts"]
NCON --> NF["notification.factory.ts"]
NF --> NH["notification.handlers.ts"]
NH --> FC["firebase.config.ts"]
ETL["email-template.util.ts"] --> NC
```

**Diagram sources**

- [notification.controller.ts:1-33](../../../src/modules/notification/controller.ts#L1-L33)
- [notification.service.ts:1-151](../../../src/modules/notification/service.ts#L1-L151)
- [notification.repo.ts:1-106](../../../src/modules/notification/repo.ts#L1-L106)
- [notification.message.ts:1-9](../../../src/modules/notification/message.ts#L1-L9)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [notification.factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)
- [firebase.config.ts:1-20](../../../src/config/firebase.config.ts#L1-L20)
- [email-template.util.ts:1-70](../../../src/utils/email-template.util.ts#L1-L70)

**Section sources**

- [notification.controller.ts:1-33](../../../src/modules/notification/controller.ts#L1-L33)
- [notification.service.ts:1-151](../../../src/modules/notification/service.ts#L1-L151)
- [notification.repo.ts:1-106](../../../src/modules/notification/repo.ts#L1-L106)
- [notification.message.ts:1-9](../../../src/modules/notification/message.ts#L1-L9)
- [message.util.ts:1-9](../../../src/utils/message.util.ts#L1-L9)
- [notification.producer.ts:1-22](../../../src/queues/notification/notification.producer.ts#L1-L22)
- [notification.consumer.ts:1-58](../../../src/queues/notification/notification.consumer.ts#L1-L58)
- [notification.factory.ts:1-47](../../../src/queues/notification/factory.ts#L1-L47)
- [notification.handlers.ts:1-52](../../../src/queues/notification/notification.handlers.ts#L1-L52)
- [firebase.config.ts:1-20](../../../src/config/firebase.config.ts#L1-L20)
- [email-template.util.ts:1-70](../../../src/utils/email-template.util.ts#L1-L70)

## Performance Considerations

- Concurrency: Consumer workers process jobs concurrently; tune based on backend capacity.
- Batch operations: Group notifications by date to reduce UI churn and improve pagination.
- Caching: Consider caching frequently accessed localized messages and user preferences.
- I/O: Minimize repeated database queries by leveraging joins and preloading related entities.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

- No FCM tokens: Push handler logs a warning and skips sending; ensure tokens are registered.
- All handlers failed: Factory aggregates failures and throws only if all handlers fail; partial failures are logged but not escalated.
- Missing language code: Controller extracts language from headers; ensure client sets Accept-Language.
- Unread notifications: Repository marks all as read upon detection; verify read state updates.

**Section sources**

- [notification.handlers.ts:17-20](../../../src/queues/notification/notification.handlers.ts#L17-L20)
- [notification.factory.ts:28-44](../../../src/queues/notification/factory.ts#L28-L44)
- [notification.consumer.ts:44-56](../../../src/queues/notification/notification.consumer.ts#L44-L56)
- [notification.controller.ts:10](../../../src/modules/notification/controller.ts#L10)
- [notification.repo.ts:60-81](../../../src/modules/notification/repo.ts#L60-L81)

## Conclusion

The LAL platform implements a modular notification system with clear separation between templates, localization, persistence, and delivery channels. Email templates provide consistent HTML rendering, while message utilities enable localized strings and optional translation. The queue-based architecture supports scalable delivery across push and list channels, with handlers encapsulating delivery specifics. Extending the system with template versioning, payload validation, and robust content security would further strengthen reliability and maintainability.

## Appendices

### Example Workflows

- Email OTP generation
  - Build OTP HTML with variables and wrap with base layout.
  - Send via email transport (outside the scope of the analyzed files).

- Localized notification fetch
  - Controller reads language from headers.
  - Service retrieves notifications and groups by date.
  - Controller responds with localized success message.

- Push notification delivery
  - Producer enqueues payload with channel selection.
  - Consumer resolves handlers and sends push via Firebase.

**Section sources**

- [email-template.util.ts:20-36](../../../src/utils/email-template.util.ts#L20-L36)
- [notification.controller.ts:7-29](../../../src/modules/notification/controller.ts#L7-L29)
- [notification.service.ts:17-108](../../../src/modules/notification/service.ts#L17-L108)
- [notification.producer.ts:16-21](../../../src/queues/notification/notification.producer.ts#L16-L21)
- [notification.consumer.ts:31-37](../../../src/queues/notification/notification.consumer.ts#L31-L37)
