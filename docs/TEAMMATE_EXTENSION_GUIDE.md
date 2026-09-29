# ResourceBridge: Teammate Extension Guide & Architecture Runbook

**Version:** 1.0.0 (MVP Foundation Handoff)  
**Target Audience:** Core Engineering Team & Future Contributors  
**Status:** Canonical Reference

---

## 1. Executive System Overview

ResourceBridge is a high-reliability, multi-tenant resource distribution and coordination platform connecting **Donors**, **Verified NGOs**, **Beneficiaries**, **Volunteers**, and **Platform Administrators**.

The platform is designed around strict data isolation, append-only immutable audit logging, privacy-preserving geospatial visualization, and concurrency-safe resource inventory management.

```mermaid
flowchart LR
    A[Donor] -->|Creates| B(Donation)
    B -->|Claims & Intakes| C[NGO Resource]
    C -->|Allocates & Distributes| D[Beneficiary]
    D -->|Updates| E[(Assistance History)]

    C -.->|Audit Trail| F[(Audit Logs)]
    D -.->|Privacy Fuzzing| G[Geospatial Map]
```

---

## 2. Security & Role Architecture

The platform enforces a strict separation between **System Authenticated Users** and **Managed Domain Entities**:

```
+-------------------------------------------------------------------------------+
|                             PLATFORM ROLE MATRIX                              |
+-------------------+-------------------+---------------------------------------+
| Platform Role     | Workspace Scope   | Access Boundaries                     |
+-------------------+-------------------+---------------------------------------+
| `PLATFORM_ADMIN`  | Global            | Platform governance, NGO verification |
|                   |                   | reviews, full system audit oversight. |
|                   |                   | No direct NGO membership.             |
|                   |                   |                                       |
| `USER`            | Verified NGO      | Holds `NGO_ADMIN` role. Full authority|
| (NGO Admin)       | Organization      | over NGO resources, allocations, team |
|                   |                   | invitations, and volunteer reviews.   |
|                   |                   |                                       |
| `USER`            | Verified NGO      | Holds `NGO_MEMBER` role. Operational  |
| (NGO Member)      | Organization      | access to registry and drives. Cannot |
|                   |                   | claim donations or alter team roles.  |
|                   |                   |                                       |
| `USER`            | Public / Donor /  | Can create donations, view active map |
| (General User)    | Volunteer         | layers, join drives as volunteer.     |
|                   |                   | No access to private NGO workspaces.  |
+-------------------+-------------------+---------------------------------------+
```

> [!IMPORTANT]
> **The Non-User Entity Rule:** Beneficiaries, donations, inventory items, and relief drives are **domain entities**. They must **never** be created inside authentication identity tables or provisioned with login credentials.

---

## 3. Core Business Workflows

### A. Donation Claiming & Resource Intake

1. **Creation:** A Donor creates a donation with quantity, category (`FOOD`, `CLOTHES`, `MEDICINES`, etc.), address, coordinates, and validity window. Status is initialized as `ACTIVE`.
2. **Claim:** A verified NGO Admin discovers the active donation and claims it.
   - The PostgreSQL stored procedure `public.claim_donation()` locks the row (`FOR UPDATE`), sets `status = 'CLAIMED'`, and creates a row in `public.donation_claims`.
   - Competing claims by other NGOs fail atomically with `ConflictError`.
3. **Physical Receipt Intake:** When the NGO physically receives the items, the NGO Admin confirms receipt via `public.confirm_donation_receipt()`.
   - The donation transitions to `RECEIVED`.
   - A corresponding record in `public.ngo_resources` is created with `status = 'AVAILABLE'`, preserving the source `donation_id` and `claim_id`.

### B. Beneficiary Allocation & Distribution

1. **Duplicate Check:** When an NGO prepares to allocate assistance, the system calls `public.check_beneficiary_recent_assistance()`.
   - Searches cross-organization distribution records within the last 30 days matching the beneficiary or shared household phone number.
   - If previous assistance is found from another organization, returns a `DUPLICATE_ASSISTANCE_WARNING` prompting explicit supervisor override.
2. **Atomic Quantity Allocation:** The NGO Admin allocates `N` units via `public.allocate_and_distribute_resource()`.
   - Database row is locked (`FOR UPDATE`).
   - Database constraint `ngo_resources_allocated_bounds` asserts `allocated_quantity <= quantity`.
   - Atomically updates inventory (`status = 'PARTIALLY_ALLOCATED'` or `'ALLOCATED'`).
   - Creates a record in `public.resource_allocations` and `public.resource_distributions`.
   - Full lineage is preserved: `Distribution -> Allocation -> Resource -> Donation -> Donor`.

### C. Beneficiary Privacy & Geospatial Masking

1. **Access Isolation:** Beneficiary records are strictly accessible only to their managing NGO staff (`organization_id = user_ngo_id`) and Platform Admins.
2. **Deterministic Coordinate Fuzzing:** Pure utility `fuzzBeneficiaryCoordinates()` hashes the beneficiary ID to offset doorstep coordinates by ~1km in a stable manner.
3. **Address Masking:** `maskBeneficiaryAddress()` replaces exact street/house numbers with `Area: <City>, <State> (Approximate Vicinity)`.

