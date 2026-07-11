# Tasks: Centralize Admin Theme & Styling with shadcn/ui

**Input**: Design documents from `/specs/002-admin-shadcn-ui-styling/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: No automated test suites are requested. Only build checks and manual validations are run.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Install supporting utility packages in [package.json](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/package.json)
- [ ] T002 Map shadcn CSS custom properties and Tailwind v4 themes in [app/globals.css](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/globals.css)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core UI component primitives and helper utilities

- [ ] T003 Create `cn` utility function in [lib/utils.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/lib/utils.ts)
- [ ] T004 Create button component primitive in [components/ui/button.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/ui/button.tsx)
- [ ] T005 Create badge component primitive in [components/ui/badge.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/ui/badge.tsx)
- [ ] T006 Create table component primitives in [components/ui/table.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/ui/table.tsx)
- [ ] T007 Create card component primitives in [components/ui/card.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/ui/card.tsx)
- [ ] T008 Create input component primitive in [components/ui/input.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/ui/input.tsx)
- [ ] T009 Create label component primitive in [components/ui/label.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/ui/label.tsx)
- [ ] T010 Create alert component primitives in [components/ui/alert.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/ui/alert.tsx)

**Checkpoint**: Core UI primitives ready. User story styling refactoring can now begin.

---

## Phase 3: User Story 1 - Unified Admin Navigation and Shell (Priority: P1)

**Goal**: Refactor layouts and pages to use unified navigation shell and centralized CSS custom property variables.

**Independent Test**: Verify that the dashboard, users, and verification pages render inside the shared navigation panel layout without layout shifts.

- [ ] T011 [US1] Refactor admin layout navigation shell in [app/admin/(protected)/layout.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/(protected)/layout.tsx)
- [ ] T012 [US1] Delete custom raw admin styling stylesheet [app/admin/(protected)/admin.css](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/(protected)/admin.css)
- [ ] T013 [P] [US1] Remove inline stylesheet and use Tailwind classes in [app/admin/(protected)/dashboard/page.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/(protected)/dashboard/page.tsx)
- [ ] T014 [P] [US1] Remove inline stylesheet and use Tailwind classes in [app/admin/(protected)/users/page.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/(protected)/users/page.tsx)
- [ ] T015 [P] [US1] Remove inline stylesheet and use Tailwind classes in [app/admin/(protected)/verification/page.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/(protected)/verification/page.tsx)

**Checkpoint**: Layout and pages styled via standard Tailwind styles; local stylesheets removed.

---

## Phase 4: User Story 2 - Modernized Verification and User Tables (Priority: P1)

**Goal**: Refactor the custom-styled data grids to use clean, reusable shadcn UI table components.

**Independent Test**: Inspect the DOM to ensure that tables in users and verification desk pages render via shadcn table elements.

- [ ] T016 [US2] Refactor user role matrix component to use shadcn table in [components/user-roles-table.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/user-roles-table.tsx)
- [ ] T017 [US2] Refactor pending applications verification component to use shadcn table in [components/verification-table.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/verification-table.tsx)

**Checkpoint**: Main data components fully upgraded to shadcn UI table, badge, and button components.

---

## Phase 5: User Story 3 - Unified Admin Sign-In Screen (Priority: P2)

**Goal**: Refactor the login interface using card and form component primitives.

**Independent Test**: Navigate to `/admin/login` and verify that the card structure matches the centralized theme.

- [ ] T018 [US3] Refactor admin sign-in container page to use Card in [app/admin/login/page.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/login/page.tsx)
- [ ] T019 [US3] Refactor login form using shadcn form elements in [app/admin/login/LoginForm.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/login/LoginForm.tsx)
- [ ] T020 [US3] Delete custom raw login styling stylesheet [app/admin/login/login.css](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/login/login.css)

**Checkpoint**: All login UI dependencies upgraded and old stylesheets deleted.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Verifications and code cleanups

- [ ] T021 Run `npm run build` to verify compile and typescript correctness
- [ ] T022 Validate manual verification test flows documented in [quickstart.md](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/specs/002-admin-shadcn-ui-styling/quickstart.md)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Setup. Blocks all user stories.
- **User Stories (Phases 3 to 5)**: Depends on Foundational.
  - Phase 3 (US1 - Shell) and Phase 4 (US2 - Tables) can proceed in parallel once Foundation is complete.
  - Phase 5 (US3 - Sign-in) can proceed independently.
- **Polish (Phase 6)**: Depends on all user story completions.

### Parallel Opportunities

- Foundation components creation (T004 through T010) can run in parallel.
- Page utility classes updates (T013, T014, T015) can run in parallel.
- Refactoring `user-roles-table.tsx` and `verification-table.tsx` can run in parallel.
