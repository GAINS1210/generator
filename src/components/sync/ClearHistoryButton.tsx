'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { clearSyncHistory } from '@/lib/sync/sync-actions';

export function ClearHistoryButton({ disabled }: { disabled?: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);

  function onClick() {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    startTransition(async () => {
      await clearSyncHistory();
      setConfirming(false);
      router.refresh();
    });
  }

  return (
    <button
      onClick={onClick}
      disabled={disabled || pending}
      onBlur={() => setConfirming(false)}
      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
        confirming
          ? 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300'
          : 'border-zinc-300 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800'
      }`}
    >
      {pending ? 'Wird geleert …' : confirming ? 'Wirklich? Klick zum Bestätigen' : 'Verlauf leeren'}
    </button>
  );
}
