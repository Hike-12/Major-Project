# Design System, UI/UX Guidelines & Component Standards

This document establishes the authoritative design tokens, visual aesthetics, component anatomy, layout rules, and interaction patterns for this software platform.

---

## 1. Design System Philosophy & Aesthetic Vision

The platform is designed to deliver a dignified, high-clarity, and accessible user experience suited for enterprise workflows, while retaining a human, organic, and editorial feel for its community-driven logistics.

```
+-------------------------------------------------------------------------+
|                        DESIGN SYSTEM PILLARS                            |
+-----------------------------------+-------------------------------------+
| 1. Two-Tone Background & Texture  | 2. Hierarchical Radius Scale        |
|    - Root canvas is #F7F9FC with  |    - Radius scales from 8px up to   |
|      subtle grain; surfaces are   |      20px for large editorial blocks|
|      #FFFFFF for optical depth.   |      No strict 6px lock.            |
|                                   |                                     |
| 3. Dignified, Organic Rhythm      | 4. Iconographic Consistency         |
|    - Alternate quiet typography   |    - Tabler Icons standard across   |
|      moments with image-heavy and |      all buttons, badges, and cards.|
|      dark sections to break grids.|                                     |
+-------------------+---------------+-------------------------------------+
```

### 1.1 Non-Negotiable Visual Rules

- **Background System:** `#F7F9FC` must be applied across application root views, accompanied by a subtle SVG noise layer (2-4% opacity) for texture.
- **Content Surfaces:** Important content areas use `#FFFFFF` (`bg-card`) with minimal or absent borders to reduce visual confinement.
- **Radius Hierarchy:** Apply rounded corners based on the established scale (e.g., buttons 8px, cards 14px, editorial blocks 20px). Do not default to `rounded-md` everywhere.
- **Iconography Standard:** `@tabler/icons-react` is the sole approved icon library.
- **Semantic Green:** Use green actively to represent flow, connection, successful matches, and movement of resources, not just as a generic accent.

---

## 2. Color Palette & Token Hierarchy

The design system enforces a disciplined color token hierarchy:

