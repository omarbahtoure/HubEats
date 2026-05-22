import fr from './fr.json';

type NestedKeyOf<O extends object> = {
  [K in keyof O & string]: O[K] extends object ? `${K}.${NestedKeyOf<O[K]>}` : K;
}[keyof O & string];

export type I18nKey = NestedKeyOf<typeof fr>;

/**
 * Récupère une traduction par clé pointée (ex: "orders.title").
 * @param key chemin pointé dans fr.json (typé) ou string libre
 * @param fallback chaîne renvoyée si la clé est absente
 */
export function t(key: I18nKey | string, fallback?: string): string {
  const parts = key.split('.');
  let cur: unknown = fr;
  for (const p of parts) {
    if (cur && typeof cur === 'object' && p in cur) {
      cur = (cur as Record<string, unknown>)[p];
    } else {
      return fallback ?? key;
    }
  }
  return typeof cur === 'string' ? cur : (fallback ?? key);
}

export function errorMessage(code: string): string {
  const k = `errors.${code}` as I18nKey;
  const msg = t(k);
  return msg === k ? t('errors.default') : msg;
}
