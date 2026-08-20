# Engineering Standards, Project Governance & System Specification

This document provides the authoritative engineering foundation, governance framework, architectural principles, multi-tenant security invariants, and quality standards for this software platform.

---

## 1. Executive Engineering Overview

This platform is architected as an enterprise-grade, multi-tenant application designed to deliver real-time operational coordination, secure identity management, distributed resource tracking, and high-reliability data synchronization.

```
+-------------------------------------------------------------------------+
|                        PLATFORM ENGINEERING PILLARS                     |
+-----------------------------------+-------------------------------------+
| 1. High Availability & Resilience | 2. Zero-Trust Tenant Isolation      |
|    - Fault-tolerant APIs with      |    - Strict Row-Level Security     |
|      structured error boundaries. |      enforced at the database level |
|                                   |                                     |
| 3. Dignified User Experience      | 4. Type-Safe End-to-End Contracts   |
|    - High-contrast, accessible    |    - Strict TypeScript 5 with zero  |
|      responsive user interfaces.  |      compiler type weakening.       |
+-----------------------------------+-------------------------------------+
```

### 1.1 Non-Negotiable Architectural Principles

1. **Multi-Tenant Data Isolation:** Every database mutation and query must enforce tenant segregation via cryptographically verified session contexts.
2. **Server-Side Enforcement:** Authorization, validation, and domain invariants must execute server-side; client UI checks exist strictly for user feedback.
3. **Deterministic State Modeling:** Entities transition through strict state machines with audit trails and validation guards.
4. **Clean Code Boundaries:** High cohesion, low coupling, and explicit public exports across all modular feature directories.

---

## 2. Multi-Tenant Role & Identity Model

The platform enforces a strict separation between **Authenticated System Users** and **Managed Domain Entities**:

```
+-------------------------------------------------------------------------+
|                        SYSTEM IDENTITY HIERARCHY                        |
+-------------------+-----------------------------------------------------+
| Role / Entity     | Security Context & Access Boundaries                |
+-------------------+-----------------------------------------------------+
| `PLATFORM_ADMIN`  | Global system management, tenant verification,      |
|                   | platform audits. No direct tenant membership.       |
|                   |                                                     |
| `TENANT_ADMIN`    | Full administrative authority over a specific tenant|
|                   | workspace, member invitations, and team settings.   |
|                   |                                                     |
| `TENANT_MEMBER`   | Standard operational member within an approved      |
|                   | tenant workspace with read/write access to records. |
|                   |                                                     |
| `DOMAIN_ENTITY`   | Managed records (e.g. recipients, inventory items). |
|                   | NEVER assigned login credentials or auth accounts.  |
+-------------------+-----------------------------------------------------+
```

### 2.1 The Non-User Entity Invariant

Managed domain entities (such as recipients, community contacts, inventory items, or external partners) are domain data models. They must **never** be created inside authentication identity tables or provisioned with login credentials.

---

## 3. Tenant Verification & Lifecycle State Machine

Tenant workspaces progress through a deterministic verification lifecycle:

```mermaid
stateDiagram-v2
    [*] --> DRAFT : User Registration
    DRAFT --> PENDING : Submit Documentation
    PENDING --> VERIFIED : Admin Approval
    PENDING --> REJECTED : Admin Rejection (with Reason)
    REJECTED --> PENDING : Resubmission
    VERIFIED --> SUSPENDED : Compliance Action
    SUSPENDED --> VERIFIED : Reinstatement
```

### 3.1 Verification State Enforcement Rules

1. **DRAFT / PENDING:** Workspace members have restricted access and are routed exclusively to onboarding and status monitoring views.
2. **VERIFIED:** Workspace members have full operational access to feature modules, data registries, and team workflows.
3. **REJECTED:** Members are presented with structured rejection feedback and an interactive resubmission workflow.

---

## 4. Software Architecture & Layered Pipelines

The application follows a clean 4-tier layered architecture:

