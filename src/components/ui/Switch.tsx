import { cn } from '@/lib/cn';

interface SwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  loading?: boolean;
  /** Pour l'accessibilité ,  wrappe le switch dans un label si besoin. */
  ariaLabel?: string;
  size?: 'sm' | 'md';
}

/**
 * Switch sobre, sans animation gratuite : juste une transition CSS 200ms
 * sur le track + thumb. Pas de pulse, pas de glow permanent.
 */
export function Switch({
  checked,
  onChange,
  disabled,
  loading,
  ariaLabel,
  size = 'md',
}: SwitchProps) {
  const isLocked = disabled || loading;
  const trackSize = size === 'sm' ? 'h-5 w-9' : 'h-6 w-11';
  const thumbSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const thumbTranslate =
    size === 'sm'
      ? checked
        ? 'translate-x-[18px]'
        : 'translate-x-0.5'
      : checked
        ? 'translate-x-[22px]'
        : 'translate-x-0.5';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      aria-busy={loading || undefined}
      disabled={isLocked}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde focus-visible:ring-offset-2',
        trackSize,
        checked ? 'bg-verde' : 'bg-grigio-300',
        isLocked && 'cursor-not-allowed opacity-60',
      )}
    >
      <span
        className={cn(
          'inline-block transform rounded-full bg-bianco shadow transition-transform duration-200',
          thumbSize,
          thumbTranslate,
        )}
      />
    </button>
  );
}
