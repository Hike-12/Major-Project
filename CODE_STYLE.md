# Code Style, TypeScript Standards & Engineering Conventions

This document establishes the authoritative coding conventions, TypeScript standards, file architecture limits, naming rules, and patterns for this software platform.

---

## 1. Core Engineering Principles

```
+-------------------------------------------------------------------------+
|                        CODE STYLE ENGINEERING PILLARS                   |
+-----------------------------------+-------------------------------------+
| 1. Strict Type Safety             | 2. The Small File Rule              |
|    - 100% strict TypeScript 5.    |    - Target ~100–300 lines per file.|
|      Zero `any` or `@ts-ignore`.  |      Split files over 400 lines.    |
|                                   |                                     |
| 3. Explicit Public Surfaces       | 4. Separation of Concerns           |
|    - High cohesion, low coupling, |    - UI in components, logic in     |
|      strict feature barrel files. |      services, validation in Zod.   |
+-----------------------------------+-------------------------------------+
```

### 1.1 Non-Negotiable TypeScript Rules

1. **Zero `any` Policy:** Never write `any`, `Record<string, any>`, or implicit `any`. Use `unknown` with type narrowing, generics, or Discriminated Unions.
2. **Zero `@ts-ignore` / `@ts-nocheck`:** Never suppress the TypeScript compiler. If a third-party type is broken, write an explicit module declaration or wrapper function.
3. **Strict Null Checks:** Always handle `null` and `undefined` states explicitly. Never use non-null assertions (`!`) unless guaranteed by preceding invariant assertions.
4. **End-to-End Type Safety:** Ensure database types, Zod schemas, service contracts, API envelopes, and frontend hooks share a single unified type chain.

---

## 2. The Small File Rule (~100–300 Lines)

Files must remain focused, highly cohesive, and easily auditable by both humans and AI agents.

```
+-------------------------------------------------------------------------+
|                         FILE SIZE THRESHOLDS                            |
+-------------------+-------------------+---------------------------------+
| Metric Target     | Line Range        | Required Engineering Action     |
+-------------------+-------------------+---------------------------------+
| Optimal Length    | 100 – 250 lines   | Ideal modular single-purpose    |
| Acceptable Length | 250 – 350 lines   | Permitted for complex services  |
| Review Trigger    | 350 – 400 lines   | Refactoring candidate           |
| Hard Prohibited   | 400+ lines        | MUST split into sub-modules     |
+-------------------+-------------------+---------------------------------+
```

### 2.1 Refactoring Strategies for Large Files

- **Extract UI Sub-Components:** Move dialog bodies, form sections, and table rows into dedicated leaf sub-components.
- **Extract Custom Hooks:** Move complex state, query orchestration, and event handlers into `hooks/use<Feature>.ts`.
- **Extract Pure Helpers:** Move calculations, string formatters, and transforms into pure utility functions in `lib/utils/`.

---

## 3. Universal Naming Conventions

All identifiers across the repository must adhere to consistent casing standards:

```
+-------------------------------------------------------------------------+
|                        NAMING CONVENTION MATRIX                         |
+-------------------+---------------+-------------------------------------+
| Category          | Casing Standard| Concrete Examples                   |
+-------------------+---------------+-------------------------------------+
| React Components  | PascalCase    | `EntityListView.tsx`, `Modal.tsx`   |
| Custom Hooks      | camelCase     | `useAuth.ts`, `useEntityRecords.ts` |
| Domain Services   | camelCase     | `entity.service.ts`                 |
| Zod Schemas       | PascalCase    | `CreateRecordSchema`, `FilterSchema`|
| TypeScript Types  | PascalCase    | `RecordRow`, `UserProfile`          |
| Constants         | UPPER_SNAKE   | `DEFAULT_PAGE_SIZE`, `MAX_RETRIES`  |
| Database Tables   | snake_case    | `tenant_memberships`, `audit_logs`  |
| API Route Dirs    | kebab-case    | `app/api/tenants/[id]/records/`     |
+-------------------+---------------+-------------------------------------+
```

---

## 4. Modular Feature Folder Structure

Code must be grouped by business domain inside `src/features/`:

```
src/features/<feature-name>/
├── components/          # Leaf UI sub-components (< 200 lines each)
│   ├── FeatureListView.tsx
│   └── CreateFeatureModal.tsx
├── hooks/               # Feature-specific TanStack Query hooks
│   └── useFeatureQuery.ts
├── services/            # Pure business logic & database queries
│   └── feature.service.ts
├── schemas/             # Zod validation & runtime schemas
│   └── feature.schema.ts
├── types/               # TypeScript interfaces & domain models
│   └── feature.types.ts
└── index.ts             # Public barrel export surface
```

### 4.1 Explicit Barrel Export Rule

