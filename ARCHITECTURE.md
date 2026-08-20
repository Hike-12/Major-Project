# System Architecture, Layered Pipelines & Engineering Topology

This document provides the authoritative architectural blueprint, system topology, service layer abstractions, request execution pipelines, and data access paradigms for this software platform.

---

## 1. High-Level Architectural Topology

The platform is structured according to Clean Architecture and Domain-Driven Design (DDD) principles, decomposed into four distinct, loosely coupled layers:

```mermaid
graph TD
    Client["Presentation Layer (Next.js App Router / React 19)"]
    API["API Gateway & Route Handlers (Next.js Edge / Node Runtime)"]
    Service["Domain Service Layer (Pure Business Logic)"]
    Database["Data Layer (PostgreSQL / RLS / RPCs / Storage)"]

    Client -->|HTTP / JSON Requests| API
    API -->|Validated Domain Inputs| Service
    Service -->|ACID Mutations / Queries| Database
    Database -->|Typed Result Sets| Service
    Service -->|Domain Objects| API
    API -->|Standard JSON Envelopes| Client
```

---

## 2. Layer 1: Presentation Layer (Frontend Architecture)

The frontend is constructed using Next.js App Router with React 19 Server and Client Components:

```
+-------------------------------------------------------------------------+
|                      PRESENTATION LAYER ARCHITECTURE                    |
+-------------------+-----------------------------------------------------+
| Component Type    | Responsibilities & Implementation Rules             |
+-------------------+-----------------------------------------------------+
| Server Components | Default for route layouts, page shells, static view |
| (RSC)             | wrappers. Zero client-side JavaScript execution.    |
|                   |                                                     |
| Client Components | Leaf interactive elements (`"use client"`). Form    |
| (RCC)             | inputs, modals, interactive tables, custom hooks.   |
|                   |                                                     |
| View Components   | Feature-level views orchestrating child components, |
|                   | managing query states, and handling user actions.   |
|                   |                                                     |
| Atomic UI Kit     | Reusable base components (buttons, badges, dialogs, |
|                   | cards) strictly adhering to design token standards. |
+-------------------+-----------------------------------------------------+
```

### 2.1 Server vs Client Boundary Rules

1. **Never Mark Page Roots as Client Components:** Keep `page.tsx` and `layout.tsx` as Server Components.
2. **Push Interactivity to Leaf Nodes:** Encapsulate forms, dialogs, and interactive buttons in dedicated client sub-components.
3. **Props Serialization:** Ensure props passed across the server-client boundary are plain, JSON-serializable primitives or interfaces.

---

## 3. Layer 2: API Gateway & Route Handler Architecture

All external client-server interactions flow through standard RESTful route handlers in `app/api/*`:

```
+-------------------------------------------------------------------------+
|                        API ROUTE EXECUTION LIFECYCLE                    |
+---+-----------------------------+---------------------------------------+
| 1 | Session Authentication Guard| Verify bearer session token or cookie |
+---+-----------------------------+---------------------------------------+
| 2 | Tenant Authorization Check  | Validate tenant membership & role     |
+---+-----------------------------+---------------------------------------+
| 3 | Payload Validation (Zod)    | Parse and sanitize untrusted request  |
+---+-----------------------------+---------------------------------------+
| 4 | Service Layer Delegation    | Execute encapsulated business logic   |
+---+-----------------------------+---------------------------------------+
| 5 | Structured JSON Response    | Return standard envelope format       |
+---+-----------------------------+---------------------------------------+
| 6 | Centralized Error Catching  | Map custom errors to HTTP statuses    |
+---+-----------------------------+---------------------------------------+
```

