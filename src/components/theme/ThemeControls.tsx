'use client';

import type { ColorMode, PanelTheme } from '@/components/theme/ThemeProvider';
import { usePanelTheme } from '@/components/theme/ThemeProvider';

const THEMES: { value: PanelTheme; label: string; swatches: string[] }[] = [
  { value: 'classic', label: 'Klar', swatches: ['#2563eb', '#f8fafc', '#18181b'] },
  { value: 'fresh', label: 'Frisch', swatches: ['#0f766e', '#ecfdf5', '#134e4a'] },
  { value: 'graphite', label: 'Graphit', swatches: ['#d97706', '#27272a', '#f5f5f4'] },
];

const MODES: { value: ColorMode; label: string }[] = [
  { value: 'light', label: 'Hell' },
  { value: 'dark', label: 'Dunkel' },
];

export function ThemeControls({ compact = false }: { compact?: boolean }) {
  const { panelTheme, colorMode, setPanelTheme, setColorMode } = usePanelTheme();

  return (
    <div className={`flex items-center gap-2 ${compact ? 'flex-wrap' : ''}`}>
      <div className="flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5">
        {THEMES.map((theme) => (
          <button
            key={theme.value}
            type="button"
            onClick={() => setPanelTheme(theme.value)}
            className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
              panelTheme === theme.value
                ? 'bg-white text-zinc-900 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
            title={`Theme: ${theme.label}`}
          >
            <span className="flex -space-x-1">
              {theme.swatches.map((swatch) => (
                <span
                  key={swatch}
                  className="h-3 w-3 rounded-full border border-white"
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </span>
            <span className={compact ? '' : 'hidden lg:inline'}>{theme.label}</span>
          </button>
        ))}
      </div>

      <div className="flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5">
        {MODES.map((mode) => (
          <button
            key={mode.value}
            type="button"
            onClick={() => setColorMode(mode.value)}
            className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
              colorMode === mode.value
                ? 'bg-white text-zinc-900 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>
    </div>
  );
}
