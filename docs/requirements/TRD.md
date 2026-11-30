# Technical Requirements Document (TRD)

**Product:** WhatsApp Platform  
**Status:** Current architecture baseline with technical requirements and known gaps  
**Audience:** Engineering, security, operations, QA

## 1. Purpose and design principles

Describe the technical shape needed to deliver the product requirements while preserving existing module boundaries. This document reflects inspected repository architecture; planned items are explicitly marked.

Principles:

1. Keep a modular monolith until measured scale justifies extraction.
2. Keep provider-specific logic behind a provider adapter.
3. Enforce tenant context and permissions on the server, not only in UI.
4. Make asynchronous work durable, idempotent, retryable, and observable.
5. Keep secrets out of browser code, logs, audit metadata, and user-visible errors.
6. Render only observed backend state; represent uncertainty explicitly.

## 2. System architecture

| Layer | Technology / responsibility |
|---|---|
| Edge | nginx single entry point; routes UI, REST, WebSocket, and webhooks. |
| Frontend | Next.js App Router, TypeScript, Tailwind, shared UI primitives; API client and realtime client. |
| Backend | Django 5.2 / DRF modular monolith; Django Channels ASGI; domain services and API modules. |
| Persistence | PostgreSQL 17 for durable state and tenant-owned records. |
| Async/cache/realtime | Redis 7 for broker/cache/channel layer/rate limits; Celery workers and beat. |
| External provider | Meta Graph API through `backend/providers/whatsapp/meta/`. |
| Runtime | Docker Compose and Dockerfiles; deployment topology documented in `docs/deployment.md`. |

Traffic paths:

- Browser → `/` → Next.js UI.
- Browser → `/api/v1` → Django REST API, session-cookie auth, organization/business-scoped.
- Browser → `/ws/v1` → Django Channels, authorized business group.
- Meta → `/webhooks/v1` → signature verification, durable event record, asynchronous processing.
- Celery workers → provider adapter → Meta Graph API for sends and synchronization.

## 3. Module boundaries and data ownership

Backend domains include identity, organizations, businesses, teams, audit, WhatsApp accounts/numbers, contacts, conversations, templates, media, messaging, campaigns, billing, analytics, notifications, webhooks, realtime, platform operations, API keys, and reports. Domain modules own their models and expose service interfaces. API → services → models is the normal direction; provider code does not import domain models; `core` does not import apps.

The tenant hierarchy is Organization → Business → WABA → phone number. Contacts, conversations, and messages are business-associated and organization-scoped. `apps.billing` represents Meta usage costs, not SaaS subscription billing.

## 4. Interfaces

- REST API base: `/api/v1`; endpoint and error conventions are in `docs/api.md`.
- Tenant context: `X-Organization-ID` and `X-Business-ID`; authorization and scoping are enforced centrally by the organization-scoped API mixins and permission classes.
- WebSockets: `/ws/v1`; authorized group updates publish after transaction commit.
- Webhooks: `/webhooks/v1`; Meta signature verification, body-hash idempotency, durable receipt, asynchronous worker processing.
- Frontend/backend same-origin proxying is configured in Next.js/nginx; browser code must not call Meta directly.

## 5. Data, isolation, and security requirements

### Tenant isolation

- Every tenant-owned model shall inherit the shared tenant-scoped model and carry organization ownership.
- Tenant querysets must be constrained through the canonical tenant scoping primitive.
- Cross-entity references shall be checked for same-organization/business consistency in services.
- Unknown/foreign organization or business identifiers should return the documented non-disclosing response (currently 404).
- WebSockets, exports, media, background jobs, and API keys must retain validated tenant context.
- **Known gap:** PostgreSQL Row-Level Security is not configured; isolation is enforced at the application/service layers. Track risk and review before stronger isolation is required.

### Identity and authorization

- Use session cookies, CSRF protection, secure cookie settings, password validation, and login throttling per current settings.
- Every protected API action declares required permissions; authorization fails closed when no permission mapping exists.
- API keys authenticate as their creator and narrow allowed actions through scopes; they cannot increase creator permissions.
- Platform operations use a separate staff-gated surface and should expose operational aggregates/audit metadata, not customer message content.

### Secrets and privacy

- Persist provider credentials encrypted or as secret references according to current integration design; never expose credentials to the browser.
- Redact secret-bearing audit/log fields; return safe errors with request identifiers.
- Webhook signatures must be verified against raw request bytes before processing.
- Define retention, export, deletion, and backup handling policies before customer commitments; policy/automation remains incomplete in productization docs.

## 6. Messaging and event processing

### Inbound

1. Verify Meta webhook signature.
2. Persist a raw `WebhookEvent` with body hash uniqueness and pending state.
3. Acknowledge receipt after durable write.
4. Enqueue processing; normalize with `MetaWebhookAdapter`.
5. Resolve phone number to tenant/business, contact identity, conversation, and message idempotently.
6. Apply status/template/account events through domain services.
7. Publish realtime events after commit.
8. Record processing attempts, retries/backoff, partial/dead-letter status for operations.

