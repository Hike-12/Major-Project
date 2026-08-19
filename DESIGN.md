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

- Visually refined, professional, and structured.
- Expressive where appropriate — not boring minimalism, not random decoration.
- Usability first. Consistency second. Decoration third.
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


---

## Border Radius

Radius must be controlled and structural. Use the Tailwind scale — do not mix levels arbitrarily.

| Context                              | Tailwind class      |
|--------------------------------------|---------------------|
| Small controls (inputs, small buttons) | ounded-md      |
| Cards, panels, modals               | ounded-xl        |
| Large surface sections              | ounded-2xl       |
| Pills (badges, status indicators)   | ounded-full      |

Do not apply ounded-3xl or higher to general UI surfaces. ounded-full is reserved for pill-shaped badges and avatar circles only.

Every agent working on UI must use the same level for the same type of element. Inconsistent radius is one of the primary visual drift sources.
## Components

- Reuse existing components before creating new ones.
- Create reusable components when a visual pattern repeats across two or more places.
- Normalize any external/library components to the project's token system before use.
- Do not use default shadcn or library styling without adapting it to the project's design system.

---

## Icons

Use **one** icon library consistently. Preferred options (in order):

1. **Famicons** (primary preference)
2. **Iconsax**

Do not mix icon libraries. Do not use other icon libraries without explicit approval.

Maintain consistent icon style, weight, size, and alignment throughout the application.

---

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


---

## Data-Driven Component States

Every component that fetches or depends on server data must handle all relevant states. Do not build only the happy path.

| State       | Requirement                                                               |
|-------------|---------------------------------------------------------------------------|
| loading   | Skeleton or spinner — never a blank space                                |
| empty     | Explicit empty state with context-appropriate message                     |
| error     | User-facing error message; never expose raw error objects                 |
| success   | The actual content                                                        |
| disabled  | Where applicable — visually muted, non-interactive                        |

A feature is not complete if it only renders the success state. Loading, empty, and error states are part of the implementation requirement.
## Anti-Patterns (Prohibited)

- Decorative gradients and glow effects
- Excessive glassmorphism
- Heavy box shadows without structural purpose
- Random or one-off color values
- Arbitrary spacing values
- Excessive border radius (use controlled, structural radius)
- Inconsistent component styles
- Mixed icon libraries or styles
- Generic SaaS hero copy-paste sections
- Decorative elements without semantic or UX purpose
- Visually unrelated UI patterns within the same surface

