# Platform Flow — Mermaid Diagrams

The flow of requests, authentication and authorization in ResourceBridge.

## 1. Architecture / Request Flow

```mermaid
flowchart LR
    subgraph Client["Browser"]
        UI["React UI"]
        Q["TanStack Query hooks"]
        SB["Supabase client (publishable key)"]
    end

    subgraph Server["Next.js server (security boundary)"]
        R["API routes /api/*"]
        S["Service modules lib/services"]
        SSB["Supabase server client (session cookies)"]
        ADM["Admin client (service-role key) — server-only scripts"]
    end

    subgraph Supabase["Supabase"]
        A["Auth"]
        P["PostgREST /rest/v1 + RPC"]
        PG["PostgreSQL"]
        T["Triggers (handle_new_user, prevent_role_escalation, prevent_verification_self_service)"]
        RL["RLS policies"]
        ST["Storage bucket ngo-verification-proofs (private)"]
    end

    UI --> Q
    Q --> R
    R --> S
    S --> SSB
    SSB --> P
    S -. "create_ngo RPC" .-> P
    P --> PG
    PG -. enforced by .-> RL
    PG -. fired by .-> T
    SB -. auth flows only .-> A
    A --> PG
    ADM -. bypasses RLS .-> P
    ST -. verification proofs .-> PG
```

## 2. Signup, Sign-in and Session Validation

```mermaid
sequenceDiagram
    participant UI as Browser
    participant SB as Supabase client (publishable)
    participant Auth as Supabase Auth
    participant DB as auth.users + trigger
    participant API as Next.js API route
    participant Svc as lib/services/auth
    participant PGR as PostgREST + RLS

    UI->>SB: signUp(email, password)
    SB->>Auth: create user
    Auth->>DB: insert auth.users
    DB->>DB: handle_new_user trigger → profiles(role=NGO)
    Auth-->>UI: session (or confirmation required)

    UI->>SB: signInWithPassword(email, password)
    SB->>Auth: verify credentials
    Auth-->>UI: session token

    UI->>API: GET /api/auth/me (session cookie)
    API->>Svc: getAuthContext()
    Svc->>SB: auth.getUser() → validate session
    Svc->>PGR: select profile, ngo_members (RLS-scoped)
    PGR-->>Svc: profile + NGO context
    Svc-->>API: { user, profile, ngo }
    API-->>UI: { data: { user, profile, ngo } }
```

## 3. NGO Creation (create_ngo RPC)

```mermaid
sequenceDiagram
    participant UI as NGO user
    participant API as Next.js API route
    participant Svc as Service layer
    participant SB as Supabase server client
    participant RPC as create_ngo() (SECURITY DEFINER)
    participant DB as PostgreSQL + RLS

    UI->>API: create NGO request
    API->>Svc: parseBody(Zod) + authorization checks
    Svc->>SB: rpc("create_ngo", {...})
    SB->>RPC: call with user JWT

    Note over RPC: guards: authenticated, not platform admin,<br/>no existing membership, name required
    RPC->>DB: insert ngos (verification_status = PENDING)
    RPC->>DB: insert ngo_members (role = NGO_ADMIN)
    DB-->>RPC: ngos row (atomic)
    RPC-->>Svc: created NGO
    Svc-->>API: NGO result
    API-->>UI: { data: { ngo } }
```

## 4. Authorization Model

```mermaid
flowchart TD
    REQ["API request"]
    AUTH{"getAuthContext()<br/>valid session?"}
    E401["401 UNAUTHENTICATED"]
    PLAT{"profile.role =<br/>PLATFORM_ADMIN?"}
    ADM["requirePlatformAdmin()<br/>platform-admin routes"]
    NGO{"profile.role = NGO<br/>+ NGO membership?"}
    E403A["403 FORBIDDEN"]
    VERIF{"ngo.verification_status<br/>= VERIFIED?"}
    E403B["403 FORBIDDEN (unverified)"]
    MEMBER{"membership.role =<br/>NGO_ADMIN?"}
    OK["Data access via RLS + service layer"]

    REQ --> AUTH
    AUTH -- no --> E401
    AUTH -- yes --> PLAT
    PLAT -- yes --> ADM
    PLAT -- no --> NGO
    NGO -- no --> E403A
    NGO -- yes --> VERIF
    VERIF -- no --> E403B
    VERIF -- yes --> MEMBER
    MEMBER -- yes --> OK
    MEMBER -- no --> OK

    classDef err fill:#fee,stroke:#c00
    class E401,E403A,E403B err
```