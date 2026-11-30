# Business Requirements Document (BRD)

**Product:** WhatsApp Platform  
**Status:** Baseline derived from repository implementation and existing productization notes  
**Audience:** Business owners, product, engineering, operations, customer support  
**Last reviewed:** 2026-11-14

## 1. Purpose

This document states the business problem, intended outcomes, scope, actors, constraints, and open decisions for the WhatsApp Platform. It records what the repository supports today and distinguishes that from capabilities that remain incomplete or commercially undecided.

## 2. Business context and problem

Organizations that operate customer communication over WhatsApp need to connect Meta WhatsApp Business Accounts (WABAs), manage multiple phone numbers and business workspaces, handle conversations, and understand delivery and cost. Operating these activities across Meta tools and disconnected internal processes makes day-to-day handling, oversight, and tenant-safe collaboration harder.

The product provides one organization-aware console over Meta's WhatsApp Cloud API. It centralizes number setup, inbox work, contacts, templates, campaigns, operational visibility, and access management while preserving Meta as the source of provider-side truth.

## 3. Business objectives

1. Let an organization manage multiple business workspaces, WABAs, and WhatsApp phone numbers from one console.
2. Give authorized staff a dependable inbox for inbound and outbound communication, with truthful message status and recovery guidance.
3. Reduce setup friction and make connection problems understandable, actionable, and attributable to the correct system.
4. Keep organization data isolated while supporting teams, scoped business access, roles, audit history, and platform operations.
5. Make routine work discoverable through a low-clutter, intent-first interface without hiding clear navigation or safeguards.
6. Establish the foundation for a multi-customer SaaS offering without claiming subscription billing or plan enforcement that has not been implemented.
7. Differentiate through multi-business operational visibility, evidence-backed message recovery, explainable provider costs, and safe execution rather than an undifferentiated feature checklist.

## 4. Stakeholders and user groups

| Stakeholder / user | Need |
|---|---|
| Organization owner | Configure the organization, businesses, access, numbers, and operating policies. |
| Organization admin | Manage members, teams, permissions, integrations, and day-to-day configuration. |
| Manager | Oversee conversations, campaigns, templates, and performance within assigned scope. |
| Agent | Work assigned or accessible conversations and send permitted messages. |
| Viewer / analyst | Review allowed operational and analytical information without making changes. |
| Platform operator | Inspect cross-organization operational health and take platform-level actions without accessing message content. |
| Customer / WhatsApp user | Send and receive messages through the organization's WhatsApp number. |
| Meta platform | Authenticate provider requests, deliver webhooks, and report provider-side state. |

## 5. Business scope

### Included product capabilities

- Organization and business-workspace hierarchy.
- Session-based identity, registration and invitation APIs, membership roles, business access, and custom permissions.
- Meta WhatsApp account and number connection, synchronization, readiness/health visibility, and test-message flow.
- Inbound webhook ingestion and processing; contacts, conversations, realtime updates, message sending, and provider status tracking.
- Template management, campaign operations, analytics, exports, message-cost tracking, failed-message recovery, audit, API keys, and platform operations where implemented.
- Simple/Advanced presentation modes and command-style home for supported lookups/navigation.

### Excluded or not yet commercially defined

- Subscription plans, SaaS entitlement enforcement, payment collection, and subscription invoicing are not implemented; provider usage-cost accounting is separate.
- Final plan names, limits, commercial prices, payment gateway, and email provider are business decisions, not inferred in this document.
- Production-grade data-retention/privacy export policy, full disaster-recovery automation, and a complete metrics/alert delivery pipeline are not established by the current docs.
- Meta Embedded Signup was not confirmed as implemented in the launch-readiness checklist; current setup documentation describes a manually provisioned Meta credential path.

## 6. Business requirements

