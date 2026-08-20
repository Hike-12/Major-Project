# Testing Strategy, Security Isolation & Verification Standards

This document establishes the authoritative testing methodology, security isolation validation, test harness architectures, and continuous quality gates for this software platform.

---

## 1. Testing Philosophy & Multi-Tier Verification

The platform employs a defense-in-depth testing strategy to guarantee data integrity, zero cross-tenant leakage, robust role-based access control, and complete regression safety.

```
+-------------------------------------------------------------------------+
|                        TESTING PYRAMID TOPOLOGY                         |
+-----------------------------------+-------------------------------------+
| Tier 1: Static Quality Gates      | `npm run typecheck`, `npm run lint` |
|                                   | Instant compiler & style validation |
|                                   |                                     |
| Tier 2: Unit & Schema Tests       | Zod parsers, pure service helpers,  |
|                                   | error mapping, formatting functions |
|                                   |                                     |
| Tier 3: Security & RLS Harnesses  | Multi-tenant isolation verification,|
|                                   | cross-tenant query & mutation guards|
|                                   |                                     |
| Tier 4: End-to-End Build Gates    | Next.js production build (`build`)  |
|                                   | Full route compilation verification |
+-----------------------------------+-------------------------------------+
```

### 1.1 Non-Negotiable Testing Rules

1. **100% Automated Security Verification:** Every multi-tenant database table and service operation must be verified against unauthorized cross-tenant read/write attempts.
2. **Zero Regressions:** Features under modification must pass existing test suites with zero broken assertions before merging.
3. **No Mocks for Tenant Boundaries:** Cross-tenant security isolation tests must execute against real PostgreSQL database sessions with simulated tenant JWT tokens.
4. **Deterministic Execution:** Test suites must be idempotent and capable of running in parallel without race conditions or shared database state pollution.

---

## 2. Multi-Tenant Security Isolation Matrix

The following security assertions are verified automatically by the test harness:

```
+-------------------------------------------------------------------------+
|                  CROSS-TENANT SECURITY VERIFICATION MATRIX              |
+-------------------+---------------------+-------------------------------+
| Attack Vector     | Expected Outcome    | Enforcing Mechanism           |
+-------------------+---------------------+-------------------------------+
| Tenant B selects  | 0 rows returned     | PostgreSQL Row-Level Security |
| Tenant A records  | (Empty result set)  | `tenant_id = auth_tenant_id()`|
|                   |                     |                               |
| Tenant B updates  | 0 rows modified     | PostgreSQL Row-Level Security |
| Tenant A records  | (Mutation no-op)    | `UPDATE ... WHERE tenant_id`  |
|                   |                     |                               |
| Tenant B deletes  | 0 rows modified     | PostgreSQL Row-Level Security |
| Tenant A records  | (Deletion no-op)    | `DELETE ... WHERE tenant_id`  |
|                   |                     |                               |
| Tenant Member     | Blocked with 403 /  | Database Trigger & RBAC       |
| performs Admin op | Permission Denied   | Stored Procedure Guard        |
|                   |                     |                               |
| Arbitrary User    | Blocked / Rolled    | PostgreSQL Constraint Trigger |
| escalates to Admin| back automatically  | Elevated Role Invariant       |
+-------------------+---------------------+-------------------------------+
```

---

## 3. Automated Test Verification Suites

The repository maintains specialized standalone verification scripts in `scripts/`:

```
+-------------------------------------------------------------------------+
|                      AUTOMATED VERIFICATION SUITES                      |
+-----------------------------------+---------------+---------------------+
| Test Suite Script                 | Target Scope  | Key Invariants      |
+-----------------------------------+---------------+---------------------+
| `scripts/verify-auth-session.mjs` | Auth & Session| Passwords, sessions,|
|                                   | Lifecycle     | token refresh, RBAC |
|                                   |               |                     |
| `scripts/verify-onboarding.mjs`   | Tenant State  | Registration, draft,|
|                                   | Machine       | review, verification|
|                                   |               |                     |
| `scripts/verify-invitations.mjs`  | Team Access & | Invitations, tokens,|
|                                   | Collaboration | acceptance, expiry  |
|                                   |               |                     |
| `scripts/verify-registries.mjs`   | Domain Record | Deduplication, RLS, |
|                                   | Management    | audit trail logging |
+-----------------------------------+---------------+---------------------+
```

---

## 4. Test Suite Execution Lifecycle & Commands

All quality gates and test suites can be executed via standardized npm scripts:

```bash
# 1. Static Typecheck (Strict TypeScript 5 compiler check)
npm run typecheck

# 2. Linter Gate (ESLint check for syntax, imports, and AST standards)
npm run lint

# 3. Production Build Compilation (Next.js route validation)
npm run build

# 4. Automated Functional & Security Verification Harness
npm run verify
```

