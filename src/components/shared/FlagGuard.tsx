import { useFlag } from '@/hooks/useFlag';

export function FlagGuard({
  flag,
  children,
  fallback = null,
  defaultEnabled = true,
}: {
  flag: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  defaultEnabled?: boolean;
}) {
  const enabled = useFlag(flag, defaultEnabled);
  return enabled ? <>{children}</> : <>{fallback}</>;
}