---

## 4. Teammate Extension Blueprints

When building new features, follow these standardized patterns to maintain system coherence.

### Blueprint 1: Adding a New Database Mutation & Stored Procedure

When an operation requires transactional atomicity or role checks:

1. **Create an Idempotent SQL Migration:**

   ```sql
   -- supabase/migrations/YYYYMMDDHHMMSS_feature_name.sql
   create or replace function public.perform_custom_operation(
     p_param text
   ) returns jsonb
   language plpgsql
   security definer
   set search_path = public
   as $$
   declare
     v_ngo_id uuid;
   begin
     if auth.uid() is null then
       raise exception 'Not authenticated' using errcode = '42501';
     end if;

     -- Perform role or tenant assertion
     -- ...

     return jsonb_build_object('success', true);
   end;
   $$;
   ```

2. **Run Migrations & Regenerate Types:**
   ```bash
   node scripts/migrate.mjs
   npm run db:types
   ```

---

### Blueprint 2: Implementing the Domain Service & Audit Logging

Create or update the service in `features/<feature>/services/<feature>.service.ts`:

```typescript
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError, ForbiddenError, ValidationError } from "@/lib/errors";
import { recordAuditEvent, AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from "@/features/audit";
import type { Database } from "@/lib/database.types";

export async function performDomainAction(
  client: SupabaseClient<Database>,
  input: CustomInput,
  actorUserId: string,
  ngoId: string,
) {
  // 1. Invoke atomic RPC or Supabase query
  const { data, error } = await client.rpc("perform_custom_operation", {
    p_param: input.param,
  });

  if (error) {
    throw new AppError("OPERATION_FAILED", error.message, 400);
  }

  // 2. Record immutable audit log
  await recordAuditEvent({
    actorUserId,
    organizationId: ngoId,
    action: AUDIT_ACTIONS.CUSTOM_ACTION,
    entityType: AUDIT_ENTITY_TYPES.CUSTOM_ENTITY,
    entityId: data.id,
    metadata: {
      field: input.param,
    },
  });

  return data;
}
```

---

### Blueprint 3: Creating an API Route Handler

Create the handler under `app/api/<path>/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { handleApiError, ok, unauthorized, forbidden } from "@/lib/api/response";
import { getNgoContext } from "@/features/auth/services/auth.service";
import { performDomainAction } from "@/features/<feature>/services/<feature>.service";
import { CustomSchema } from "@/features/<feature>/schemas/<feature>.schema";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const ngoCtx = await getNgoContext(supabase, user.id);
    if (!ngoCtx || ngoCtx.ngo.verification_status !== "VERIFIED") {
      return forbidden("Verified NGO membership required.");
    }

    const body = await req.json();
    const validated = CustomSchema.parse(body);

    const result = await performDomainAction(supabase, validated, user.id, ngoCtx.ngo.id);

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
```

---

### Blueprint 4: TanStack Query Hook & Cache Invalidation

Create the custom hook in `features/<feature>/hooks/use<Feature>.ts`:

```typescript
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";

export const customKeys = {
  all: ["custom-feature"] as const,
  lists: () => [...customKeys.all, "list"] as const,
  list: (ngoId: string) => [...customKeys.lists(), ngoId] as const,
};

export function useCustomMutation(ngoId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CustomPayload) => {
      const res = await fetch("/api/custom-endpoint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || "Operation failed.");
      return json.data;
    },
    onSuccess: () => {
      toast.success("Operation completed successfully.");
      // Targeted cache invalidation
      void queryClient.invalidateQueries({ queryKey: customKeys.list(ngoId) });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Operation failed.");
    },
  });
}
```

---

## 5. UI & Styling Rules Checklist

1. **Background Token:** `#F7F9FC` applied to application body and root canvases.
2. **Card Surfaces:** Render containers on `#FFFFFF` with subtle border `border-border`.
3. **Radius Tokens:**
   - Buttons & Badges: `rounded-md` (8px)
   - Inputs & Icons: `rounded-lg` (10px)
   - Standard Cards: `rounded-xl` (14px)
   - Modals & Feature Panels: `rounded-2xl` (16px)
4. **Icon Package Standard:** Use `@tabler/icons-react` exclusively. Do not import Lucide, Heroicons, or FontAwesome.
5. **Mandatory 5 UI Component States:** Every view must handle:
   - **Loading:** Subtle skeletons or spinner.
   - **Empty:** Clean empty illustration with actionable CTA.
   - **Error:** High-contrast alert banner with retry trigger.
   - **Success:** High-contrast readable data presentation.
   - **Disabled:** Explicit `opacity-60 cursor-not-allowed` and click-blocking in flight.

---

## 6. Verification & Quality Commands

Always run the full quality gate before submitting code:

```bash
# 1. Typecheck (Strict TypeScript 5 compiler check)
npm run typecheck

# 2. Linter Gate (ESLint check)
npm run lint

# 3. Automated Functional Verification Test Harness
npm run verify

# 4. Production Build Compilation
npm run build
```
