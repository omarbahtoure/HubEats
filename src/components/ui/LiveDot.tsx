import { cn } from '@/lib/cn';

export type LiveStatus = 'online' | 'offline' | 'maintenance';

interface LiveDotProps {
  status: LiveStatus;
  /** Étiquette texte à droite du dot (optionnelle). */
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Voyant d'état "live" — convention universelle (Datadog, Grafana, Slack…) :
 *  - online      : point verde + halo doux qui s'étend (animate-ping)
 *  - maintenance : point rosso + halo doux qui s'étend (animate-ping)
 *  - offline     : point gris statique (pas de pulse, pas de signal)
 *
 * Le ping est sémantique (signale un état actif), pas décoratif → OK même
 * avec la règle "pas de motion gratuit".
 */
export function LiveDot({ status, label, size = 'md', className }: LiveDotProps) {
  const colorClass =
    status === 'online'
      ? 'bg-verde'
      : status === 'maintenance'
        ? 'bg-rosso'
        : 'bg-grigio-400';

  const labelColorClass =
    status === 'online'
      ? 'text-verde-dark'
      : status === 'maintenance'
        ? 'text-rosso-dark'
        : 'text-grigio-500';

  const containerSize = size === 'sm' ? 'h-2 w-2' : 'h-2.5 w-2.5';
  const isLive = status !== 'offline';

  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <span className={cn('relative flex items-center justify-center', containerSize)}>
        {isLive && (
          <span
            className={cn(
              'absolute inline-flex h-full w-full rounded-full opacity-60 animate-ping',
              colorClass,
            )}
            aria-hidden
          />
        )}
        <span
          className={cn('relative inline-flex rounded-full', containerSize, colorClass)}
          aria-hidden
        />
      </span>
      {label && (
        <span className={cn('text-xs font-medium uppercase tracking-wide', labelColorClass)}>
          {label}
        </span>
      )}
    </span>
  );
}
