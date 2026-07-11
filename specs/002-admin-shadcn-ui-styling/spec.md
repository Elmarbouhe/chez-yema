# Feature Specification: Centralize Admin Theme & Styling with shadcn/ui

**Feature Branch**: `feat/002-admin-shadcn-ui-styling`

**Created**: 2026-07-09

**Status**: Draft

**Input**: User description: "change the ui by shadcn UI and sontralize the style of the app (admin)"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Unified Admin Navigation and Shell (Priority: P1)

Admin users want to navigate the portal through a visually polished, consistent side navigation layout (shell) that aligns with the rest of the application's look and feel, using centralized Tailwind CSS styling.

**Why this priority**: Highly critical as the shell is the entry point for all admin panels. It sets the baseline for the centralization of colors, borders, font weights, and spacing.

**Independent Test**: Verify that all pages in the `/admin/(protected)/*` section load within the exact same shell layout, utilizing unified Tailwind CSS tokens rather than local css files.

**Acceptance Scenarios**:

1. **Given** an authenticated admin user, **When** they view any route under `/admin/(protected)/*`, **Then** they must see a unified sidebar and main layout styled using centralized CSS custom properties.
2. **Given** the sidebar layout, **When** navigating between different tabs (Dashboard, Verification, Users), **Then** active routes are highlighted using the central brand colors, and transition animations are smooth.

---

### User Story 2 - Modernized Verification and User Tables (Priority: P1)

Admin users want to view and manage tables (Users and Verification Desk) styled with standard shadcn/ui component primitives rather than custom raw HTML tables with embedded local styles.

**Why this priority**: Core functional area of the admin panel. Upgrading tables and control components (buttons, badges) ensures standard styling across different lists.

**Independent Test**: Inspect the DOM in the browser developer tools to verify that tables are constructed using shadcn/ui table elements and that no local style tags or custom CSS classes are injected.

**Acceptance Scenarios**:

1. **Given** the Verification Desk page, **When** pending applications are present, **Then** they must be rendered using shadcn/ui Table components with proper paddings, background color, borders, and hover states.
2. **Given** any table control (Approve/Reject buttons, Suspend/Reactivate buttons), **When** clicked, **Then** they must trigger the action and show consistent button designs (shadcn button sizes and colors, plus loading states).

---

### User Story 3 - Unified Admin Sign-In Screen (Priority: P2)

Admin users need to sign in through a modernized login interface styled with shadcn/ui cards and form elements, matching the centralized design language.

**Why this priority**: Visual entry point of the admin section. Upgrading it completes the overall styling overhaul for the admin portal.

**Independent Test**: Navigate to `/admin/login` and verify the layout uses the unified card, label, input, and button styles.

**Acceptance Scenarios**:

1. **Given** the admin login route, **When** the page loads, **Then** the sign-in form is presented inside a centralized shadcn/ui Card component.
2. **Given** a login attempt, **When** validation errors or authentication failures occur, **Then** alert banners and input validation highlights must use standard shadcn/ui feedback colors.

---

### Edge Cases

- **Viewport responsiveness**: How does the sidebar layout handle mobile or tablet viewports? (It must collapse into a mobile drawer/sheet using shadcn/ui `Sheet` or hide gracefully, showing a hamburger menu to toggle visibility).
- **Missing or empty states**: When tables have no records, they should render a beautiful, standard empty-state card using shadcn/ui typography.
- **Server Action pending states**: Action buttons (e.g. Approve, Suspend) must disable and show loading indicators when a transition is active, using shadcn button loading variants.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The admin portal MUST use a centralized Tailwind CSS configuration in `app/globals.css` with standard Shadcn CSS variables for color tokens (primary, background, foreground, border, input, etc.).
- **FR-002**: All inline `<style>` tags in admin pages and components MUST be removed.
- **FR-003**: The admin login page MUST be refactored to use shadcn/ui components (`Card`, `Input`, `Button`, `Label`, `Alert`).
- **FR-004**: The user roles matrix MUST be rendered using shadcn/ui `Table` components and associated badge/button primitives.
- **FR-005**: The verification desk matrix MUST be rendered using shadcn/ui `Table` components and associated badge/button primitives.
- **FR-006**: The admin shell/sidebar layout MUST be refactored to use standard utility styles (or shadcn Sidebar primitives if available) rather than custom layout classes in `admin.css`.

### Key Entities *(include if feature involves data)*

- **AdminTheme**: Represented by CSS custom properties in `app/globals.css` mapping Tailwind v4 tokens to standard shadcn variables.
- **UIComponents**: Standard reusable primitives (Button, Table, Badge, Card, Dialog, Sheet) placed in the `components/ui/` directory.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of custom inline CSS rules (in `<style>` tags) and separate local CSS files (`admin.css`, `login.css`) in the admin section are removed.
- **SC-002**: Responsive shell layout works down to 320px width without horizontal scrolling, with the sidebar collapsing into a menu sheet.
- **SC-003**: Lighthouse/Core Web Vitals scores for Cumulative Layout Shift (CLS) on admin pages remain under 0.1 during component loading/hydration.

## Assumptions

- **A-001**: The Tailwind v4 `@theme` configuration allows map-based or custom property definition that matches shadcn expectations.
- **A-002**: Client-side components from shadcn/ui (like Dialogs or Sheets) use React 19-compatible Radix UI packages already installed or installable.
- **A-003**: The user roles database schema and existing Server Actions in `app/admin/(protected)/users/actions.ts` and `app/admin/(protected)/verification/actions.ts` remain unchanged; only their presentation changes.
