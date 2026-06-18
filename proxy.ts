import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';
import { getUserRole } from '@/lib/db/queries';

/**
 * proxy.ts — Next.js 16 replacement for middleware.ts
 *
 * Responsibilities:
 * 1. Refresh Supabase auth session cookies on every matched request.
 * 2. Guard /admin/* routes — unauthenticated users → /admin/login.
 * 3. Guard /admin/* routes — authenticated non-admins → /unauthorized.
 *
 * NOTE: The `proxy` function name is required in Next.js 16.
 *       Using `middleware` as the export name is deprecated.
 */
export async function proxy(request: NextRequest) {
  const { supabaseResponse, user } = await updateSession(request);
  const { pathname } = request.nextUrl;

  // ── Admin route protection ────────────────────────────────────────────────

  const isAdminRoute = pathname.startsWith('/admin');
  // Allow the login page itself to be accessed without a session
  const isLoginPage = pathname === '/admin/login';

  if (isAdminRoute && !isLoginPage) {
    // No session → redirect to login
    if (!user) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('redirectTo', pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Has session → check role
    const role = await getUserRole(user.id);
    if (role !== 'admin') {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  }

  // If the user is logged in and hits the login page, redirect to dashboard
  if (isLoginPage && user) {
    const role = await getUserRole(user.id);
    if (role === 'admin') {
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
