'use client';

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
    <div className="no-print mt-4 mb-6 rounded-xl border border-zinc-200 bg-white p-2.5 shadow-sm sm:sticky sm:bottom-3 sm:z-10 sm:mb-3 sm:bg-white/95 sm:shadow-lg sm:backdrop-blur">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-zinc-900">
            {count} {count === 1 ? 'Produkt' : 'Produkte'} ausgewählt
          </div>
          <div className="text-xs text-zinc-400">Auswahl bleibt erhalten, auch wenn du Filter änderst.</div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-end">
          <button
            onClick={onToggleOnlySelected}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium leading-tight text-zinc-700 transition-colors hover:bg-zinc-100 sm:text-sm"
          >
            {onlySelected ? 'Alle anzeigen' : 'Auswahl anzeigen'}
          </button>
          <button
            onClick={onClear}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium leading-tight text-zinc-700 transition-colors hover:bg-zinc-100 sm:text-sm"
          >
            Auswahl leeren
          </button>
          <button
            onClick={onCreateLabels}
            className="col-span-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold leading-tight text-white transition-colors hover:bg-blue-500 sm:col-span-1 sm:py-1.5"
          >
            Preisschilder erstellen
          </button>
        </div>
      </div>
    </div>
  );
}
