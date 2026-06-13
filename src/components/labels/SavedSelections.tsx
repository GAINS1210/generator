'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import {
  saveSelectionSet,
  getSelectionItems,
  deleteSelectionSet,
} from '@/lib/labels/selection-actions';

export interface SavedSet {
  id: string;
  name: string;
}

/**
 * Save / load / delete named selection sets. Loading a set replaces the
 * current selection with its product ids via `onLoad`.
 */
export function SavedSelections({
  savedSets,
  selectedIds,
  onLoad,
}: {
  savedSets: SavedSet[];
  selectedIds: string[];
  onLoad: (ids: string[]) => void;
}) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [chosen, setChosen] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSave() {
    setError(null);
    startTransition(async () => {
      try {
        await saveSelectionSet(name, selectedIds);
        setName('');
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Speichern fehlgeschlagen');
      }
    });
  }

  function handleLoad() {
    if (!chosen) return;
    setError(null);
    startTransition(async () => {
      try {
        const ids = await getSelectionItems(chosen);
        onLoad(ids);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Laden fehlgeschlagen');
      }
    });
  }

  function handleDelete() {
    if (!chosen) return;
    setError(null);
    startTransition(async () => {
      try {
        await deleteSelectionSet(chosen);
        setChosen('');
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Löschen fehlgeschlagen');
      }
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-1 flex-col gap-1">
          <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Auswahl speichern als …
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="z. B. Aktion Juni"
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          />
        </div>
        <button
          onClick={handleSave}
          disabled={pending || selectedIds.length === 0 || !name.trim()}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Speichern
        </button>
      </div>

      {savedSets.length > 0 ? (
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex flex-1 flex-col gap-1">
            <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Gespeicherte Auswahl laden
            </label>
            <select
              value={chosen}
              onChange={(e) => setChosen(e.target.value)}
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
            >
              <option value="">– auswählen –</option>
              {savedSets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={handleLoad}
            disabled={pending || !chosen}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Laden
          </button>
          <button
            onClick={handleDelete}
            disabled={pending || !chosen}
            className="rounded-md border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            Löschen
          </button>
        </div>
      ) : null}

      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : null}
    </div>
  );
}
