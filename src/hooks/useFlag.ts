import { useFlagsStore } from '@/stores/flags.store';

export function useFlag(name: string, defaultValue = true): boolean {
  const flags = useFlagsStore((s) => s.flags);
  return flags[name] ?? defaultValue;
}
