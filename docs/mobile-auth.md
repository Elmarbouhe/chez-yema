# Mobile Auth — Chez Yemma

## API Routes (Next.js — consume from mobile)

These are the actual server routes built in this Next.js app that mobile apps call **after** getting a Supabase access token.

**Base URL (dev):** `http://localhost:3000`  
**Base URL (prod):** `https://your-domain.com`

All routes require:
```
Authorization: Bearer <supabase_access_token>
Content-Type: application/json
```

---

### `GET /api/auth/me`
Returns the current user's full profile and role.

```ts
const res = await fetch(`${BASE_URL}/api/auth/me`, {
  headers: { Authorization: `Bearer ${session.access_token}` },
});
const data = await res.json();
// { id, email, role, full_name, phone, avatar_url, city, created_at }
```

**Responses:**
| Status | Meaning |
|--------|---------|
| 200 | Success — returns profile |
| 401 | Missing or invalid token |
| 404 | Profile row missing (run SQL migration) |

---

### `POST /api/auth/apply`
Client applies to become a chef or driver. Admin must then approve.

```ts
const res = await fetch(`${BASE_URL}/api/auth/apply`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${session.access_token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    role: 'chef',          // or 'driver'
    full_name: 'Jane Doe', // optional
    phone: '+212612345678', // optional
    city: 'Casablanca',    // optional
  }),
});
const data = await res.json();
// { message, applied_for, status: 'pending' }
```

**Responses:**
| Status | Meaning |
|--------|---------|
| 200 | Application received |
| 400 | Invalid body |
| 401 | Missing or invalid token |
| 409 | User already has a non-client role |

---

### `PATCH /api/auth/profile`
Update the authenticated user's own profile fields (name, phone, avatar, city).

```ts
const res = await fetch(`${BASE_URL}/api/auth/profile`, {
  method: 'PATCH',
  headers: {
    Authorization: `Bearer ${session.access_token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    full_name: 'Jane Doe',
    city: 'Marrakech',
  }),
});
const data = await res.json();
// { message, profile: { id, role, full_name, phone, avatar_url, city } }
```

**Responses:**
| Status | Meaning |
|--------|---------|
| 200 | Updated successfully |
| 400 | Invalid fields or no fields provided |
| 401 | Missing or invalid token |
| 404 | Profile not found |

---

## Overview

The three mobile apps (Client, Chef, Driver) use **Supabase Auth directly** via the `@supabase/supabase-js` SDK. No server-side auth code in this Next.js repo is needed for mobile — Supabase handles token issuance natively.

---

## Setup (Mobile — React Native / Expo)

### Install the SDK

```bash
npx expo install @supabase/supabase-js expo-secure-store
```

### Initialize the client

```ts
// lib/supabase.ts (in the mobile app)
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

const ExpoSecureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

export const supabase = createClient(
  'https://mkfyaxgzksthjkaoxvze.supabase.co',
  'YOUR_ANON_KEY',
  {
    auth: {
      storage: ExpoSecureStoreAdapter,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false, // Required for React Native
    },
  },
);
```

---

## Auth Flows

### Sign Up (Email)

```ts
const { data, error } = await supabase.auth.signUp({
  email: 'user@example.com',
  password: 'securepassword',
  options: {
    data: { full_name: 'Jane Doe' }, // Stored in auth.users.raw_user_meta_data
  },
});
// → A profiles row is auto-created by the DB trigger with role = 'client'
```

### Sign In (Email)

```ts
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'securepassword',
});
// data.session.access_token → JWT for API calls
```

### Sign Out

```ts
await supabase.auth.signOut();
```

### Get Current User

```ts
const { data: { user } } = await supabase.auth.getUser();
```

### Listen to Auth State Changes

```ts
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_IN') { /* navigate to home */ }
  if (event === 'SIGNED_OUT') { /* navigate to login */ }
});
```

---

## Calling Next.js API Routes from Mobile

When mobile apps need to call server-side API routes (e.g., for admin actions or complex queries), send the JWT token in the `Authorization` header:

```ts
const { data: { session } } = await supabase.auth.getSession();

const response = await fetch('https://your-admin-domain.com/api/some-endpoint', {
  headers: {
    Authorization: `Bearer ${session?.access_token}`,
    'Content-Type': 'application/json',
  },
});
```

On the server side, validate this token using the Supabase server client:

```ts
// app/api/some-endpoint/route.ts
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '');
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  // ... handle request
}
```

---

## RBAC Roles for Mobile

| Role | Who gets it | How |
|------|-------------|-----|
| `client` | Every new signup | DB trigger on `auth.users` insert |
| `chef` | Clients who apply + get approved | Admin sets via Supabase dashboard or admin API |
| `driver` | Clients who apply + get approved | Admin sets via Supabase dashboard or admin API |
| `admin` | Platform staff only | Set manually in Supabase dashboard or via service-role key |

To fetch the current user's role in the mobile app:

```ts
const { data, error } = await supabase
  .from('profiles')
  .select('role')
  .eq('id', user.id)
  .single();

console.log(data?.role); // 'client' | 'chef' | 'driver' | 'admin'
```

---

## Future: Phone OTP (v2)

Phone authentication with OTP (Twilio) will be added in v2. The flow will be:

```ts
// Send OTP
await supabase.auth.signInWithOtp({ phone: '+212612345678' });

// Verify OTP
await supabase.auth.verifyOtp({
  phone: '+212612345678',
  token: '123456',
  type: 'sms',
});
```

This requires enabling **Phone provider** in the Supabase dashboard under `Authentication → Providers → Phone` and configuring a Twilio account.
