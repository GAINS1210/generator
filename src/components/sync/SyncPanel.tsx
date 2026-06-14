'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import type { SyncResult } from '@/types';

function fmtNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  return value.toLocaleString('de-AT');
}

function fmtDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return '-';
  return `${(ms / 1000).toFixed(1)} s`;
}

function OutcomeCard({
  label,
  value,
  detail,
  tone = 'default',
}: {
  label: string;
  value: React.ReactNode;
  detail: string;
  tone?: 'default' | 'good' | 'warn' | 'info';
}) {
  const toneClass =
    tone === 'good'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : tone === 'warn'
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : tone === 'info'
          ? 'border-blue-200 bg-blue-50 text-blue-800'
          : 'border-zinc-200 bg-white text-zinc-900';

  return (
    <div className={`rounded-lg border px-3 py-2 ${toneClass}`}>
      <div className="text-[11px] font-semibold uppercase tracking-wide opacity-70">{label}</div>
      <div className="mt-0.5 text-xl font-bold tabular-nums">{value}</div>
      <div className="mt-1 text-xs leading-snug opacity-75">{detail}</div>
    </div>
  );
}

function ResultSummary({ result }: { result: SyncResult }) {
  const apiGap =
    result.total_available != null
      ? result.total_available - result.fetched_count
      : 0;
  const hasAttention =
    result.status !== 'success' ||
    apiGap > 0 ||
    result.skipped_count > 0 ||
    result.uncategorized_count > 0 ||
    result.missing_count > 0;

  return (
    <div className="flex flex-col gap-4">
      <div
        className={`rounded-lg border px-3 py-2 text-sm ${
          hasAttention
            ? 'border-amber-200 bg-amber-50 text-amber-800'
            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
        }`}
      >
        {hasAttention ? (
          <span>
            Sync fertig, aber bitte kurz prüfen: es gibt Produkte ohne Kategorie,
            übersprungene Artikel oder Abweichungen beim Abruf.
          </span>
        ) : (
          <span>
            Sync fertig: {fmtNumber(result.fetched_count)} Produkte wurden gelesen,
            Kategorien zugeordnet und lokale Bearbeitungen geschützt.
          </span>
        )}
      </div>

      <div>
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Produktdaten</div>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
          <OutcomeCard label="Neu angelegt" value={fmtNumber(result.created_count)} detail="Noch nicht im Panel vorhanden." tone={result.created_count > 0 ? 'good' : 'default'} />
          <OutcomeCard label="Aktualisiert" value={fmtNumber(result.updated_count)} detail="helloCash-Daten wurden erneuert." tone={result.updated_count > 0 ? 'good' : 'default'} />
          <OutcomeCard label="Aus Cache" value={fmtNumber(result.unchanged_count)} detail="Unverändert, nicht neu geschrieben." />
          <OutcomeCard label="Nicht importiert" value={fmtNumber(result.skipped_count)} detail="Ohne nutzbare Artikel-ID." tone={result.skipped_count > 0 ? 'warn' : 'default'} />
          <OutcomeCard label="Nicht mehr da" value={fmtNumber(result.missing_count)} detail="In helloCash nicht mehr gefunden." tone={result.missing_count > 0 ? 'warn' : 'default'} />
        </div>
      </div>

      <div>
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Kategorien & Schutz</div>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
          <OutcomeCard label="Kategorien gelesen" value={fmtNumber(result.category_count)} detail="Von helloCash geliefert." tone="info" />
          <OutcomeCard label="Kategorien neu" value={fmtNumber(result.category_created_count)} detail="Im Panel angelegt." tone={result.category_created_count > 0 ? 'good' : 'default'} />
          <OutcomeCard label="Mit Kategorie" value={fmtNumber(result.categorized_count)} detail="Produkt konnte zugeordnet werden." />
          <OutcomeCard label="Ohne Kategorie" value={fmtNumber(result.uncategorized_count)} detail="Keine Kategorie von helloCash." tone={result.uncategorized_count > 0 ? 'warn' : 'default'} />
          <OutcomeCard label="Lokal geschützt" value={fmtNumber(result.protected_override_count)} detail="Bearbeitungen blieben erhalten." tone="info" />
        </div>
      </div>

      <div>
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Abruf</div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <OutcomeCard label="helloCash gesamt" value={fmtNumber(result.total_available)} detail="Bestand laut API." tone="info" />
          <OutcomeCard label="Gelesen" value={fmtNumber(result.fetched_count)} detail="Tatsächlich abgeholt." />
          <OutcomeCard label="Seiten" value={fmtNumber(result.pages_fetched)} detail="API-Pakete." />
          <OutcomeCard label="Dauer" value={fmtDuration(result.duration_ms)} detail="Laufzeit." />
        </div>
      </div>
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

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-zinc-900">helloCash Sync starten</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-zinc-500">
            Holt Produkte und Kategorien aus helloCash. Lokale Bearbeitungen im Panel bleiben geschützt.
          </p>
        </div>
        <button
          onClick={runSync}
          disabled={pending}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-500 disabled:opacity-60"
        >
          {pending ? (
            <>
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.4 0 0 5.4 0 12h4z" />
              </svg>
              Synchronisiert ...
            </>
          ) : (
            'Jetzt synchronisieren'
          )}
        </button>
      </div>

      {error ? (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {result ? (
        <div className="mt-4">
          <ResultSummary result={result} />
        </div>
      ) : null}
    </section>
  );
}