### 3.1 Standard API Handler Boilerplate

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { executeOperation } from "@/features/domain/services/domain.service";
import { RequestSchema } from "@/features/domain/schemas/domain.schema";
import { handleApiError } from "@/lib/errors/api-error-handler";

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext();
    if (!auth?.user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 },
      );
    }

    const json = await req.json();
    const payload = RequestSchema.parse(json);

    const result = await executeOperation(auth.tenantId, auth.user.id, payload);
    return NextResponse.json({ success: true, data: result }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
```

---

## 4. Layer 3: Domain Service Layer Architecture

Domain services contain all business logic, validation rules, and database interactions, completely decoupled from HTTP frameworks:

```typescript
export class DomainService {
  /**
   * Executes a business mutation with ACID guarantees.
   */
  static async performAction(
    tenantId: string,
    actorId: string,
    params: ActionParams,
  ): Promise<ActionResult> {
    // 1. Verify authorization preconditions
    await this.verifyPermissions(tenantId, actorId);

    // 2. Validate domain invariants
    this.assertBusinessRules(params);

    // 3. Execute database mutation
    const record = await DatabaseClient.executeMutation(tenantId, params);

    // 4. Trigger asynchronous side-effects (e.g. notifications)
    await NotificationService.dispatch(tenantId, record);

    return record;
  }
}
```

---

## 5. Layer 4: Database & Multi-Tenant Data Isolation

Data isolation is enforced at the database level using PostgreSQL Row-Level Security (RLS):

```mermaid
flowchart TD
    Req["Incoming Query with JWT"] --> AuthCtx["Resolve `auth_tenant_id()` from Session"]
    AuthCtx --> RLSFilter{"PostgreSQL RLS Engine"}
    RLSFilter -->|`tenant_id = auth_tenant_id()`| Allow["Return Matching Tenant Rows"]
    RLSFilter -->|`tenant_id != auth_tenant_id()`| Reject["Return Empty Result Set (0 Rows)"]
```

### 5.1 Relational Schema Standards

1. **UUID Primary Keys:** All tables use `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`.
2. **Tenant Foreign Key:** Multi-tenant tables include `tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE`.
3. **Timestamps:** Mandatory `created_at` and `updated_at` columns (`TIMESTAMPTZ DEFAULT now()`).
4. **Audit Columns:** Critical records include `created_by` and `updated_by` referencing `auth.users(id)`.

---

## 6. Stored Procedures (RPCs) & ACID Transactions

Multi-step transactional mutations are encapsulated within PostgreSQL stored procedures (`SECURITY DEFINER`):

```sql
CREATE OR REPLACE FUNCTION process_atomic_transaction(
  p_tenant_id UUID,
  p_actor_id UUID,
  p_payload JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
BEGIN
  -- 1. Assert tenant permission
  IF NOT EXISTS (
    SELECT 1 FROM tenant_memberships
    WHERE tenant_id = p_tenant_id AND user_id = p_actor_id
  ) THEN
    RAISE EXCEPTION 'Unauthorized tenant operation' USING ERRCODE = '42501';
  END IF;

  -- 2. Execute atomic mutations
  -- [Transactional DML statements]

  -- 3. Return structured payload
  RETURN jsonb_build_object('success', true);
END;
$$;
```

---

## 7. Storage Bucket Architecture & Private Upload Pipelines

File uploads (e.g. proof documents, identity records, certificates) are stored in secure object storage:

```
+-------------------------------------------------------------------------+
|                      STORAGE SECURITY CONFIGURATION                     |
+-------------------+-----------------------------------------------------+
| Parameter         | Architectural Requirement                           |
+-------------------+-----------------------------------------------------+
| Bucket Visibility | `public: false` (Strictly private bucket)           |
| Path Partitioning | `${tenantId}/${entityType}/${recordId}/${filename}` |
| Download Access   | Ephemeral Signed URLs (60-second expiration)        |
| Allowed File Types| Explicit whitelist (`image/jpeg`, `image/png`,      |
|                   | `application/pdf`)                                  |
| Maximum File Size | 5 Megabytes (enforced client & server side)         |
+-------------------+-----------------------------------------------------+
```

---

## 8. Client-Side Data Caching & Synchronization

TanStack Query manages client data caching and optimistic mutations:

```typescript
// Query Key Factory Pattern
export const queryKeys = {
  all: ["resources"] as const,
  lists: () => [...queryKeys.all, "list"] as const,
  list: (filters: ResourceFilters) => [...queryKeys.lists(), filters] as const,
  details: () => [...queryKeys.all, "detail"] as const,
  detail: (id: string) => [...queryKeys.details(), id] as const,
};
```

---

## 9. Error Handling & Standard API Envelopes

All API routes emit uniform JSON response envelopes:

```
+-------------------------------------------------------------------------+
|                     SUCCESS ENVELOPE SPECIFICATION                      |
+-------------------------------------------------------------------------+
{
  "success": true,
  "data": {
    "id": "c7a8b9d0-1234-5678-9abc-def012345678",
    "name": "Sample Entity Record",
    "status": "ACTIVE"
  }
}
+-------------------------------------------------------------------------+
|                      ERROR ENVELOPE SPECIFICATION                       |
+-------------------------------------------------------------------------+
{
  "success": false,
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Invalid input provided.",
    "details": { "field": "Field is required." }
  }
}
+-------------------------------------------------------------------------+
```

---

## 10. Security Boundary & Authentication Pipeline

```mermaid
sequenceDiagram
    participant Browser as Client Browser
    participant MW as Next.js Middleware
    participant Route as API Route Handler
    participant DB as PostgreSQL (RLS)

    Browser->>MW: HTTP Request + Cookie
    MW->>MW: Validate Session & Role
    MW->>Route: Forward Authenticated Request
    Route->>Route: Validate Zod Schema
    Route->>DB: Query with Tenant Context
    DB->>DB: Apply Row-Level Security
    DB->>Route: Return Tenant-Scoped Rows
    Route->>Browser: JSON Response Envelope
```

---

## 11. Middleware & Route Interception Architecture

1. **Session Resolution:** Next.js Edge middleware inspects incoming cookies to establish user identity.
2. **Role Redirection:** Unauthenticated users are redirected to `/login`; pending accounts to status onboarding; unauthorized roles to `/forbidden`.
3. **Header Propagation:** The middleware forwards user metadata downstream via request headers (`x-user-id`, `x-tenant-id`, `x-user-role`).

---

## 12. Modular Feature Folder Organization

```
src/features/<feature-name>/
├── components/          # Leaf UI & form sub-components (< 200 lines each)
├── hooks/               # Custom TanStack Query & lifecycle hooks
├── services/            # Pure domain services & business rules
├── schemas/             # Zod validation & runtime boundary schemas
├── types/               # TypeScript interfaces & domain data models
└── index.ts             # Explicit public barrel export surface
```

---

## 13. Asynchronous Side-Effects & Event Notifications

1. **Transactional Email Handlers:** Asynchronous emails (invitations, verifications) must be triggered after database mutations successfully commit.
2. **Decoupled Architecture:** Side-effect dispatch failures must not cause parent database mutations to fail or roll back.

---

## 14. Optimistic Updates & Client Cache Reconciliation

1. **Optimistic Cache Mutation:** When a user triggers an update, the TanStack Query cache is immediately updated with optimistic data.
2. **Automatic Rollback:** If the API mutation returns an error, the cache rolls back to the previous snapshot and displays a notification toast.

---

## 15. Database Indexing Strategy & Query Optimization

1. **Composite Indexes:** Create composite B-tree indexes for frequently queried pairs (e.g. `tenant_id` + `status` + `created_at`).
2. **Partial Indexes:** Use partial indexes for soft-deleted or active records to minimize index disk footprint.
3. **Query Limits:** All unbounded list queries must enforce default pagination limits (e.g. 50 records per page).

---

## 16. Form Wizard Architecture & State Stepper Pattern

1. **Modular Step Components:** Decompose multi-step wizards into individual sub-components under a dedicated feature folder.
2. **Central Orchestrator:** Maintain a single orchestrator component that coordinates step indices, draft persistence, and final submission.
3. **Independent Validation:** Each wizard step validates its isolated schema before allowing progression to subsequent steps.

---

## 17. Storage File Validation, Chunking & Security

1. **MIME Whitelisting:** Validate both client-provided MIME types and binary magic headers before storing files.
2. **Chunked Direct Upload:** Direct client-to-storage uploads bypass server memory limits for large assets.
3. **Signed Access URLs:** Private assets are delivered exclusively via time-limited cryptographic signed URLs.

---

## 18. Distributed Tracing & Request Correlation

1. **Correlation IDs:** Propagate a unique `x-request-id` header through middleware, route handlers, and service calls.
2. **Contextual Metadata:** Include actor ID, tenant ID, and operation name in all structured log statements.

---

## 19. Server Action vs API Route Handler Decision Framework

| Requirement                  | Preferred Architecture           | Rationale                           |
| :--------------------------- | :------------------------------- | :---------------------------------- |
| Standard CRUD REST API       | API Route Handlers (`app/api/*`) | Strict typing, caching, testability |
| Form Submissions & Mutations | API Route Handlers (`app/api/*`) | TanStack Query cache invalidation   |
| Server-Side Data Fetching    | Server Components (`page.tsx`)   | Zero client bundle overhead         |

---

## 20. Database Evolution & Schema Migration Lifecycle

1. **Deterministic Numbering:** Migration files use sequential timestamps (`YYYYMMDDHHMMSS_name.sql`).
2. **Backward Compatibility:** Schema changes must support rolling zero-downtime deployments.
3. **RLS Verification:** Every new table must immediately define RLS policies before production merge.

---

## 21. Telemetry, Health Checks & Observability

1. **Liveness Probe:** `/api/health` returns HTTP 200 with server status.
2. **Database Readiness:** Verify active database connectivity during system health checks.
3. **Structured Errors:** Format exception stack traces into machine-readable JSON logs.

---

## 22. API Rate Limiting & Denial-of-Service Defense

1. **IP Throttling:** Throttle unauthenticated requests per client IP to mitigate brute-force attacks.
2. **Tenant Throttling:** Enforce per-tenant concurrency limits on heavy write operations.

---

## 23. Memory Management & Serverless Execution Lifecycle

1. **Connection Pooling:** Use connection pooling for database operations in serverless environments.
2. **Resource Disposal:** Ensure open streams and file buffers are immediately closed upon completion.

---

## 24. Client Bundle Size & Tree-Shaking Governance

1. **No Mixed Icon Sets:** Only import icons from the designated Tabler React package.
2. **Direct Subpath Imports:** Avoid large barrel file imports where individual modules can be resolved directly.

---

## 25. Continuous Integration & Deployment Pipeline Topology

```yaml
name: Continuous Integration
on: [push, pull_request]

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: "npm"
      - run: npm ci
      - run: npm run typecheck
      - run: npm run lint
      - run: npm run build
```

---

## 26. Performance Optimization Standards

1. **Database Indexing:** Maintain composite B-tree indexes on `(tenant_id, created_at DESC)`.
2. **Server Streaming:** Use React Suspense boundaries for progressive streaming of dashboard cards.
3. **Query Deduplication:** TanStack Query prevents duplicate simultaneous inflight requests.
4. **Lean Bundles:** Tree-shake imports and avoid unapproved third-party dependencies.

---

## 27. Disaster Recovery & Point-in-Time Database Restoration

1. **Write-Ahead Log Archival:** Maintain continuous WAL logs for point-in-time recovery capabilities.
2. **Daily Snapshotting:** Automated snapshots taken every 24 hours with multi-region replication.

---

## 28. Public API Surface & Barrel File Architecture

1. **Feature Index:** Each feature folder exposes public interfaces, components, and hooks via `index.ts`.
2. **Encapsulated Internals:** Private helper functions and intermediate sub-components remain internal to the feature directory.

---

## 29. Zero-Downtime Migration Execution Protocol

1. **Expand-Contract Pattern:** Add new nullable columns first, deploy code writing to both, backfill historical rows, and finally add NOT NULL constraints.
2. **Non-Blocking Index Creation:** Use `CREATE INDEX CONCURRENTLY` in production PostgreSQL databases to avoid locking operational tables.

---

## 30. Security Boundary & Authentication Isolation Matrix

| Layer                 | Security Guard                        | Failure Response                  |
| :-------------------- | :------------------------------------ | :-------------------------------- |
| **Edge Middleware**   | Session token & role check            | Redirect `/login` or `/forbidden` |
| **API Route Handler** | Zod schema parse & session verify     | HTTP 400 or HTTP 401 JSON         |
| **Domain Service**    | Role & tenant invariant validation    | Typed `ForbiddenError`            |
| **PostgreSQL DB**     | Row-Level Security (`auth_tenant_id`) | Empty result set (0 rows)         |

---

## 31. Core Architectural Commandments

1. Always enforce tenant isolation via database Row-Level Security.
2. Keep page and layout roots as Server Components.
3. Encapsulate all business validation in domain services.
4. Always handle all 5 component states across frontend views.
5. Never expose server-side elevated secrets to browser bundles.

---

## 32. Summary Matrix of Architectural Invariants

| Architectural Layer | Strict Invariant         | Enforcing Mechanism             |
| :------------------ | :----------------------- | :------------------------------ |
| **Presentation**    | Max 6px radius, 5 states | Tailwind configuration & review |
| **API Gateway**     | Zod input validation     | Route handler middleware        |
| **Domain Service**  | Pure business logic      | TypeScript service classes      |
| **Database**        | Multi-tenant isolation   | PostgreSQL Row-Level Security   |

---

## 33. Architectural Decision Records (ADR) Summary

| Decision ID | Architecture Topic | Adopted Standard                   |
| :---------- | :----------------- | :--------------------------------- |
| **ADR-001** | Database Engine    | PostgreSQL with Row-Level Security |
| **ADR-002** | Frontend Framework | Next.js App Router with React 19   |
| **ADR-003** | Styling System     | Tailwind CSS v4 with Design Tokens |
| **ADR-004** | State Management   | TanStack Query + URL Search Params |
| **ADR-005** | Iconography        | Tabler Icons exclusively           |
| **ADR-006** | File Uploads       | Private Storage with Signed URLs   |

---

_End of `ARCHITECTURE.md` — Authoritative System Architecture Specification._
