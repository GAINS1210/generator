'use server';

import { revalidatePath } from 'next/cache';

import { getSupabaseAdmin } from '@/lib/supabase/admin';

/**
 * Deletes all rows from sync_runs. Used by the "Verlauf leeren" button so the
 * operator can start a clean log before a fresh full sync. Does NOT touch
 * products, overrides, or the sync_cache.
 */
export async function clearSyncHistory(): Promise<{ ok: boolean; error?: string }> {
  try {
    const supabase = getSupabaseAdmin();
    // neq on a never-NULL uuid matches every row.
    const { error } = await supabase
      .from('sync_runs')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (error) return { ok: false, error: error.message };
    revalidatePath('/sync');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Unbekannter Fehler' };
  }
}
