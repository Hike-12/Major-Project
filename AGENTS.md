<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

---

# Agent Instructions — NGO Resource Management Platform

## Before You Do Anything

1. Read `PROJECT.md` — understand what the product is and what the approved scope is.
2. Read `ARCHITECTURE.md` — understand how the project is structured technically.
3. Read `DESIGN.md` — understand the design system before touching UI.
4. **Inspect the existing repository** — understand what already exists before changing anything.

Do not rely on assumptions about the project. Read the documents.

---

## Core Rules

### Scope
- Do not implement features not required by the approved scope in `PROJECT.md`.
- Do not invent requirements.
- Do not implement future functionality simply because the architecture could support it.
- If a requirement is ambiguous and the ambiguity materially affects architecture or data model decisions, **stop and ask** rather than inventing behavior.

### Architecture
- Follow the request flow defined in `ARCHITECTURE.md`.
- Do not introduce new architectural patterns without explicit justification and approval.
- Do not create duplicate systems for the same responsibility.
- Do not create a second authentication system.
- Do not create a second data-fetching or state-management pattern without explicit justification.
- Do not replace an existing technology merely because another option appears preferable.
- Do not silently make architectural decisions. Justify them.

### Code Quality
- Keep business logic in service/application modules, not bloated API route handlers.
- Keep security enforcement on the server. The client UI is not a security boundary.
- Never expose secrets or the Supabase service-role key to the browser.
- Reuse existing components and systems before creating new ones.
- Avoid introducing dependencies unless genuinely required by the current feature.

### Database
- Use Supabase migrations for all schema changes.
- Keep migrations in version control.
- Do not make production-only dashboard changes that are not captured in migrations.
- Follow the conceptual data model described in `PROJECT.md` and the existing migrations.
- Do not prematurely create tables for features not yet being implemented.

### UI / Design
- Follow `DESIGN.md` for all UI work. **Consistency across the entire platform is paramount.**
- Use existing project tokens and components before creating new ones.
- Do not introduce arbitrary colors, spacing, or font sizes.
- Use Tabler Icons consistently; do not mix different icon libraries.
- Do not use default library styling without adapting it to the project's design system.

### Testing
- Add Playwright tests for meaningful business behavior as features are implemented.
- Tests must validate actual workflows, not merely whether UI elements exist.
- Do not build a large test framework before the features it tests exist.

---

## Prohibited Without Explicit Approval

- Chat or social messaging features
- Real-time infrastructure beyond what a specific approved feature requires
- Redis, Kafka, message queues, or background workers
- Microservices or separate backend services
- Zustand or additional global state management
- ML servers or autonomous AI decision-making
- Multi-resource support beyond food
- Notification infrastructure beyond current requirements
- Enterprise RBAC or complex permission hierarchies
- Any feature not traceable to an official project objective

---

## Coding Principles

Apply these principles on every task, in every session.

### Think before coding (Karpathy)

Before writing any code:

- State your assumptions explicitly.
- If multiple interpretations of the task exist, present them — do not silently pick one.
- If something is unclear and the ambiguity materially affects the implementation, stop and ask.
- Convert the task into a verifiable success criterion before starting. "Fix the bug" becomes "write a failing test that reproduces the bug, then make it pass."

### Simplicity first (Karpathy + Ponytail)

Before writing any code, verify the planned implementation:

- Contains no features beyond what was explicitly requested.
- Contains no abstractions added for a single use case — flatten them.
- Contains no "flexibility" or "configurability" that was not requested.
- Contains no error handling for scenarios that cannot occur given the current inputs.

If you would write 200 lines and it could be 50, rewrite it.

**The Ponytail ladder — stop at the first rung that holds:**

1. Does this need to exist at all? If not, skip it and say so. (YAGNI)
2. Is there already something in this codebase that does this? Reuse it.
3. Does the standard library or native platform do it? Use it.
4. Does an already-installed dependency solve it? Use it — do not add a new one.
5. Can it be one line? Write one line.
6. Only then: write the minimum code that works.

Run the ladder *after* you understand the problem, not instead of understanding it. Read the code the change touches first, trace the real flow, then climb.

