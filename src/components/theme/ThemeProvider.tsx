'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type PanelTheme = 'classic' | 'fresh' | 'graphite';
export type ColorMode = 'light' | 'dark';

type ThemeContextValue = {
  panelTheme: PanelTheme;
  colorMode: ColorMode;
  setPanelTheme: (theme: PanelTheme) => void;
  setColorMode: (mode: ColorMode) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = 'mz-panel-theme';

function readInitialTheme(): { panelTheme: PanelTheme; colorMode: ColorMode } {
  if (typeof window === 'undefined') return { panelTheme: 'classic', colorMode: 'light' };
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<ThemeContextValue>;
    return {
      panelTheme: stored.panelTheme === 'fresh' || stored.panelTheme === 'graphite' ? stored.panelTheme : 'classic',
      colorMode: stored.colorMode === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return { panelTheme: 'classic', colorMode: 'light' };
  }
}

function applyTheme(panelTheme: PanelTheme, colorMode: ColorMode) {
  const root = document.documentElement;
  root.dataset.panelTheme = panelTheme;
  root.dataset.colorMode = colorMode;
  root.classList.toggle('dark', colorMode === 'dark');
  root.style.colorScheme = colorMode;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState(readInitialTheme);

  useEffect(() => {
    applyTheme(theme.panelTheme, theme.colorMode);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
  }, [theme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      panelTheme: theme.panelTheme,
      colorMode: theme.colorMode,
      setPanelTheme: (panelTheme) => setTheme((current) => ({ ...current, panelTheme })),
      setColorMode: (colorMode) => setTheme((current) => ({ ...current, colorMode })),
    }),
    [theme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function usePanelTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('usePanelTheme must be used inside ThemeProvider');
  return value;
}
