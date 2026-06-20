import { NextResponse, type NextRequest } from 'next/server';

import { AUTH_COOKIE_NAME, verifyAdminSession } from '@/lib/auth/session';

function isStaticAsset(pathname: string) {
  return (
    pathname.startsWith('/_next/') ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    /\.[a-zA-Z0-9]+$/.test(pathname)
  );
}

function buildRedirectUrl(request: NextRequest) {
  const loginUrl = new URL('/login', request.url);
  const requestedPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  if (requestedPath !== '/') {
    loginUrl.searchParams.set('redirectTo', requestedPath);
  }
  return loginUrl;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isStaticAsset(pathname) || pathname.startsWith('/api/auth/')) {
    return NextResponse.next();
  }

  const isAuthenticated = await verifyAdminSession(
    request.cookies.get(AUTH_COOKIE_NAME)?.value,
  );

  if (pathname === '/login') {
    return isAuthenticated
      ? NextResponse.redirect(new URL('/', request.url))
      : NextResponse.next();
  }

  if (!isAuthenticated) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ ok: false, error: 'Nicht angemeldet.' }, { status: 401 });
    }
    return NextResponse.redirect(buildRedirectUrl(request));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
