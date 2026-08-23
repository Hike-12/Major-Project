# ResourceBridge Audit Logging Infrastructure

**Document Version:** 1.0.0  
**Status:** Canonical Engineering Guide  
**Module:** `features/audit`

---

## 1. Overview & Core Philosophy

ResourceBridge enforces a centralized, append-only audit logging architecture. The primary objective is to record an immutable, attributable trail of all meaningful state-changing operations across the platform.

```
+-------------------------------------------------------------------------+
|                         AUDIT EVENT LIFECYCLE                           |
+-------------------------------------------------------------------------+
| 1. WHO    | Authenticated Actor (derived server-side from session)       |
| 2. WHAT   | Controlled Action (DOMAIN_VERB identifier)                  |
| 3. WHEN   | Server Timestamp (PostgreSQL now())                         |
| 4. WHERE  | Organization Context (NGO ID, null for platform-wide)       |
| 5. ENTITY | Affected Entity Type & Entity ID                            |
| 6. DETAIL | Structured, sanitized JSONB metadata (no secrets)           |
+-------------------------------------------------------------------------+
```

```mermaid
flowchart TD
    Client["Client / User Action"] --> Route["API Route Handler (app/api/*)"]
    Route --> Guard["Auth Guard (requireAuth / requireNgoUser)"]
    Guard --> Service["Domain Service (features/*/services)"]
    Service --> Mutation["Database Mutation (PostgreSQL)"]
    Mutation --> Audit["Audit Service (features/audit)"]
    Audit --> Sanitize["Metadata Sanitization Engine"]
    Sanitize --> DB[("public.audit_logs (Immutable & RLS-Guarded)")]
```

---

## 2. What Qualifies as an Auditable Action

Audit logs must only capture **meaningful state-changing business operations**:

1. **Authentication:**
   - Account login session validation.
2. **Organization Lifecycle:**
   - NGO registration (`NGO_CREATED`).
   - Verification review submissions and resubmissions (`NGO_RESUBMITTED`, `NGO_UPDATED`).
   - Admin verification approvals, rejections, and suspensions (`NGO_VERIFICATION_APPROVED`, `NGO_VERIFICATION_REJECTED`, `NGO_VERIFICATION_SUSPENDED`).
3. **Team & Membership:**
   - Member invitation creation (`MEMBER_INVITED`).
   - Invitation resend with renewed token (`MEMBER_INVITATION_RESENT`).
   - Invitation cancellation (`MEMBER_INVITATION_CANCELLED`).
   - Cryptographic invitation token acceptance (`MEMBER_INVITATION_ACCEPTED`).
   - Member removal or role modification (`MEMBER_REMOVED`).
4. **Beneficiary Operations:**
   - Beneficiary creation (`BENEFICIARY_CREATED`).
   - Beneficiary record updates (`BENEFICIARY_UPDATED`).
   - Beneficiary deactivation / soft-archival (`BENEFICIARY_DEACTIVATED`).
   - Beneficiary reactivation (`BENEFICIARY_REACTIVATED`).
5. **Donation Operations:**

- Donation creation (`DONATION_CREATED`).
- Donation cancellation (`DONATION_CANCELLED`).
- Automatic donation expiry (`DONATION_EXPIRED`).

6. **Drive Operations:**

- Drive creation (`DRIVE_CREATED`).
- Drive status changes (`DRIVE_STATUS_UPDATED`).
- Volunteer registration (`DRIVE_REGISTRATION_CREATED`).
- Volunteer registration cancellation (`DRIVE_REGISTRATION_CANCELLED`).
- Attendance and volunteer-hour updates (`DRIVE_ATTENDANCE_UPDATED`).

---

## 3. What Does NOT Qualify (Prohibited Logging)

Do **NOT** log the following:

- Passive read operations (`GET` requests, table listing, searches).
- UI navigation, client routing, modal opens, or tab switching.
- Ephemeral client-side state transitions.
- High-frequency keystroke / autocomplete events.
- Health check requests (`/api/health`).

---

## 4. Database Schema: `public.audit_logs`

```sql
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references public.profiles(id) on delete restrict,
  organization_id uuid references public.ngos(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
```

### 4.1 Indexing Strategy

- `idx_audit_logs_actor_user_id`: Fast filtering by actor profile.
- `idx_audit_logs_organization_id`: Tenant-scoped audit queries.
- `idx_audit_logs_created_at`: Chronological timeline sorting (`DESC`).
- `idx_audit_logs_entity`: Target entity lookups (`entity_type`, `entity_id`).
- `idx_audit_logs_org_created`: Composite index for organization timeline queries (`organization_id`, `created_at desc`).

---

## 5. Controlled Naming Conventions

