import { NextResponse, type NextRequest } from 'next/server';

import { updateSession } from '@/lib/supabase/proxy-session';

/**
 * Next.js 16 Proxy (formerly middleware). Protects every internal page behind
 * Supabase auth and refreshes the session on each request.
 *
 * Public: /login and the static/asset paths excluded by the matcher below.
 * Everything else (/, /products, /labels, /settings, /sync, ...) requires a
 * logged-in user; otherwise we redirect to /login?redirectTo=<path>.
 */
export async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname } = request.nextUrl;

  const isLoginPage = pathname === '/login';

  // Logged-in users shouldn't sit on the login page.
  if (user && isLoginPage) {
    return NextResponse.redirect(new URL('/products', request.url));
  }

  // Unauthenticated users may only see the login page.
  if (!user && !isLoginPage) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirectTo', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  // Run on all paths except Next internals, the auth callback, the health
  // check, and static asset file extensions. The negative lookahead keeps
  // CSS/JS/images loading without an auth round-trip.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api/health|auth/callback|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
