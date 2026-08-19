# PROJECT.md — Product Source of Truth

## Purpose

A centralized NGO resource management and coordination platform.

The platform improves how NGOs manage beneficiaries, volunteers, donations/resources, and resource allocation, while improving transparency and reducing unnecessary duplication of assistance.

---

## Official Objectives

1. Develop a centralized platform connecting NGOs, volunteers, beneficiaries, and resource donors.
2. Prioritize beneficiaries based on urgency, location, and resource availability.
3. Enable real-time resource sharing between NGOs (SurplusConnect).
4. Provide geospatial analytics for hotspot detection and intervention planning.
5. Maintain transparent tracking of resource allocation and beneficiary assistance.
6. Provide AI-assisted recommendations while keeping final decisions under human control.

Do not invent additional objectives.

---

## Roles

| Role             | Description                                                                 |
|------------------|-----------------------------------------------------------------------------|
| `PLATFORM_ADMIN` | Global access. Reviews NGOs, manages the platform.                          |
| `NGO`            | Belongs to one NGO. Manages beneficiaries, donations, resources, activities.|
| `VOLUNTEER`      | Independent platform user. Discovers and joins NGO activities.              |
| `BENEFICIARY`    | Global platform entity. Can receive assistance from multiple NGOs.          |

**Constraints:**
- A user belongs to at most **one** NGO.
- NGO users have equal permissions within their NGO. No sub-roles at this stage.
- Volunteers are not permanently owned by any NGO.
- Beneficiaries have their own accounts and can log in.

---

## NGO Flow

1. Anyone may register an NGO. The registrant becomes its first member.
2. NGO enters `PENDING` state on registration.
3. Platform Admin reviews and sets state to `APPROVED`, `REJECTED`, or `SUSPENDED`.
4. Approved NGOs can operate. Rejected/Suspended NGOs cannot.
5. NGO users can add/invite additional members.
6. AI may assist review but **must never make the final approval/rejection decision**.

**NGO statuses:** `PENDING` | `APPROVED` | `REJECTED` | `SUSPENDED`

---

## Volunteer Flow

1. Anyone may register as a volunteer.
2. NGOs create volunteer activities (food distribution, donation pickup, awareness campaigns, etc.).
3. When creating an activity, NGOs choose: auto-accept or manual approval of volunteer registrations.
4. Volunteers discover and register for relevant activities.

No permanent NGO-volunteer ownership model.

---

## Beneficiary Flow

1. Only NGO users may create/register beneficiaries.
2. Beneficiaries are **globally unique** platform entities.
3. A beneficiary may receive assistance from multiple NGOs.
4. Beneficiaries can log in and view their own assistance/resource history.
5. **Privacy is a core requirement.** Volunteers and unrelated users must not see sensitive beneficiary information beyond what their role and task require.
6. The platform must support **duplicate/identity detection** to prevent casual re-registration of the same real-world person. The exact mechanism must be designed carefully before implementation.

---

## Resource Scope

**Current scope: food only.**

Do not implement clothing, medicine, educational materials, or other resource categories unless explicitly requested. The conceptual model may be designed cleanly enough to accommodate future resource types, but do not over-engineer that extensibility now.

---

## Donations / SurplusConnect

**There is no Donor platform role.** Any person, restaurant, company, household, or event may submit a food donation without an account.

A donation captures sufficient contact and pickup information for NGOs to act on it.

**Donation lifecycle:**

`AVAILABLE` → `CLAIMED` → `COLLECTED` → `RECEIVED` → `ALLOCATED` → `COMPLETED`

Use the minimum necessary states when implementing. Do not invent workflow complexity.

**Claiming rules:**
- All approved NGOs can see available donations.
- The first valid claim locks the donation to that NGO.
- Claiming means the NGO takes responsibility for collection — not that the donation has been physically collected yet.
- Claims may be released/cancelled per lifecycle rules defined during implementation.

---

## Donation → Resource → Allocation

Keep these concepts distinct:

| Concept        | Meaning                                                                  |
|----------------|--------------------------------------------------------------------------|
| **Donation**   | Food provided by an external donor.                                      |
| **Resource**   | Food received by an NGO, now available for internal management.          |
| **Allocation** | The decision to assign a resource to a beneficiary.                      |

Conceptual flow:

```
Donor → Donation → NGO claims → NGO receives → NGO resource → Allocation → Beneficiary
```

---

## Resource Allocation

When an NGO has available food resources, the platform can recommend a prioritized list of eligible beneficiaries.

**Primary factors:** urgency, location, resource availability.

- The system **recommends**. The NGO makes the final decision.
- AI must never automatically make an irreversible allocation.
- If a beneficiary recently received similar assistance from another NGO, the system should surface a warning. It must **not** hard-block the NGO's decision.

---

## Donation Centres

- NGOs may create and manage multiple physical donation centres.
- Donation centres have physical location data.
- Volunteers and relevant users may discover nearby centres.
- Mapping: **OpenStreetMap** is the primary direction unless explicitly changed.

---

## Geospatial Functionality

Purpose: identify potential intervention hotspots, not merely display markers.

Relevant signals: beneficiary concentration, resource availability/shortage, NGO coverage, geographic distribution.

Introduce geospatial complexity only as current features require it.

---

## AI Principles

- AI is **decision support**, not autonomous authority.
- Preferred provider: **Groq**.
- Keep AI interaction behind an application/service abstraction. The rest of the application must not directly depend on Groq-specific details.
- If deterministic logic is sufficient, use it. Do not add AI simply because the project mentions AI.

---

## Auditability

Audit logging is a **Phase 1 architectural requirement**.

Log meaningful domain events, not every UI interaction. Examples:

- NGO verification and status changes
- NGO suspension/reinstatement
- Important record modifications
- Donation claims and releases
- Resource allocations
- Relevant administrative actions

---


---

## Current Implementation Scope

The official objectives define the full product vision. The current implementation milestone focuses on establishing the platform foundation.

**Do not confuse an official objective with a current implementation requirement.** An agent reading "Enable real-time resource sharing between NGOs (SurplusConnect)" must not build the full SurplusConnect engine. It must implement only what is explicitly listed below.

### First milestone targets

- Landing page
- Authentication (all four roles)
- Role-based access control
- NGO registration and onboarding
- NGO verification workflow (Platform Admin)
- Volunteer registration and onboarding
- Beneficiary registration and onboarding (by NGO users)
- Beneficiary prioritization (initial scoring model)
- Food donation creation (public submission)
- Initial SurplusConnect workflow (NGO claims an available donation)
- Initial database schema and RLS
- Basic role-appropriate dashboards

### Not required for the first milestone

- Advanced AI recommendations
- Advanced GIS / hotspot analysis
- Route optimization
- Automated redistribution
- Complex notification infrastructure
- Advanced analytics
- Full SurplusConnect lifecycle (beyond initial claim workflow)

If a feature is not listed above, do not implement it without explicit approval.
## Scope Control

This is a **college major project**. Scope control is critical.

Do not implement any feature not required by an official objective, the approved scope, or necessary supporting functionality.

### Non-Goals (unless explicitly approved later)

- Generic SaaS platform features
- Chat or social messaging systems
- Unnecessary real-time infrastructure
- Microservice architecture
- Premature ML infrastructure
- Multi-resource support beyond food
- Enterprise RBAC or complex permission systems
- Notification infrastructure beyond what is required
- Unnecessary analytics dashboards
- Unnecessary third-party integrations

