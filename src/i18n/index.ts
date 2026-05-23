import { create } from 'zustand';
import fr from './fr.json';
import en from './en.json';
import ar from './ar.json';

export type Locale = 'fr' | 'en' | 'ar';

export const LOCALES: { value: Locale; label: string; nativeLabel: string; dir: 'ltr' | 'rtl' }[] = [
  { value: 'fr', label: 'Français', nativeLabel: 'Français', dir: 'ltr' },
  { value: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr' },
  { value: 'ar', label: 'العربية', nativeLabel: 'العربية', dir: 'rtl' },
];

const DICTS: Record<Locale, Record<string, unknown>> = {
  fr,
  en,
  ar,
};

const STORAGE_KEY = 'ui.locale';

function detectInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'fr';
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY) as Locale | null;
    if (stored === 'fr' || stored === 'en' || stored === 'ar') return stored;
  } catch {
    /* ignore */
  }
  const nav = (navigator.language || 'fr').toLowerCase();
  if (nav.startsWith('en')) return 'en';
  if (nav.startsWith('ar')) return 'ar';
  return 'fr';
}

// ============= TYPES =============

type NestedKeyOf<O extends object> = {
  [K in keyof O & string]: O[K] extends object ? `${K}.${NestedKeyOf<O[K]>}` : K;
}[keyof O & string];

// L'union typée s'appuie sur FR (langue canonique, la plus complète)
export type I18nKey = NestedKeyOf<typeof fr>;

// ============= STORE =============

interface LocaleState {
  locale: Locale;
  dir: 'ltr' | 'rtl';
  setLocale: (next: Locale) => void;
  hydrate: () => void;
}

function dirOf(locale: Locale): 'ltr' | 'rtl' {
  return LOCALES.find((l) => l.value === locale)?.dir ?? 'ltr';
}

function applyHtmlAttributes(locale: Locale, dir: 'ltr' | 'rtl'): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale;
  document.documentElement.dir = dir;
}

const initialLocale = detectInitialLocale();

export const useLocaleStore = create<LocaleState>((set) => ({
  locale: initialLocale,
  dir: dirOf(initialLocale),

  setLocale: (next) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
    const dir = dirOf(next);
    applyHtmlAttributes(next, dir);
    set({ locale: next, dir });
  },

  hydrate: () => {
    applyHtmlAttributes(initialLocale, dirOf(initialLocale));
  },
}));

// Applique les attributs HTML au boot
applyHtmlAttributes(initialLocale, dirOf(initialLocale));

// ============= LOOKUP =============

function lookup(dict: Record<string, unknown>, key: string): string | undefined {
  const parts = key.split('.');
  let cur: unknown = dict;
  for (const p of parts) {
    if (cur && typeof cur === 'object' && p in cur) {
      cur = (cur as Record<string, unknown>)[p];
    } else {
      return undefined;
    }
  }
  return typeof cur === 'string' ? cur : undefined;
}

/**
 * Traduit une clé pointée.
 * Chaîne de fallback : locale active → français → clé brute (ou `fallback` si fourni).
 *
 * Note : c'est une fonction globale qui lit le store. Les composants se re-render
 * via React Query / Zustand quand la locale change. Pour les composants statiques,
 * on force un re-render via key sur App (cf. App.tsx).
 */
export function t(key: I18nKey | string, fallback?: string): string {
  const locale = useLocaleStore.getState().locale;
  const fromActive = lookup(DICTS[locale], key);
  if (fromActive !== undefined) return fromActive;
  // Fallback FR (langue de référence)
  if (locale !== 'fr') {
    const fromFr = lookup(DICTS.fr, key);
    if (fromFr !== undefined) return fromFr;
  }
  return fallback ?? key;
}

export function errorMessage(code: string): string {
  const k = `errors.${code}` as I18nKey;
  const msg = t(k);
  return msg === k ? t('errors.default') : msg;
}
