import { NextResponse } from 'next/server';

// Auth is currently disabled — all pages are publicly accessible.
// To re-enable, restore the updateSession logic and redirect unauthenticated
// users to /login.
export function proxy() {
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
