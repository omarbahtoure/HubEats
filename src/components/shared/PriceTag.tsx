import { formatPrice } from '@/lib/format';
import { cn } from '@/lib/cn';

export function PriceTag({
  cents,
  currency = 'MAD',
  className,
}: {
  cents: number;
  currency?: string;
  className?: string;
}) {
  return (
    <span className={cn('font-mono text-sm font-medium tabular-nums text-nero', className)}>
      {formatPrice(cents, currency)}
    </span>
  );
}
