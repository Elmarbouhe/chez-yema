# Research: Centralize Admin Theme & Styling with shadcn/ui

**Feature**: `002-admin-shadcn-ui-styling` | **Date**: 2026-07-09

---

## R1: Tailwind CSS v4 & shadcn/ui Integration Strategy

### Decision
Integrate shadcn/ui component primitives directly in the `components/ui/` directory, customized to compile under Tailwind CSS v4. Since Tailwind v4 does not use a `tailwind.config.js` file, we will define all shadcn CSS variables directly in `app/globals.css` and map them using Tailwind v4 `@theme` directives.

We will install the required support libraries:
- `clsx` and `tailwind-merge` for the `cn` helper.
- `class-variance-authority` (CVA) for button and badge variants.
- `lucide-react` for standard UI icons (replacing emojis in navigation/buttons).
- `@radix-ui/react-slot` to support the `asChild` prop on shadcn buttons.

### Rationale
- Standardizing on standard shadcn/ui primitives satisfies the project constitution (Principle VI: "Component libraries MUST use `shadcn/ui` primitives").
- Using `components/ui/` makes these primitives reusable across the entire codebase (including the client facing surfaces if they migrate to web).
- Tailwind v4 handles theme extensions natively via the CSS `@theme` directive, removing the need for a legacy `tailwind.config.js` file.

### Alternatives Considered
| Alternative | Rejected Because |
|---|---|
| Hand-written Tailwind classes in page files | Violates the constitution requirement to use shadcn/ui component primitives. |
| Use Tailwind CSS v3 setup | Downgrading Tailwind from v4 is backward-incompatible and goes against current workspace configuration. |

---

## R2: Theme Centralization & Color Tokens Mapping

### Decision
Centralize all design variables inside `app/globals.css` utilizing standard shadcn color tokens, mapping them to Tailwind CSS variables. The primary brand color (`#e05b1a` orange) will be set as the `--primary` token.
Since the admin panel currently uses a dark aesthetic, we will define:
- Standard theme variables for light and dark modes.
- Enforce the `.dark` class or `color-scheme: dark` at the admin root layout so it renders in dark theme by default, matching the current look while supporting future toggling.

### Rationale
- Keeps colors and visual properties out of local component code.
- Ensures all components automatically adapt to light/dark themes.
- Prevents hardcoding of raw hex codes.

### Alternatives Considered
| Alternative | Rejected Because |
|---|---|
| Separate `admin-theme.css` | Harder to maintain and goes against centralized theme architecture specified in Constitution Principle VI. |
| Keep inline/local style definitions | Directly violates Constitution Principle VI ("Hardcoding hex colors, RGB values, or pixel values directly in components is forbidden"). |

---

## R3: Component Architecture and Refactoring

### Decision
Create core shadcn UI components:
- `components/ui/table.tsx`
- `components/ui/button.tsx`
- `components/ui/badge.tsx`
- `components/ui/card.tsx`
- `components/ui/input.tsx`
- `components/ui/label.tsx`
- `components/ui/alert.tsx`

We will then refactor the existing page and feature layouts to consume these primitives.

### Rationale
- Creating these primitives in `components/ui` provides a clean foundation.
- Decouples feature code (like `user-roles-table.tsx` and `verification-table.tsx`) from component structure styling.

### Alternatives Considered
| Alternative | Rejected Because |
|---|---|
| Inlining style utility classes in tables | Reduces reusability and results in bloated JSX code. |
