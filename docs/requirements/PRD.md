# Product Requirements Document (PRD)

**Product:** WhatsApp Platform  
**Status:** Current product baseline plus scoped follow-on requirements  
**Source of truth:** Current implementation and linked architecture/productization docs; unresolved decisions are marked TBD.

## 1. Product summary

The WhatsApp Platform is a multi-tenant console for organizations that use Meta's WhatsApp Cloud API to manage WhatsApp accounts and numbers, customer conversations, message templates, campaigns, analytics, message costs, and operational access. It combines a realtime service inbox with guided setup and an intent-first home experience.

The product must be honest about what it knows: Meta-reported status is distinct from queued or accepted status; unavailable provider facts remain unknown; empty results remain empty; unsupported commands do not silently mutate data.

## 2. Product goals and non-goals

### Goals

- Make setup, daily conversation handling, and issue resolution straightforward for both nontechnical and advanced users.
- Keep all customer records, conversations, and operations inside authorized organization/business scope.
- Provide clear, auditable transitions for consequential actions, especially sending and retrying messages and launching campaigns.
- Use an intent-first home as a fast entry point while preserving direct, navigable feature pages.
- Differentiate through multi-business operational control, explainable message outcomes and cost, and safe recovery workflows.
- Support operational visibility without exposing customer message content to platform-level operators.

### Non-goals for the current baseline

- Building a general-purpose conversational AI agent or allowing natural-language commands to bypass existing APIs and permissions.
- Claiming delivery when a provider has only accepted or queued a message.
- Subscription checkout or plan enforcement before commercial decisions are made.
- Replacing Meta WhatsApp Manager for provider-owned account configuration.
- Removing detailed navigation or operational controls in pursuit of “zero UI.”

## 3. Personas and key jobs

| Persona | Key jobs |
|---|---|
| Owner / admin | Create workspace, connect numbers, invite staff, set roles and business access, inspect audit activity. |
| Manager | Monitor campaigns and delivery, assign conversations, review templates and analytics. |
| Agent | Find a conversation, understand context, reply safely, and know whether the message was delivered. |
| Analyst / viewer | Review permitted trends, costs, and exports without changing operational state. |
| Platform operator | Review organization status and aggregate system health, suspend/reactivate an organization when authorized. |

## 4. Product information architecture

- **Home / command:** Ask supported operational questions, search, navigate, or open suggested actions based on real data.
- **Setup:** Read readiness signals, connect/sync WhatsApp resources, and follow the verified test-message approval flow.
- **Inbox:** View conversations, filter/search, inspect contact context, assign work, and send allowed content.
- **Failed messages:** Understand failure reason and choose the next safe action, including reviewed retry where eligible.
- **Contacts:** Search and manage contacts, tags, notes, and conversation history.
- **Templates:** Review synced templates and use the guided template studio where available.
- **Campaigns:** Build audiences, review, launch, pause, and monitor campaigns within permissions and server checks.
- **Analytics:** Review real aggregate message, number, template, and cost data; represent missing data as unavailable.
- **Numbers:** Inspect WABAs and phone numbers, connection health, synchronization, and provider facts.
- **Settings:** Manage organization, business access, teams, roles, API keys, and audit capabilities as authorized.
- **Platform console:** Separate staff-only surface for organization directory, operational status, audit metadata, and failed jobs.

The visible navigation is the intersection of live capabilities, the user's permissions, and the selected presentation mode. In Simple mode, focus navigation on Home, Connect WhatsApp, Inbox, Needs attention, People, and Settings; Advanced mode exposes the full authorized feature set. The server remains authoritative.

## 5. Functional requirements

### Identity, tenancy, and access

- **PR-01:** Support organization registration and session-based authentication with CSRF protection.
- **PR-02:** Resolve organization and business context for tenant-scoped requests; reject foreign/unknown scope without disclosing tenant existence.
- **PR-03:** Apply named permissions and role membership server-side to every protected action; Simple mode must never grant access.
- **PR-04:** Support organization members, teams, business access, invitations, and custom roles according to existing API capability.
- **PR-05:** Audit sensitive actions with actor, resource, time, and safe metadata.
- **PR-06:** API keys shall be scoped and shall not exceed their creator's effective access.

### WhatsApp setup and messaging

- **PR-07:** Connect or register provider accounts through supported Meta integration paths and synchronize account/number metadata.
- **PR-08:** Show readiness using current backend/provider signals, with explicit unknown/unavailable/stale states.
- **PR-09:** Require an explicit review and approval gate for test sends; show exact recipient, sender, content, restrictions, and known cost before send.
- **PR-10:** Ingest provider webhooks idempotently, normalize supported events, and process asynchronously with retries/dead-letter visibility.
- **PR-11:** Resolve inbound messages to business-scoped contacts and conversations; publish updates after commit.
- **PR-12:** Validate outbound content and policy, record queued state, dispatch asynchronously, and advance message state only from authoritative events.
- **PR-13:** For message retry, present eligibility, duplicate/outcome risk, exact message and cost where available; require explicit confirmation.
- **PR-14:** Support realtime conversation and message status refresh without implying delivery prematurely.

### Work management and insights

- **PR-15:** Allow authorized staff to find contacts and conversations, inspect contact context, apply tags/notes, and assign conversations.
- **PR-16:** Provide template synchronization, status visibility, and guided creation/review with a clear draft-versus-submitted distinction.
- **PR-17:** Support campaigns with audience definition, server-generated preview/checks, explicit launch confirmation, pause where allowed, and progress reporting.
- **PR-18:** Provide analytics and exports from actual available data; missing values shall not be rendered as zero.
- **PR-19:** Separate Meta provider usage costs from SaaS subscription billing in terminology and data models.

### Low-clutter intent-first interaction

