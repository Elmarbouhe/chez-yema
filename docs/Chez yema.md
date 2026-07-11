Chez Yema - Workflows & Principal Features

Scope: Beta MVP (Marrakech Launch) Ecosystem: 3 Mobile Apps (Client, Chef, Driver) built with Flutter, and 1 Monolithic Web App/API (Admin & Backend) built with Next.js.

1. The Additive Identity System (RBAC) & Localization

At the core of Chez Yema is an additive Role-Based Access Control (RBAC) system managed via Supabase Auth Custom Access Token Claims hook, combined with a multi-language user preference system.

### DB Schema and Lifecycle Statuses
Role assignments are stored in the append-only `user_roles` table, which maps a `user_id` to a specific role (`client`, `cuisto`, `driver`, `admin`) with a corresponding status state:
- `pending`: Application received and undergoing review.
- `active`: Application approved. Role privileges granted.
- `suspended`: Temporarily disabled by an administrator.
- `rejected`: Application denied. Users may choose to re-apply.

All status transitions are tracked in the append-only `role_audit_log` table.

### Additive JWT Custom Claims Hook
When a user authenticates, Supabase Auth runs our custom PostgreSQL hook `custom_access_token_hook` in the database. This function automatically fetches all **active** roles for the user from `user_roles` and packages them into the JWT claims payload under the `roles` array (e.g., `["client", "cuisto"]`). 

- **Base Role**: Every registering user is automatically granted the active `client` role.
- **Additive Upgrades**: Users can apply for additional roles (`cuisto`, `driver`). When approved, the hook automatically aggregates all active roles into their access token. Suspended or rejected roles are immediately excluded.

### Gateway Proxy Gating
A high-performance reverse proxy (`proxy.ts` / Next.js middleware) parses the JWT claims at the edge without querying the database, blocking requests to `/api/*` and `/admin/*` routes if the required claims are not present.


2. Application Workflows

2.1 The Client Application (Flutter)

The Client app is the consumer-facing storefront focused on discovery and purchasing, targeting both locals and tourists (EN/FR support).

Onboarding: Register via Phone/Email. Complete profile (Name, Default Address).

Discovery & Filtering: The catalog is heavily filtered by City (starting with Marrakech), Chef, and Category. Clients cannot mix dishes from different chefs in a single cart.

Ordering Modes:

Order Now: Browsing food that is already prepared and ready for immediate dispatch today.

Reserve: Browsing food scheduled to be cooked in the upcoming 3-day window. Clients secure their portions in advance.

Checkout: Select delivery address, choose payment method (Cash or Credit Card), and track the order via status updates.

2.2 The Chef (Cuisto) Application (Flutter)

The Chef app is the inventory and supply management tool.

Application Phase: The user fills out an onboarding form, uploads required documents, and waits for Admin approval.

Menu Management: The chef creates dishes. For each dish, they can set a schedule:

Publish portions for today (Order Now).

Schedule portions for Tomorrow, Day+2, or Day+3 (Reserve).

Pricing & Margins: The chef inputs their desired Base Price. The app automatically displays the final Calculated Price (Base Price + Platform Margin) so the chef knows what the client will pay.

Wallet Management: The chef has an in-app wallet ledger. While they can publish dishes to the store freely, incoming orders are locked and hidden. The chef cannot see the order details or accept the job until their wallet is charged and the platform fee is successfully deducted.

2.3 The Driver Application (Flutter)

The Driver app is the logistics and fulfillment engine. The platform is 100% free for drivers; they pay 0 margin to the platform.

Application Phase: Drivers upload documents (License, Vehicle Registration) and await Admin approval.

Availability Toggle: Drivers turn themselves "Online" (available) or "Offline".

Dispatch & Routing: The driver receives nearby order requests based on their current_city and the admin-defined dispatch radius.

Order Lifecycle (State Machine): Accept Order -> Drive to Chef -> Confirm Pickup -> Drive to Client -> Confirm Delivery.

The Cash Flow Protocol:

