# Modern Multi-Tenant Web Platform — Developer Runbook & Architecture Guide


Welcome to the central repository and development environment for the multi-tenant web platform. This document serves as the authoritative developer onboarding guide, architectural reference, and operational runbook.

---

## 1. Platform & Engineering Architecture Overview

This software platform is built as a high-performance, strictly typed, multi-tenant web application leveraging a modern Clean Architecture pattern:

```
+-------------------------------------------------------------------------+
|                        PLATFORM SYSTEM TOPOLOGY                         |
+-----------------------------------+-------------------------------------+
| Presentation Tier                 | Next.js App Router (React 19)       |
|                                   | Tailwind CSS v4 + Ghost White Theme |
|                                   | Tabler Icons exclusively            |
|                                   |                                     |
| Service & Business Tier           | Pure TypeScript Domain Services     |
|                                   | Zod Runtime Schema Validation       |
|                                   | TanStack Query v5 Server State      |
|                                   |                                     |
| Data & Security Tier              | PostgreSQL Database with RLS        |
|                                   | Secure Database Functions & RPCs    |
|                                   | Encrypted Multi-Tenant Storage      |
+-----------------------------------+-------------------------------------+
```

### 1.1 Non-Negotiable System Invariants

1. **Strict Multi-Tenant Isolation:** Every multi-tenant database table and service query enforces tenant boundaries via PostgreSQL Row-Level Security (`RLS`).
2. **Strict TypeScript Safety:** Zero `any`, zero `@ts-ignore`, and 100% strict type safety across all frontend and backend layers.
3. **Small File Rule (~100–300 lines):** Keep files modular, focused, and maintainable. Hard prohibition on files exceeding 400 lines.
4. **Compile-Locked Design System:** Background `#F8F8FF` (Ghost White), maximum border radius `rounded-md` (`0.375rem` / `6px`), and Tabler Icons exclusively.

---

## 2. Authoritative Canonical Documentation Suite

The repository maintains an authoritative suite of living documentation specifications:

```
+-------------------------------------------------------------------------+
|                      CANONICAL DOCUMENTATION MAP                        |
+-------------------+-----------------------------------------------------+
| Document File     | Focus & Responsibilities                            |
+-------------------+-----------------------------------------------------+
| `AGENTS.md`       | AI Agent instructions, self-correction, workflows   |
| `PROJECT.md`      | System governance, identity hierarchy, standards    |
| `ARCHITECTURE.md` | Clean Architecture, 4-tier topologies, pipelines    |
| `DESIGN.md`       | Design tokens, 6px radius lock, 5 UI states         |
| `CODE_STYLE.md`   | TypeScript standards, naming rules, small file rule |
| `TESTING.md`      | Security isolation matrix, test harnesses, CI gates |
| `README.md`       | Developer runbook, onboarding, tech stack guide     |
+-------------------+-----------------------------------------------------+
```

_Note: Database schema migrations located in `supabase/migrations/` serve as the single executable source of truth for the data model._

---

## 3. Technology Stack & Dependencies

```
+-------------------------------------------------------------------------+
|                         CORE TECHNOLOGY STACK                           |
+-------------------+-------------------+---------------------------------+
| Component Layer   | Technology Choice | Key Details & Version           |
+-------------------+-------------------+---------------------------------+
| Framework         | Next.js           | Version 16 (App Router)         |
| UI Library        | React             | Version 19                      |
| Language          | TypeScript        | Version 5 (Strict Mode)         |
| Styling           | Tailwind CSS      | Version 4 + Lightning CSS       |
| Iconography       | Tabler Icons      | `@tabler/icons-react`           |
| Server State      | TanStack Query    | Version 5                       |
| Form Validation   | React Hook Form   | Integrated with Zod Resolver    |
| Database Engine   | PostgreSQL        | Multi-Tenant with RLS Policies  |
| Quality Tooling   | Husky & ESLint    | Pre-commit hooks & CI pipelines |
+-------------------+-------------------+---------------------------------+
```

---

## 4. Local Developer Environment Setup

### 4.1 Prerequisites

Ensure your local workstation has the following tools installed:

- **Node.js:** Version 20.x or higher
- **npm:** Version 10.x or higher
- **Git:** Version 2.40+
- **PostgreSQL / Supabase CLI:** For local database execution

### 4.2 Step-by-Step Installation

