import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { fetchProductInventory, type ProductInventory } from '@/lib/products/queries';
import { SyncPanel } from '@/components/sync/SyncPanel';
import { ClearHistoryButton } from '@/components/sync/ClearHistoryButton';
import type { SyncRun } from '@/types';

export const dynamic = 'force-dynamic';

const SELECT =
  'id, provider, status, created_count, updated_count, unchanged_count, skipped_count, imported_count, fetched_count, total_available, pages_fetched, missing_count, duration_ms, error_message, finished_at, started_at';

function fmtDateTime(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('de-AT', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function fmtRelative(iso: string | null): string {
  if (!iso) return 'noch nie';
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'gerade eben';
  if (min < 60) return `vor ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `vor ${h} h`;
  return `vor ${Math.floor(h / 24)} Tg.`;
}

function fmtDuration(ms: number | null): string {
  if (ms == null) return '—';
  return `${(ms / 1000).toFixed(1)} s`;
}

function StatCard({ label, value, accent }: { label: string; value: React.ReactNode; accent?: boolean }) {
  return (
    <div className={`rounded-xl border bg-white px-4 py-3 dark:bg-zinc-900 ${accent ? 'border-blue-200 dark:border-blue-900' : 'border-zinc-200 dark:border-zinc-800'}`}>
      <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{label}</div>
      <div className={`mt-0.5 text-2xl font-bold tabular-nums ${accent ? 'text-blue-700 dark:text-blue-400' : 'text-zinc-900 dark:text-zinc-50'}`}>
        {value}
      </div>
    </div>
  );
}

export default async function SyncPage() {
  let rows: SyncRun[] = [];
  let inventory: ProductInventory = { total: 0, active: 0, inactive: 0, fromHellocash: 0, manual: 0, withOverride: 0 };
  let loadError: string | null = null;

  try {
    const supabase = getSupabaseAdmin();
    const [runsRes, inv] = await Promise.all([
      supabase.from('sync_runs').select(SELECT).order('started_at', { ascending: false, nullsFirst: false }).limit(20),
      fetchProductInventory(supabase),
    ]);
    rows = (runsRes.data ?? []) as SyncRun[];
    inventory = inv;
  } catch (e) {
    loadError = e instanceof Error ? e.message : 'Daten konnten nicht geladen werden';
  }

  const lastRun = rows[0] ?? null;
  const lastSuccess = rows.find((r) => r.status === 'success') ?? null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Sync</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          helloCash wird nur gelesen. Erster Lauf holt &amp; cached alles, danach werden nur Neuerungen geschrieben.
          Letzter erfolgreicher Sync: <span className="font-medium text-zinc-700 dark:text-zinc-300">{fmtRelative(lastSuccess?.finished_at ?? lastSuccess?.started_at ?? null)}</span>.
        </p>
      </div>

      {loadError ? (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {loadError}
        </div>
      ) : null}

      {/* Inventory */}
      <section>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">Bestand im Panel</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Produkte gesamt" value={inventory.total} accent />
          <StatCard label="Aktiv" value={inventory.active} />
          <StatCard label="Inaktiv / fehlt" value={inventory.inactive} />
          <StatCard label="Von helloCash" value={inventory.fromHellocash} />
          <StatCard label="Manuell angelegt" value={inventory.manual} />
          <StatCard label="Lokal geändert" value={inventory.withOverride} />
        </div>
      </section>

      {/* Sync action + live diagnostics */}
      <SyncPanel />

      {/* History */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Verlauf (letzte 20 Läufe)</h2>
          <div className="flex items-center gap-3">
            {lastRun ? (
              <span className="text-xs text-zinc-400">Zuletzt: {fmtDateTime(lastRun.finished_at ?? lastRun.started_at)}</span>
            ) : null}
            <ClearHistoryButton disabled={rows.length === 0} />
          </div>
        </div>
        <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-zinc-100 text-left text-[11px] uppercase tracking-wide text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
              <tr>
                <th className="px-3 py-2 font-medium">Zeitpunkt</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 text-right font-medium">HC gesamt</th>
                <th className="px-3 py-2 text-right font-medium">Geholt</th>
                <th className="px-3 py-2 text-right font-medium">Seiten</th>
                <th className="px-3 py-2 text-right font-medium">Neu</th>
                <th className="px-3 py-2 text-right font-medium">Geänd.</th>
                <th className="px-3 py-2 text-right font-medium">Cache</th>
                <th className="px-3 py-2 text-right font-medium">Überspr.</th>
                <th className="px-3 py-2 text-right font-medium">Fehlt</th>
                <th className="px-3 py-2 text-right font-medium">Dauer</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((run) => {
                const incomplete =
                  run.total_available != null && (run.fetched_count ?? 0) < run.total_available;
                return (
                  <tr key={run.id} className="border-t border-zinc-100 dark:border-zinc-800">
                    <td className="whitespace-nowrap px-3 py-2 text-zinc-600 dark:text-zinc-400">
                      {fmtDateTime(run.finished_at ?? run.started_at)}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                          run.status === 'success'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
                            : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400'
                        }`}
                        title={run.error_message ?? undefined}
                      >
                        {run.status === 'success' ? 'OK' : 'Fehler'}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-zinc-700 dark:text-zinc-300">{run.total_available ?? '—'}</td>
                    <td className={`px-3 py-2 text-right tabular-nums ${incomplete ? 'font-semibold text-amber-600 dark:text-amber-400' : 'text-zinc-700 dark:text-zinc-300'}`}>
                      {run.fetched_count ?? '—'}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-zinc-500">{run.pages_fetched ?? '—'}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-zinc-700 dark:text-zinc-300">{run.created_count ?? 0}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-zinc-700 dark:text-zinc-300">{run.updated_count ?? 0}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-zinc-500">{run.unchanged_count ?? 0}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-zinc-500">{run.skipped_count ?? 0}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-zinc-500">{run.missing_count ?? 0}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-zinc-500">{fmtDuration(run.duration_ms)}</td>
                  </tr>
                );
              })}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-8 text-center text-zinc-500 dark:text-zinc-400">
                    Noch keine Sync-Läufe.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
