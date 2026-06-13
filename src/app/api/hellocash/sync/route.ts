import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';

import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { syncHellocash } from '@/lib/sync/syncHellocash';
import { PRODUCTS_TAG } from '@/lib/products/queries';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60; // Vercel Pro: allow up to 60 s for full sync

export async function POST() {
  try {
    const result = await syncHellocash(getSupabaseAdmin());
    // A sync changes products → mark the cached product/category reads stale.
    revalidateTag(PRODUCTS_TAG, 'max');
    const status = result.status === 'success' ? 200 : 500;
    return NextResponse.json({ ok: result.status === 'success', result }, { status });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