```bash
# 1. Clone the repository
git clone <repository-url>
cd <repository-directory>

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local

# 4. Run database migrations
node scripts/migrate.mjs

# 5. Start the local development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application in your browser.

---

## 5. Repository Directory Structure

The codebase adheres to a modular, feature-oriented Clean Architecture:

```
project-root/
├── .github/workflows/          # GitHub Actions continuous integration
├── .husky/                     # Git pre-commit and quality hook scripts
├── public/                     # Static browser assets and icons
├── scripts/                    # Automated functional verification test scripts
├── supabase/migrations/        # Canonical PostgreSQL schema migrations
├── src/
│   ├── app/                    # Next.js App Router (pages & API routes)
│   │   ├── (auth)/             # Public authentication route group
│   │   ├── (dashboard)/        # Authenticated tenant workspace routes
│   │   ├── (platform)/         # Platform administration workspace
│   │   └── api/                # REST API route handlers
│   ├── components/ui/          # Reusable shared UI primitives
│   ├── features/               # Modular feature domain packages
│   │   └── <feature-name>/
│   │       ├── components/     # Leaf UI components (< 200 lines each)
│   │       ├── hooks/          # TanStack Query custom hooks
│   │       ├── schemas/        # Zod validation & form schemas
│   │       ├── services/       # Domain business logic & queries
│   │       ├── types/          # TypeScript domain interfaces
│   │       └── index.ts        # Public barrel export surface
│   ├── lib/                    # Core platform infrastructure utilities
│   │   ├── auth/               # Session & token resolution
│   │   ├── db/                 # Database clients & connection pooling
│   │   ├── errors/             # AppError domain error classes
│   │   └── utils/              # Pure deterministic helper utilities
│   └── styles/globals.css      # Design tokens, theme CSS, 6px radius lock
├── AGENTS.md                   # AI Agent operating instructions
├── PROJECT.md                  # Generic system governance & standards
├── ARCHITECTURE.md             # System architecture & pipeline specs
├── DESIGN.md                   # UI/UX design tokens & visual standards
├── CODE_STYLE.md               # TypeScript rules & engineering style
├── TESTING.md                  # Test suites & security isolation matrix
├── README.md                   # Developer onboarding & repository guide
├── package.json                # Project dependencies & scripts
└── tsconfig.json               # Strict TypeScript configuration
```

---

## 6. Coding & Architectural Standards Quick Reference

### 6.1 Strict TypeScript Requirements

- All code must pass `npm run typecheck` with **0 errors**.
- Explicitly declare parameter and return types on all exported functions.
- Never use `any`, implicit `any`, or `@ts-ignore`.

### 6.2 The Small File Rule (~100–300 Lines)

- Target file size is between 100 and 250 lines.
- Deconstruct large components into focused leaf sub-components.
- Extract complex business logic into domain services and custom hooks.

### 6.3 Separation of Concerns

- **UI Components:** Responsible solely for layout, accessibility, and user interactions.
- **Custom Hooks:** Responsible for query caching, mutation triggers, and optimistic UI.
- **Domain Services:** Responsible for business rules, validation, and database operations.
- **Zod Schemas:** Responsible for boundary validation of all external inputs.

---

## 7. Security & Multi-Tenant Data Isolation

```
+-------------------------------------------------------------------------+
|                   MULTI-TENANT SECURITY INVARIANTS                      |
+-------------------+-----------------------------------------------------+
| Security Layer    | Implementation Standard                             |
+-------------------+-----------------------------------------------------+
| Edge Middleware   | Validates JWT session cookies, enforces route guards|
| Route Handlers    | Validates untrusted payload structures using Zod    |
| Domain Services   | Verifies tenant context matching authenticated actor|
| PostgreSQL RLS    | Row-Level Security policies filter by `tenant_id`   |
| Storage Buckets   | Signed URLs enforce tenant folder access boundaries |
+-------------------+-----------------------------------------------------+
```

---

## 8. User Interface & Design System Standards

```
+-------------------------------------------------------------------------+
|                        DESIGN SYSTEM STANDARDS                          |
+-------------------+-----------------------------------------------------+
| Design Token      | Value / Specification                               |
+-------------------+-----------------------------------------------------+
| Background Color  | `#F8F8FF` (Ghost White)                             |
| Card Surface      | `#FFFFFF` (White with subtle border)                |
| Primary Brand     | Indigo / Violet spectrum (`#4F46E5` / `#4338CA`)    |
| Maximum Radius    | `rounded-md` (`0.375rem` / `6px`) compile-locked    |
| Icon Library      | `@tabler/icons-react` exclusively                   |
| Typography        | Inter font family with strict hierarchy             |
| UI Lifecycle      | Loading, Empty, Error, Success, Disabled states     |
+-------------------+-----------------------------------------------------+
```

---

## 9. State Management & TanStack Query Conventions

1. **Query Key Factories:** All queries use structured query key factories (`keys.all`, `keys.list(id)`).
2. **Stale Time Configuration:** Default `staleTime` is set to 5 minutes to prevent redundant network requests.
3. **Optimistic Mutations:** Update cache optimistically and rollback cleanly on error.

---

## 10. Form Handling & Runtime Validation

1. **React Hook Form:** Controlled form state using `@hookform/resolvers/zod`.
2. **Inline Field Errors:** Display helpful validation errors directly underneath form controls.
3. **Disabled In-Flight States:** Submit buttons must disable automatically during mutation execution.

---

## 11. Authentication Flow & Session Lifecycle

1. **JWT Session Cookies:** Auth tokens stored in `httpOnly`, `Secure`, `SameSite=Lax` cookies.
2. **Server-Side Verification:** Next.js middleware and route handlers verify session validity on every request.
3. **Role Routing:** Platform administrators routed to `/admin`, tenant members routed to `/dashboard`.

---

## 12. Role-Based Access Control (RBAC) Architecture

1. **Platform Administrator:** Full oversight over tenant onboarding, system metrics, and platform governance.
2. **Tenant Administrator:** Manages tenant workspace settings, membership invitations, and domain registries.
3. **Tenant Member:** Standard operational access to create and manage workspace domain records.

---

## 13. Audit Logging & Security Telemetry Patterns

1. **State Mutation Logging:** All critical entity mutations write structured audit records.
2. **PII Sanitization:** Sensitive authentication credentials and tokens are scrubbed before emission.

---

## 14. Performance Optimization & Core Web Vitals Standards

1. **Server-Side Rendering:** Leverage React Server Components for instantaneous initial page render.
2. **Dynamic Imports:** Code-split heavy modals and complex charting views using `next/dynamic`.
3. **Optimized Images:** Use Next.js `<Image />` component with WebP format and responsive `sizes`.

---

## 15. Accessibility & Responsive Design Checklist

1. **WCAG AA Compliance:** Minimum 4.5:1 text color contrast ratio on all views.
2. **Keyboard Navigation:** Full focus trap and escape handling on all modals and dialogs.
3. **Responsive Viewports:** Fluid flexbox and CSS grid layouts from 320px mobile to 4K displays.

---

## 16. Database Schema Migration Workflow

1. **Canonical Source:** All schema changes must be added as timestamped SQL files in `supabase/migrations/`.
2. **Deterministic Scripts:** Migration execution via `node scripts/migrate.mjs`.
3. **Never Manual DDL:** Production database changes must originate strictly from version-controlled migration files.

---

## 17. Storage Bucket Configuration & Signed URL Generation

1. **Private by Default:** All multi-tenant asset buckets are private and inaccessible via public URLs.
2. **Short-Lived Signed URLs:** File access is granted via short-lived signed URLs with 60-second expiration.

---

## 18. API Gateway Envelope Standard

All API route handlers emit a consistent JSON response envelope:

```json
{
  "success": true,
  "data": { "id": "rec_123", "name": "Example" },
  "meta": { "timestamp": "2026-08-20T16:00:00Z" }
}
```

---

## 19. Optimistic UI Update Guidelines

1. **Instant UI Response:** Immediately update local query caches upon user interaction.
2. **Snapshot for Rollback:** Capture previous cache state in `onMutate` handler.
3. **Rollback on Error:** Revert to previous snapshot if network request fails.

---

## 20. Defect Severity Classification & SLA Resolution Matrix

| Severity Level    | Definition                                          | Maximum Resolution Window      |
| :---------------- | :-------------------------------------------------- | :----------------------------- |
| **Critical (P0)** | Cross-tenant data breach or authentication bypass   | Immediate hotfix (< 2 hours)   |
| **High (P1)**     | Primary feature workflow blocked with no workaround | Same-day fix (< 8 hours)       |
| **Medium (P2)**   | Feature degraded but functional workaround exists   | Normal sprint cycle (< 3 days) |
| **Low (P3)**      | Minor cosmetic or alignment defect                  | Next release batch             |

---

## 21. Incident Post-Mortem & Hotfix Protocol

1. **Post-Mortem Requirement:** Any production outage requires an automated regression test committed to `scripts/`.
2. **Hotfix Deployments:** Hotfixes must pass full CI verification before deployment to production.

---

## 22. Production Release Deployment & Rollback Protocol

1. **Immutable Artifacts:** Every release is built from a deterministic git commit tag.
2. **Instant Rollbacks:** Rollback to previous deployment in `< 60 seconds` if health checks fail.

---

## 23. Continuous Integration & Quality Gates

Run these commands locally prior to submitting pull requests or committing code:

```bash
# 1. Typecheck: Strict TypeScript validation
npm run typecheck