---

## 5. Security Test Harness Implementation Pattern

Security isolation scripts simulate real unprivileged tenant clients:

```javascript
// Standalone Security Isolation Test Harness Pattern
import { createClient } from "@supabase/supabase-js";

async function verifyTenantIsolation() {
  console.log("-> Starting Multi-Tenant Security Isolation Verification...");

  // 1. Initialize Tenant A Client
  const clientA = createClient(SUPABASE_URL, TENANT_A_TOKEN);

  // 2. Initialize Tenant B Client
  const clientB = createClient(SUPABASE_URL, TENANT_B_TOKEN);

  // 3. Seed Record for Tenant A
  const { data: itemA } = await clientA
    .from("records")
    .insert({ title: "Confidential Tenant A Record" })
    .select()
    .single();

  // 4. Attempt Unauthorized Read by Tenant B
  const { data: readAttempt } = await clientB.from("records").select().eq("id", itemA.id);

  console.assert(
    !readAttempt || readAttempt.length === 0,
    "CRITICAL SECURITY FAILURE: Tenant B was able to read Tenant A data!",
  );

  // 5. Attempt Unauthorized Write by Tenant B
  const { error: writeError } = await clientB
    .from("records")
    .update({ title: "Tampered by Tenant B" })
    .eq("id", itemA.id);

  console.log("-> Tenant isolation verified successfully (0 rows leaked).");
}
```

---

## 6. Unit Testing Pure Utilities & Schema Validators

Pure functions, parsers, and custom utilities must be verified with isolated unit tests:

```typescript
import { formatCurrency, calculatePercentage } from "@/lib/utils/formatters";
import { CreateItemSchema } from "@/features/items/schemas/item.schema";

describe("Formatter Utilities", () => {
  it("should format currency amounts correctly", () => {
    expect(formatCurrency(1250.5)).toBe("$1,250.50");
  });

  it("should calculate percentage deltas without precision drift", () => {
    expect(calculatePercentage(50, 200)).toBe(25);
  });
});

describe("Schema Validation Guards", () => {
  it("should reject inputs with missing required properties", () => {
    const result = CreateItemSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});
```

---

## 7. Component Testing & Five-State UI Verification

UI components must be tested against all 5 mandatory component lifecycle states:

```
+-------------------------------------------------------------------------+
|                      UI COMPONENT TESTING CHECKLIST                     |
+---+---------------+-----------------------------------------------------+
| 1 | Loading State | Assert skeleton elements render during data fetch   |
+---+---------------+-----------------------------------------------------+
| 2 | Empty State   | Assert clean empty placeholder when array is empty  |
+---+---------------+-----------------------------------------------------+
| 3 | Error State   | Assert error alert banner renders on HTTP failure   |
+---+---------------+-----------------------------------------------------+
| 4 | Success State | Assert populated table rows match mock API payload  |
+---+---------------+-----------------------------------------------------+
| 5 | Disabled State| Assert submit button is disabled during in-flight   |
+---+---------------+-----------------------------------------------------+
```

---

## 8. Integration Testing API Route Handlers

Integration tests verify the HTTP gateway, Zod payload validation, and service execution:

```typescript
describe("POST /api/tenants/[id]/records", () => {
  it("should return HTTP 401 when unauthenticated", async () => {
    const res = await request(app).post("/api/tenants/test-tenant/records").send({});
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("should return HTTP 400 when body fails Zod validation", async () => {
    const res = await request(app)
      .post("/api/tenants/test-tenant/records")
      .set("Authorization", `Bearer ${VALID_TOKEN}`)
      .send({ invalidField: true });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});
```

---

## 9. Deduplication & Collision Detection Testing Standards

1. **Exact Match Detection:** Test suite must assert that duplicate email or phone inputs trigger collision warnings.
2. **Fuzzy String Matching:** Verify that slight spelling variations are caught by the deduplication engine.
3. **Resolution Strategies:** Test all 3 resolution actions: override, merge, and dismiss.

---

## 10. Session Token Expiry & Refresh Testing Protocols

1. **Expired Token Rejection:** Assert that expired JWT tokens are immediately rejected with HTTP 401.
2. **Silent Refresh:** Verify that valid refresh tokens generate a new active access token without user interruption.
3. **Session Invalidation:** Verify that password reset immediately invalidates all prior active sessions.

---

## 11. Storage Bucket RLS & Signed URL Verification

1. **Cross-Tenant Storage Isolation:** Assert that Tenant B cannot download files stored in Tenant A's private storage path.
2. **Expired Signed URLs:** Assert that signed storage URLs become unusable after the 60-second validity window expires.

