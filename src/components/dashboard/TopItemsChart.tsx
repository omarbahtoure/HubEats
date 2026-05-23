import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, Trophy, Medal, Award } from '@/lib/lucide-custom';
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

/** Styles haut de gamme pour le podium (Top 3) */
const RANK_STYLE = [
  {
    bg: 'bg-gradient-to-br from-verde to-verde-dark text-bianco shadow-md shadow-verde/20 ring-1 ring-verde-dark/20',
    name: 'text-verde-dark font-bold',
    bar: 'bg-gradient-to-r from-verde to-verde-dark',
    Icon: Trophy,
  },
  {
    bg: 'bg-verde-light/60 text-verde-dark ring-1 ring-verde/20',
    name: 'text-verde-dark/90 font-semibold',
    bar: 'bg-verde/80',
    Icon: Medal,
  },
  {
    bg: 'bg-warning-light/60 text-warning-dark ring-1 ring-warning/30',
    name: 'text-warning-dark font-semibold',
    bar: 'bg-warning',
    Icon: Award,
  },
] as const;

const OTHER_STYLE = {
  bg: 'bg-grigio-100 text-grigio-500 font-mono text-[11px]',
  name: 'text-nero font-medium',
  bar: 'bg-grigio-200 group-hover:bg-grigio-300',
};

function aggregateFromOrders(orders: Record<string, OrderResponse>, limit: number): TopItemPoint[] {
  const map = new Map<string, TopItemPoint>();
  for (const order of Object.values(orders)) {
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

/**
 * Skeleton de chargement structurel et réaliste
 */
const TopItemsSkeleton = () => (
    <div className="flex-1 space-y-3 pr-1 animate-pulse">
      {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-2">
            <div className="h-9 w-9 shrink-0 rounded-full bg-grigio-100" />
            <div className="flex-1 space-y-2">
              <div className="flex justify-between">
                <div className="h-3 w-1/3 bg-grigio-100 rounded" />
                <div className="h-3 w-16 bg-grigio-100 rounded" />
              </div>
              <div className="h-1.5 w-full bg-grigio-100 rounded-full" />
            </div>
          </div>
      ))}
    </div>
);

export function TopItemsChart({ data, loading, limit = 8 }: TopItemsChartProps) {
  const localOrders = useOrdersFeedStore((s) => s.orders);

  const items = useMemo(() => {
    const safe = Array.isArray(data) ? data : [];
    const fromApi = [...safe]
        .filter((d): d is TopItemPoint => d != null)
        .filter((d) => (d.quantitySold ?? 0) > 0)
        .sort((a, b) => (b.quantitySold ?? 0) - (a.quantitySold ?? 0))
        .slice(0, limit);

    if (fromApi.length > 0) return fromApi;
    return aggregateFromOrders(localOrders, limit);
  }, [data, limit, localOrders]);

  const max = items[0]?.quantitySold ?? 0;
  const isEmpty = items.length === 0 || max === 0;

  return (
      <Card className="flex h-[390px] flex-col p-2 bg-bianco">
        <CardHeader title={t('dashboard.topItems')} description={t('dashboard.topItemsHint')} />

        <div className="flex-1 min-h-0 mt-2 relative">
          {loading ? (
              <TopItemsSkeleton />
          ) : isEmpty ? (
              <div className="flex h-full flex-col items-center justify-center text-center p-6 animate-in fade-in duration-300">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-verde-light/50 text-verde shadow-sm">
                  <TrendingUp className="h-6 w-6" aria-hidden />
                </div>
                <p className="text-sm font-bold text-nero tracking-tight">{t('dashboard.topItemsEmpty')}</p>
                <p className="mt-1 max-w-[26ch] text-xs text-grigio-400 font-medium leading-normal">
                  {t('dashboard.topItemsEmptyHint')}
                </p>
              </div>
          ) : (
              <ol className={cn(
                  "h-full space-y-1 overflow-y-auto pr-1 select-none",
                  // Custom scrollbar ultra-fine et élégante
                  "[&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-grigio-200/80 [&::-webkit-scrollbar-thumb]:rounded-full"
              )}>
                {items.map((item, idx) => {
                  const qty = item.quantitySold ?? 0;
                  const pct = max > 0 ? Math.max(3, (qty / max) * 100) : 0;
                  const isTop3 = idx < 3 && qty > 0;
                  const style = isTop3 ? RANK_STYLE[idx] : OTHER_STYLE;
                  const RankIcon = isTop3 ? RANK_STYLE[idx].Icon : null;
                  const fullName = item.name ?? 'Inconnu';
                  const displayName = fullName.length > 28 ? `${fullName.slice(0, 26)}…` : fullName;

                  return (
                      <motion.li
                          key={item.menuItemId}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.03, duration: 0.2, ease: "easeOut" }}
                          className="group flex items-center gap-3 rounded-xl p-2 transition-all duration-200 hover:bg-grigio-50/80"
                          title={fullName}
                      >
                        {/* Badge numérique ou icône de rang */}
                        <span
                            className={cn(
                                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-transform group-hover:scale-105',
                                style.bg,
                            )}
                            aria-label={`Rang ${idx + 1}`}
                        >
                    {RankIcon ? <RankIcon className="h-3.5 w-3.5" aria-hidden /> : idx + 1}
                  </span>

                        <div className="min-w-0 flex-1">
                          {/* Ligne Titre & Chiffre d'affaires */}
                          <div className="flex items-baseline justify-between gap-4">
                            <p className={cn('truncate text-xs tracking-tight', style.name)}>{displayName}</p>
                            <span className="shrink-0 font-mono text-xs font-bold text-grigio-700 tabular-nums">
                        {formatPrice(item.revenueCents ?? 0)}
                      </span>
                          </div>

                          {/* Conteneur de la jauge de progression */}
                          <div className="relative h-1.5 overflow-hidden rounded-full bg-grigio-100/70 mt-1.5">
                            <motion.div
                                className={cn('absolute inset-y-0 left-0 rounded-full transition-colors duration-200', style.bar)}
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ delay: idx * 0.03 + 0.1, duration: 0.6, ease: 'linear' }}
                            />
                          </div>

                          {/* Sous-texte : Volume des ventes */}
                          <p className="mt-1 text-[10px] text-grigio-400 font-medium">
                            <span className="font-bold text-grigio-700 font-mono">{qty}</span>{' '}
                            <span className="lowercase">
                        {qty <= 1 ? t('dashboard.saleSingular') : t('dashboard.salePlural')}
                      </span>
                          </p>
                        </div>
                      </motion.li>
                  );
                })}
              </ol>
          )}
        </div>
      </Card>
  );
}