```
+-------------------------------------------------------------------------+
|                      FOUR-TIER SYSTEM ARCHITECTURE                      |
+-------------------+-----------------------------------------------------+
| 1. Presentation   | Next.js App Router, Server Components, Leaf Client  |
|    Layer          | Components, Tailwind CSS v4, Tabler Iconography.    |
|                   |                                                     |
| 2. API Gateway &  | REST API Route Handlers (`app/api/*`), Session Auth |
|    Route Handlers | Validation, Zod Payload Parsing, Status Mapping.    |
|                   |                                                     |
| 3. Domain Service | Business logic encapsulation, audit logging,        |
|    Layer          | cross-service orchestration, custom error classes.  |
|                   |                                                     |
| 4. Data Storage   | PostgreSQL Database, Row-Level Security (RLS),      |
|    & Cache Layer  | Stored Procedures (RPCs), Private Storage Buckets.  |
+-------------------+-----------------------------------------------------+
```

---

## 5. Domain Modeling & Schema Integrity Standards

All database schemas adhere to strict relational integrity principles:

```
+-------------------------------------------------------------------------+
|                       DATABASE INTEGRITY STANDARDS                      |
+-------------------+-----------------------------------------------------+
| Invariant         | Implementation Requirement                          |
+-------------------+-----------------------------------------------------+
| Primary Keys      | UUIDv4 (`gen_random_uuid()`) primary keys on all    |
|                   | operational relational tables.                      |
|                   |                                                     |
| Timestamps        | Mandatory `created_at` and `updated_at` with UTC    |
|                   | timezone (`TIMESTAMPTZ DEFAULT now()`).             |
|                   |                                                     |
| Foreign Keys      | Explicit `ON DELETE RESTRICT` or `ON DELETE CASCADE`|
|                   | on all relational foreign key constraints.          |
|                   |                                                     |
| Tenant Indexing   | Composite indexes on `(tenant_id, created_at DESC)`  |
|                   | and filtered lookups for sub-millisecond queries.   |
+-------------------+-----------------------------------------------------+
```

---

## 6. Service Layer Design Patterns

Domain services encapsulate business operations, keeping route handlers thin:

```typescript
// Standard Service Function Contract
export async function executeDomainOperation<TInput, TOutput>(
  tenantId: string,
  userId: string,
  input: TInput,
): Promise<TOutput> {
  // 1. Input Validation
  const validated = InputSchema.parse(input);

  // 2. Authorization & Tenant Security Check
  await verifyTenantAccess(tenantId, userId);

  // 3. Database Execution via Admin Client or RPC
  const result = await executeDatabaseMutation(tenantId, validated);

  // 4. Return Strongly-Typed Output
  return result;
}
```

---

## 7. Client State & Query Management Standards

The frontend leverages TanStack Query for asynchronous server state synchronization:

```
+-------------------------------------------------------------------------+
|                      STATE MANAGEMENT SPECIFICATION                     |
+-------------------+-----------------------------------------------------+
| State Type        | Architectural Solution                              |
+-------------------+-----------------------------------------------------+
| Server Cache      | TanStack Query (`useQuery`, `useMutation`) with     |
|                   | hierarchical key factories and optimistic updates.  |
|                   |                                                     |
| URL Search Params | Browser query strings for active filters, search    |
|                   | queries, pagination offsets, and modal dialogs.     |
|                   |                                                     |
| Ephemeral Form    | Local component React `useState` or lightweight     |
|                   | `react-hook-form` with Zod resolver schemas.        |
+-------------------+-----------------------------------------------------+
```

---

## 8. Form Validation & Data Sanitization Rules

1. **Strict Zod Parsing:** All API route handlers must validate incoming JSON payloads with explicit Zod schemas before invoking services.
2. **String Sanitization:** Text inputs must be trimmed and stripped of dangerous executable control characters.
3. **Numeric Bounds:** All numeric fields (e.g. quantities, capacities) must define explicit minimum and maximum boundary checks.

---

## 9. Error Handling & Exception Architecture

All application layers utilize typed custom errors with explicit HTTP mapping:

```typescript
export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number = 500,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super("VALIDATION_ERROR", message, 400, details);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = "Resource not found.") {
    super("NOT_FOUND", message, 404);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = "Access denied.") {
    super("FORBIDDEN", message, 403);
  }
}
```

---

## 10. Security Invariants & Defense-in-Depth

1. **Row-Level Security (RLS):** All multi-tenant tables must enable RLS with policies enforcing `tenant_id = auth_tenant_id()`.
2. **Storage Isolation:** Private object storage buckets must enforce parameterized path patterns `${tenantId}/${userId}/${filename}`.
3. **Secret Isolation:** Elevated server secrets (`SERVICE_ROLE_KEY`) must never be referenced in browser bundles.

---

## 11. Performance Benchmarks & Latency Budgets

```
+-------------------------------------------------------------------------+
|                       SYSTEM PERFORMANCE BUDGETS                        |
+-------------------+---------------+-------------------------------------+
| Operation Class   | Target Budget | Optimization Strategy               |
+-------------------+---------------+-------------------------------------+
| List Query Fetch  | `< 100ms`     | B-tree composite indexing           |
| Mutation Write    | `< 200ms`     | Single atomic stored procedure      |
| Client Page Load  | `< 1.2s`      | React Server Components streaming   |
| Search Autocomplete| `< 50ms`     | Client debouncing + indexed search  |
+-------------------+---------------+-------------------------------------+
```

---

## 12. Domain Boundary & Subdomain Decomposition

1. **Identity & Access Management:** Manages user authentication, password resets, session tokens, and security contexts.
2. **Tenant Lifecycle & Organization:** Manages tenant registration, onboarding status, proof submissions, and verification workflows.
3. **Team Membership & Collaboration:** Manages cryptographic invitation tokens, team role assignments, and member directories.
4. **Entity Registries & Records:** Manages domain-specific records, deduplication algorithms, and audit histories.

---

## 13. Cross-Cutting Security & Authorization Matrix

| Access Attempt                        | Expected Outcome      | Enforcing Mechanism         |
| :------------------------------------ | :-------------------- | :-------------------------- |
| Unauthenticated user to private API   | HTTP 401 Unauthorized | API Middleware Guard        |
| Tenant A user reading Tenant B data   | 0 rows returned       | Database Row-Level Security |
| Tenant Member attempting Admin action | HTTP 403 Forbidden    | RBAC Service & DB Trigger   |
| Arbitrary role escalation             | Transaction Rollback  | Database Check Trigger      |

---

## 14. Idempotency & Concurrent Mutation Resolution

1. **Idempotent Token Requests:** Sensitive operations (such as token claims or status updates) must be idempotent.
2. **Optimistic Concurrency:** High-concurrency record mutations must check `updated_at` timestamps or version counters before applying writes.

---

## 15. Event-Driven Notifications & Communication Protocols

1. **Transactional Email Handlers:** Asynchronous emails (invitations, verifications) must be triggered after database mutations successfully commit.
2. **Graceful Delivery Degradation:** Email dispatch failures must not rollback parent database transactions; errors are logged to structured monitoring.

---

## 16. Data Privacy, Sanitization & Audit Logging

1. **PII Masking in Logs:** Sensitive personal identification records must never be output to standard console logs.
2. **Immutable Audit Trails:** State transitions and critical mutations must write audit records capturing actor ID, timestamp, and previous state.

---

## 17. Feature Flags & Progressive Rollout Architecture

1. **Environment Configuration:** Features under active development must be gated behind environment feature flags.
2. **Zero Incomplete Exits:** Feature flags must cleanly hide incomplete UI elements without causing runtime type errors.

---

## 18. System Resiliency, Circuit Breakers & Fallback Mechanisms

1. **External API Timeouts:** Third-party API calls (e.g. geocoding, email providers) must implement strict 5-second timeout abort controllers.
2. **Fallback UI Banners:** Network degradation must trigger non-blocking inline warning banners allowing manual user retry.

---

## 19. API Design Standards & RESTful Endpoint Conventions

1. **Resource-Oriented URIs:** Use plural nouns for resources (e.g. `/api/items`, `/api/teams/invitations`).
2. **Standard HTTP Methods:** `GET` for reads, `POST` for creations, `PATCH` for partial updates, `DELETE` for removals.
3. **Structured Response Envelopes:** All responses return `{ success: true, data: ... }` or structured error objects.

---

## 20. Data Synchronization & Cache Invalidation

1. **Tag-Based Invalidation:** Invalidate query cache keys hierarchically upon successful mutations.
2. **Optimistic UI Updates:** Provide immediate client feedback with automatic rollback on server error response.

---

## 21. Database Evolution & Schema Migration Lifecycle

1. **Deterministic Numbering:** Migration scripts must use sequential zero-padded timestamps (`YYYYMMDDHHMMSS_name.sql`).
2. **Non-Destructive DDL:** Adding columns must include safe default values or allow NULL during transitional phases.
3. **Automated Schema Generation:** TypeScript interfaces must be regenerated automatically following database migration runs.

---

## 22. Infrastructure Scaling & Compute Management

1. **Stateless API Services:** Ensure all API route handlers are completely stateless and capable of horizontal scaling.
2. **Connection Pooling:** Use connection pooling for database transactions to prevent connection exhaustion under burst traffic.
3. **Static Asset Caching:** Cache static UI bundles, fonts, and images using HTTP cache headers and edge CDNs.

---

## 23. API Rate Limiting & Denial-of-Service Defense

1. **IP-Based Throttling:** Limit unauthenticated endpoints (login, password reset) to 5 requests per minute per IP.
2. **Tenant Throttling:** Enforce rate limits on high-volume mutation endpoints per tenant workspace.

---

## 24. Telemetry, Health Checks & Observability Standards

1. **Health Check Endpoint:** Expose `/api/health` returning system availability, database connectivity, and version metadata.
2. **Error Rate Monitoring:** Log unhandled exceptions to structured error monitoring systems with stack traces and request IDs.
3. **Performance Tracing:** Monitor slow database queries exceeding 500ms for index optimization.

---

## 25. Security Incident Response & Data Integrity Recovery

1. **Session Revocation:** In the event of credential compromise, invalidate active session tokens via the auth management client.
2. **Audit Trail Inspection:** Inspect immutable state audit logs to trace unauthorized mutation attempts and affected records.

---

## 26. Engineering Onboarding & Local Development Setup

1. **Environment Setup:** Copy `.env.example` to `.env.local` with valid backend database URL and service keys.
2. **Dependency Installation:** Run `npm install` to install all locked dependency trees.
3. **Development Server:** Start the local development server with `npm run dev` and access `http://localhost:3000`.

---

## 27. Architectural Decision Record (ADR) Governance

1. **Document Significant Changes:** Architectural modifications, new data patterns, or external service integrations require an ADR entry.
2. **ADR Structure:** Context, Decision, Consequences, Alternatives Considered.

---

## 28. Asynchronous Job Processing & Background Task Patterns

1. **Stateless Handlers:** Background tasks and webhooks must be stateless and idempotent.
2. **Exponential Backoff:** Failed external HTTP operations must implement exponential retry with maximum 3 attempts.

---

## 29. Memory Management & Node.js Runtime Optimization

1. **Stream Large Payloads:** Stream large file uploads and report exports directly to storage to prevent Node.js heap exhaustion.
2. **Connection Reuse:** Reuse initialized Supabase and database connection singletons across serverless invocations.

---

## 30. API Versioning & Backward Compatibility Policy

1. **Non-Breaking Changes:** Adding optional fields or new endpoints is preferred over breaking modifications.
2. **Deprecation Window:** Deprecated API endpoints must provide a minimum 90-day grace period with deprecation warning headers.

---

## 31. Static Code Analysis & Security Linters

1. **Strict TypeScript Config:** Enforce `strict: true`, `noImplicitAny: true`, and `exactOptionalPropertyTypes: true`.
2. **Automated Security Scans:** Run periodic vulnerability audits on third-party dependencies using `npm audit`.

---

## 32. Continuous Integration Workflow Pipeline

```yaml
name: CI Quality Pipeline
on: [push, pull_request]

jobs:
  quality:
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

## 33. Disaster Recovery & Data Loss Prevention Protocols

1. **Automated Point-in-Time Recovery (PITR):** Enable continuous write-ahead log (WAL) archiving for 7-day point-in-time recovery.
2. **Geographic Replication:** Maintain read replicas in secondary regions for disaster resilience.

---

## 34. Incident Post-Mortem & Blameless Review Guidelines

1. **Root Cause Analysis (RCA):** Conduct blameless post-mortem analysis for any production outage or data boundary breach.
2. **Action Item Tracking:** Convert root-cause findings into automated regression test scripts to prevent repeat incidents.

---

## 35. Codebase Sanitization & Temporary Artifact Hygiene

1. **Ephemeral File Cleanup:** Always clean up temporary debug outputs, scratch files, and logs prior to git commits.
2. **No Orphan Schema Definitions:** Ensure that deprecated database interfaces and unused type definitions are pruned cleanly.

---

## 36. Comprehensive Quality Invariants & Operational SLA Checklist

| Quality Dimension    | Standard Requirement              | Verification Method   |
| :------------------- | :-------------------------------- | :-------------------- |
| **Type Safety**      | 100% strict TypeScript, 0 `any`   | `npm run typecheck`   |
| **Code Formatting**  | Clean ESLint compliance           | `npm run lint`        |
| **Build Stability**  | Next.js production build succeeds | `npm run build`       |
| **Tenant Isolation** | 100% database RLS coverage        | Automated test suites |
| **Response Time**    | `< 250ms` 95th percentile         | Performance profiling |

---

## 37. Quality Assurance & Automated Testing Policy

Quality gates are enforced automatically on all branches:

1. **Static Typecheck:** Zero compiler errors allowed (`npm run typecheck`).
2. **Linter Gate:** Zero ESLint warnings or errors allowed (`npm run lint`).
3. **Production Build:** Clean compilation of all application routes (`npm run build`).
4. **Verification Suites:** 100% pass rate across all automated functional test harnesses.

---

## 38. Core Architectural Commandments

1. Always enforce tenant boundary checks at the database layer via Row-Level Security.
2. Never store domain entities inside authentication identity tables.
3. Never bypass TypeScript type checking with `any` or `@ts-ignore`.
4. Always handle all 5 component states across frontend views.
5. Never execute destructive migrations without tested rollback scripts.

---

## 39. Summary Matrix of Non-Negotiable Operational Invariants

| Invariant Area    | Strict Rule                         | Violation Consequence     |
| :---------------- | :---------------------------------- | :------------------------ |
| **Multi-Tenancy** | Isolation by session tenant context | Immediate security reject |
| **Type System**   | Zero compiler type weakening        | CI build pipeline failure |
| **UI Boundaries** | Max 6px radius, 5 states            | Visual audit rejection    |
| **Service Layer** | Business logic in service classes   | Code review rejection     |

---

## 40. System Governance & Documentation Index

| Canonical Document    | Primary Governance Scope            | Enforced File Path     |
| :-------------------- | :---------------------------------- | :--------------------- |
| **`PROJECT.md`**      | System Overview & Governance        | Root `PROJECT.md`      |
| **`ARCHITECTURE.md`** | Topologies, APIs, Service Design    | Root `ARCHITECTURE.md` |
| **`DESIGN.md`**       | UI Tokens, Radius Lock, 5 States    | Root `DESIGN.md`       |
| **`CODE_STYLE.md`**   | TypeScript Strictness & File Rules  | Root `CODE_STYLE.md`   |
| **`TESTING.md`**      | Automated Verification & RLS Matrix | Root `TESTING.md`      |
| **`AGENTS.md`**       | Autonomous Operating Instructions   | Root `AGENTS.md`       |
| **`README.md`**       | Developer Quickstart & Runbook      | Root `README.md`       |

---

_End of `PROJECT.md` — Authoritative Engineering Standards & System Governance Specification._
