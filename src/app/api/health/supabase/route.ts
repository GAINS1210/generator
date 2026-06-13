import { NextResponse } from 'next/server';

import { getSupabaseAdmin } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const { count, error } = await getSupabaseAdmin()
    .from('products')
    .select('*', {
      count: 'exact',
      head: true,
    });

  if (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error.message,
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    database: 'connected',
    productsCount: count ?? 0,
  });
}