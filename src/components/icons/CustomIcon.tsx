import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';

/**
 * Composant icône custom basé sur les PNG fournis dans
 * `public/icone_personaliser/`.
 *
 * Mode "mask" (défaut) : utilise mask-image + currentColor → toutes les classes
 * Tailwind `text-verde`, `text-rosso`, `dark:text-X` continuent de fonctionner.
 * Mode "image" : affichage direct du PNG (couleurs préservées).
 *
 * Signature compatible avec celle de Lucide :
 *  - className (h-X w-X Tailwind utilisés en priorité)
 *  - size (fallback si pas de classe de taille)
 *  - strokeWidth, aria-* (ignorés sur le PNG, mais acceptés sans warning)
 */
export interface CustomIconProps {
  /** Nom du fichier dans `public/icone_personaliser/` sans extension. */
  name: string;
  /** Taille en px si pas de classe Tailwind h-X w-X. Défaut : 24. */
  size?: number | string;
  /** "mask" (currentColor) ou "image" (PNG brut, défaut). */
  mode?: 'mask' | 'image';
  /**
   * Facteur de zoom interne pour compenser la marge transparente des PNG
   * source (souvent ~10–15% autour du contenu). Défaut : 1.35.
   * Mettre 1 pour désactiver.
   */
  zoom?: number;
  className?: string;
  style?: CSSProperties;
  title?: string;
  'aria-label'?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
  /** Accepté pour compat Lucide ,  ignoré côté PNG. */
  strokeWidth?: number | string;
  /** Accepté pour compat Lucide ,  ignoré côté PNG. */
  color?: string;
  onClick?: React.MouseEventHandler<HTMLElement>;
}

const TW_SIZE_RE = /(?:^|\s)(?:h-|w-)\d/;

export function CustomIcon({
  name,
  size = 22,
  // Mode par défaut : "image" → on garde les couleurs natives du PNG
  // (boîtes beige, sushi, etc.). Passe `mode="mask"` si tu veux la teinte
  // currentColor (utile pour les icônes monochromes dans un bouton coloré).
  mode = 'image',
  zoom = 1.10,
  className,
  style,
  title,
  onClick,
  ...aria
}: CustomIconProps) {
  const url = `/icone_personaliser/${name}.png`;
  // Si l'user passe `className="h-5 w-5"`, on laisse Tailwind gérer la taille
  const hasTailwindSize = typeof className === 'string' && TW_SIZE_RE.test(className);
  const sizeStyle: CSSProperties = hasTailwindSize
    ? {}
    : {
        width: typeof size === 'number' ? `${size}px` : size,
        height: typeof size === 'number' ? `${size}px` : size,
      };

  if (mode === 'image') {
    // Wrapper qui réserve la place ; l'<img> à l'intérieur est zoomée
    // pour compenser la marge transparente des PNG source.
    return (
      <span
        aria-hidden={aria['aria-hidden'] ?? (aria['aria-label'] ? undefined : true)}
        aria-label={aria['aria-label']}
        role={aria['aria-label'] ? 'img' : undefined}
        title={title}
        onClick={onClick}
        style={{
          ...sizeStyle,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'visible',
          flexShrink: 0,
          ...style,
        }}
        className={cn('inline-flex shrink-0 select-none', className)}
      >
        <img
          src={url}
          alt=""
          draggable={false}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            transform: zoom !== 1 ? `scale(${zoom})` : undefined,
            transformOrigin: 'center',
            pointerEvents: 'none',
          }}
        />
      </span>
    );
  }

  // Mode mask : currentColor
  const maskStyle: CSSProperties = {
    ...sizeStyle,
    backgroundColor: 'currentColor',
    WebkitMaskImage: `url(${url})`,
    maskImage: `url(${url})`,
    WebkitMaskSize: 'contain',
    maskSize: 'contain',
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
    WebkitMaskPosition: 'center',
    maskPosition: 'center',
    display: 'inline-block',
    verticalAlign: 'middle',
    flexShrink: 0,
    ...style,
  };

  return (
    <span
      role={aria['aria-label'] ? 'img' : undefined}
      aria-label={aria['aria-label']}
      aria-hidden={aria['aria-hidden'] ?? (aria['aria-label'] ? undefined : true)}
      title={title}
      onClick={onClick}
      style={maskStyle}
      className={cn('shrink-0 select-none', className)}
      data-icon={name}
    />
  );
}
