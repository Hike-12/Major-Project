# ARCHITECTURE.md — Technical Architecture

## Stack

| Layer              | Technology                                      |
|--------------------|-------------------------------------------------|
| Framework          | Next.js 16 (App Router)                         |
| Language           | TypeScript (strict mode)                        |
| Styling            | Tailwind CSS v4                                 |
| Database           | PostgreSQL via Supabase                         |
| Auth               | Supabase Auth                                   |
| Storage            | Supabase Storage                                |
| Row-Level Security | Supabase RLS                                    |
| Client state       | TanStack Query                                  |
| Forms              | React Hook Form + Zod                           |
| Testing            | Playwright (E2E)                                |
| Deployment         | Vercel                                          |
| Maps               | OpenStreetMap                                   |
| AI provider        | Groq (behind a service abstraction)             |

---

## Backend Architecture

There is **no separate Express/backend application**. Next.js provides the full application and server layer.

---

## Request Flow

```
UI
→ TanStack Query hook (where appropriate)
→ Next.js API route (/api/...)
→ service / business logic module
→ Supabase / database
```

- API routes must not contain large amounts of business logic.
- Business logic lives in appropriate service/application modules under a `lib/` or `services/` directory (determined by inspecting repository conventions before implementation).
- Database access must remain separated from presentation and API concerns.

---

## Server / Client Boundary

The browser communicates with the Next.js server boundary. Direct client-to-database Supabase calls are not the preferred pattern for mutations or sensitive reads.

```
Browser
→ Next.js API route
→ service layer
→ Supabase (server-side client)
```

- The **Supabase service-role key must never be exposed to the browser**.
- Use the appropriate Supabase server-side client for privileged/server operations.
- The Supabase anon/public key may be used in the browser only where explicitly appropriate (e.g., authentication flows).

Supabase remains responsible for: PostgreSQL, auth, storage, RLS, and real-time (only when genuinely needed).

---

## Authentication Flow

Authentication uses **Supabase Auth**. The application validates the session server-side on every protected request.

`
User submits credentials
  ↓
Supabase Auth (email/password or OAuth)
  ↓
Supabase issues session token
  ↓
Client holds session token (via Supabase client)
  ↓
Every API request: server validates session using Supabase server-side client
  ↓
Server fetches profile → reads role
  ↓
Authorization decision made server-side
`

**Rules:**
- Role is **application data** stored in profiles.role. The client is never trusted as the source of role information.
- The server must always confirm role and identity from the database, not from client-provided claims.
- Do not invent a custom session or token system. Use Supabase Auth.
- Do not implement a second authentication system.
## Authorization

Authorization must be enforced **server-side**.

Do not rely on hiding UI elements as the only access control.

Use an appropriate combination of:
- Authenticated user identity
- Role checks (`PLATFORM_ADMIN`, `NGO`, `VOLUNTEER`, `BENEFICIARY`)
- NGO membership/ownership checks
- RLS policies where appropriate
- Server-side authorization in API routes and service modules

The client UI is **not** a security boundary.

---

## API Route Conventions

REST-style organization. Routes correspond to domain entities:

```
/api/auth/...
/api/ngos/...
/api/volunteers/...
/api/beneficiaries/...
/api/donations/...
/api/resources/...
/api/activities/...
/api/donation-centres/...
/api/audit/...
```

If the repository already has an established, sensible convention, follow it. Consistency is more important than this exact naming.

All API routes must follow consistent project-wide conventions for:
- Response shape
- Validation (Zod schemas)
- Error handling
- Authentication checks
- Authorization checks

---


### API Response Contract

All API routes must return consistent response shapes:

**Success:**
`json
{ "data": { ... } }
`

**Error:**
`json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable message" } }
`

Do not invent ad-hoc shapes ({ "msg": ... }, { "success": false }, { "error": "bad" }). Every agent must follow this contract.
## Data Fetching

| Scenario                                             | Preferred approach                  |
|------------------------------------------------------|-------------------------------------|
| Server-rendered, read-heavy pages                    | Next.js Server Components           |
| Client-side server state, mutations, interactive UX  | TanStack Query                      |
| Genuinely local UI state                             | React `useState` / `useReducer`     |
| State that belongs in the URL                        | URL/search params                   |

Do **not** introduce Zustand unless a concrete requirement demonstrates it is necessary. Do not build a global client state system by default.

---

## Validation

- Use **Zod** for schema validation on both client and server.
- Use **React Hook Form** for complex forms.
- Do not duplicate validation logic unnecessarily.
- The server is always authoritative.

---

## Folder Structure

To be determined by inspecting the repository before implementation. Do not force a predetermined structure if the repository already has an established pattern.

Expected top-level directories (adapt as needed):

```
app/            — Next.js App Router pages and layouts
lib/            — service modules, utilities, Supabase clients
components/     — shared UI components
```

Subdirectory organization within these directories is to be determined during implementation.

---

## Database Principles

- Schema changes via Supabase **migrations**, kept in version control.
- Do not rely on manually configured production-only dashboard changes.
- RLS is part of the security architecture, not optional.
- Do not prematurely create tables for future features.

### Migration files are the source of truth

The Supabase migration files are the authoritative source of truth for the implemented database schema. Do not maintain a separate manually synchronized schema document.

Before modifying the database:

1. Inspect all existing migrations.
2. Understand the current schema from migration history.
3. Create a new migration for every schema change.
4. Never modify historical migrations that have already been applied.
5. Keep schema changes fully reproducible from migration history alone.

Domain concepts and constraints are documented in `PROJECT.md`. The migration files are the authoritative source of truth for the implemented schema.

---

## Testing

Playwright E2E testing is the primary acceptance-testing strategy.

Tests must validate actual business workflows, not merely whether UI elements exist.

Examples of what tests should cover:
- Unauthorized access is blocked
- NGO verification changes access appropriately
- NGO membership boundaries are respected
- A claimed donation cannot be claimed by another NGO
- Received resources become available to the correct NGO
- Allocations affect beneficiary assistance history
- Duplicate assistance warnings surface appropriately
- Role boundaries are respected

Do not build a massive test framework before features exist. Tests grow alongside the application.

---


---

## Atomicity and Critical State Transitions

Certain business operations must be **atomic at the database/application boundary**. They must not rely on client-side checks or multi-step application logic that can race.

**Operations that require atomic implementation:**
- Donation claim (first NGO wins; two concurrent claims must not both succeed)
- Resource allocation (total allocated quantity must never exceed available quantity)
- NGO status changes (approval, suspension)

**Rule:** Critical business state transitions must be implemented using database-level mechanisms (transactions, FOR UPDATE locks, or equivalent) where concurrent access is possible. Never check-then-update in separate unprotected steps for these operations.

The exact implementation is to be determined during implementation, but the architecture mandates that this safety requirement is met.
## Infrastructure / Overengineering Rule

Do not introduce infrastructure unless a current approved requirement genuinely needs it.

Do **not** prematurely introduce:
- Redis or any caching layer
- Kafka or message queues
- Microservices or background workers
- Separate ML servers
- Complex event buses
- Additional state-management libraries

If a future requirement genuinely requires such infrastructure, evaluate it then.

**The simplest architecture that correctly solves the current problem is always preferred.**

