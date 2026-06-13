'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import type { SyncResult } from '@/types';

function Stat({ label, value, tone = 'default' }: { label: string; value: React.ReactNode; tone?: 'default' | 'good' | 'warn' | 'info' }) {
  const toneClass =
    tone === 'good'
      ? 'text-emerald-700 dark:text-emerald-400'
      : tone === 'warn'
        ? 'text-amber-700 dark:text-amber-400'
        : tone === 'info'
          ? 'text-blue-700 dark:text-blue-400'
          : 'text-zinc-900 dark:text-zinc-100';
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{label}</div>
      <div className={`text-lg font-semibold tabular-nums ${toneClass}`}>{value}</div>
    </div>
  );
}

export function SyncPanel() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<SyncResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runSync() {
    setPending(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/hellocash/sync', { method: 'POST' });
      const body = await res.json();
      if (!res.ok || !body.ok) {
        setError(body.error ?? body.result?.error_message ?? 'Sync fehlgeschlagen');
        if (body.result) setResult(body.result as SyncResult);
      } else {
        setResult(body.result as SyncResult);
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sync fehlgeschlagen');
    } finally {
      setPending(false);
    }
  }

  // Reconciliation: did we fetch everything helloCash says exists?
  const gap =
    result && result.total_available != null
      ? result.total_available - result.fetched_count
      : null;

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Synchronisieren</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Holt alle Artikel von helloCash. Unveränderte werden per Hash übersprungen (Cache),
            nur Neues/Geändertes wird geschrieben. Lokale Änderungen bleiben erhalten.
          </p>
        </div>
        <button
          onClick={runSync}
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-500 disabled:opacity-60"
        >
          {pending ? (
            <>
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.4 0 0 5.4 0 12h4z" />
              </svg>
              Sync läuft …
            </>
          ) : (
            'helloCash jetzt synchronisieren'
          )}
        </button>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      ) : null}

      {result ? (
        <div className="flex flex-col gap-3">
          {/* Reconciliation banner */}
          {gap != null && gap > 0 ? (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              ⚠️ helloCash meldet <strong>{result.total_available}</strong> Artikel, geholt wurden{' '}
              <strong>{result.fetched_count}</strong> — es fehlen <strong>{gap}</strong>.
            </div>
          ) : gap === 0 ? (
            <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
              ✓ Vollständig: alle <strong>{result.fetched_count}</strong> Artikel von helloCash geholt.
            </div>
          ) : null}

          {/* Fetch diagnostics */}
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Abruf</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat label="helloCash gesamt" value={result.total_available ?? '—'} tone="info" />
              <Stat label="Geholt" value={result.fetched_count} />
              <Stat label="Seiten" value={result.pages_fetched} />
              <Stat label="Dauer" value={`${(result.duration_ms / 1000).toFixed(1)} s`} />
            </div>
          </div>

          {/* Write diagnostics */}
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Verarbeitet</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              <Stat label="Neu" value={result.created_count} tone={result.created_count > 0 ? 'good' : 'default'} />
              <Stat label="Geändert" value={result.updated_count} tone={result.updated_count > 0 ? 'good' : 'default'} />
              <Stat label="Unverändert (Cache)" value={result.unchanged_count} />
              <Stat label="Übersprungen" value={result.skipped_count} tone={result.skipped_count > 0 ? 'warn' : 'default'} />
              <Stat label="Nicht mehr vorhanden" value={result.missing_count} tone={result.missing_count > 0 ? 'warn' : 'default'} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
