export const AUTH_COOKIE_NAME = 'mz_admin_session';

const ADMIN_USERNAME = process.env.ADMIN_USERNAME ?? 'admin';
const DEFAULT_ADMIN_PASSWORD_SHA256 = '5af9af63c3d67ede16c88986dee08673112a36afecdd8b9f49d3b395fe8dd1eb';
const ADMIN_PASSWORD_SHA256 = process.env.ADMIN_PASSWORD_SHA256 ?? DEFAULT_ADMIN_PASSWORD_SHA256;
const AUTH_SECRET =
  process.env.ADMIN_AUTH_SECRET ??
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  `${ADMIN_USERNAME}:${ADMIN_PASSWORD_SHA256}:musclezone-panel`;
const SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000;
const REMEMBER_MAX_AGE_SECONDS = 180 * 24 * 60 * 60;
const encoder = new TextEncoder();

function base64UrlEncode(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function sign(value: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(AUTH_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return base64UrlEncode(await crypto.subtle.sign('HMAC', key, encoder.encode(value)));
}

async function sha256Hex(value: string) {
  const hash = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export async function isValidAdminCredentials(username: string, password: string) {
  if (username !== ADMIN_USERNAME) return false;
  if (process.env.ADMIN_PASSWORD) return password === process.env.ADMIN_PASSWORD;
  return await sha256Hex(password) === ADMIN_PASSWORD_SHA256;
}

export async function createAdminSessionToken(remember: boolean) {
  const expiresAt = Date.now() + (remember ? REMEMBER_MAX_AGE_SECONDS * 1000 : SESSION_MAX_AGE_MS);
  const payload = `${ADMIN_USERNAME}.${expiresAt}`;
  return `${payload}.${await sign(payload)}`;
}

export async function verifyAdminSession(token: string | undefined) {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;

  const [username, expiresAtRaw, signature] = parts;
  const expiresAt = Number(expiresAtRaw);
  if (username !== ADMIN_USERNAME || !Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    return false;
  }

  const payload = `${username}.${expiresAtRaw}`;
  return signature === await sign(payload);
}

export function getAuthCookieOptions(remember: boolean) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    ...(remember ? { maxAge: REMEMBER_MAX_AGE_SECONDS } : {}),
  };
}

export function getExpiredAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  };
}
