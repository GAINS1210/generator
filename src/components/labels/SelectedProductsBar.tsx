'use client';

/**
 * Sticky bar summarising the current selection. Stays visible regardless of
 * search/filter so the operator never loses track of how many products are
 * selected, even when selected items are filtered out of view.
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
    <div className="no-print sticky bottom-0 z-10 mt-4 flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white/95 p-2.5 shadow-lg backdrop-blur sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 sm:p-3">
      <span className="text-sm font-semibold text-zinc-900 sm:mr-auto">
        {count} {count === 1 ? 'Produkt' : 'Produkte'} ausgewählt
      </span>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-1 sm:flex-wrap sm:items-center sm:justify-end">
        <button
          onClick={onToggleOnlySelected}
          className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium leading-tight text-zinc-700 transition-colors hover:bg-zinc-100 sm:px-3 sm:text-sm"
        >
          {onlySelected ? 'Alle anzeigen' : 'Nur Auswahl anzeigen'}
        </button>
        <button
          onClick={onClear}
          className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium leading-tight text-zinc-700 transition-colors hover:bg-zinc-100 sm:px-3 sm:text-sm"
        >
          Auswahl leeren
        </button>
        <button
          onClick={onCreateLabels}
          className="col-span-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold leading-tight text-white transition-colors hover:bg-blue-500 sm:col-span-1 sm:px-4 sm:py-1.5"
        >
          Preisschilder erstellen
        </button>
      </div>
    </div>
  );
}
