# UI/UX Requirements — Zero-Clutter, Intent-First Console

**Product:** WhatsApp Platform  
**Status:** Updated experience direction for a beginner-first, end-to-end journey  
**Meaning of “zero UI”:** Keep routine work visually quiet and task-focused, while retaining visible orientation, navigation, status, and safety controls. It does not mean hiding the interface or replacing it with an unconstrained chatbot.

## 1. Experience goal

Help a first-time, non-technical business user go from account creation to a verified WhatsApp connection and confident daily inbox use without needing product training. Every stage should state what is happening, why it matters, the next action, and whether the user or an administrator needs to do it. After setup, the home surface starts from the user's intent, with direct navigation always available.

The interface should feel calm, clear, and trustworthy. It should favor one primary next step, plain labels, relevant context, and progressive disclosure over dashboards full of cards or unexplained metrics.

## 2. Design principles

1. **Intent first:** Start with the task the person wants to complete, not a wall of modules.
2. **One primary focus:** Each page or state has one clear primary action; secondary tools remain available but visually quiet.
3. **Progressive disclosure:** Show essentials first; reveal technical evidence, IDs, filters, and advanced controls when requested or needed.
4. **Always oriented:** Keep workspace/business context and a reliable route to Inbox, Home, and Settings discoverable.
5. **Trust through evidence:** Show where information came from and when it was last checked when freshness matters.
6. **Honest uncertainty:** Unknown, stale, unavailable, loading, empty, failed, accepted, and delivered are different states.
7. **Safe by design:** Preview consequential actions; require explicit confirmation; make cancellation easy.
8. **Permission-aware:** Never display an action the user cannot perform when the capability can be determined; server denial remains authoritative.
9. **Progressive expertise:** Simple mode uses familiar wording and fewer details; Advanced mode adds precision and operational evidence.
10. **Accessible calm:** Keyboard, screen reader, reduced motion, contrast, and responsive use are first-order requirements.

## 3. Core shell and navigation

- Default home is an intent-first command surface with a clear prompt, a small set of relevant suggestions, and results in place.
- Keep a collapsible sidebar or compact navigation drawer with direct links to live, authorized feature pages. Do not make command input the only way to navigate.
- Keep the current organization/business context visible and easy to change; make scope changes clear before applying actions.
- Use global search only for supported, permission-scoped resources and indicate what is searchable.
- Use the account menu for personal preferences, including Simple/Advanced mode.
- Notifications should be actionable and distinguish platform/account events from unread customer conversations.
- Hide unavailable modules from primary navigation; if a user reaches a not-yet-available feature through a link, explain status and offer an available next step.
- Use everyday labels by default: “People” instead of “Contacts”, “Needs attention” instead of “Failed messages”, and “Connect WhatsApp” instead of “Set up WhatsApp”. Keep technical labels available in Advanced mode.

## 3.1 First-use journey

1. **Create account:** Ask only for name, email, organization, and password. Explain why each item is needed and show password requirements before submission.
2. **Name a workspace:** After registration, do not drop the user onto a blank dashboard. Ask for the business/team workspace name in a single focused step.
3. **Connect WhatsApp:** Start the supported Meta guided flow when available. Explain what account access is needed and route technical blockers to a workspace administrator in plain language.
4. **Check readiness:** Show the current real prerequisite and one next action. Keep webhook/server details out of the simple view, but explain when an administrator must act.
5. **Send a test:** Preview recipient, sender, content, and known cost. Require explicit approval. Show “queued”, “accepted”, and “delivered” as distinct states.
6. **Start using the inbox:** Offer a direct “Open your inbox” action once the test message is delivered. Explain the conversation list, reply area, customer details, and service-window rules in context.
7. **Return to work:** Home should summarize only relevant issues and offer plain-language shortcuts; the user should not need to complete optional team invitations or advanced settings first.

Setup progress must come from backend state, not a browser-only checklist. A user may leave and return without losing their place.

## 4. Command home behavior

### Supported jobs

- Ask for delivery performance, failed messages, costs, running campaigns, templates needing attention, unread conversations, WhatsApp health, and setup readiness.
- Search contacts/conversations using a name or number.
- Navigate to a named page.
- Ask for help creating a template or sending a test message; route to the guided workflow rather than silently performing the action.
- For campaign launch/pause intent, present an auditable server-generated review/confirmation path and never mutate on Enter alone.

### Interaction requirements

- Suggestions must be based on enabled capabilities and real business data; omit unavailable counts.
- Examples should be short, understandable, and varied enough to teach the input's scope without overwhelming the page.
- Enter submits; keyboard focus, clear/reset, and accessible labels are required.
- Show a concise progress state during lookup; announce the result title and errors to assistive technology.
- Render useful results inline with a direct link to the full feature page.
- For unsupported or ambiguous requests, say what was understood, state that nothing changed, and suggest a supported query or destination.
- Do not imply generative understanding. The current parser is deterministic; describe the interaction as supported commands/search, not an AI assistant.
- Do not execute message sends, deletes, template submissions, or other irreversible operations through free text. Use a dedicated form and review step.

## 5. Zero-clutter page patterns

### Home

- Primary: intent input and a small number of relevant next-step suggestions.
- Secondary: connection issues or onboarding next step when real state shows a need.
- Tertiary: business overview and dense KPI detail behind an explicit disclosure.
- Avoid duplicating the same health, onboarding, and analytics data in multiple prominent cards.

### Inbox

- Preserve a fast three-part workflow: conversation list, message thread, contact context.
- Keep reply composer and send action visually obvious; keep infrequent assignment/contact metadata in a collapsible panel on narrow layouts.
- Show service-window/template restrictions near the composer before the user writes.
- Distinguish sent/accepted/delivered/read with text or accessible status labels, not color alone.

