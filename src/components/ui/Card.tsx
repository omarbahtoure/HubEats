import { motion } from 'framer-motion';
import { cn } from '@/lib/cn';

/**
 * Card sobre ,  border + ombre quasi-nulle (~0,03 alpha).
 * Le bg `bg-bianco` et `border-grigio-200` sont overridés globalement
 * dans `globals.css` pour basculer light/dark automatiquement.
 */
export function Card({
  className,
  children,
  hover = false,
}: {
  className?: string;
  children: React.ReactNode;
  hover?: boolean;
}) {
  const Comp = hover ? motion.div : 'div';
  const motionProps = hover
    ? { whileHover: { y: -1 }, transition: { duration: 0.15 } }
    : {};

  return (
    <Comp
      className={cn(
        'rounded-xl border border-grigio-200 bg-bianco p-6 shadow-sm',
        className,
      )}
      {...motionProps}
    >
      {children}
    </Comp>
  );
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div>
        <h3 className="text-lg font-semibold text-nero">{title}</h3>
        {description && <p className="mt-0.5 text-sm text-grigio-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}
