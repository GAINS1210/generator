'use client';

/**
 * Sticky bar summarising the current selection. Stays visible regardless of
 * search/filter so the operator never loses track of how many products are
 * selected — even when selected items are filtered out of view.
 */
export function SelectedProductsBar({
  count,
  onlySelected,
  onToggleOnlySelected,
  onClear,
  onCreateLabels,
}: {
  count: number;
  onlySelected: boolean;
  onToggleOnlySelected: () => void;
  onClear: () => void;
  onCreateLabels: () => void;
}) {
  if (count === 0) {
    return null;
  }

  return (
    <div className="sticky bottom-0 z-10 mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-zinc-300 bg-white/95 p-3 shadow-lg backdrop-blur dark:border-zinc-700 dark:bg-zinc-900/95">
      <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
        {count} {count === 1 ? 'Produkt' : 'Produkte'} ausgewählt
      </span>
      <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
        <button
          onClick={onToggleOnlySelected}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          {onlySelected ? 'Alle anzeigen' : 'Nur Auswahl anzeigen'}
        </button>
        <button
          onClick={onClear}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Auswahl leeren
        </button>
        <button
          onClick={onCreateLabels}
          className="rounded-md bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Preisschilder erstellen
        </button>
      </div>
    </div>
  );
}
