import { useCallback, useEffect, useState } from 'react';

/**
 * Hook simple pour persister un state UI dans localStorage.
 * - SSR safe (lit dans un useEffect après mount si window absent)
 * - Cross-tab sync via storage event
 * - Validation optionnelle (rejette les valeurs corrompues)
 *
 * @example
 * const [view, setView] = useLocalStorage<'table' | 'kitchen'>('orders.view', 'table');
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  validator?: (value: unknown) => value is T,
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  const read = useCallback((): T => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return initialValue;
      const parsed = JSON.parse(raw) as unknown;
      if (validator && !validator(parsed)) return initialValue;
      return parsed as T;
    } catch {
      return initialValue;
    }
  }, [key, initialValue, validator]);

  const [value, setValue] = useState<T>(read);

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved =
          typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
        try {
          window.localStorage.setItem(key, JSON.stringify(resolved));
        } catch {
          /* quota full / private mode → ignore */
        }
        return resolved;
      });
    },
    [key],
  );

  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
    setValue(initialValue);
  }, [key, initialValue]);

  // Sync cross-tab : si une autre tab modifie la clé, on rafraîchit
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key !== key) return;
      if (e.newValue === null) {
        setValue(initialValue);
        return;
      }
      try {
        const parsed = JSON.parse(e.newValue) as unknown;
        if (validator && !validator(parsed)) return;
        setValue(parsed as T);
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, [key, initialValue, validator]);

  return [value, update, reset];
}