### Outbound

1. Validate sender, recipient, content, service-window/template policy, tenant scope, permission, and idempotency.
2. Persist message in queued state and enqueue worker task after commit.
3. Claim under row lock and apply per-number rate limiting.
4. Call provider outside the database transaction.
5. Persist acceptance or classified failure, retaining provider message ID when present.
6. Advance delivery states only from provider status reports; prohibit state regression.

Worker topology and retry policy are detailed in `docs/messaging-architecture.md` and `backend/workers/`.

## 7. Frontend technical requirements

- Feature-oriented Next.js structure: thin route components, features for UI behavior, services for resources, typed API contracts, shared components.
- One typed API client owns base URL, session/CSRF, tenant context, error mapping, and request identifiers.
- One shared realtime connection per business; reconnect with backoff/heartbeat and release subscriptions cleanly.
- Navigation is generated from live capability metadata and filtered by permission; Simple mode can only remove entries from Advanced.
- Command input uses a deterministic parser and a fixed intent set. It is not an LLM and cannot bypass service-layer APIs.
- Mutations use existing audited endpoints; previews should be server-derived for consequential operations.
- Loading, empty, error, stale, unavailable, unknown, and success states are separate; no mocked production data.
- Maintain keyboard support, focus management, semantic labels, aria-live mutation results, reduced-motion behavior, responsive layout, and semantic status labels.

## 8. Observability and operations

- Structured logs correlate request and async execution using request/task and tenant/user context where safe.
- Health endpoints distinguish liveness, readiness, and dependency inspection; staff-only dependency details stay protected.
- Operationally track webhook failure/dead events, send failures by provider code, provider authentication failure, queue lag, worker health, and realtime lag.
- Current monitoring docs describe log/SQL-based signals and an operations endpoint; metrics/alerting delivery is partial/deferred.
- Define backup/restore objectives and verify restores; automation and DR runbook are documented gaps.
- Define capacity/performance targets and load-test scenarios before making scale claims.

## 9. Environments and deployment

Use the documented Docker topology and environment-specific Django settings. Keep configuration and provider secrets outside source control. Deployment and migration procedures are in `docs/deployment.md`; local development instructions are in `docs/development.md`. Migrations should be additive and preserve existing data unless an explicitly reviewed migration strategy states otherwise.

## 10. Technical acceptance criteria

- No browser bundle contains provider credentials or server-only secrets.
- Every tenant endpoint and async task resolves and enforces authorized organization/business context.
- Cross-tenant access attempts return the documented denial without leaking existence.
- Duplicate webhook deliveries do not duplicate domain messages or status effects.
- Provider calls occur outside long database transactions; retries are bounded/classified and visible.
- Realtime publication occurs only after durable transaction commit.
- Message state cannot regress and UI labels match server/provider state.
- The same task through command home and detailed page follows the same permission and API rules.
- Health/monitoring does not expose sensitive data to ordinary tenant users.
- Known gaps (RLS, retention/DR, metrics/alerting, commercial billing) are tracked, owned, and not represented as completed.

## 11. Technical decisions still required

- Risk acceptance or implementation plan for PostgreSQL RLS.
- Performance SLOs, capacity limits, and scale-test plan.
- Metrics/alerting stack and delivery destinations.
- Backup, restore, retention, deletion, and privacy-export mechanisms.
- Approved email delivery service and approved payment provider.
- Monitoring of provider rate limits, Graph API version lifecycle, and integration compatibility policy.

## 12. Proposed differentiation capabilities (not yet baseline requirements)

- **Portfolio aggregation:** Build rollups from tenant-scoped services/queries; enforce business access before aggregation; return source scope and freshness metadata for drill-down. Avoid broad queries that rely on UI filtering.
- **Message assurance timeline:** Correlate message, Celery task, provider message ID, webhook event, status event, and retry using stable IDs/request context. Redact message content from platform-level views and logs.
- **Cost explainability:** Persist immutable cost snapshots with pricing-rule version and calculation time; label forecasts as estimates; ensure aggregation can be reconciled to message-level records.
- **Anomaly signals:** Prefer explainable threshold/rule detection initially. Persist signal scope, evidence references, severity, created/resolved timestamps, and dedup key. Notification transport is blocked on provider and policy decisions.
- **Provider capability registry:** Store verified capability and compatibility facts by API version/account, with source and checked-at metadata. Treat absent evidence as unknown, not unsupported or healthy.
- **Future AI integration:** Use a provider-neutral service boundary, tenant-scoped retrieval, explicit evidence references, prompt/data retention policy, action allowlist, human confirmation, and audit of suggestion and execution. No model should call privileged internal services outside ordinary authorization checks.
- **Approval workflows:** Model approval request, immutable action preview/hash, approver identity, expiration, and execution idempotency; separate proposer and approver for policies that require it.
