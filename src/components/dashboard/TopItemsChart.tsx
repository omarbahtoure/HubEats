import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, Trophy, Medal, Award } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { formatPrice } from '@/lib/format';
import { cn } from '@/lib/cn';
import { t } from '@/i18n';
import { useOrdersFeedStore } from '@/stores/orders-feed.store';
import type { OrderResponse, TopItemPoint } from '@/api/types';

interface TopItemsChartProps {
  data: TopItemPoint[];
  loading?: boolean;
  /** Nombre max d'items affichés. Default 8. */
  limit?: number;
}

/** Styles des médailles pour le podium (Top 3). */
const RANK_STYLE = [
  {
    bg: 'bg-gradient-to-br from-verde to-verde-dark text-bianco shadow-verde',
    name: 'text-verde-dark font-bold',
    bar: 'bg-gradient-to-r from-verde to-verde-dark',
    Icon: Trophy,
  },
  {
    bg: 'bg-verde-light text-verde-dark ring-1 ring-verde/30',
    name: 'text-verde font-semibold',
    bar: 'bg-verde',
    Icon: Medal,
  },
  {
    bg: 'bg-warning-light text-warning-dark ring-1 ring-warning/40',
    name: 'text-verde font-semibold',
    bar: 'bg-verde/70',
    Icon: Award,
  },
] as const;

const OTHER_STYLE = {
  bg: 'bg-grigio-100 text-grigio-500',
  name: 'text-nero font-medium',
  bar: 'bg-grigio-300',
};

/** Agrège les top items à partir des commandes locales en mémoire (fallback). */
function aggregateFromOrders(orders: Record<string, OrderResponse>, limit: number): TopItemPoint[] {
  const map = new Map<string, TopItemPoint>();
  for (const order of Object.values(orders)) {
    // On ignore les commandes annulées dans le calcul des ventes
    if (order.status === 'CANCELLED') continue;
    for (const line of order.lines) {
      const existing = map.get(line.menuItemId);
      if (existing) {
        existing.quantitySold += line.quantity;
        existing.revenueCents += line.unitPriceCents * line.quantity;
      } else {
        map.set(line.menuItemId, {
          menuItemId: line.menuItemId,
          name: line.name,
          quantitySold: line.quantity,
          revenueCents: line.unitPriceCents * line.quantity,
        });
      }
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.quantitySold - a.quantitySold)
    .slice(0, limit);
}

export function TopItemsChart({ data, loading, limit = 8 }: TopItemsChartProps) {
  const localOrders = useOrdersFeedStore((s) => s.orders);

  const items = useMemo(() => {
    const safe = Array.isArray(data) ? data : [];
    const fromApi = [...safe]
      .filter((d): d is TopItemPoint => d != null)
      .filter((d) => (d.quantitySold ?? 0) > 0) // on rejette les zéros venant du back
      .sort((a, b) => (b.quantitySold ?? 0) - (a.quantitySold ?? 0))
      .slice(0, limit);

    if (fromApi.length > 0) return fromApi;

    // Fallback : agrégation locale depuis le store
    return aggregateFromOrders(localOrders, limit);
  }, [data, limit, localOrders]);

  const max = items[0]?.quantitySold ?? 0;
  const isEmpty = items.length === 0 || max === 0;

  return (
    <Card className="flex h-[380px] flex-col">
      <CardHeader title={t('dashboard.topItems')} description={t('dashboard.topItemsHint')} />

      {loading ? (
        <div className="flex-1 space-y-2 pr-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-grigio-100" />
          ))}
        </div>
      ) : isEmpty ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-verde-light text-verde">
            <TrendingUp className="h-7 w-7" aria-hidden />
          </div>
          <p className="text-sm font-semibold text-nero">{t('dashboard.topItemsEmpty')}</p>
          <p className="mt-1 max-w-[26ch] text-xs text-grigio-500">
            {t('dashboard.topItemsEmptyHint')}
          </p>
        </div>
      ) : (
        <ol className="flex-1 space-y-1.5 overflow-y-auto pr-1">
          {items.map((item, idx) => {
            const qty = item.quantitySold ?? 0;
            const pct = max > 0 ? Math.max(2, (qty / max) * 100) : 0;
            const isTop3 = idx < 3 && qty > 0;
            const style = isTop3 ? RANK_STYLE[idx] : OTHER_STYLE;
            const RankIcon = isTop3 ? RANK_STYLE[idx].Icon : null;
            const fullName = item.name ?? 'Inconnu';
            const displayName = fullName.length > 28 ? `${fullName.slice(0, 26)}…` : fullName;

            return (
              <motion.li
                key={item.menuItemId}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.04, duration: 0.25 }}
                className="group flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-grigio-50"
                title={fullName}
              >
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-transform group-hover:scale-105',
                    style.bg,
                  )}
                  aria-label={`Rang ${idx + 1}`}
                >
                  {RankIcon ? <RankIcon className="h-4 w-4" aria-hidden /> : idx + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-baseline justify-between gap-2">
                    <p className={cn('truncate text-sm', style.name)}>{displayName}</p>
                    <span className="shrink-0 font-mono text-xs font-semibold text-grigio-600 tabular-nums">
                      {formatPrice(item.revenueCents ?? 0)}
                    </span>
                  </div>

                  <div className="relative h-1.5 overflow-hidden rounded-full bg-grigio-100">
                    <motion.div
                      className={cn('absolute inset-y-0 left-0 rounded-full', style.bar)}
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ delay: idx * 0.04 + 0.1, duration: 0.5, ease: 'easeOut' }}
                    />
                  </div>

                  <p className="mt-1 text-[11px] text-grigio-500">
                    <span className="font-semibold text-nero">{qty}</span>{' '}
                    {qty <= 1 ? t('dashboard.saleSingular') : t('dashboard.salePlural')}
                  </p>
                </div>
              </motion.li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