If Card: The driver just picks up and drops off.

If Cash: The driver pays the chef the Base Price out of their own pocket at pickup. At drop-off, the driver collects the Calculated Price from the client. The driver keeps the difference (which covers their delivery fee), and the platform settles its margin digitally by deducting it from the Chef's wallet.

2.4 The Admin Web Application (Next.js)

The Admin dashboard is the central governance and configuration hub.

Verification Desk: Admins review incoming applications from potential chefs and drivers. They click "Approve" to append the cuisto or driver role to the user's account.

Moderation: Admins can suspend chefs or drivers (toggling is_active to false), instantly locking them out.

Dynamic System Configuration: Admins control the platform's physics dynamically via a configuration dashboard:

Operating Cities: Toggle cities (e.g., Marrakech) ON or OFF. Clients cannot order, and drivers cannot operate, in disabled cities.

Pricing & Margins: Control the PLATFORM_MARGIN_PERCENTAGE applied to chefs' dishes.

Logistics Variables: Define the PRICE_PER_KM for delivery fee calculations and the MAX_DISPATCH_RADIUS_KM to determine how far away a driver can be to receive a ping from a chef.

3. Principal System Features (In Detail)

Feature A: Dual-Mode Purchasing Engine

The system treats inventory not just as items, but as time-bound portions. The database utilizes a 3-day availability matrix. Unsold "Order Now" portions automatically expire at midnight. "Reserve" portions allow chefs to predict demand and buy groceries accurately without food waste.

Feature B: Automated Pricing & Margin Ledger

The platform acts as an invisible middleman. The system configuration holds a dynamic margin (e.g., 15%). The backend strictly separates base_price (Chef's revenue) and calculated_price (Client's cost). This prevents pricing disputes and allows the platform to legally take its cut.

Feature C: The Pay-to-Unlock Wallet Guardrail

To guarantee the platform always collects its revenue on Cash-on-Delivery orders, the system utilizes a strict "Pay-to-Unlock" guardrail mechanism.

When a client places an order, the chef receives a notification. However, the exact details are hidden.

To accept the order, the system must electronically deduct the platform's margin from the chef_wallet.

If the wallet balance is too low, the order remains locked until the chef tops it up.

Feature D: Simplified Dispatch & Status Tracking (MVP)

Order Broadcast: Orders are broadcast to available drivers within the MAX_DISPATCH_RADIUS_KM in the active city. The first to accept claims the route.

Status-Based Tracking: To drastically reduce MVP development time, complex real-time WebSocket GPS telemetry is deferred. Instead, clients track their orders via rigid state changes triggered by the driver app (ACCEPTED, AT_RESTAURANT, PICKED_UP, ON_THE_WAY, DELIVERED).

Feature E: Multi-Language Support (i18n)

To capture both the local market and the heavy tourist demographic in Marrakech, the platform is internationalized from day one.

Supported Languages: French (Primary/Local) and English (Tourist).

UI Localization: Handled natively in Flutter via .arb files and in Next.js via i18n routing.

Notification Routing: The database stores a preferred_language string for each user, ensuring all push notifications, SMS, and emails are delivered in their chosen language.

4. Definitive Tech Stack

Category

Technology/Framework

Purpose

Backend & Admin Web

Next.js (App Router) + Node.js

Monolithic architecture housing both the Admin UI and all mobile API routes (/api/client, /api/chef, /api/driver).

Mobile Applications

Flutter

Single codebase to deploy cross-platform apps for Clients, Chefs, and Drivers.

Language

TypeScript (strict)

End-to-end type safety on the backend.

Identity & Auth

Supabase Auth

Manages JWTs and handles Additive Roles via Custom Claims.

Database

PostgreSQL via Supabase

Scalable relational data storage.

ORM

Drizzle ORM

Schema definition and type-safe database queries.

Data Validation

Zod

Contract validation for API payloads and database inserts.

Admin UI Styling

shadcn/ui + Tailwind CSS v4

Rapid, themeable component building for the Admin dashboard.