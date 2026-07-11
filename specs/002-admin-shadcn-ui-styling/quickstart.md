# Quickstart & Verification Guide: Centralize Admin Theme & Styling with shadcn/ui

**Feature**: `002-admin-shadcn-ui-styling` | **Date**: 2026-07-09

This guide outlines the validation scenarios to confirm that the admin styling and components have been successfully centralized and modernized using shadcn/ui.

---

## Prerequisites

1. Local Next.js development server running:
   ```bash
   npm run dev
   ```
2. Existing admin user account credentials available for login.

---

## Setup & Dependency Validation

1. Confirm that the required libraries are installed:
   - `clsx`
   - `tailwind-merge`
   - `class-variance-authority`
   - `lucide-react`
   - `@radix-ui/react-slot`
2. Check that the Next.js development server builds successfully with no lint or typescript compile errors:
   ```bash
   npm run build
   ```

---

## Manual Verification Scenarios

### Scenario 1: Admin Sign-In Layout Verification
1. Open the browser and navigate to `/admin/login`.
2. Verify that the login card is rendered using shadcn `Card` styles.
3. Attempt to log in with invalid credentials.
4. Verify that error validation states on inputs and the top banner use the centralized CSS custom properties and standard shadcn UI error styling.

### Scenario 2: Main Shell & Sidebar Check
1. Log in successfully as an admin.
2. Verify that the page loads inside the main admin shell with the responsive sidebar menu on the left.
3. Resize the window to mobile width (<768px).
4. Verify that the sidebar collapses and is toggleable via a hamburger menu button using the shadcn UI Drawer/Sheet primitive.

### Scenario 3: User Roles Table Verification
1. Navigate to the Users page (`/admin/users`).
2. Verify that the table of users is rendered using shadcn/ui `Table` components with clean borders and consistent paddings.
3. Click "Suspend" or "Reactivate" on any user role.
4. Verify that the action still triggers successfully, displays a loading spinner state on the button, and preserves the original functionality.

### Scenario 4: Verification Desk Table Check
1. Navigate to the Verification Desk (`/admin/verification`).
2. Verify that pending applications are rendered in a clean table layout using shadcn/ui.
3. Verify that role badges are colored using centralized CSS styles (e.g. cuisto in orange, driver in blue).
4. Test clicking "Approve" or "Reject" to ensure state transitions operate correctly under the new styles.