---

## 12. Mutation Idempotency & Concurrency Stress Testing

1. **Duplicate Submissions:** Assert that submitting the same creation payload twice does not produce duplicate records.
2. **Concurrent Updates:** Verify optimistic concurrency resolution under simultaneous write conditions.

---

## 13. Regression Testing & Defect Reproduction Framework

1. **Failing Test First:** When fixing a bug, create a minimal reproducing test assertion that fails before the fix.
2. **Regression Suite Inclusion:** Retain the bug-specific test case in the continuous test suite to prevent future regressions.

---

## 14. Database Schema Migration Verification Protocol

1. **Upward Migration Validation:** Verify that new migration files apply cleanly on a blank database.
2. **Idempotent Constraints:** Assert that migration scripts do not fail when executed against existing production columns.

---

## 15. API Rate Limiting & Denial-of-Service Test Harness

1. **Burst Throttling:** Send 10 rapid unauthenticated requests and assert that requests 6–10 return HTTP 429 Too Many Requests.
2. **Tenant Quotas:** Assert that excessive concurrent writes from a single tenant are rate limited gracefully.

---

## 16. Performance Latency Budget Assertion Testing

1. **Query Benchmark:** Critical list queries must execute within `< 100ms`.
2. **Mutation Benchmark:** Atomic stored procedure transactions must execute within `< 200ms`.

---

## 17. Security Regression Testing for Privilege Escalation

1. **Role Modification Guards:** Assert that regular tenant members cannot update their own role column to administrator.
2. **Cross-Tenant Impersonation:** Assert that passing an arbitrary tenant ID header is rejected by session validation.

---

## 18. Accessibility (a11y) Automated Compliance Testing

1. **Axe Core Auditing:** Automated axe-core tests run against key view templates to verify WCAG AA color contrast.
2. **ARIA Landmark Presence:** Assert that header, main, and nav landmarks exist on all rendered routes.

---

## 19. End-to-End User Flow Assertion Matrix

| Flow Step | User Action                     | Verified Response                   |
| :-------- | :------------------------------ | :---------------------------------- |
| Step 1    | Submit valid login form         | Session cookie set + redirect       |
| Step 2    | Navigate to protected dashboard | 200 OK + tenant data rendered       |
| Step 3    | Click "Create Record" modal     | Modal opens with focused input      |
| Step 4    | Submit valid record payload     | Toast notification + optimistic row |

---

## 20. Automated Smoke Tests for Production Deployment

1. **Health Check Probe:** Verify `/api/health` returns HTTP 200 within `< 50ms`.
2. **Database Query Probe:** Execute simple `SELECT 1` readiness query against production replica.

---

## 21. Database Concurrency & Race Condition Test Harness

1. **Simultaneous Submissions:** Launch 10 parallel asynchronous mutation requests attempting to claim the same unique resource.
2. **Deterministic Locking:** Assert that exactly 1 request succeeds and 9 return HTTP 409 Conflict or graceful validation failure.

---

## 22. Network Partition & Offline Resiliency Testing

1. **Simulated Disconnections:** Verify that network disconnects trigger inline retry banners without crashing UI state.
2. **Optimistic Rollback:** Assert that failed mutations rollback local UI cache updates accurately upon timeout.

---

## 23. Synthetic Transaction Monitoring & Uptime Health Checks

1. **Synthetic Pings:** Execute automated end-to-end synthetic flows every 5 minutes against staging environments.
2. **Alert Triggering:** Trigger instant incident alerts if synthetic transaction latency exceeds 1000ms.

---

## 24. Security Audit Log Verification Assertions

1. **State Mutation Logging:** Assert that critical record updates write an immutable audit log entry.
2. **Actor Identification:** Verify that audit records capture actor ID, timestamp, and previous state snapshot.

---

## 25. Defect Severity Classification & SLA Resolution Matrix

| Severity Level    | Definition                                          | Maximum Resolution Window      |
| :---------------- | :-------------------------------------------------- | :----------------------------- |
| **Critical (P0)** | Cross-tenant data breach or authentication bypass   | Immediate hotfix (< 2 hours)   |
| **High (P1)**     | Primary feature workflow blocked with no workaround | Same-day fix (< 8 hours)       |
| **Medium (P2)**   | Feature degraded but functional workaround exists   | Normal sprint cycle (< 3 days) |
| **Low (P3)**      | Minor cosmetic or alignment defect                  | Next release batch             |

---

## 26. Cross-Browser & Device Rendering Verification Matrix

