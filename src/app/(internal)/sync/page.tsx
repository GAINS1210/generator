import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { SyncPanel } from '@/components/sync/SyncPanel';

export const dynamic = 'force-dynamic';

interface SyncRunRow {
  id: string;
  provider: string;
  status: string;
  created_count: number | null;
  updated_count: number | null;
  unchanged_count: number | null;
  skipped_count: number | null;
  imported_count: number | null;
  error_message: string | null;
  finished_at: string | null;
  started_at: string | null;
}

export default async function SyncPage() {
  let rows: SyncRunRow[] = [];

  try {
    const supabase = getSupabaseAdmin();
    const { data: runs } = await supabase
      .from('sync_runs')
      .select(
        'id, provider, status, created_count, updated_count, unchanged_count, skipped_count, imported_count, error_message, finished_at, started_at',
      )
      .order('started_at', { ascending: false, nullsFirst: false })
      .limit(20);
    rows = (runs ?? []) as SyncRunRow[];
  } catch {
    // show empty table if DB unreachable
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Sync</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          helloCash wird nur gelesen. Lokale Änderungen bleiben erhalten.
        </p>
      </div>

      <SyncPanel />

      <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-zinc-100 text-left text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
            <tr>
              <th className="px-2 sm:px-4 py-2 font-medium">Zeitpunkt</th>
              <th className="px-2 sm:px-4 py-2 font-medium">Status</th>
              <th className="px-2 sm:px-4 py-2 text-right font-medium text-xs">Neu</th>
              <th className="hidden sm:table-cell px-2 sm:px-4 py-2 text-right font-medium">Geändert</th>
              <th className="hidden md:table-cell px-2 sm:px-4 py-2 text-right font-medium">Unverändert</th>
              <th className="hidden lg:table-cell px-2 sm:px-4 py-2 text-right font-medium">Übersprungen</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((run) => (
              <tr key={run.id} className="border-t border-zinc-100 dark:border-zinc-800">
                <td className="px-2 sm:px-4 py-2 text-zinc-600 dark:text-zinc-400 text-xs sm:text-sm">
                  {run.finished_at
                    ? new Date(run.finished_at).toLocaleString('de-AT')
                    : run.started_at
                      ? new Date(run.started_at).toLocaleString('de-AT')
                      : '—'}
                </td>
                <td className="px-2 sm:px-4 py-2">
                  <span className={`text-xs sm:text-sm ${run.status === 'success' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                    {run.status}
                  </span>
                </td>
                <td className="px-2 sm:px-4 py-2 text-right tabular-nums text-xs sm:text-sm">{run.created_count ?? 0}</td>
                <td className="hidden sm:table-cell px-2 sm:px-4 py-2 text-right tabular-nums">{run.updated_count ?? 0}</td>
                <td className="hidden md:table-cell px-2 sm:px-4 py-2 text-right tabular-nums">{run.unchanged_count ?? 0}</td>
                <td className="hidden lg:table-cell px-2 sm:px-4 py-2 text-right tabular-nums">{run.skipped_count ?? 0}</td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-zinc-500 dark:text-zinc-400">
                  Noch keine Sync-Läufe.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}