import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

/**
 * Decode JWT payload on the fly.
 * Safe for Edge and Node.js runtimes.
 */
function decodeJwt(token: string): any {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

/**
 * proxy.ts — Next.js 16 replacement for middleware.ts
 *
 * Responsibilities:
 * 1. Refresh Supabase auth session cookies on matched requests.
 * 2. Gate /api/* routes via Bearer JWT claims (without database calls).
 * 3. Gate /admin/* routes via cookie session JWT claims (without database calls).
 *
 * NOTE: The `proxy` function name is required in Next.js 16.
 */
export async function proxy(request: NextRequest) {
  const { supabaseResponse, user, accessToken } = await updateSession(request);
  const { pathname } = request.nextUrl;

  // ─── API Routes Gating ──────────────────────────────────────────────────────

  if (pathname.startsWith('/api')) {
    // Skip gating for shared auth endpoints (apply / me handle their own context)
    if (pathname.startsWith('/api/auth')) {
      return supabaseResponse;
    }

    const authHeader = request.headers.get('Authorization');
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized: Missing token' },
        { status: 401 }
      );
    }

    const payload = decodeJwt(token);
    const roles: string[] = payload?.roles ?? [];

    // Enforce role prefixes
    if (pathname.startsWith('/api/client') && !roles.includes('client')) {
      return NextResponse.json({ error: 'Forbidden: Client role required' }, { status: 401 });
    }
    if (pathname.startsWith('/api/cuisto') && !roles.includes('cuisto')) {
      return NextResponse.json({ error: 'Forbidden: Cuisto role required' }, { status: 401 });
    }
    if (pathname.startsWith('/api/driver') && !roles.includes('driver')) {
      return NextResponse.json({ error: 'Forbidden: Driver role required' }, { status: 401 });
    }

    return supabaseResponse;
  }

  // ─── Admin Route Protection ─────────────────────────────────────────────────

  const isAdminRoute = pathname.startsWith('/admin');
  const isLoginPage = pathname === '/admin/login';

  if (isAdminRoute && !isLoginPage) {
    // No session → redirect to login
    if (!user || !accessToken) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('redirectTo', pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Decode JWT from session cookie to check admin role without DB query
    const payload = decodeJwt(accessToken);
    const roles: string[] = payload?.roles ?? [];

    if (!roles.includes('admin')) {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  }

  // If user is already an admin and hits login, redirect to dashboard
  if (isLoginPage && user && accessToken) {
    const payload = decodeJwt(accessToken);
    const roles: string[] = payload?.roles ?? [];

    if (roles.includes('admin')) {
      return NextResponse.redirect(new URL('/admin/dashboard', request.url));
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static  (static files)
     * - _next/image   (image optimization)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     * - public assets (*.png, *.svg, etc.)
     */
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