- **PR-20:** Home shall offer a single obvious input for supported questions, searches, and navigation, with examples/suggestions based on available capabilities and real data.
- **PR-21:** The command interpreter shall have a bounded, inspectable supported-intent set. Unsupported requests shall explain what is supported and confirm that nothing changed.
- **PR-22:** The command entry point may read data and navigate. Consequential mutations (including sends and campaign launch/pause) must use the relevant page's review/confirmation flow; if an existing command path stages campaign confirmation, it must still display server preview and require an explicit confirm action.
- **PR-23:** Every result shall offer a path to the underlying detailed page and preserve ordinary navigation as a discoverable fallback.
- **PR-24:** Simple mode shall reduce technical density and hide optional details; Advanced mode shall expose the authorized live feature set. The difference is presentation only.
- **PR-33:** A newly registered owner with no business workspace shall be guided to create one before seeing the operational home; successful creation shall continue to WhatsApp setup.
- **PR-34:** Setup shall show the current real prerequisite in plain language, collapse completed steps for novice users, preserve progress across visits, and provide a direct path to the inbox once a test message is delivered.
- **PR-35:** Every first-use empty state shall explain why the page is empty and offer a relevant next step when the user has permission to take it.

### Proposed differentiation backlog

These are product proposals, not current commitments; see [market differentiation](market-differentiation.md) for rationale and sequencing.

- **PR-25 — Portfolio operations:** Show real-data health, volume, failure, and cost rollups across businesses the user may access; every summary drills down to its source and scope.
- **PR-26 — Message assurance timeline:** Present an auditable message lifecycle from user action through queue/provider/webhook/retry records that actually exist, with explicit gaps when an event is unavailable.
- **PR-27 — Explainable cost view:** Show actual or estimated cost, the price-rule version, calculation time, and source message/campaign scope; never conflate Meta usage costs with subscription charges.
- **PR-28 — Operational anomaly signals:** Detect configurable delivery, webhook-lag, connection, and spend anomalies; show evidence and a recommended next step. Alert delivery depends on approved notification infrastructure.
- **PR-29 — Saved intent views:** Allow authorized users to save repeatable queries/filters; permissions and active business scope are re-evaluated on every execution.
- **PR-30 — Provider capability visibility:** Show supported, unsupported, and not-yet-verified capabilities with account/API version and last verification time.
- **PR-31 — Optional AI assistance:** If introduced, ground it only in authorized tenant data, label generated suggestions, expose evidence, and require confirmation before external side effects; log proposal and execution separately.
- **PR-32 — Approval policies:** Support configurable second-person approval for high-impact sends or campaign launches once notification and role workflows are ready.

## 6. Quality requirements

- **Security:** tenant scope, least privilege, secret redaction, CSRF/session protections, signed webhook verification, and auditability.
- **Reliability:** idempotency for webhook processing and message actions, retriable asynchronous work, observable terminal/dead-letter states.
- **Truthfulness:** distinct loading, empty, error, stale, unknown, accepted, sent, delivered, read, and failed states where applicable.
- **Accessibility:** keyboard-operable flows, semantic landmarks, visible focus, labeled controls, screen-reader announcements for async outcomes, reduced-motion support, and readable contrast.
- **Responsive behavior:** usable inbox and core tasks on desktop and mobile; navigation adapts to compact screens.
- **Performance:** target values are TBD; instrument task latency, page responsiveness, realtime lag, and API/job latency before setting SLAs.
- **Privacy:** do not expose credentials or message content in logs, platform cross-tenant views, or command suggestions beyond authorized context.

## 7. Release state and roadmap notes

The source docs describe core messaging and the productization cycle as implemented and tested, while also identifying deferred commercial functions. UI routes/features now exist for more than the original Cycle 1 README baseline; keep the README and release status synchronized before external distribution.

### Known follow-on work from current docs

- Finalize and implement subscription plans, entitlements, payments, and invoices after business decisions.
- Configure email delivery for invites and account recovery workflows.
- Complete data retention/privacy export policy and backup/disaster recovery automation.
- Establish a metrics and alert delivery pipeline and production performance review.
- Decide whether Meta Embedded Signup is in scope and validate its production flow.
- Review any frontend pages still marked partial/backend-only against actual deployment state.

## 8. Acceptance criteria (baseline)

1. A member cannot read or mutate another organization’s records by changing request context or identifiers.
2. Unauthorized actions are rejected server-side regardless of UI mode or entry point.
3. New inbound events are deduplicated and produce one durable message/conversation effect.
4. Outbound UI distinguishes queued/accepted/sent from delivered/read, and failure handling states the next safe step.
5. Test sends and other consequential actions show a review summary and require explicit approval.
6. Home suggestions/results use the same authorized data/services as detailed pages and show no fabricated counts.
7. Unsupported command requests disclose that no mutation occurred and offer a relevant supported route.
8. Keyboard-only users can reach and operate primary tasks and understand asynchronous completion/errors.
9. A missing metric or provider signal appears as unavailable/unknown, never as an invented healthy or zero value.
10. Portfolio summaries preserve tenant/business access and each displayed aggregate can be traced to its permitted source scope.
11. Cost displays label estimates and recorded costs separately and identify the applicable price rule and calculation time.
12. Any future generated suggestion is visibly distinguished from provider facts and cannot cause an external side effect without explicit review and confirmation.

## 9. Open questions

- What are the target customer segments, expected scale, and supported number/message limits?
- What are approved service-level objectives for webhook lag, send processing, realtime updates, uptime, and support response?
- Which subscription model, gateway, tier names, prices, trial rules, taxes, and entitlements are approved?
- Which email provider and transactional email templates are approved?
- Which jurisdictions and retention/export/deletion obligations apply?
- What numeric usability, onboarding, reliability, and accessibility release gates are required?
