import { useQuery } from '@tanstack/react-query';
import { PackagePlus } from '@/lib/lucide-custom';
import { listSupplementsForItem } from '@/api/supplements';
import { cn } from '@/lib/cn';

/**
 * Badge qui affiche le nombre de suppléments liés à un MenuItem.
 * - Lazy fetch (1 requête par item visible)
 * - React Query cache : si l'item est ré-affiché, instant
 * - Tag visuel : 0 = grisé, ≥1 = verde-light
 */
export function SupplementsCountBadge({
  itemId,
  className,
}: {
  itemId: string;
  className?: string;
}) {
  const query = useQuery({
    queryKey: ['supplements', 'count', itemId],
    queryFn: () => listSupplementsForItem(itemId),
    staleTime: 60_000, // 1 min ,  pas critique d'être 100% synchro
  });

  if (query.isLoading) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-md bg-grigio-100 px-1.5 py-0.5 text-[10px] font-medium text-grigio-400',
          className,
        )}
      >
        <PackagePlus className="h-3 w-3" aria-hidden />
        …
      </span>
    );
  }

  const count = query.data?.length ?? 0;
  const hasSome = count > 0;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
        hasSome
          ? 'bg-verde-light text-verde-dark'
          : 'bg-grigio-100 text-grigio-500',
        className,
      )}
      title={`${count} supplément(s) lié(s) à cet article`}
    >
      <PackagePlus className="h-3 w-3" aria-hidden />
      {count}
    </span>
  );
}
