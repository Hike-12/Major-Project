<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

---

# Engineering Guidelines & Operating Instructions for Autonomous Agents

This document establishes the mandatory operating standards, execution workflows, code quality boundaries, and behavioral protocols for AI agents and human engineers working on this repository.

---

## 1. Core Operating Philosophy & Engineering Mindset

Autonomous agents must operate as disciplined senior software engineers. The fundamental objective is to deliver robust, maintainable, high-performance, and secure software without introducing speculative complexity, regressions, or architectural drift.

```
+-------------------------------------------------------------------------+
|                       AGENT OPERATING PRINCIPLES                        |
+-----------------------------------+-------------------------------------+
| 1. Inspection Before Action       | 2. Minimal & Surgical Diffs         |
|    - Always inspect existing code |    - Modify only what is necessary  |
|      before writing new code.     |    - Preserve unrelated code & docs |
|                                   |                                     |
| 3. Strict Compiler Discipline     | 4. Zero Speculative Complexity      |
|    - Zero TypeScript errors       |    - Build for current requirements |
|    - Zero linter warnings/errors  |    - No unrequested abstractions    |
+-----------------------------------+-------------------------------------+
```

### 1.1 First Invariant: Understand Before Modifying

Before executing any file write, code refactor, or dependency update, the agent must thoroughly inspect the existing directory structure, established idioms, module boundaries, and type definitions. Never assume an architecture matches default framework templates; always verify against the real filesystem.

---

## 2. Documentation Hierarchy & Conflict Resolution

When encountering conflicting instructions or ambiguous implementation requirements, follow this strict priority hierarchy:

```
+-------------------------------------------------------------------------+
|                    DOCUMENTATION RESOLUTION HIERARCHY                   |
+---+-----------------------------+---------------------------------------+
| 1 | Active Approved Requirement | Explicit user instructions & active   |
|   |                             | implementation prompt.                |
+---+-----------------------------+---------------------------------------+
| 2 | Canonical Project Standards | `PROJECT.md` -> `ARCHITECTURE.md` ->  |
|   |                             | `DESIGN.md` -> `CODE_STYLE.md` ->     |
|   |                             | `TESTING.md` -> `AGENTS.md`           |
+---+-----------------------------+---------------------------------------+
| 3 | Existing Code Patterns      | Established conventions and utilities |
|   |                             | already present in the codebase.      |
+---+-----------------------------+---------------------------------------+
| 4 | Simplest Correct Solution   | Minimum viable clean implementation   |
|   |                             | without premature generalizations.    |
+---+-----------------------------+---------------------------------------+
| 5 | External Library Defaults   | Upstream framework documentation.     |
+---+-----------------------------+---------------------------------------+
```

---

## 3. Strict Prohibitions & Anti-Patterns

The following actions are strictly forbidden without explicit written authorization:

```
+-------------------------------------------------------------------------+
|                         STRICT PROHIBITION MATRIX                       |
+-------------------+-----------------------------------------------------+
| Category          | Prohibited Action & Rationale                       |
+-------------------+-----------------------------------------------------+
| Type Weakening    | Never use `any`, implicit `any`, `@ts-ignore`, or   |
|                   | `@ts-nocheck` to bypass compiler errors.            |
|                   |                                                     |
| God Files         | Never create or expand files beyond ~300 lines.     |
|                   | Decompose into modular sub-components and services. |
|                   |                                                     |
| Unapproved Libs   | Never introduce redundant UI icon sets, secondary   |
|                   | state stores, or unapproved utility libraries.      |
|                   |                                                     |
| Secret Exposure   | Never expose service-role tokens or elevated keys   |
|                   | to client-side bundles or browser environments.     |
|                   |                                                     |
| Speculative Work  | Never create empty scaffolding folders, unused DB   |
|                   | schemas, or mock modules for future unapproved work |
+-------------------+-----------------------------------------------------+
```

---

## 4. The Small File Rule & Modular Code Organization

All files created or modified in this codebase must adhere strictly to the **Small File Rule**:

