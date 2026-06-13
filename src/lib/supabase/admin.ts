import 'server-only';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedAdmin: SupabaseClient | null = null;

/**
 * Returns a Supabase client that uses the service-role / secret key.
 *
 * The client is created lazily on first use so that simply importing this
 * module never throws. That matters during `next build`, where route modules
 * are imported while collecting page data even though no request is handled
 * and the secret env vars may be absent.
 *
 * Never import or call this from client (`'use client'`) code — the secret
 * key must stay server-side only.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (cachedAdmin) {
    return cachedAdmin;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL');
  }

  if (!supabaseSecretKey) {
    throw new Error('Missing SUPABASE_SECRET_KEY');
  }

  cachedAdmin = createClient(supabaseUrl, supabaseSecretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedAdmin;
}
