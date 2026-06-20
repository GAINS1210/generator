import { NextResponse } from 'next/server';

import {
  AUTH_COOKIE_NAME,
  createAdminSessionToken,
  getAuthCookieOptions,
  isValidAdminCredentials,
} from '@/lib/auth/session';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as {
    username?: unknown;
    password?: unknown;
    remember?: unknown;
  } | null;

  const username = String(body?.username ?? '').trim();
  const password = String(body?.password ?? '');
  const remember = body?.remember === true;

  if (!await isValidAdminCredentials(username, password)) {
    return NextResponse.json(
      { ok: false, error: 'Login oder Passwort ist falsch.' },
      { status: 401 },
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(
    AUTH_COOKIE_NAME,
    await createAdminSessionToken(remember),
    getAuthCookieOptions(remember),
  );
  return response;
}