```
+-------------------------------------------------------------------------+
|                       FILE SIZE THRESHOLD STANDARDS                     |
+----------------------+--------------------+-----------------------------+
| File Type            | Recommended Size   | Maximum Action Threshold    |
+----------------------+--------------------+-----------------------------+
| React Component      | 75–200 lines       | Split at 300 lines          |
| Custom React Hook    | 40–120 lines       | Decompose at 200 lines      |
| Domain Service       | 100–250 lines      | Modularize at 300 lines     |
| API Route Handler    | 40–100 lines       | Extract logic at 150 lines  |
| Type Definitions     | 50–200 lines       | Split by domain at 250 lines|
+----------------------+--------------------+-----------------------------+
```

### 4.1 Component Decomposition Strategy

When a component grows large due to form wizards, complex layouts, or multi-step flows:

1. Extract step-specific UI into dedicated child components under a subfolder.
2. Maintain a thin orchestrator component that coordinates state transitions and API communication.
3. Encapsulate business validation in modular schemas rather than inline JSX functions.

---

## 5. Execution Workflow & Step-by-Step Delivery Protocol

Agents must structure every task according to the four-phase execution pipeline:

```mermaid
flowchart TD
    Phase1["Phase 1: Research & Inspection"] --> Phase2["Phase 2: Planning & Design"]
    Phase2 --> Phase3["Phase 3: Surgical Execution"]
    Phase3 --> Phase4["Phase 4: Automated Verification"]
```

### 5.1 Phase 1: Research & Inspection

- Read relevant documentation files before touching any code.
- Locate all existing components, hooks, services, and types that relate to the task.
- Run typecheck and tests to confirm a clean baseline before making changes.

### 5.2 Phase 2: Planning & Design

- Formulate a clear, step-by-step strategy.
- Identify all affected files and dependency chains.
- Ensure the planned architecture strictly adheres to established project conventions.

### 5.3 Phase 3: Surgical Execution

- Write modular, highly cohesive, single-responsibility code.
- Ensure strict TypeScript typing with zero compiler bypasses.
- Preserve all existing comments, docstrings, and license headers.
- Maintain consistent file naming, exports, and import path aliases (`@/*`).

### 5.4 Phase 4: Automated Verification

- Run static type checking (`npm run typecheck`).
- Run linter suites (`npm run lint`).
- Execute production build verification (`npm run build`).
- Execute automated regression test suites.

---

## 6. Code Style & TypeScript Standards for Agents

Agents must adhere to the following code generation rules:

```typescript
// 1. Explicit return types on all functions and hooks
export function useDataQuery(id: string): QueryResult<DataPayload> {
  // implementation
}

// 2. Strict type narrowing over direct casts
if (typeof value === "string") {
  processString(value);
}

// 3. Structured error handling with custom domain exceptions
try {
  await executeOperation();
} catch (error) {
  if (error instanceof DomainError) {
    handleDomainError(error);
  } else {
    throw new SystemError("Unexpected operation failure.", { cause: error });
  }
}
```

---

## 7. UI & Styling Guidelines for Agents

When implementing frontend components, agents must enforce:

1. **Background Standard:** Maintain the designated application background token across all root views.
2. **Card Surfaces:** Render containers, dialogs, and data cards on clean white surfaces with subtle border dividers.
3. **Hierarchical Radius Scale:** Utilize the established radius scale (8px for buttons, up to 20px for large editorial blocks). Do not lock every component to `rounded-md`.
4. **Iconography Standard:** Use the single approved icon package exclusively. Do not import mixed icon libraries.
5. **State Completeness:** Every interactive or asynchronous view must explicitly render all 5 component states:
   - **Loading:** Subtle skeletons or spinner indicators.
   - **Empty:** Helpful empty-state illustration with actionable CTA.
   - **Error:** Clear, recoverable error banner with retry trigger.
   - **Success:** High-contrast, clean data presentation.
   - **Disabled:** Explicit visual feedback and click blocking during background flight.

---

## 8. Security & Data Isolation Protocols

Agents must maintain strict security boundaries in every code path:

1. **Server-Side Enforcement:** Never rely on client-side checks for security or authorization. All validation and tenant isolation rules must execute on the server and database levels.
2. **Secret Separation:** Never import server configuration, service-role keys, or private environment variables into client components.
3. **Input Sanitization:** Validate and sanitize all external inputs using strict runtime schema parsers before database mutations.
4. **Path Traversal Prevention:** Ensure all file operations, upload paths, and URL parameters are strictly sanitized against directory traversal attacks.

---