### Surgical changes (Karpathy)

- Touch only what the task requires.
- Do not improve adjacent code, refactor unbroken things, or reformat existing style.
- Match the existing code style even if you would do it differently.
- Clean up only the orphans your own changes created. Leave pre-existing tech debt alone unless asked.

### Engineering discipline (Matt Pocock)

- **TDD where appropriate:** for non-trivial logic, write a failing test first, then make it pass. Red → green → refactor.
- **Diagnose before fixing:** for bugs, the loop is — reproduce → minimise → identify root cause → apply minimal fix → add regression test. Do not patch symptoms.
- **Design before building:** for significant features, resolve ambiguities and design decisions before implementation begins. If the design tree has unresolved branches, resolve them first.
- **Code review mindset:** before declaring a task done, review your own diff. Check against the spec, check for over-engineering, check for unintended side-effects.
- **Deep modules:** prefer implementations that hide complexity behind small, clean interfaces rather than exposing internals across the codebase.

---

## Implementation Workflow

Before writing any code for a feature:

1. Read the relevant sections of `PROJECT.md`, `ARCHITECTURE.md`, and `DESIGN.md`.
2. Inspect the existing repository — find what already exists before creating anything.
3. Identify existing patterns (components, utilities, hooks, service modules) that the feature should reuse.
4. State your implementation plan explicitly. If the plan involves any architectural decision, state it and justify it before proceeding.
5. Implement the smallest correct change that satisfies the requirement.
6. Handle all relevant component states: loading, empty, error, and success.
7. Write or update Playwright tests for meaningful business behavior.
8. Review your own diff — remove anything that is not required by the current task.

---

## Do Not Modify Unrelated Code

Do not refactor, reformat, or "clean up" code that is not part of the current task.

If existing code works and is consistent with the architecture, leave it alone.

If you believe a refactor is genuinely necessary, stop and propose it separately rather than bundling it into a feature implementation.

This rule prevents:
- 200-line diffs for a 10-line feature
- Accidental regressions in unrelated code
- Code review becoming impossible

---

## Dependency Discipline

Before installing any new dependency:

1. Check whether the repository already has an equivalent library or utility.
2. Check whether native Next.js, React, or browser functionality solves the problem.
3. Check whether a few lines of application code solve it without a library.
4. Only install the dependency if it provides meaningful, justified value that cannot reasonably be achieved otherwise.

Do not install a library to solve a problem that the existing stack already handles. Examples of what this prevents:

- Installing a modal library when a simple component suffices
- Installing another icon library when Tabler Icons is the established choice
- Installing date-fns for a single date formatting operation
- Installing Zustand for state that belongs in a TanStack Query hook or URL param

---

## Decision Hierarchy

When making any implementation decision, apply this priority order:

1. **Current approved requirement** — does the task actually require this?
2. **Existing repository implementation** — is there already code that does this?
3. **Existing project architecture** — what does ARCHITECTURE.md say?
4. **Existing project components/design system** — what does DESIGN.md say?
5. **Established project conventions** — what patterns exist in the codebase?
6. **Simplest technically correct solution** — what is the minimum correct implementation?
7. **External library** — only when the above options are genuinely insufficient.

Never choose an implementation because it is "more scalable," "more modern," or "cleaner" if the current requirement does not need that property.

---

## Definition of Done

A feature is **not done** until all of the following apply (where relevant):

- [ ] UI renders correctly across expected breakpoints
- [ ] API route is implemented and returns consistent response shapes
- [ ] Input is validated with Zod on the server
- [ ] Authorization is enforced server-side
- [ ] Database behavior is correct and uses a migration
- [ ] Loading, empty, and error states are handled in the UI
- [ ] Meaningful business behavior is covered by a Playwright test
- [ ] No unrelated files were modified

A "feature" that only implements the UI form without a working API, or a working API without authorization, is not done.
## Guiding Principle

**Do not over-engineer this project.**

**Consistency is paramount.** Consistency across the entire platform matters the most. Everything must be highly consistent and unified.

Prefer the simplest implementation that correctly satisfies the current approved requirement.

The simplest architecture that is correct is preferred over a sophisticated architecture that is premature.