# 2. Lint: ESLint syntax, formatting, and AST checks
npm run lint

# 3. Build: Next.js production build compilation
npm run build

# 4. Verification Harnesses: Automated security and functional tests
npm run verify
```

---

## 24. Developer Commands Summary Matrix

| NPM Script Command  | Purpose & Description                   | CI Quality Gate   |
| :------------------ | :-------------------------------------- | :---------------- |
| `npm run dev`       | Starts local Next.js development server | Local only        |
| `npm run build`     | Compiles production application bundle  | Mandatory CI gate |
| `npm run start`     | Starts compiled production server       | Deployment        |
| `npm run lint`      | Runs ESLint analysis across codebase    | Mandatory CI gate |
| `npm run typecheck` | Runs TypeScript compiler type analysis  | Mandatory CI gate |
| `npm run verify`    | Runs automated functional test suites   | Mandatory CI gate |

---

## 25. Git Workflow & Branching Conventions

1. **Branch Naming:** Use `feature/<name>`, `bugfix/<name>`, or `refactor/<name>`.
2. **Commit Messages:** Follow Conventional Commits format: `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`.
3. **Pre-Commit Enforcement:** Husky pre-commit hooks automatically execute linter and type checks before commits are recorded.

---

## 26. Pre-Commit Quality Gate Rules & Linter Invariants

1. **Husky Hooks:** Runs `npm run lint` and `npm run typecheck` automatically on staged files.
2. **Lint Staged:** Files with lint errors cannot be committed until issues are resolved.

---

## 27. End-to-End Environment Variables Configuration Schema

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=anon-key-placeholder
SUPABASE_SERVICE_ROLE_KEY=service-role-placeholder

# Application Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development
```