## 9. Error Handling & Resilience Patterns

Robust error handling is mandatory across all layers:

```
+-------------------------------------------------------------------------+
|                      ERROR HANDLING ARCHITECTURE                        |
+-------------------+-----------------------------------------------------+
| Layer             | Mandatory Error Handling Pattern                    |
+-------------------+-----------------------------------------------------+
| Client Component  | Graceful UI fallback, toast notification, and retry |
| Service Layer     | Domain-specific typed exceptions with HTTP mapping  |
| API Route Handler | Centralized catch block returning structured JSON   |
| Database Layer    | Constraint enforcement, ACID transactions & triggers|
+-------------------+-----------------------------------------------------+
```

### 9.1 API Error Response Format

All API routes must return standardized error envelopes:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Human-readable error explanation.",
    "details": {}
  }
}
```

---

## 10. Subagent Delegation & Tool Execution Guidelines

When working in complex multi-step environments:

1. **Autonomous Tool Usage:** Execute necessary analysis and validation commands proactively without asking permission for trivial steps.
2. **Context Efficiency:** Keep messages focused and concise. Use search tools (`grep_search`, `find_by_name`) to target relevant files rather than reading entire directory trees.
3. **Verification Before Concluding:** Always run automated verification tools before notifying the user that a task is finished.

---

## 11. State Management & Data Fetching Patterns

1. **Server-Side Data Ownership:** Treat the backend database and server state as the single source of truth.
2. **Asynchronous State:** Use TanStack Query hooks for server data caching, background revalidation, and optimistic updates.
3. **URL State Synchronization:** Preserve UI filter states, search terms, pagination offsets, and active tabs in URL query parameters rather than ephemeral in-memory state.

---

## 12. Performance Budgets & Network Optimization

1. **Bundle Size Discipline:** Keep client bundles lean by avoiding heavyweight third-party dependencies.
2. **Request Debouncing:** Debounce high-frequency search and autocomplete inputs to prevent server query flooding.
3. **Optimistic UI:** Provide immediate visual feedback on user actions while background synchronization completes.

---

## 13. Accessibility & Usability Standards

1. **Semantic HTML5:** Always use appropriate semantic elements (`<nav>`, `<main>`, `<header>`, `<button>`, `<dialog>`).
2. **Keyboard Navigability:** Ensure all interactive elements can be navigated and triggered using the keyboard (`Tab`, `Enter`, `Escape`).
3. **ARIA Attributes:** Include accessible labels on icon buttons and proper ARIA roles on custom dialogs and status announcements.

---

## 14. Automated Tooling & Terminal Command Execution Protocol

1. **Command Execution Safety:** Run non-destructive inspection, build, and test commands freely. Always verify the current working directory.
2. **Synchronous Validation:** Execute linting, typechecking, and test scripts with sufficient timeout values to capture full stdout/stderr output.
3. **No Interactive Prompts:** Ensure CLI commands include flags to run non-interactively (e.g. `--yes`, `--force`).

---

## 15. Refactoring & Technical Debt Management

1. **Boy Scout Rule:** Leave the codebase cleaner than you found it. When modifying a file, clean up dead imports and fix minor type inconsistencies.
2. **Zero Functional Regression:** Ensure any refactoring preserves exact existing API contracts and UI behaviors.
3. **Deprecation Handling:** When replacing a component or service, provide backward-compatible facades until all references are updated.

---

## 16. React 19 & Next.js Server Components Architecture

1. **Default to Server Components:** Keep root pages and view wrappers as Server Components to reduce client-side JavaScript execution overhead.
2. **Isolate Client Components:** Place `"use client"` directives only at leaf boundaries where user interactions, forms, or hooks are required.
3. **Serialization Safety:** Ensure props passed from Server Components to Client Components are plain, JSON-serializable primitives or objects.

---

## 17. Zod Schema Validation & Input Boundary Protocols

1. **Parse, Don't Validate:** Use `Schema.parse()` or `Schema.safeParse()` at network boundaries to transform raw untrusted payloads into strongly typed domain objects.
2. **Consistent Error Mapping:** Transform Zod validation errors into uniform `ValidationError` instances with structured field issues.

---

## 18. Database Evolution & Stored Procedure Standards

1. **ACID Mutation RPCs:** Complex multi-step database operations must execute within PostgreSQL stored procedures (`SECURITY DEFINER`) to maintain transactional atomicity.
2. **Idempotent Migrations:** All SQL migration files must be idempotent and safe to execute against active databases without data destruction.

---

## 19. Telemetry, Structured Logging & Traceability Standards

1. **Standard Log Levels:** Use structured console logging (`[INFO]`, `[WARN]`, `[ERROR]`) with contextual metadata.
2. **PII Masking:** Never log unencrypted passwords, authorization tokens, or personally identifiable sensitive data.
3. **Correlation Tracking:** Propagate request IDs across API route boundaries to enable rapid root-cause tracing.

---

## 20. Code Duplication & DRY vs Decoupling Decisions

1. **Pragmatic DRY:** Avoid premature abstractions for code that only looks superficially similar. Extract shared utilities only when 3+ concrete call sites share identical invariants.
2. **Feature Encapsulation:** Prefer self-contained feature modules over sprawling global shared directories.

---

## 21. Agent Collaboration & Context Handoff Protocols

1. **State Preservation:** When completing a work phase, ensure all created files, modified modules, and test results are clearly documented.
2. **Self-Contained Commits:** Ensure every commit leaves the repository in a compilable, passing state.

---

## 22. Dependency Update & Security Patching Protocols

1. **Audit Security Advisories:** Run `npm audit` periodically to identify known package vulnerabilities.
2. **Deterministic Locking:** Never modify `package-lock.json` manually; always use `npm install <package>@<version>`.

---

## 23. Production Hotfix & Emergency Incident Protocols

1. **Minimal Surface Area:** In hotfix scenarios, apply the minimal targeted fix required to restore service.
2. **Regression Check:** Run full automated test suites before deploying emergency fixes to production environments.

---

## 24. Asynchronous Concurrency & Cancellation Protocols

1. **Request Abort Signals:** Pass `AbortSignal` to asynchronous fetch operations when components unmount or queries change.
2. **Concurrency Limiting:** Use `Promise.all` for parallel reads and sequential chains for dependent transactional mutations.

---

## 25. Memory Management & Event Listener Cleanups

1. **Effect Disposal:** Always return cleanup functions in `useEffect` for event listeners, timers, and active subscriptions.
2. **Ref Cleaning:** Reset DOM node references upon component unmount to prevent detached DOM memory leaks.

---

## 26. Cross-Browser & Mobile Viewport Compatibility Standards

1. **Touch Target Size:** Interactive buttons must maintain a minimum touch bounding box of 40px × 40px for mobile readiness.
2. **Prevent Form Auto-Zoom:** Input font sizes must remain at 14px (`text-sm`) or above to prevent unwanted iOS Safari zooming.
3. **Responsive Grid Layouts:** Utilize progressive breakpoints (`sm:`, `md:`, `lg:`) to ensure seamless scaling across viewports.

---

## 27. Security Boundary & Role Guard Checklist for Agents

1. Verify server-side authentication session before executing privileged queries.
2. Verify tenant context matches active organization ID in multi-tenant operations.
3. Verify unauthenticated requests return HTTP 401 Unauthorized status.
4. Verify unauthorized role access returns HTTP 403 Forbidden status.

---

## 28. Continuous Integration Workflow Security

1. **Secret Masking:** Environment variables in GitHub Actions are encrypted via repository secrets.
2. **Automated Gate Execution:** Every pull request must pass typecheck, lint, build, and automated verification suites.

---

## 29. Code Review Matrix & Pull Request Acceptance Criteria

| Review Dimension | Mandatory Standards               | Automated Verification |
| :--------------- | :-------------------------------- | :--------------------- |
| **Type Safety**  | Zero `any`, strict types          | `npm run typecheck`    |
| **Code Style**   | Clean formatting, 0 lint warnings | `npm run lint`         |
| **File Size**    | All files within ~100–300 lines   | Pre-commit inspection  |
| **Security**     | Server-side auth, RLS verified    | Automated test suites  |
| **UI Polish**    | 5 states, max 6px radius          | Visual component audit |

---

## 30. Standard Tool Mapping Matrix for Autonomous Agents

| Engineering Task         | Recommended Primary Tool | Secondary Validation |
| :----------------------- | :----------------------- | :------------------- |
| Codebase Symbol Search   | `grep_search`            | `find_by_name`       |
| File Inspection          | `view_file`              | Line slice view      |
| Incremental Modification | `replace_file_content`   | `write_to_file`      |
| Quality Verification     | `run_command`            | `npm run typecheck`  |
| Browser Flow Validation  | DevTools / Playwright    | Manual inspection    |

---

## 31. Core Engineering Commandments

1. Always inspect actual filesystem contents before writing code.
2. Never silence the TypeScript compiler with `any` or `@ts-ignore`.
3. Never expose private environment variables to client bundles.
4. Always handle all 5 UI component lifecycle states.
5. Always verify complete task completion with automated test runs.

---

## 32. Decision Protocol for Code Modification vs Replacement

1. **Favor Incremental Edits:** When adding or fixing functionality, edit existing functions rather than replacing entire modules.
2. **Preserve Public Facades:** Maintain existing exported symbols and hook names to prevent breaking dependent modules.

---

## 33. Agent Session Cleanliness & Ephemeral File Disposal

1. **Scratch Cleanup:** Delete temporary test scripts and scratch artifacts before marking a task complete.
2. **No Orphan Logs:** Ensure debug logs and temporary trace files are excluded from git tracking.

---

## 34. Agent Observability & Continuous Quality Auditing

1. **Audit Logs:** Monitor server API logs to detect unhandled exceptions and performance regressions.
2. **Typecheck Telemetry:** Regularly verify zero type error regressions across all workspace packages.

---

## 35. Git Hygiene & Commit Standards

When generating commit messages or proposing version control actions:

1. Use semantic commit prefixes: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`.
2. Write concise, imperative subjects: `feat: add modular authentication hook`.
3. Avoid giant monolithic commits; group related changes logically.
4. Never commit environment secret files, temporary logs, or build artifacts.

