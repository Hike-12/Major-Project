# DESIGN.md — Design System

## Existing Conventions (from repository inspection)

The project was bootstrapped with `create-next-app` and has the following established conventions:

- **Font:** Geist Sans (`--font-geist-sans`) and Geist Mono (`--font-geist-mono`) via `next/font/google`. Variables injected on `<html>`.
- **Tailwind CSS v4** — configured via CSS (`@import "tailwindcss"`, `@theme inline`) rather than a `tailwind.config.js` file. This is the v4 approach and must be maintained.
- **CSS tokens** (in `app/globals.css`):
  - `--background` / `--color-background`
  - `--foreground` / `--color-foreground`
  - `--font-sans` / `--font-mono`
- **Color mode:** Light and dark mode via `prefers-color-scheme` media query. Light: `#ffffff` bg / `#171717` fg. Dark: `#0a0a0a` bg / `#ededed` fg.
- **Layout:** Root layout uses `min-h-full flex flex-col` on body. Pages extend with flex layout.
- **Path alias:** `@/*` maps to the repo root.

These conventions take priority over any conflicting suggestions below.

---

## Design Principles

- **Consistency above all else**: Consistency across the entire platform matters the most. All layouts, spacing, colors, and components must align perfectly.
- Visually refined, professional, and structured.
- Expressive where appropriate — not boring minimalism, not random decoration.
- Usability first.
- No generic SaaS hero sections, excessive gradients, glow effects, or heavy glassmorphism.

---

## Color

Build on the existing token system. Extend it with additional project tokens in `globals.css` using `@theme inline` as the project grows.

Do not introduce arbitrary or one-off color values. Extend the token set deliberately.


### Surface Hierarchy

Define distinct surface levels using token-based background colors. Agents must not invent their own background or shadow values.

| Level              | Purpose                                              |
|--------------------|------------------------------------------------------|
| Page background    | Outermost layer (--color-background)               |
| Surface            | Cards, panels, containers                            |
| Elevated surface   | Modals, dropdowns, popovers                          |
| Interactive surface| Hover/focus states on clickable areas                |

Elevation is communicated via **background color differences and subtle borders**, not heavy box shadows. Heavy shadows are prohibited.

Specific token values for surface levels are to be defined when the design is implemented, using @theme inline in globals.css.
Token naming convention: follow the existing `--color-*` pattern established by Tailwind v4.

Maintain clear background/surface hierarchy. Do not introduce decorative gradients unless a specific approved requirement calls for them.

---

## Typography

**Base font:** Geist Sans for all body and UI text. Geist Mono for code and monospaced display.

**Type scale (adapt proportionally if conventions diverge):**

| Usage         | Size  |
|---------------|-------|
| Hero heading  | 64px  |
| Subheading    | 18px  |
| Button text   | 16px  |
| Badge text    | 14px  |
| Navbar text   | 16px  |

Do not introduce arbitrary font sizes. Use the Tailwind type scale (which maps to this scale) and extend it only if necessary via `@theme inline`.

---

## Spacing and Grid

Follow the Tailwind v4 spacing scale. Do not invent arbitrary spacing values.

Maintain consistent alignment across sections and responsive layouts. Use the layout conventions established in `layout.tsx` (`min-h-full`, `flex flex-col`).

---

## Border Radius

Radius must be strictly controlled and structural.

- `rounded-md` (0.375rem) is the **absolute maximum** allowed roundness in the project.
- Border radius values **smaller than `rounded-md` are allowed** where appropriate (e.g., `rounded-sm` or `rounded` / default for small elements).
- Do not use `rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-3xl`, or `rounded-full` anywhere.
- *Note:* The theme configuration in `globals.css` maps all larger variables (`--radius-lg`, `--radius-xl`, `--radius-2xl`, `--radius-3xl`) to `--radius` (0.375rem) to compile-lock maximum roundness at the build level.

Every agent working on UI must follow this constraint strictly.
## Components

- Reuse existing components before creating new ones.
- Create reusable components when a visual pattern repeats across two or more places.
- Normalize any external/library components to the project's token system before use.
- Do not use default shadcn or library styling without adapting it to the project's design system.

---

## Icons

**Tabler Icons are the project's standard icon library.** Do not introduce additional icon libraries without explicit approval.

- Use `@tabler/icons-react` for all UI icons.
- Do not mix different icon libraries. Do not use other icon libraries (such as Famicons, Iconsax, or Lucide) without explicit approval.
- Maintain consistent icon style (e.g. outline/filled), stroke weight, size, and alignment throughout all layouts to ensure visual consistency.

## Interaction States

All interactive components must define:

| State      | Requirement                              |
|------------|------------------------------------------|
| `hover`    | Visually distinct, not jarring           |
| `focus`    | Keyboard-visible, accessible             |
| `active`   | Distinct from hover                      |
| `disabled` | Visually muted, non-interactive          |

Do not invent unique interaction behavior for similar component types.

---

## Responsiveness

Layouts must work across breakpoints.

- Do not destroy the grid on smaller screens.
- Do not hide critical functionality because the viewport is small.
- Maintain hierarchy and usability at all breakpoints.

---

## Accessibility

- Use semantic HTML elements.
- Provide labels for all form controls.
- Maintain adequate contrast ratios (WCAG AA minimum).
- Keyboard focus states must be visible.
- Do not sacrifice accessibility for visual style.

---

## Data-Driven Component States

Every component that fetches or depends on server data must handle all relevant states. Do not build only the happy path.

| State       | Requirement                                                               |
|-------------|---------------------------------------------------------------------------|
| `loading`   | Skeleton only — never a blank space or spinner                            |
| `empty`     | Explicit empty state with context-appropriate message                     |
| `error`     | User-facing error message; never expose raw error objects                 |
| `success`   | The actual content                                                        |
| `disabled`  | Where applicable — visually muted, non-interactive                        |

A feature is not complete if it only renders the success state. Loading, empty, and error states are part of the implementation requirement.

---

## Toast / Feedback System

- Meaningful user actions should provide feedback.
- Success, error, and informational states should use the project's toast system where appropriate.
- Toast styling must follow existing design tokens (`bg-card`, `border-border`, `rounded-md`, project accents).
- No multiple toast libraries — use the single project-standard toast system.
- Messages should be concise and actionable.
- Toasts should not replace necessary inline validation or critical persistent information.

---

## Anti-Patterns (Prohibited)

- Decorative gradients and glow effects
- Excessive glassmorphism
- Heavy box shadows without structural purpose
- Random or one-off color values
- Arbitrary spacing values
- Excessive border radius (only `rounded-md` is allowed; no higher values)
- Inconsistent component styles
- Mixed icon libraries or styles
- Generic SaaS hero copy-paste sections
- Decorative elements without semantic or UX purpose
- Visually unrelated UI patterns within the same surface

