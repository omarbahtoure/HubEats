import { useCallback, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';
type ThemePref = Theme | 'system';

const STORAGE_KEY = 'ui.theme';

function readPref(): ThemePref {
  if (typeof window === 'undefined') return 'system';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
    return 'system';
  } catch {
    return 'system';
  }
}

function systemTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function resolve(pref: ThemePref): Theme {
  return pref === 'system' ? systemTheme() : pref;
}

function applyTheme(theme: Theme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') root.classList.add('dark');
  else root.classList.remove('dark');
  root.setAttribute('data-theme', theme);
  // Met à jour la couleur de la barre système mobile
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'dark' ? '#0F1417' : '#FFFFFF';
}

/**
 * Hook qui gère le thème (light / dark / system).
 * - Lit la préférence depuis localStorage
 * - Écoute les changements de préférence système si pref = "system"
 * - Applique la classe `.dark` sur `<html>` à chaque changement
 */
export function useTheme(): {
  theme: Theme;
  pref: ThemePref;
  setPref: (next: ThemePref) => void;
  toggle: () => void;
} {
  const [pref, setPrefState] = useState<ThemePref>(() => readPref());
  const [theme, setTheme] = useState<Theme>(() => resolve(readPref()));

  // Applique le thème à chaque changement
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // Si pref = system → écoute changements OS
  useEffect(() => {
    if (pref !== 'system') {
      setTheme(pref);
      return;
    }
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setTheme(e.matches ? 'dark' : 'light');
    setTheme(mql.matches ? 'dark' : 'light');
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [pref]);

  // Sync cross-tab
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      const next = readPref();
      setPrefState(next);
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);

  const setPref = useCallback((next: ThemePref) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
    setPrefState(next);
  }, []);

  const toggle = useCallback(() => {
    setPref(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setPref]);

  return { theme, pref, setPref, toggle };
}