---

## 36. Self-Correction & Autonomous Debugging Workflows

When an agent encounters unexpected test or build errors:

1. **Analyze Full Error Stacks:** Read the complete error traceback to pinpoint the root cause line.
2. **Isolate the Failure:** Determine whether the issue is a type mismatch, runtime exception, or missing environment variable.
3. **Apply Targeted Fix:** Apply the minimal correct fix and re-run the exact failing test suite immediately.
4. **Avoid Thrashing:** Do not randomly rewrite code if a test fails; reason systematically about state transitions.

---

## 37. Definition of Done (DoD) Checklist

A task is considered complete **only** when all of the following verification criteria are satisfied:

```
+-------------------------------------------------------------------------+
|                       DEFINITION OF DONE CHECKLIST                      |
+-------------------------------------------------------------------------+
| [ ] TypeScript compiles with zero errors (`npm run typecheck`).         |
| [ ] ESLint passes with zero warnings or errors (`npm run lint`).        |
| [ ] Production build succeeds without errors (`npm run build`).         |
| [ ] All automated test and verification scripts pass 100%.              |
| [ ] Security boundaries (tenant isolation, auth checks) verified.       |
| [ ] All 5 component states (Loading, Empty, Error, Success, Disabled)   |
|     are completely handled in the UI.                                   |
| [ ] File size limits respected (~100–300 lines per file).               |
| [ ] No unrelated files were modified, reformatted, or churned.          |
+-------------------------------------------------------------------------+
```

---

## 38. Troubleshooting & Recovery Guide for Agents

When encountered with common development roadblocks:

1. **Typecheck Failures After Refactor:** Check for outdated type definitions or missing interface properties. Ensure generated types match the latest schema.
2. **Linter Warning on Unused Variables:** Remove unused imports and variables immediately; do not disable lint rules.
3. **Build Failure on Server/Client Boundary:** Verify that any component using React hooks or browser APIs has `"use client"` at the very top of the file.
4. **Test Assertion Failures:** Verify test fixtures are properly seeded and that database transactions are committed before assertions run.

---

## 39. Documentation Maintenance Rule

Whenever a core architectural pattern, design token, or testing standard changes:

- Update the corresponding canonical documentation file immediately.
- Ensure all documentation files maintain comprehensive coverage, structured formatting, and accurate cross-references.
- Never let documentation fall out of sync with the underlying codebase implementation.

---

_End of `AGENTS.md` — Authoritative Operating Standards for Autonomous Agents._
