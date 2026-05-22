import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';

const badgeVariants = cva('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', {
  variants: {
    variant: {
      default: 'bg-grigio-100 text-grigio-700',
      success: 'bg-verde-light text-verde-dark',
      danger: 'bg-rosso-light text-rosso-dark',
      warning: 'bg-warning-light text-warning-dark',
      info: 'bg-info-light text-info-dark',
      purple: 'bg-purple-light text-purple-dark',
    },
  },
  defaultVariants: { variant: 'default' },
});

export function Badge({
  className,
  variant,
  children,
}: React.PropsWithChildren<VariantProps<typeof badgeVariants> & { className?: string }>) {
  return <span className={cn(badgeVariants({ variant }), className)}>{children}</span>;
}