---

## 28. Troubleshooting & Common Developer Issues

### 28.1 TypeScript Compilation Errors

If type errors occur after updating schema migrations:

```bash
# Verify database types and re-run typecheck
npm run typecheck
```

### 28.2 Port Conflicts

If port `3000` is in use:

```bash
npx kill-port 3000
npm run dev
```

---

## 29. Security Auditing & Penetration Defense Guidelines

1. **Zero SQL Injection:** All dynamic queries parameterized through Supabase query builder.
2. **Zero Cross-Site Scripting (XSS):** React auto-escaping enabled on all dynamic text nodes.

---

## 30. Developer Contribution Protocol & Pull Request Guidelines

1. **Clean Diff Rule:** Pull requests must only modify files relevant to the specific task.
2. **Test Inclusion:** All new services or endpoints must include corresponding verification tests.

---

## 31. Data Retention & Storage Lifecycle Protocols

1. **Automated Purging:** Transient cache entries are expired automatically after 30 days.
2. **Encrypted Storage:** All uploaded tenant documents are encrypted at rest using AES-256.

---

## 32. Local Database Seeding & Mock Data Generation

1. **Deterministic Seeds:** Use seed scripts in `scripts/` to populate local development databases.
2. **Idempotent Upserts:** Seeding scripts use upsert logic to allow safe repeated executions.

---

## 33. Continuous Security Audits & Vulnerability Scans

1. **Dependency Auditing:** Run `npm audit` on every pull request to identify vulnerable third-party packages.
2. **Static Code Analysis:** Automated security linters detect hardcoded secrets or insecure API patterns.

---

## 34. Public Platform Invariants & Prohibitions

1. Never create user logins or passwords for external non-user entities.
2. Never install unapproved icon libraries (Lucide, Heroicons).
3. Never expose service role keys to client-side code.
4. Adhere strictly to the Small File Rule (~100–300 lines).
5. Ensure 100% green passing status across all verification test suites.

---

## 35. Production Deployment Checklist & Runbook

- [ ] All database schema migrations applied cleanly to production replica.
- [ ] Next.js production build passes with 0 route compilation errors.
- [ ] Security isolation verification scripts pass with 100% green assertions.
- [ ] Environment variables verified and loaded in production secrets manager.

---

## 36. Public Architecture & Developer Onboarding Glossary

1. **Tenant Isolation:** Architectural separation preventing unauthorized cross-tenant data access.
2. **Row-Level Security (RLS):** Database-level security mechanism enforcing row access rules in PostgreSQL.

---

## 37. Developer Onboarding Reference Index

- Getting Started: Section 4
- Project Structure: Section 5
- Code Standards: Section 6
- Quality Gates: Section 23

---

## 38. Technical Stewardship & Governance Protocol

1. **Single Source of Truth:** Specifications in canonical documents supersede ad-hoc implementations.
2. **Continuous Verification:** Every commit is validated by automated CI/CD pipelines.

---

## 39. Public Project Governance & Technical Stewardship

This multi-tenant platform is maintained under strict engineering standards, continuous automated verification, and clean architectural principles.

---

## 40. Public Architecture Summary & Operational Invariants

The platform guarantees strict tenant isolation, zero TypeScript errors, and deterministic automated testing throughout the development lifecycle.

---

_End of `README.md` — Authoritative Developer Runbook & Onboarding Guide._
