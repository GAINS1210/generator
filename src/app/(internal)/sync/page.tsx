import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { fetchProductInventory, type ProductInventory } from '@/lib/products/queries';
import { SyncPanel } from '@/components/sync/SyncPanel';
import { ClearHistoryButton } from '@/components/sync/ClearHistoryButton';
import type { SyncRun } from '@/types';

export const dynamic = 'force-dynamic';

const SELECT =
  'id, provider, status, created_count, updated_count, unchanged_count, skipped_count, imported_count, fetched_count, total_available, pages_fetched, missing_count, category_count, category_created_count, categorized_count, uncategorized_count, protected_override_count, duration_ms, error_message, finished_at, started_at';

function fmtNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  return value.toLocaleString('de-AT');
}

function fmtDateTime(iso: string | null): string {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('de-AT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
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
  if (ms == null) return '-';
  return `${(ms / 1000).toFixed(1)} s`;
}

function StatCard({
  label,
  value,
  detail,
  tone = 'default',
}: {
  label: string;
  value: React.ReactNode;
  detail: string;
  tone?: 'default' | 'blue' | 'green' | 'amber';
}) {
  const toneClass =
    tone === 'blue'
      ? 'border-blue-200 bg-blue-50 text-blue-900'
      : tone === 'green'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
        : tone === 'amber'
          ? 'border-amber-200 bg-amber-50 text-amber-900'
          : 'border-zinc-200 bg-white text-zinc-900';

  return (
    <div className={`rounded-lg border px-4 py-3 ${toneClass}`}>
      <div className="text-[11px] font-semibold uppercase tracking-wide opacity-65">{label}</div>
      <div className="mt-0.5 text-2xl font-bold tabular-nums">{value}</div>
      <div className="mt-1 text-xs leading-snug opacity-70">{detail}</div>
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
      <div className="max-w-3xl">
        <h1 className="text-2xl font-bold text-zinc-900">Sync</h1>
        <p className="mt-1 text-sm leading-relaxed text-zinc-500">
          Produkte und Kategorien aus helloCash holen. Nach jedem Lauf siehst du genau, was neu ist,
          was nur geprüft wurde und wo etwas Aufmerksamkeit braucht.
        </p>
        <p className="mt-1 text-xs text-zinc-400">
          Letzter erfolgreicher Sync:{' '}
          <span className="font-medium text-zinc-600">
            {fmtRelative(lastSuccess?.finished_at ?? lastSuccess?.started_at ?? null)}
          </span>
        </p>
      </div>

      {loadError ? (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </div>
      ) : null}

      <section>
        <div className="mb-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Aktueller Bestand im Panel</h2>
          <p className="mt-0.5 text-xs text-zinc-500">Das ist der Stand, den Generator und Produkte gerade benutzen.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Gesamt" value={fmtNumber(inventory.total)} detail="Alle Produkte im Panel." tone="blue" />
          <StatCard label="Aktiv" value={fmtNumber(inventory.active)} detail="Für Preisschilder nutzbar." tone="green" />
          <StatCard label="Fehlt" value={fmtNumber(inventory.inactive)} detail="Nicht mehr in helloCash." tone={inventory.inactive > 0 ? 'amber' : 'default'} />
          <StatCard label="helloCash" value={fmtNumber(inventory.fromHellocash)} detail="Aus dem Kassensystem." />
          <StatCard label="Manuell" value={fmtNumber(inventory.manual)} detail="Im Panel angelegt." />
          <StatCard label="Lokal geändert" value={fmtNumber(inventory.withOverride)} detail="Sync schützt diese edits." tone="amber" />
        </div>
      </section>

      <SyncPanel />

      <section>
        <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Sync-Verlauf</h2>
            <p className="mt-0.5 text-xs text-zinc-500">Die letzten 20 Läufe, zusammengefasst für schnelle Kontrolle.</p>
          </div>
          <div className="flex items-center gap-3 sm:justify-end">
            {lastRun ? (
              <span className="text-xs text-zinc-400">Zuletzt: {fmtDateTime(lastRun.finished_at ?? lastRun.started_at)}</span>
            ) : null}
            <ClearHistoryButton disabled={rows.length === 0} />
          </div>
        </div>
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead className="bg-zinc-50 text-left text-[11px] uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-3 py-2 font-medium">Zeitpunkt</th>
                <th className="px-3 py-2 font-medium">Ergebnis</th>
                <th className="px-3 py-2 text-right font-medium">Gelesen</th>
                <th className="px-3 py-2 text-right font-medium">Neu</th>
                <th className="px-3 py-2 text-right font-medium">Aktualisiert</th>
                <th className="px-3 py-2 text-right font-medium">Aus Cache</th>
                <th className="px-3 py-2 text-right font-medium">Kategorien</th>
                <th className="px-3 py-2 text-right font-medium">Ohne Kat.</th>
                <th className="px-3 py-2 text-right font-medium">Geschützt</th>
                <th className="px-3 py-2 text-right font-medium">Nicht importiert</th>
                <th className="px-3 py-2 text-right font-medium">Fehlt</th>
                <th className="px-3 py-2 text-right font-medium">Dauer</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((run) => {
                const incomplete =
                  run.total_available != null && (run.fetched_count ?? 0) < run.total_available;
                return (
                  <tr key={run.id} className="border-t border-zinc-100">
                    <td className="whitespace-nowrap px-3 py-2 text-zinc-600">
                      {fmtDateTime(run.finished_at ?? run.started_at)}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                          run.status === 'success'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                        title={run.error_message ?? undefined}
                      >
                        {run.status === 'success' ? 'OK' : 'Fehler'}
                      </span>
                    </td>
                    <td className={`px-3 py-2 text-right tabular-nums ${incomplete ? 'font-semibold text-amber-600' : 'text-zinc-700'}`}>
                      {fmtNumber(run.fetched_count)}
                      {run.total_available != null ? <span className="text-zinc-400"> / {fmtNumber(run.total_available)}</span> : null}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-zinc-700">{fmtNumber(run.created_count ?? 0)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-zinc-700">{fmtNumber(run.updated_count ?? 0)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-zinc-500">{fmtNumber(run.unchanged_count ?? 0)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-zinc-700">
                      {fmtNumber(run.category_count ?? 0)}
                      {(run.category_created_count ?? 0) > 0 ? <span className="text-emerald-600"> +{fmtNumber(run.category_created_count)}</span> : null}
                    </td>
                    <td className={`px-3 py-2 text-right tabular-nums ${(run.uncategorized_count ?? 0) > 0 ? 'font-medium text-amber-600' : 'text-zinc-500'}`}>
                      {fmtNumber(run.uncategorized_count ?? 0)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-zinc-500">{fmtNumber(run.protected_override_count ?? 0)}</td>
                    <td className={`px-3 py-2 text-right tabular-nums ${(run.skipped_count ?? 0) > 0 ? 'font-medium text-amber-600' : 'text-zinc-500'}`}>
                      {fmtNumber(run.skipped_count ?? 0)}
                    </td>
                    <td className={`px-3 py-2 text-right tabular-nums ${(run.missing_count ?? 0) > 0 ? 'font-medium text-amber-600' : 'text-zinc-500'}`}>
                      {fmtNumber(run.missing_count ?? 0)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-zinc-500">{fmtDuration(run.duration_ms)}</td>
                  </tr>
                );
              })}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-4 py-8 text-center text-zinc-500">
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