Each feature folder must maintain a single `index.ts` file that explicitly re-exports only its public interface. Internal helper components and intermediate utilities must remain private to the feature module.

---

## 5. Domain Service Implementation Standards

Services encapsulate all business logic, validation guards, and database transactions:

```typescript
import { z } from "zod";
import { AppError, ValidationError } from "@/lib/errors/app-error";
import { CreateItemSchema, type CreateItemInput } from "../schemas/item.schema";
import type { ItemRow } from "../types/item.types";

/**
 * Creates a new item within a tenant workspace.
 */
export async function createItem(
  tenantId: string,
  actorId: string,
  input: CreateItemInput,
): Promise<ItemRow> {
  // 1. Runtime validation
  const parsed = CreateItemSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError("Invalid item input data.", parsed.error.flatten());
  }

  // 2. Perform database mutation
  const { data, error } = await DatabaseClient.from("items")
    .insert({
      tenant_id: tenantId,
      created_by: actorId,
      ...parsed.data,
    })
    .select()
    .single();

  if (error || !data) {
    throw new AppError("DATABASE_ERROR", error?.message ?? "Failed to create item.", 500);
  }

  return data as ItemRow;
}
```

---

## 6. Runtime Schema Validation with Zod

All untrusted inputs (API bodies, query parameters, form payloads) must be validated with Zod:

```typescript
import { z } from "zod";

export const CreateItemSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(100),
  category: z.enum(["EQUIPMENT", "SUPPLIES", "LOGISTICS"]),
  quantity: z.number().int().positive("Quantity must be greater than 0"),
  notes: z.string().trim().max(500).optional(),
});

export type CreateItemInput = z.infer<typeof CreateItemSchema>;
```

---

## 7. TanStack Query Hook Standards

Custom hooks isolate data fetching and cache management from UI components:

```typescript
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ItemRow, CreateItemInput } from "../types/item.types";

export const itemKeys = {
  all: ["items"] as const,
  lists: () => [...itemKeys.all, "list"] as const,
  list: (tenantId: string) => [...itemKeys.lists(), tenantId] as const,
  details: () => [...itemKeys.all, "detail"] as const,
  detail: (id: string) => [...itemKeys.details(), id] as const,
};

export function useItems(tenantId: string) {
  return useQuery({
    queryKey: itemKeys.list(tenantId),
    queryFn: async (): Promise<ItemRow[]> => {
      const res = await fetch(`/api/tenants/${tenantId}/items`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Failed to fetch items.");
      return json.data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}
```

---

## 8. API Route Handler Architecture

API route handlers must remain thin controllers that validate inputs, call services, and format JSON envelopes:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { createItem } from "@/features/items/services/item.service";
import { CreateItemSchema } from "@/features/items/schemas/item.schema";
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

    const body = await req.json();
    const payload = CreateItemSchema.parse(body);

    const result = await createItem(auth.tenantId, auth.user.id, payload);
    return NextResponse.json({ success: true, data: result }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
```

---

## 9. Error Hierarchy & Exception Standards

Use typed domain error classes rather than generic errors:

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
  constructor(message: string = "Requested resource not found.") {
    super("NOT_FOUND", message, 404);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = "Access forbidden.") {
    super("FORBIDDEN", message, 403);
  }
}
```

---

## 10. TypeScript Discriminated Unions & Exhaustiveness Checking

Use discriminated unions for domain state machines with compile-time exhaustiveness:

```typescript
export type AsyncState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; error: Error };

export function assertUnreachable(x: never): never {
  throw new Error(`Unhandled discriminated union case: ${JSON.stringify(x)}`);
}
```

---

## 11. Type Narrowing & Custom Type Guards

```typescript
export interface TenantUser {
  id: string;
  role: "ADMIN" | "MEMBER";
  tenantId: string;
}

export function isTenantAdmin(user: unknown): user is TenantUser & { role: "ADMIN" } {
  return (
    typeof user === "object" &&
    user !== null &&
    "role" in user &&
    (user as TenantUser).role === "ADMIN"
  );
}
```

---

## 12. React Hook Form & Form Controller Patterns

```typescript
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CreateItemSchema, type CreateItemInput } from "../schemas/item.schema";

export function useItemForm() {
  return useForm<CreateItemInput>({
    resolver: zodResolver(CreateItemSchema),
    defaultValues: {
      name: "",
      category: "SUPPLIES",
      quantity: 1,
    },
  });
}
```

---

## 13. Optimistic Mutation Pattern in Custom Hooks

```typescript
export function useCreateItem(tenantId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateItemInput) => {
      const res = await fetch(`/api/tenants/${tenantId}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message);
      return json.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: itemKeys.list(tenantId) });
    },
  });
}
```

---

## 14. Import Ordering & Lint Rules

Imports must follow a deterministic ordering grouped by blank lines:

```typescript
// 1. External Node / React packages
import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { IconPlus, IconTrash } from "@tabler/icons-react";

