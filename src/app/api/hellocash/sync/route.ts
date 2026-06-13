import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { syncHellocash } from '@/lib/sync/syncHellocash';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Triggers a helloCash -> Supabase sync. Server-only:
 *  - requires a logged-in user (later: admin role)
 *  - reads helloCash with a server-side token
 *  - writes only to Supabase, never back to helloCash
 *  - never overwrites local product_overrides
 */
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await syncHellocash(getSupabaseAdmin());
    const status = result.status === 'success' ? 200 : 500;
    return NextResponse.json({ ok: result.status === 'success', result }, { status });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
