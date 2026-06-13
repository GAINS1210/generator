'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * App-wide selection of product ids for the label sheet. Lives at the root
 * layout so it survives navigation between menu items, and is mirrored to
 * localStorage so it also survives a full page reload.
 */
interface SelectionContextValue {
  selected: Set<string>;
  isSelected: (id: string) => boolean;
  toggle: (id: string) => void;
  add: (ids: string[]) => void;
  remove: (id: string) => void;
  clear: () => void;
  count: number;
}

const SelectionContext = createContext<SelectionContextValue | null>(null);

const STORAGE_KEY = 'mz.selection.v1';

export function SelectionProvider({ children }: { children: React.ReactNode }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // Hydrate from localStorage once after mount. This must run post-hydration
  // (not in a useState initializer) so server and client first render match.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const ids = JSON.parse(raw) as string[];
        // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional one-time hydration
        if (Array.isArray(ids)) setSelected(new Set(ids));
      }
    } catch {
      /* ignore corrupt storage */
    }
  }, []);

  // Persist selection changes with a small delay so rapid table clicks do not
  // hammer localStorage, while still protecting the current work on reload.
  useEffect(() => {
    const timeout = window.setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(selected)));
    } catch {
      /* ignore quota / private mode */
    }
    }, 750);

    return () => window.clearTimeout(timeout);
  }, [selected]);

  const toggle = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const add = useCallback((ids: string[]) => {
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.add(id));
      return next;
    });
  }, []);

  const remove = useCallback((id: string) => {
    setSelected((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const clear = useCallback(() => setSelected(new Set()), []);

  const value = useMemo<SelectionContextValue>(
    () => ({
      selected,
      isSelected: (id: string) => selected.has(id),
      toggle,
      add,
      remove,
      clear,
      count: selected.size,
    }),
    [selected, toggle, add, remove, clear],
  );

  return <SelectionContext.Provider value={value}>{children}</SelectionContext.Provider>;
}

export function useSelection(): SelectionContextValue {
  const ctx = useContext(SelectionContext);
  if (!ctx) throw new Error('useSelection must be used within a SelectionProvider');
  return ctx;
}
