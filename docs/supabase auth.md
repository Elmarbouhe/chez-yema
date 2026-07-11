1. Web Admin Panel Workflow (Server-Side Cookies)
The admin panel is built with Next.js 16 and uses Server Components and Server Actions to manage auth securely via HTTP-only cookies.

Login Page (app/admin/login/page.tsx & LoginForm.tsx)
The user visits /admin/login.
The form uses React 19's useActionState to handle the submission on the client side while invoking a secure Server Action.
Server Action (app/admin/(protected)/actions.ts)
The signInWithPassword action receives the email and password.
It validates the inputs using Zod.
It calls supabase.auth.signInWithPassword(...) using a server-side Supabase client (lib/supabase/server.ts). This client is configured to automatically write the resulting session into Next.js cookies.
RBAC Check (Admin Only)
After successful Supabase auth, the server action fetches the user's role from the profiles table.
If the user is not an admin, the action forces a sign-out and redirects them away.
If they are an admin, they are redirected to /admin/dashboard.
Route Protection & Session Refresh (proxy.ts)
The Next.js middleware (proxy.ts) acts as a guard for all /admin/* routes.
On every request, it calls updateSession() (from lib/supabase/middleware.ts) which refreshes the Supabase auth cookie to keep the session alive.
It queries getUserRole() from the database to ensure the user still holds the admin role. If not, they are redirected to /unauthorized.
2. Mobile Apps Workflow (Client-Side JWT)
The Client, Chef, and Driver mobile apps are built with React Native/Expo. They do not use Next.js cookies; instead, they interact with Supabase directly and pass tokens to your Next.js APIs.

Direct Supabase Authentication
The mobile app initializes the @supabase/supabase-js SDK natively.
Sign Up: When a user registers, Supabase creates an auth.users record. A Postgres database trigger (supabase/migrations/001_profiles_and_trigger.sql) automatically intercepts this and creates a corresponding row in the profiles table with the default role of 'client'.
Sign In: The app calls supabase.auth.signInWithPassword(...) directly.
Session Storage
The resulting session (containing a JWT access token) is stored securely on the device using expo-secure-store.
Consuming Next.js API Routes
When the mobile app needs to interact with the Next.js backend (e.g., fetching profile data or applying for a role), it attaches the JWT to the request: Authorization: Bearer <access_token>
Backend Token Validation (lib/api/mobile-auth.ts)
The API route (like GET /api/auth/me or POST /api/auth/apply) receives the request.
It passes the request to the getMobileUser() helper.
getMobileUser() extracts the Bearer token and creates a stateless Supabase client (no cookies).
It calls supabase.auth.getUser(token) to validate the JWT cryptographically against Supabase.
If valid, the endpoint proceeds (e.g., fetching the full profile from the profiles table). If invalid, it returns a 401 Unauthorized.
Key Takeaway
Next.js Admin uses lib/supabase/server.ts and lib/supabase/middleware.ts to manage Cookies.
Mobile APIs use lib/api/mobile-auth.ts to validate Bearer Tokens.
Roles (client, chef, driver, admin) are strictly enforced at the database query level for mobile, and at the middleware level for the admin panel.

TO CREATE THE ADMINE
 npx tsx scripts/create_admin.js your-email@example.com YourPassword123!