| ID | Requirement | Priority | Current baseline |
|---|---|---:|---|
| BR-01 | The system shall represent the relationship Organization → Business → WABA → Phone number. | Must | Implemented. |
| BR-02 | A user shall only access organizations and businesses they are authorized to access. | Must | Application-layer tenant scoping and permission checks are implemented; database RLS is absent. |
| BR-03 | Authorized staff shall connect and synchronize WhatsApp accounts/numbers and see whether setup is ready. | Must | Core connection/sync/health flows exist; onboarding notes describe manual credential provisioning. |
| BR-04 | Staff shall receive and respond to customer conversations using an inbox with message lifecycle status. | Must | Inbound/outbound pipeline, status events, and realtime inbox are implemented. |
| BR-05 | Staff shall manage contacts and conversation assignments within business scope. | Must | Implemented. |
| BR-06 | The platform shall surface provider errors in actionable language and offer only safe retry paths. | Must | Failed-message review and retry preview/confirmation flows exist. |
| BR-07 | The platform shall support templates, campaigns, analytics, and message-cost visibility. | Must | These capabilities have frontend and backend implementation; verify deployment/provider readiness before commercial commitments. |
| BR-08 | Organization administrators shall control membership, roles, permissions, teams, API keys, and audit access. | Must | Most implemented; email delivery for invitations is not configured per onboarding notes. |
| BR-09 | Platform operators shall have a separate operational console for cross-tenant aggregate administration. | Should | Implemented; constrained to operational metadata rather than message content. |
| BR-10 | Routine user tasks shall be easy to discover through a low-clutter interface, while explicit pages remain available. | Should | Intent-first command home and Simple/Advanced modes exist. |
| BR-11 | Users shall see real system state; the UI shall not fabricate sample records or imply completion without evidence. | Must | Documented frontend rule and implemented state-specific loading/error/empty patterns. |
| BR-12 | The commercial SaaS offering shall support plans, entitlements, payment, and invoicing once business decisions are approved. | Future | Blocked by plan/pricing/gateway decisions; not implemented. |
| BR-13 | Operators shall see operational health across permitted businesses and drill down to the underlying account, number, or message evidence. | Should | Portfolio rollup proposed; current business-scoped health and comparison are foundations. |
| BR-14 | Users shall be able to understand a message's lifecycle and safe recovery path from a single traceable view. | Should | State machine, webhook attempt records, and failed-message recovery exist; unified assurance view proposed. |
| BR-15 | Users shall be able to explain provider messaging costs by business activity and distinguish estimates from recorded costs. | Should | Message cost snapshots and pricing rules exist; anomaly/forecast views proposed. |

## 7. Success measures

The repository does not define approved business targets. Product leadership should set numeric targets before launch. Recommended measures are:

- Time from account creation to a verified connected number and first delivered test message.
- Percentage of onboarding attempts reaching a ready number without support intervention.
- Inbound message processing success, webhook lag, and provider send acceptance/delivery rates.
- Median time to first response and share of conversations left unassigned or unread.
- Failed-message resolution rate and safe-retry duplicate incidence.
- Active organizations, active agents, and connected numbers per organization.
- User task completion and time-on-task for common inbox and setup tasks.
- Accessibility conformance and command-home intent success, with fallback navigation usage.

Targets, measurement windows, and data owners are TBD; do not treat suggestions as committed SLAs.

## 8. Assumptions, dependencies, constraints

- Meta WhatsApp Cloud API is the initial provider; provider abstraction is intended to isolate provider-specific implementation.
- PostgreSQL stores durable state; Redis/Celery support asynchronous work and realtime infrastructure.
- The product is a modular monolith, not a microservices system.
- Provider status and Meta-side setup facts must be represented as provider-reported or last-checked; acceptance by the API is not delivery.
- Email delivery, subscription billing, and plan limits require business/provider configuration.
- Tenant isolation currently relies on application checks and service consistency assertions, not PostgreSQL RLS.

## 9. Risks and open business decisions

| Decision / risk | Owner | Needed before |
|---|---|---|
| Commercial plans, limits, prices, trial, grace, cancellation, and tax treatment | Business/Product | Subscription implementation and sales claims |
| Payment gateway and merchant configuration | Finance/Product | Checkout and subscription payments |
| Email provider, sender identity, and invitation/reset delivery | Operations/Product | Reliable email-based onboarding and account recovery |
| Data retention, privacy export/deletion, and jurisdiction requirements | Legal/Product | Production policy and customer commitments |
| Availability, throughput, support, and recovery objectives | Product/Operations | SLA and production readiness claims |
| Whether Embedded Signup is a committed onboarding path | Product/Meta integration owner | Self-service onboarding scope |
| Security posture decision for database-level tenant isolation | Security/Engineering | Risk acceptance or RLS roadmap |

## 10. Approval

This is a repository-derived baseline, not evidence of executive approval. Business owners should confirm objectives, targets, commercial decisions, and launch commitments before using it as a contract or sales specification.

See [market differentiation and proposed USPs](market-differentiation.md) for recommended positioning and a staged roadmap. These are hypotheses to validate with target customers, not approved claims.
