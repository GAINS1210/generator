'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import type { SyncResult } from '@/types';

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
    <div className="flex flex-col gap-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <button
        onClick={runSync}
        disabled={pending}
        className="self-start rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        {pending ? 'Sync läuft …' : 'helloCash jetzt synchronisieren'}
      </button>

      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : null}

      {result ? (
        <p className="text-sm text-zinc-700 dark:text-zinc-300">
          Neu: {result.created_count} · Geändert: {result.updated_count} ·
          Unverändert: {result.unchanged_count} · Übersprungen:{' '}
          {result.skipped_count}
        </p>
      ) : null}
    </div>
  );
}
