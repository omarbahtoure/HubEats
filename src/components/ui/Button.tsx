import { cva, type VariantProps } from 'class-variance-authority';
import { motion } from 'framer-motion';
import { Loader2 } from '@/lib/lucide-custom';
import { cn } from '@/lib/cn';

/**
 * Boutons Italian Touch ,  style prod inspiré Linear / Vercel / Stripe :
 *  - Primary verde : ombre colorée discrète au repos, halo verde au hover
 *  - Destructive rosso : même logique en rouge
 *  - Tonal verde : action secondaire affirmée (verde-light)
 *  - Outline / Ghost / Secondary : pas d'ombre colorée, juste hover bg
 *
 * Active scale 0.97 conservé (feedback tactile natif, pas de motion gratuit).
 */

const buttonVariants = cva(
    [
      // Base commune avec transition fluide pour l'inversion
      'group inline-flex items-center justify-center gap-2 rounded-lg font-medium',
      'transition-all duration-200 ease-in-out',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
      'disabled:pointer-events-none disabled:opacity-50',
      'active:scale-[0.97]', // Effet de pression légèrement accentué pour l'inversion
    ].join(' '),
    {
      variants: {
        variant: {
          primary: [
            'bg-verde text-bianco border border-transparent',
            'hover:bg-bianco hover:text-verde hover:border-verde',
            'focus-visible:ring-verde',
          ].join(' '),

          tonal: [
            'bg-verde-light text-verde-dark border border-transparent',
            'hover:bg-verde-dark hover:text-verde-light',
            'focus-visible:ring-verde',
          ].join(' '),

          secondary: [
            'bg-grigio-100 text-nero border border-transparent',
            'hover:bg-nero hover:text-bianco',
            'focus-visible:ring-grigio-400',
          ].join(' '),

          outline: [
            'bg-transparent text-nero border border-grigio-300',
            'hover:bg-nero hover:text-bianco hover:border-nero',
            'focus-visible:ring-verde',
          ].join(' '),

          ghost: [
            'bg-transparent text-grigio-700 border border-transparent',
            'hover:bg-nero hover:text-bianco',
            'focus-visible:ring-grigio-400',
          ].join(' '),

          destructive: [
            'bg-rosso text-bianco border border-transparent',
            'hover:bg-bianco hover:text-rosso hover:border-rosso',
            'focus-visible:ring-rosso',
          ].join(' '),

          'destructive-outline': [
            'bg-transparent text-rosso border border-rosso',
            'hover:bg-rosso hover:text-bianco',
            'focus-visible:ring-rosso',
          ].join(' '),
        },
        size: {
          sm: 'h-8 px-3 text-xs',
          md: 'h-10 px-4 text-sm',
          lg: 'h-11 px-6 text-base',
          icon: 'h-10 w-10 p-0',
        },
      },
      defaultVariants: { variant: 'primary', size: 'md' },
    },
);
export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  loading,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  // Si l'user passe `w-full` ou `flex-1` dans className, on l'applique aussi au
  // motion.div parent ,  sinon le bouton enfant essaie d'être large mais le
  // wrapper inline-flex le restreint → zone cliquable visuellement incomplète.
  const isFullWidth = typeof className === 'string' && /\bw-full\b/.test(className);
  const isFlexOne = typeof className === 'string' && /\bflex-1\b/.test(className);

  return (
    <motion.div
      whileTap={{ scale: 0.97 }}
      className={cn(
        'inline-flex',
        isFullWidth && 'w-full',
        isFlexOne && 'flex-1',
      )}
    >
      <button
        type={type}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading && (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
        )}
        {children}
      </button>
    </motion.div>
  );
}