All actions and entities are centralized in [`features/audit/constants/audit-actions.ts`](file:///c:/Users/Lenovo/Desktop/Aliqyaan%20Coding/Major%20Project/project/features/audit/constants/audit-actions.ts).

### 5.1 Action Naming Convention

Actions follow the strict `DOMAIN_VERB` format:

- `USER_LOGIN`
- `NGO_CREATED`
- `NGO_RESUBMITTED`
- `NGO_UPDATED`
- `NGO_VERIFICATION_APPROVED`
- `NGO_VERIFICATION_REJECTED`
- `NGO_VERIFICATION_SUSPENDED`
- `MEMBER_INVITED`
- `MEMBER_INVITATION_RESENT`
- `MEMBER_INVITATION_CANCELLED`
- `MEMBER_INVITATION_ACCEPTED`
- `BENEFICIARY_CREATED`
- `BENEFICIARY_UPDATED`
- `BENEFICIARY_DEACTIVATED`
- `BENEFICIARY_REACTIVATED`
- `DONATION_CREATED`
- `DONATION_CANCELLED`
- `DONATION_EXPIRED`
- `DRIVE_CREATED`
- `DRIVE_STATUS_UPDATED`
- `DRIVE_REGISTRATION_CREATED`
- `DRIVE_REGISTRATION_CANCELLED`
- `DRIVE_ATTENDANCE_UPDATED`

### 5.2 Entity Naming Convention

- `USER`
- `NGO`
- `NGO_MEMBER`
- `NGO_INVITATION`
- `BENEFICIARY`
- `DONATION`
- `DRIVE`
- `DRIVE_REGISTRATION`

---

## 6. Immutability & Database Security

Audit logs are strictly append-only:

1. **Trigger Enforcement:** Database trigger `trg_prevent_audit_logs_mutation` executes `prevent_audit_logs_mutation()` which aborts any `UPDATE` or `DELETE` with a PostgreSQL exception.
2. **Permission Revocation:** `UPDATE` and `DELETE` privileges are revoked on `audit_logs` for `public`, `anon`, and `authenticated`.
3. **Row-Level Security:**
   - Platform Admins can view all audit records via `is_platform_admin()`.
   - Verified NGO members can only view records matching their own `organization_id` via `is_ngo_member(organization_id)`.
   - Direct insertions from untrusted client connections are blocked.

---

## 7. Metadata Sanitization & Prohibited Data

The audit service includes an automated metadata sanitizer ([`sanitizeAuditMetadata`](file:///c:/Users/Lenovo/Desktop/Aliqyaan%20Coding/Major%20Project/project/features/audit/services/audit.service.ts)) that redacts sensitive keys:

- Passwords (`password`, `confirmPassword`)
- Tokens (`token`, `accessToken`, `refreshToken`)
- Secrets & Keys (`secret`, `secretKey`, `apiKey`, `service_role_key`)
- Authorization headers

> [!CAUTION]
> **Never dump full request bodies into audit metadata.** Always specify intentional, structured metadata keys (e.g. `previousStatus`, `newStatus`, `rejectionReason`, `invitedEmail`).

---

## 8. Failure Semantics & Error Handling

- **Non-Strict Mode (Default):** If an audit insertion fails due to an unexpected database condition, the failure is logged to server `stderr` with tag `[AUDIT_ERROR]`, returning `null` without crashing the user's primary workflow.
- **Strict Mode (`strict: true`):** For mission-critical compliance mutations, passing `strict: true` will raise an `AppError("DATABASE_ERROR", ...)` to ensure the parent transaction or handler can respond appropriately.

---

## 9. Developer Guide: How to Add a New Audit Event

When implementing a new feature in a future prompt, follow this standard pattern:

### Step 1: Check or Add Action & Entity Constants

Ensure your action and entity type exist in [`features/audit/constants/audit-actions.ts`](file:///c:/Users/Lenovo/Desktop/Aliqyaan%20Coding/Major%20Project/project/features/audit/constants/audit-actions.ts).

### Step 2: Call the Audit Service from the Domain Service

Call `recordAuditEvent` immediately following the successful database mutation:

```typescript
import {
  recordAuditEvent,
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
} from "@/features/audit";

export async function createReliefDistribution(
  ngoId: string,
  actorUserId: string,
  input: DistributionInput,
) {
  // 1. Perform database mutation
  const { data: record, error } = await admin
    .from("relief_distributions")
    .insert({ ... })
    .select()
    .single();

  if (error || !record) {
    throw new AppError("DATABASE_ERROR", "Failed to create distribution.", 500);
  }

  // 2. Record audit log event
  await recordAuditEvent({
    actorUserId,
    organizationId: ngoId,
    action: AUDIT_ACTIONS.DISTRIBUTION_CREATED,
    entityType: AUDIT_ENTITY_TYPES.DISTRIBUTION,
    entityId: record.id,
    metadata: {
      location: record.location,
      itemCount: record.item_count,
    },
  });

  return record;
}
```

> [!IMPORTANT]
> **Never directly execute `supabase.from("audit_logs").insert(...)` in route handlers.** Always use the centralized `recordAuditEvent` or `auditService.log` from the domain service layer.
