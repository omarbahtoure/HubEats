import { cn } from '@/lib/cn'; // Assurez-vous que cet alias fonctionne, sinon remplacez par votre utilitaire

export type LiveStatus = 'online' | 'offline' | 'maintenance';

interface LiveDotProps {
  status: LiveStatus;
  /** Étiquette texte à droite du dot (optionnelle). */
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  /** Permet d'envelopper le composant dans un badge protecteur (fond subtil) */
  withBadge?: boolean;
}

// Map sémantique pour l'accessibilité (A11y)
const STATUS_ACCESSIBILITY_LABELS: Record<LiveStatus, string> = {
  online: 'Système en ligne',
  offline: 'Système hors ligne',
  maintenance: 'En cours de maintenance',
};

export function LiveDot({
                          status,
                          label,
                          size = 'md',
                          className,
                          withBadge = false
                        }: LiveDotProps) {

  // Couleurs de fond précises
  const dotColorClass = {
    online: 'bg-verde',
    maintenance: 'bg-rosso',
    offline: 'bg-grigio-400',
  }[status];

  // Halo lumineux (ping) : plus doux et accordé à la couleur du point
  const pingColorClass = {
    online: 'bg-verde/50',
    maintenance: 'bg-rosso/50',
    offline: 'transparent',
  }[status];

  // Couleurs de texte pour un contraste optimal
  const labelColorClass = {
    online: 'text-verde-dark/90',
    maintenance: 'text-rosso-dark/90',
    offline: 'text-grigio-500',
  }[status];

  // Taille du point physique
  const dotSizeClass = {
    sm: 'h-1.5 w-1.5',
    md: 'h-2 w-2',
    lg: 'h-2.5 w-2.5',
  }[size];

  // Taille de la zone englobante pour s'aligner parfaitement sur le texte
  const containerSizeClass = {
    sm: 'h-3 w-3',
    md: 'h-4 w-4',
    lg: 'h-5 w-5',
  }[size];

  // Styles optionnels pour le conteneur global si `withBadge` est activé
  const badgeWrapperClass = withBadge
      ? {
        online: 'bg-verde-light/30 border border-verde/10 py-1 px-2.5 rounded-full',
        maintenance: 'bg-rosso-light/30 border border-rosso/10 py-1 px-2.5 rounded-full',
        offline: 'bg-grigio-100 border border-grigio-200/50 py-1 px-2.5 rounded-full',
      }[status]
      : '';

  const isLive = status !== 'offline';

  return (
      <span
          role="status"
          aria-live="polite"
          aria-label={`${STATUS_ACCESSIBILITY_LABELS[status]}${label ? ` : ${label}` : ''}`}
          className={cn(
              'inline-flex items-center gap-2 select-none align-middle transition-all duration-200',
              badgeWrapperClass,
              className
          )}
      >
      {/* Zone visuelle du voyant lumineux */}
        <span className={cn('relative flex items-center justify-center shrink-0', containerSizeClass)}>
        {isLive && (
            <span
                className={cn(
                    'absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping',
                    // On adoucit l'animation et on la coupe si l'utilisateur préfère réduire les mouvements
                    'motion-safe:[animation-duration:1.8s]',
                    pingColorClass,
                )}
                aria-hidden="true"
            />
        )}
          <span
              className={cn(
                  'relative inline-flex rounded-full transition-transform duration-300 shadow-sm',
                  dotSizeClass,
                  dotColorClass
              )}
              aria-hidden="true"
          />
      </span>

        {/* Libellé textuel */}
        {label && (
            <span
                className={cn(
                    'text-[10px] font-semibold tracking-wider uppercase leading-none mt-[1px]',
                    labelColorClass
                )}
            >
          {label}
        </span>
        )}
    </span>
  );
}

// Exportation par défaut indispensable pour éviter l'erreur "Element type is invalid"
export default LiveDot;