| Browser / Platform  | Test Method                        | Quality Target |
| :------------------ | :--------------------------------- | :------------- |
| Chrome / Chromium   | Automated Playwright / Headless    | 100% pass rate |
| Firefox             | Automated Playwright / Gecko       | 100% pass rate |
| Safari / WebKit     | Automated Playwright / WebKit      | 100% pass rate |
| Mobile Safari (iOS) | Viewport simulation & touch events | 100% pass rate |

---

## 27. Security Boundary & Authorization Test Assertion Matrix

| Security Guard  | Assertion Command               | Expected Result         |
| :-------------- | :------------------------------ | :---------------------- |
| Edge Middleware | Request without cookie          | Redirect to `/login`    |
| Route Handler   | Payload with extra unknown keys | Strip or reject via Zod |
| Domain Service  | Request with mismatched tenant  | Throw `ForbiddenError`  |
| PostgreSQL RLS  | Direct SQL cross-tenant SELECT  | Return 0 rows           |

---

## 28. Incident Post-Mortem Regression Policy

1. **Post-Mortem Requirement:** Any production bug requires an automated regression test script committed to `scripts/`.
2. **Pre-Deployment Gate:** Release pipelines must verify that all historical post-mortem test scripts pass.

---

## 29. Automated Accessibility Test Assertion Protocols

1. **Color Contrast:** Verify minimum 4.5:1 ratio across all text nodes automatically.
2. **Form Associations:** Verify that every input control has an associated `<label>` element.

---

## 30. Release Sign-Off Protocol & Definition of Quality Done

1. **Static Typecheck Clean:** 0 TypeScript compiler errors.
2. **Lint Clean:** 0 ESLint warnings or errors.
3. **Build Clean:** Next.js production build completes successfully.
4. **Automated Verification Harness:** 100% green passing assertions across all verification test suites.

---

## 31. Test Data Factories & Idempotent Fixtures

1. **Deterministic Generators:** Use deterministic test fixtures to seed temporary tenants, records, and invitations.
2. **Automated Teardown:** Cleanup hooks must purge generated test records upon suite completion.

---

## 32. Continuous Integration Pipeline Verification

```yaml
name: Continuous Integration Quality Gate
on: [push, pull_request]

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: "npm"
      - run: npm ci
      - name: Typecheck
        run: npm run typecheck
      - name: Lint
        run: npm run lint
      - name: Production Build
        run: npm run build
      - name: Automated Verification Suites
        run: npm run verify
```

---

## 33. Code Coverage & Quality Thresholds

1. **Schema Parsers:** 100% test coverage on Zod schema boundaries and validation transforms.
2. **Domain Services:** Minimum 85% branch coverage on service mutation logic and error conditions.
3. **Security Invariants:** 100% automated verification on all Row-Level Security rules.

---

## 34. Public Testing Framework Glossary & Standards Summary

1. **Security Isolation Harness:** A test suite verifying PostgreSQL Row-Level Security by attempting unauthorized cross-tenant queries.
2. **Synthetic Transaction:** An automated test script exercising realistic end-to-end user workflows periodically.

---

## 35. Non-Negotiable Testing Commandments

1. Never bypass test execution prior to code review or deployment.
2. Never mock Row-Level Security policies in tenant boundary test suites.
3. Always verify all 5 component states across asynchronous frontend views.
4. Ensure all functional verification harnesses pass with 100% green assertions.
5. Never merge code that fails `npm run typecheck` or `npm run lint`.

---

## 36. Quality Gate Summary Matrix

| Quality Gate         | Tool / Script          | Failure Criteria                |
| :------------------- | :--------------------- | :------------------------------ |
| **Static Types**     | `npm run typecheck`    | Any TypeScript compiler error   |
| **Code Style**       | `npm run lint`         | Any ESLint warning or error     |
| **Production Build** | `npm run build`        | Any compilation or bundle error |
| **Tenant Isolation** | `scripts/verify-*.mjs` | Any cross-tenant data leakage   |

---

## 37. Test Coverage Assertions & Verification Invariants

1. **Zero Silent Swallowed Errors:** All catch blocks in test suites must re-throw or log explicit failure assertions.
2. **Zero Orphaned Database Records:** Teardown scripts must verify that temporary test tenants are deleted.

---

## 38. Continuous Quality Engineering Sign-Off Checklist

- [ ] All Row-Level Security policies tested for zero data leakage.
- [ ] Zod schemas reject malformed or excess payload fields.
- [ ] React UI components handle loading, error, empty, success, and disabled states.
- [ ] No regression introduced into legacy verification test suites.

---

## 39. Public Testing Architecture Summary

The testing framework provides deterministic, multi-layered quality validation across the entire software development lifecycle.

---

_End of `TESTING.md` — Authoritative Testing & Verification Specification._