### Setup and connection health

- Present setup as a short list of real prerequisites with clear states and one next step per blocked item.
- Say where the fix belongs (this console or Meta tools).
- Keep raw IDs/evidence collapsed in Simple mode and available in Advanced mode.
- Show “last checked” and never claim refreshed state until a newer provider check is observed.

### Risky actions

- Provide a review screen/dialog with the exact target, content or scope, recipients/count, expected cost when known, warnings, and source of the preview.
- Use a deliberate confirmation control for sending, retrying, launching, deleting, or applying broad changes.
- Keep the confirm button disabled until required checks pass; explain each blocking reason.
- After confirmation, report the actual state (for example queued, accepted, sent, delivered, failed) and provide a route to monitor it.

## 6. Visual language and content

- Follow shared tokens and components in `docs/frontend-design-system.md` and `frontend/app/globals.css`.
- Use a restrained light surface, readable neutral text, one primary accent, and semantic status colors paired with text/icons.
- Reserve strong color for primary actions, current navigation, focus, and meaningful status. Avoid large decorative gradients, dense KPI tiles, and redundant borders.
- Use a consistent typography hierarchy: page title, section title, body, supporting guidance, caption.
- Write short, concrete labels and action-oriented help. Explain Meta terminology only where it changes the user's next step.
- Prefer “Queued” / “Delivered” / “Needs attention” over ambiguous icons or technical provider codes; advanced detail can expose exact provider codes.
- Do not use fake records, placeholder analytics, or success-colored empty states.

## 7. Accessibility and responsive requirements

- All actions must be keyboard operable with logical tab order and visible focus.
- Dialogs trap and restore focus, support Escape when safe, and identify title/description.
- Inputs have programmatic labels; icons that act as controls have accessible names.
- Async updates, validation, send outcomes, and errors are announced through appropriate live regions without excessive chatter.
- Status must not rely on color alone; preserve sufficient contrast and text resizing.
- Respect `prefers-reduced-motion`; use animation only for meaningful state change.
- On mobile, use a drawer for navigation/context and stack inbox panes without hiding the active conversation or composer.

## 8. Simple and Advanced modes

### Simple mode (default)

- Show essential routes and plain-language labels.
- Prioritize Home, Connect WhatsApp, Inbox, Needs attention, People, and Settings where live and authorized. Keep marketing and technical configuration in Advanced mode; templates remain available in the inbox where permitted.
- Collapse technical identifiers, provider payloads, raw error codes, role matrices, and advanced filters behind clear disclosures or links.
- Keep confirmation and safety details fully visible; “simple” must not mean removing decision-critical information.

### Advanced mode

- Expose all live feature routes allowed by the user's permissions.
- Add detailed filters, provider codes, evidence, technical identifiers, audit context, and configuration tools where authorized.
- Preserve the same workflows, data, permission decisions, and confirmation requirements as Simple mode.

Mode changes presentation only. The set of actions available in Simple mode must be a subset of those available in Advanced mode.

## 9. Content states and microcopy requirements

Every data-driven view must define:

- **Loading:** what is being loaded, with stable skeletons where useful.
- **Empty:** what the feature is for and one appropriate next step; no fabricated example rows.
- **Unavailable:** why the source cannot currently answer, if known, and whether retry is useful.
- **Unknown/stale:** what cannot be confirmed and the last known check time.
- **Error:** plain language, safe recovery step, request ID when useful.
- **Success:** exact completed or queued state and any remaining provider confirmation.
- **Permission denied:** explain the required role/action and a safe route to request access without leaking another tenant.

## 10. UX measures and usability validation

Targets are not set in the repository. Establish baselines and numeric goals for:

- Time and completion rate for connect number, find/reply to conversation, retry eligible failure, and launch a campaign.
- Command-home intent completion, unsupported/ambiguous rate, and handoff to detailed pages.
- Onboarding drop-off and time to first verified delivery.
- Errors caused by business-context mistakes and duplicate-send incidents.
- Keyboard-only task completion, screen-reader comprehension, and mobile task completion.

Validate with owners/admins, agents, and viewers. Test first-use comprehension, recovery from failed operations, role differences, mobile inbox, and whether users can still find direct navigation without command-box training.

## 11. Decisions to resolve

- Confirm whether “zero UI” means the existing command-first low-clutter pattern or a deeper conversational/voice-first direction. This document assumes the former.
- Define brand typography/color and dark-mode expectations; the design-system doc notes dark tokens exist but no UI toggle.
- Set responsive breakpoints/device support and accessibility conformance target.
- Decide which home suggestions are personalized by role, business state, or recent work, subject to privacy and predictability.
- Agree numeric UX measures and research owner.

## 12. Differentiating experience opportunities

These are proposed additions from the [market differentiation plan](market-differentiation.md), not existing shipped UI requirements:

- **Portfolio “what needs attention?” view:** One calm summary across authorized businesses, with issue count only when known, clear freshness, and direct drill-down to the affected number/message.
- **Message assurance timeline:** A single readable timeline with customer action, queued, provider accepted, provider delivery updates, and retry history. State gaps explicitly; avoid exposing raw queue identifiers in Simple mode.
- **Cost explanation:** Let a user move from a summary amount to the underlying messages and effective price rule. Separate actual from forecast and explain any anomaly in plain words.
- **Action review history:** Show who proposed, reviewed, approved, and executed high-impact work, with the exact reviewed scope/content retained for comparison.
- **Provider readiness center:** List verified features and setup requirements for the selected account with last-checked time and a next step; keep unverified capabilities clearly marked.

Keep these differentiators inside the same intent-first model: suggestions may surface an issue, but the user sees evidence and an ordinary page/workflow for resolution. Avoid adding a second autonomous-agent interface until research shows that it improves completion and trust.
