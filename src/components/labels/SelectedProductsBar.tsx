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
    <div className="no-print sticky bottom-0 z-10 mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 bg-white/95 p-3 shadow-lg backdrop-blur">
      <span className="text-sm font-semibold text-zinc-900">
        {count} {count === 1 ? 'Produkt' : 'Produkte'} ausgewählt
      </span>
      <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
        <button
          onClick={onToggleOnlySelected}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100"
        >
          {onlySelected ? 'Alle anzeigen' : 'Nur Auswahl anzeigen'}
        </button>
        <button
          onClick={onClear}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100"
        >
          Auswahl leeren
        </button>
        <button
          onClick={onCreateLabels}
          className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
        >
          Preisschilder erstellen
        </button>
      </div>
    </div>
  );
}