// 2. Internal core / library modules
import { getAuthContext } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";

// 3. Shared UI kit components
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";

// 4. Feature-local modules
import { itemService } from "../services/item.service";
import type { ItemRow } from "../types/item.types";
```

---

## 15. React 19 Component Standards

1. **Explicit Return Types:** Annotate all helper functions and non-trivial components with return types.
2. **Destructured Props:** Destructure props in function signatures with explicit interface types.
3. **No Default Exports for Utilities:** Use named exports for services, schemas, and utility functions. Default exports are reserved for Next.js route `page.tsx` and `layout.tsx`.

---

## 16. Asynchronous Async/Await Patterns

1. **Zero Raw `.then()` Chaining:** Always use modern `async`/`await` syntax with `try`/`catch` blocks.
2. **Parallel Operations:** Use `Promise.all()` or `Promise.allSettled()` for independent concurrent operations.

---

## 17. Environment Variables & Runtime Configuration

1. **Strict Type Parsing:** Validate environment variables at application startup via a typed config schema.
2. **Zero `process.env` in Client Components:** Never access `process.env` directly in leaf client components.

---

## 18. Structured Logging & PII Sanitization Patterns

1. **No Sensitive Fields in Logs:** Passwords, tokens, and personal identifiers must be stripped before logging.
2. **Structured Log Format:** All logs emit `{ level, timestamp, message, context }` JSON objects.

---

## 19. Unit & Integration Test Code Style

1. **Descriptive Test Blocks:** Use `describe("Feature/Service", () => { it("should perform specific action", ...)})`.
2. **Deterministic Assertions:** Avoid random or time-dependent assertion checks in test suites.

---

## 20. Memory Management & React 19 Effect Cleanups

1. **Mandatory Abort Controllers:** Async `useEffect` hooks must implement `AbortController` cancellation cleanup functions.
2. **Event Listener Cleanups:** Window and document event listeners must be removed on unmount.

---

## 21. Pure Functions & Immutability Standards

1. **Immutable State Updates:** Always use object spread `{ ...prev, key: value }` or array mapping for state updates.
2. **Side-Effect Free Utilities:** Functions in `lib/utils/` must be pure and deterministic.

---

## 22. Defensive Type Invariants & Assertion Helpers

```typescript
export function assertExists<T>(
  value: T | null | undefined,
  message: string = "Expected value to be defined",
): asserts value is T {
  if (value === null || value === undefined) {
    throw new Error(message);
  }
}
```

---

## 23. TypeScript Compiler Options (`tsconfig.json`) Verification

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true
  }
}
```

---

## 24. Continuous Verification in Pre-Commit Hooks

1. **Husky Integration:** Pre-commit hooks run linter and typecheck automatically before allowing git commits.
2. **Automated Fixers:** Use `npm run lint -- --fix` for auto-formatting lint errors.

---

## 25. Clean Code Commandments

1. Never use `any` or `@ts-ignore` to silence type errors.
2. Adhere strictly to the Small File Rule (~100–300 lines).
3. Always validate untrusted input at runtime using Zod schemas.
4. Keep API route handlers thin by encapsulating logic in domain services.
5. Use `@tabler/icons-react` exclusively for iconography.

---

## 26. TypeScript Coding Invariants Matrix

| Area                | Strict Requirement            | Violation Consequence      |
| :------------------ | :---------------------------- | :------------------------- |
| **Type Safety**     | Zero `any` or `@ts-ignore`    | CI compiler rejection      |
| **File Sizes**      | Max 400 lines per file        | Architecture review reject |
| **Validation**      | Runtime Zod schemas           | Security audit failure     |
| **State Mutations** | Pure immutable state patterns | Review rejection           |

---

## 27. Code Review & Quality Gate Checklist

| Inspection Item     | Standard Specification          | Verification Command |
| :------------------ | :------------------------------ | :------------------- |
| **Type Checking**   | Zero TypeScript compiler errors | `npm run typecheck`  |
| **Linting**         | Zero ESLint warnings or errors  | `npm run lint`       |
| **Build Stability** | Next.js production build passes | `npm run build`      |
| **File Sizes**      | No files exceeding 400 lines    | Static AST analyzer  |
| **Icon Standard**   | Tabler Icons exclusively        | AST import linter    |

---

## 28. Public Code Style Glossary & Definitions

1. **Pure Function:** A function that given the same arguments returns the same result without side-effects.
2. **Discriminated Union:** A TypeScript union pattern where each member possesses a shared literal tag field.

---

_End of `CODE_STYLE.md` — Authoritative TypeScript & Code Style Specification._
