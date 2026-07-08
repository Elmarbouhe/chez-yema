# Chez Yema - Core Technical Specification & Source of Truth

**Project State:** Beta Version / Monolith Architecture
**Target System:** 3 Mobile Applications (Client, Cuisto, Driver) + 1 Integrated Web Admin Portal.

---

## 1. Architecture Principles (N-Layer & Clean Code)

The codebase strictly follows an **N-Layer Architecture** pattern tailored for a Next.js App Router monolith, adhering to Clean Code principles (Single Responsibility, Separation of Concerns).

* **Presentation Layer (Controllers):** 
  * *Mobile APIs:* Resides in `src/app/api/*`. Handles HTTP requests, extracts JWTs, parses input via Zod, and returns JSON. Contains **zero** business logic.
  * *Admin Web UI:* Resides in `src/app/(admin)/*`. Handles React Server Components and UI rendering.
* **Business Logic Layer (Services):** Resides in `src/modules/*`. Contains the core rules of the application (e.g., calculating margins, assigning drivers). It is completely decoupled from HTTP request/response objects.
* **Data Access Layer (Repositories):** Resides in `src/db/*`. The exclusive layer for database transactions using Drizzle ORM. The Service layer calls this layer; it never writes raw SQL itself.
* **Centralized Theming Engine:** UI styling is strictly governed by CSS variables defined in a global stylesheet and mapped through Tailwind CSS. Hardcoding hex colors or pixel values in components is forbidden to ensure instant, app-wide theme reskins.

---

## 2. Authentication & RBAC Engine (Additive Roles)

* **Identity Provider:** Supabase Auth (JWT).
* **Additive Role Paradigm:** Roles are not mutually exclusive. They are stored as an array in the user's JWT `app_metadata`.
  * *Default State:* A database trigger automatically assigns `['client']` upon registration.
  * *Admin Seeding:* A backend seeder script injects `['admin']` for system operators.
  * *Upgrades:* When an application is approved, the new role is appended via the Supabase Admin API. A user can hold `['client', 'cuisto', 'driver']` simultaneously.
* **Gateway Validation:** The Next.js `middleware.ts` intercepts all API and Dashboard traffic, decoding the JWT to verify the `app_metadata.roles` array contains the required permission before allowing traffic into the Presentation Layer.

---

## 3. System Workflows & Business Logic

### 3.1 The Client Domain
* **Identity & Lifecycle:** Registers via Email/Phone. Holds the baseline `client` role. Can submit verification documents to request `cuisto` or `driver` status without losing their client capabilities.
* **Dual-Mode Purchasing Engine:**
  * **Order Now Mode:** Immediate consumption. Queries active, in-stock inventory for the current day.
  * **Reserve Mode:** Scheduled ordering. Browses inventory scheduled for the upcoming 3-day window.
* **Catalog Discovery:** Filtered strictly by three indices: `City`, `Cuisto ID`, and `Food Category`.

### 3.2 The Admin Domain
* **Scope of Access:** Internal operators use the Next.js Web App. Evaluates the `admin` role in `app_metadata`.
* **Verification Desk:** Reviews incoming `onboarding_applications`. Triggers the Service Layer to append `cuisto` or `driver` roles and initialize profiles upon approval.

### 3.3 The Cuisto (Chef) Domain
* **Portion Scheduler:** Manages a 72-hour rolling window for instant or scheduled portions.
* **Automated Margin Calculator:** Cuistos submit a `base_price`. The Service Layer applies the platform profit margin formula before saving/displaying the `calculated_price` to clients.
* **The Wallet Ledger:** Bound to a transactional ledger (`cuisto_wallet`). A minimal balance configuration is required to publish inventory or accept orders.

### 3.4 The Driver Domain
* **Geofenced Dispatching:** Orders match the nearest active, available driver profile via coordinates.
* **Physical Settlement Routing:**
  * **Card Paradigm:** Pure logistics. Zero physical capital changes hands.
  * **Cash Paradigm:** Driver pays the cuisto the base price upon kitchen pickup, then collects the final calculated total from the client at drop-off.

---

## 4. Definitive Tech Stack

| Layer | Component | Implementation Strategy |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router) | Serves the Admin UI and the Mobile APIs in one monolith. |
| **Runtime** | Node.js | Underlying server environment for Next.js and background processes. |
| **Language** | TypeScript | Configured with strict compiler parameters across all layers. |
| **Identity/Auth** | Supabase Auth | Manages JWTs and Additive Roles via Custom Claims. |
| **Database** | PostgreSQL | Multi-tenant relational engine hosted securely on Supabase. |
| **Database ORM** | Drizzle ORM | Provides declarative schema tracking and type-safe data access. |
| **Frontend UI** | shadcn/ui + Tailwind CSS v4 | Centralized styling via CSS variables (e.g., `--primary`). |
| **Data Validation**| Zod | Runtime contract schemas used symmetrically for APIs and DB. |