```
+-------------------------------------------------------------------------+
|                        COLOR TOKEN SPECIFICATION                        |
+-------------------+---------------------+-------------------------------+
| Token Name        | Hex / CSS Value     | Intended Interface Usage      |
+-------------------+---------------------+-------------------------------+
| `background`      | `#F8F8FF`           | Root canvas & layout body     |
| `card`            | `#FFFFFF`           | Containers, panels, dialogs   |
| `foreground`      | `#0F172A` (Slate 900)| Primary text & headings       |
| `muted-foreground`| `#64748B` (Slate 500)| Helper text, captions, labels |
| `primary`         | `#2563EB` (Blue 600)| Primary actions & active tabs |
| `primary-hover`   | `#1D4ED8` (Blue 700)| Hover state on primary buttons|
| `destructive`     | `#DC2626` (Red 600) | Dangerous / destructive actions|
| `border`          | `#E2E8F0` (Slate 200)| Card dividers & form borders  |
| `ring`            | `#3B82F6` (Blue 500)| Focus outlines & active rings |
+-------------------+---------------------+-------------------------------+
```

---

## 3. Typography Scale & Hierarchy

The typography scale uses a clean sans-serif typeface (`Inter` / system font stack):

```
+-------------------------------------------------------------------------+
|                        TYPOGRAPHY SCALE MATRIX                          |
+-------------------+-------------------+---------------------------------+
| Level / Role      | Tailwind Class    | Pixel Size & Font Weight        |
+-------------------+-------------------+---------------------------------+
| Display Heading   | `text-3xl font-bold` | 30px / Bold (700)            |
| Page Title        | `text-2xl font-bold` | 24px / Bold (700)            |
| Section Header    | `text-lg font-semibold` | 18px / Semi-Bold (600)     |
| Card Header       | `text-base font-semibold` | 16px / Semi-Bold (600)   |
| Body Text         | `text-sm font-normal` | 14px / Regular (400)        |
| Helper / Badge    | `text-xs font-medium` | 12px / Medium (500)         |
+-------------------+-------------------+---------------------------------+
```

---

## 4. Spacing Scale & Layout Grid

1. **Base Grid Unit:** All margins, paddings, and gaps must follow the standard 4px Tailwind spacing multiplier (`p-1` = 4px, `p-2` = 8px, `p-3` = 12px, `p-4` = 16px, `p-6` = 24px, `p-8` = 32px).
2. **Container Padding:** Application views maintain `px-4 py-6` on mobile devices and `px-8 py-8` on desktop monitors.
3. **Card Gap Spacing:** Multi-card grids use `gap-4` or `gap-6` for consistent visual rhythm.

---

## 5. Hierarchical Border Radius Scale

Components use a hierarchical radius system mapped to CSS variables to distinguish element scale. Do not apply a single radius lock universally.

```
+-------------------------------------------------------------------------+
|                        RADIUS HIERARCHY MATRIX                          |
+-------------------+---------------------+-------------------------------+
| UI Element Role   | Tailwind Class      | Target Pixel Scale            |
+-------------------+---------------------+-------------------------------+
| Buttons           | `rounded-md`        | 8px                           |
| Inputs & Icons    | `rounded-lg`        | 10px                          |
| Standard Cards    | `rounded-xl`        | 14px                          |
| Feature Panels    | `rounded-2xl`       | 16px                          |
| Hero Images       | `rounded-3xl`       | 18px                          |
| Editorial Blocks  | `rounded-4xl`       | 20px                          |
| Section Background| `rounded-none`      | 0px (Continuous canvas)       |
+-------------------+---------------------+-------------------------------+
```

```css
/* Scaled properly in globals.css */
:root {
  --radius: 0.5rem; /* Base radius mapped to 8px */
}
```

---

## 6. Tabler Iconography Standards

All system icons must be sourced exclusively from `@tabler/icons-react`:

```
+-------------------------------------------------------------------------+
|                       TABLER ICON USAGE MATRIX                          |
+-------------------+-----------------------------+-----------------------+
| Context / Domain  | Recommended Tabler Icons    | Standard Size (px)    |
+-------------------+-----------------------------+-----------------------+
| Navigation        | `IconLayoutDashboard`,      | 20px (Sidebar)        |
|                   | `IconUsers`, `IconSettings` |                       |
| Primary Actions   | `IconPlus`, `IconCheck`,    | 16px - 18px           |
|                   | `IconUpload`, `IconDownload`|                       |
| Status Badges     | `IconAlertCircle`,          | 14px - 16px           |
|                   | `IconCheckCircle`, `IconX`  |                       |
| Record Operations | `IconEdit`, `IconTrash`,    | 16px - 18px           |
|                   | `IconEye`, `IconSearch`     |                       |
+-------------------+-----------------------------+-----------------------+
```

---

## 7. The Five Mandatory Component Lifecycle States

Every asynchronous view, form, or data container must explicitly render all 5 component states:

```
+-------------------------------------------------------------------------+
|                  FIVE-STATE COMPONENT LIFECYCLE MATRIX                  |
+---+---------------+-----------------------------------------------------+
| 1 | Loading State | Render skeleton placeholders with zero layout shift |
+---+---------------+-----------------------------------------------------+
| 2 | Empty State   | Clean illustration with prominent actionable CTA    |
+---+---------------+-----------------------------------------------------+
| 3 | Error State   | High-contrast alert banner with retry action        |
+---+---------------+-----------------------------------------------------+
| 4 | Success State | Clean data presentation with high-contrast text     |
+---+---------------+-----------------------------------------------------+
| 5 | Disabled State| Reduced opacity (0.6) and click-blocking in-flight  |
+---+---------------+-----------------------------------------------------+
```

### 7.1 State 1: Loading State Implementation

```tsx
export function TableSkeleton() {
  return (
    <div className="space-y-3 p-4">
      <div className="h-8 w-1/3 animate-pulse rounded-md bg-muted" />
      <div className="h-12 w-full animate-pulse rounded-md bg-muted" />
      <div className="h-12 w-full animate-pulse rounded-md bg-muted" />
    </div>
  );
}
```

### 7.2 State 2: Empty State Implementation

```tsx
export function EmptyState({ onAction }: { onAction: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center">
      <IconInbox className="h-12 w-12 text-muted-foreground" />
      <h3 className="mt-4 text-base font-semibold text-foreground">No records found</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Get started by creating your first entry.
      </p>
      <button
        onClick={onAction}
        className="mt-4 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm text-white"
      >
        <IconPlus className="h-4 w-4" /> Create Record
      </button>
    </div>
  );
}
```

### 7.3 State 3: Error State Implementation

```tsx
export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="rounded-md border border-destructive/20 bg-destructive/10 p-4 text-destructive">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <IconAlertCircle className="h-5 w-5" />
          <span className="text-sm font-medium">{message}</span>
        </div>
        <button onClick={onRetry} className="text-sm font-semibold underline">
          Retry
        </button>
      </div>
    </div>
  );
}
```

---

## 8. Form Controls & Validation Layouts

1. **Labels:** Every form control must have a top-aligned label (`text-sm font-medium text-foreground`).
2. **Helper Text:** Muted descriptive text positioned below the input field (`text-xs text-muted-foreground`).
3. **Error Messages:** Inline red error feedback with icon (`text-xs text-destructive flex items-center gap-1`).

---

## 9. Modal Dialogs & Drawer Guidelines

1. **Backdrop:** Semi-transparent dark overlay (`bg-black/50 backdrop-blur-sm`).
2. **Surface:** White card surface (`bg-card rounded-md border border-border shadow-lg`).
3. **Focus Trap:** Keyboard focus must be trapped inside the modal while open; pressing `Escape` closes the modal.

---

## 10. Data Table & Registry Design Standards

1. **Header Row:** Muted background (`bg-muted/50`) with uppercase labels (`text-xs font-semibold text-muted-foreground`).
2. **Row Borders:** Subtle horizontal divider borders (`border-b border-border`).
3. **Hover Feedback:** Subtle hover highlight (`hover:bg-muted/30 transition-colors`).

---

## 11. Dropzone & File Upload Component Standards

1. **Border Style:** Dashed 2px border (`border-2 border-dashed border-border`).
2. **Drag Over State:** Highlight with primary accent (`border-primary bg-primary/5`).
3. **File Preview:** Show filename, size in KB/MB, and remove action button with `IconTrash`.

---

## 12. Toast Notification Design Rules

1. **Success Toast:** Emerald accent with `IconCheck` (`toast.success("Record saved successfully.")`).
2. **Error Toast:** Destructive red accent with `IconAlertCircle` (`toast.error("Failed to save changes.")`).
3. **Auto-Dismiss:** Standard notifications auto-dismiss after 4000ms.

---

## 13. Interactive State Transitions & CSS Animations

1. **Micro-Interactions:** Buttons, dropdowns, and cards transition background and border colors using `transition-all duration-150 ease-in-out`.
2. **Modal Fade-In:** Dialog overlays use subtle opacity fade (`animate-in fade-in duration-200`).
3. **No Jarring Animations:** Avoid distracting bouncy animations; maintain crisp corporate utility.

---

## 14. Autocomplete Search & Dropdown Menu Standards

1. **Floating Container:** Render dropdown results on white surface with elevation (`bg-card border border-border shadow-md rounded-md`).
2. **Keyboard Navigation:** Support `ArrowDown`, `ArrowUp`, and `Enter` key selections.
3. **Empty Results Notice:** Display a clear "No matching items" message when query returns 0 matches.

---

## 15. Tabs, Segmented Controls & Navigation Bars

1. **Active Tab Indicator:** Primary background or bottom indicator line (`border-b-2 border-primary text-primary font-semibold`).
2. **Inactive Tabs:** Muted foreground with hover transition (`text-muted-foreground hover:text-foreground`).
3. **Pill Navigation:** In compact filters, use subtle pill containers (`bg-muted p-1 rounded-md`).

---

## 16. Status Badges & Pill Variant Tokens

```
+-------------------------------------------------------------------------+
|                        STATUS BADGE TOKEN MATRIX                        |
+-------------------+---------------------+-------------------------------+
| Status Variant    | Background & Text   | Intended Usage Context        |
+-------------------+---------------------+-------------------------------+
| `success` / Active| `bg-emerald-50 text-emerald-700 border-emerald-200` |
| `warning` / Pending| `bg-amber-50 text-amber-700 border-amber-200`       |
| `danger` / Inactive| `bg-rose-50 text-rose-700 border-rose-200`          |
| `neutral` / Draft | `bg-slate-100 text-slate-700 border-slate-200`      |
+-------------------+---------------------+-------------------------------+
```

---

## 17. Metric Cards & Statistics KPI Containers

1. **Stat Container:** Card surface (`bg-card border border-border rounded-md p-6`).
2. **Stat Number:** Bold display typography (`text-2xl font-bold text-foreground`).
3. **Stat Label:** Muted descriptive caption (`text-xs font-medium text-muted-foreground uppercase`).
4. **Trend Indicator:** Inline colored badge indicating percentage delta with arrow icon.

---

## 18. Form Stepper & Multi-Step Wizard UI Standards

1. **Step Indicator:** Horizontal progress bar with numbered circles and step labels.
2. **Active Step:** Primary highlighted background with white numeral (`bg-primary text-white`).
3. **Completed Step:** Emerald background with `IconCheck` icon (`bg-emerald-600 text-white`).
4. **Upcoming Step:** Muted border with muted text numeral (`border-border text-muted-foreground`).

---

## 19. Conflict Resolution & Data Comparison Modal Design

1. **Side-by-Side Comparison:** 2-column card view contrasting incoming data against existing records.
2. **Diff Highlighting:** Field differences highlighted with subtle yellow background (`bg-amber-50`).
3. **Explicit User Choices:** Provide clear action buttons: "Cancel & Discard", "Update Existing Record", and "Create as Separate Entry".

---

## 20. Pagination, Filtering & Search Toolbar Design

1. **Search Input:** Left icon `IconSearch` inside clean input container with placeholder text.
2. **Filter Badges:** Active filter chips with remove `IconX` button for rapid clearing.
3. **Pagination Controls:** "Previous" and "Next" buttons with current page count (`Page 1 of 12`).

---

## 21. Drawer & Slide-Over Panel Guidelines

1. **Slide Transition:** Slide in smoothly from right edge (`animate-in slide-in-from-right duration-300`).
2. **Header Bar:** Sticky header with title, subtitle, and close button `IconX`.
3. **Scrollable Body:** Content container scrolls vertically while header and footer remain pinned.

---

## 22. Destructive Action Confirmation Dialogs

1. **Destructive Styling:** Primary action button renders red (`bg-destructive text-white hover:bg-destructive/90`).
2. **Explicit Warning Text:** Clearly explain consequences (e.g. "This action cannot be undone.").
3. **Secondary Cancel:** Clear "Cancel" button with neutral styling (`bg-muted hover:bg-muted/80`).

---

## 23. Accordion & Collapsible Panel Standards

1. **Toggle Header:** Clickable header bar with expanding chevron icon `IconChevronDown`.
2. **Smooth Collapse:** Content container expands with CSS transition (`overflow-hidden transition-all`).

---

## 24. Tooltips & Informational Popovers

1. **Tooltip Styling:** Dark background with high-contrast text (`bg-slate-900 text-white text-xs px-2 py-1 rounded-md`).
2. **Delayed Appearance:** 200ms delay to prevent flickering during quick cursor movement.

---

## 25. Form Field Masking & Format Helpers

1. **Telephone Formatting:** Standardized spacing for international phone numbers.
2. **Date Inputs:** Clear date pickers or masked text fields (`YYYY-MM-DD`).

---

## 26. Skeleton Placeholder Layout Geometry

1. **Pulsing Animation:** Use subtle pulse animation (`animate-pulse bg-muted rounded-md`).
2. **Height Matching:** Ensure skeleton heights match the real rendered content to eliminate layout shift (CLS = 0).

---

## 27. Keyboard Navigation & Focus Management

1. **Logical Tab Index:** Form inputs must follow intuitive left-to-right, top-to-bottom tab order.
2. **Focus Visibility:** Focus rings must always remain visible during keyboard navigation.

---

## 28. Data Density & Compact Mode Standards

1. **Compact Spacing:** Table rows reduce padding from `p-3` to `p-2` in dense operational views.
2. **Truncation with Tooltip:** Long string values truncate cleanly with ellipsis (`truncate`) and reveal full text on hover.

---

## 29. Color Palette Contrast Ratios Matrix

| Element Pair                            | Contrast Ratio | WCAG AA Status  |
| :-------------------------------------- | :------------- | :-------------- |
| Slate 900 Text on Ghost White Canvas    | `14.2:1`       | PASS (Triple A) |
| Blue 600 Button on Ghost White Canvas   | `5.1:1`        | PASS (Double A) |
| Slate 500 Caption on Ghost White Canvas | `4.8:1`        | PASS (Double A) |
| Red 600 Alert on White Card Surface     | `5.6:1`        | PASS (Double A) |

---

## 30. Modal Anatomy & Overlay Backdrop Elevation Rules

1. **Elevation:** Modals utilize `shadow-2xl` with a subtle 1px border (`border-border`).
2. **Backdrop Blur:** Modal backdrops implement `backdrop-blur-sm` for optical separation from underlying content.

---

## 31. CSS Custom Property Token Specifications

```css
:root {
  --background: #f8f8ff;
  --card: #ffffff;
  --foreground: #0f172a;
  --muted-foreground: #64748b;
  --primary: #2563eb;
  --destructive: #dc2626;
  --border: #e2e8f0;
  --radius: 0.375rem;
}
```

---

## 32. Design System Maintenance & Deprecation Policy

1. **Deprecation Notice:** UI components marked for deprecation must provide a 60-day transitional warning.
2. **Automated Codemods:** Maintain automated codemods for updating legacy class patterns.

---

## 33. Design Tokens Integration in Tailwind CSS

1. **Theme Extension:** Reference CSS variables directly within Tailwind theme configs.
2. **Utility Consistency:** Avoid ad-hoc arbitrary values like `p-[13px]` in favor of standard tokens (`p-3`).

---

## 34. Design Tokens Build Verification & Automated Linting

1. **Static AST Analysis:** Automated lint scripts verify that all icons originate from Tabler Icons.
2. **Radius Verification:** CI checks ensure no hardcoded inline `border-radius` styles bypass the 6px maximum lock.

---

## 35. Responsive Breakpoints & Viewport Resilience

```
+-------------------------------------------------------------------------+
|                       RESPONSIVE BREAKPOINT SCALE                       |
+-------------------+-------------------+---------------------------------+
| Breakpoint        | Minimum Width     | Target Device Category          |
+-------------------+-------------------+---------------------------------+
| Mobile (`sm`)     | 640px             | Smartphones (vertical stack)    |
| Tablet (`md`)     | 768px             | Tablets (2-column grids)        |
| Laptop (`lg`)     | 1024px            | Desktop screens (sidebar open)  |
| Desktop (`xl`)    | 1280px            | High-res monitors (max-width)   |
+-------------------+-------------------+---------------------------------+
```

---

## 36. Accessibility (a11y) & WCAG AA Compliance

1. **Contrast Ratio:** Minimum 4.5:1 contrast ratio for all normal body text against backgrounds.
2. **Focus Visibility:** High-contrast focus outline rings (`focus-visible:ring-2 focus-visible:ring-ring`).
3. **Screen Readers:** Explicit `aria-label` attributes on icon-only action buttons.

---

## 37. Print Stylesheets & Document Export Standards

1. **Background Removal:** Print styles remove dark backgrounds (`print:bg-white`).
2. **Hide Navigation:** Navigation bars and action buttons are hidden (`print:hidden`).
3. **Page Breaks:** Prevent awkward table row splitting (`print:break-inside-avoid`).

---

## 38. Public UI Component Export Standards

1. **Atomic Components:** Shared UI atoms (`Button`, `Card`, `Dialog`, `Input`) live in `src/components/ui/`.
2. **Feature Components:** Feature-specific UI components live in their respective feature folders.

---

## 39. Core Design System Commandments

1. Always apply `#F7F9FC` with a subtle noise layer as the application root background.
2. Observe the hierarchical radius scale (e.g., buttons 8px, cards 14px, editorial blocks 20px).
3. Use `@tabler/icons-react` exclusively for all interface iconography.
4. Always handle all 5 component states across asynchronous UI views.
5. Maintain minimum 4.5:1 text contrast for full accessibility compliance.

---

## 40. Component Audit & UI Review Checklist

| Inspection Item       | Standard Specification        | Automated Verification |
| :-------------------- | :---------------------------- | :--------------------- |
| **Canvas Background** | `#F7F9FC` token applied       | CSS style linter       |
| **Border Radius**     | Follows hierarchical UI scale | Tailwind config lock   |
| **Icon Standard**     | Tabler Icons only             | Import AST linter      |
| **State Handling**    | 5 states implemented          | Component code review  |
| **Contrast Ratio**    | WCAG AA 4.5:1 ratio           | Automated a11y audit   |

---

## 41. Design Decision Records Summary

| Decision ID | Design Area        | Adopted Standard                     |
| :---------- | :----------------- | :----------------------------------- |
| **DDR-001** | Background Palette | Light blue-gray (`#F7F9FC`) + noise  |
| **DDR-002** | Geometric Radius   | Hierarchical scale (8px to 20px)     |
| **DDR-003** | Iconography        | Tabler Icons exclusively             |
| **DDR-004** | State Handling     | Mandatory 5-state lifecycle coverage |

---

_End of `DESIGN.md` — Authoritative Design System Specification._
