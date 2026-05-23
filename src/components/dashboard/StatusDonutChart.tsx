import { useMemo, useState } from 'react';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardHeader } from '@/components/ui/Card';
import { t } from '@/i18n';
import { useOrdersFeedStore } from '@/stores/orders-feed.store';
import type { OrderStatus, OrderStatusCount } from '@/api/types';

const STATUS_COLOR: Record<OrderStatus, string> = {
  CREATED: '#3B82F6',          // Bleu pro
  PENDING_PAYMENT: '#2c1f03',  // Ambre
  PAID: '#f3fb03',             // Verde principal
  PREPARING: '#f59e0b',        // Bleu nuit
  READY: '#007a3a',            // Menthe clair
  DELIVERED: '#00067a',        // Verde foncé
  CANCELLED: '#CE2B37',        // Rosso de sécurité
};

/**
 * 1. Tooltip Customisé Volant
 */
const DonutCustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;

  const data = payload[0].payload;
  const color = STATUS_COLOR[data.status as OrderStatus];

  return (
      <div className="rounded-xl border border-grigio-200/80 bg-bianco/90 p-2.5 shadow-xl backdrop-blur-md select-none animate-in fade-in zoom-in-95 duration-150 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
        <span className="text-xs font-semibold text-grigio-600">{data.name} :</span>
        <span className="text-xs font-bold text-nero font-mono">{data.value} cmd</span>
      </div>
  );
};

/**
 * 2. Skeleton Réaliste de type Donut
 */
const DonutSkeleton = () => (
    <div className="flex flex-col items-center justify-center h-[280px] animate-pulse bg-bianco rounded-xl">
      <div className="h-40 w-40 rounded-full border-[20px] border-grigio-100 flex items-center justify-center" />
      <div className="mt-6 flex flex-wrap justify-center gap-4 w-full px-6">
        <div className="h-2 w-12 bg-grigio-100 rounded-full" />
        <div className="h-2 w-16 bg-grigio-100 rounded-full" />
        <div className="h-2 w-14 bg-grigio-100 rounded-full" />
      </div>
    </div>
);

export function StatusDonutChart({
                                   data,
                                   loading,
                                 }: {
  data: OrderStatusCount[];
  loading?: boolean;
}) {
  const localOrders = useOrdersFeedStore((s) => s.orders);
  // État local pour gérer l'opacité dynamique au survol
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const chartData = useMemo(() => {
    const safeData = Array.isArray(data) ? data : [];
    const validApi = safeData.filter((d) => d && d.count > 0);

    if (validApi.length > 0) {
      return validApi.map((d) => ({
        name: t(`orderStatus.${d.status}` as `orderStatus.${OrderStatus}`),
        value: d.count,
        status: d.status,
      }));
    }

    const counts: Partial<Record<OrderStatus, number>> = {};
    for (const order of Object.values(localOrders)) {
      counts[order.status] = (counts[order.status] ?? 0) + 1;
    }
    return Object.entries(counts)
        .filter(([, v]) => (v ?? 0) > 0)
        .map(([status, value]) => ({
          name: t(`orderStatus.${status}` as `orderStatus.${OrderStatus}`),
          value: value ?? 0,
          status: status as OrderStatus,
        }));
  }, [data, localOrders]);

  const total = chartData.reduce((sum, d) => sum + d.value, 0);

  return (
      <Card className="h-[390px] flex flex-col p-2 bg-bianco">
        <CardHeader
            title={t('dashboard.byStatusTitle')}
            description={t('dashboard.byStatusSubtitle')}
        />

        <div className="flex-1 mt-4 relative">
          {loading ? (
              <DonutSkeleton />
          ) : chartData.length === 0 ? (
              <div className="flex h-full items-center justify-center px-6 text-center text-sm text-grigio-400 font-medium">
                {t('dashboard.noData')}
              </div>
          ) : (
              <div className="h-full w-full relative">
                <ResponsiveContainer width="100%" height={290}>
                  <PieChart>
                    <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={68} // Élargi un poil pour un look plus aérien/fin
                        outerRadius={96}
                        paddingAngle={3} // Espace subtil entre les segments
                        animationDuration={500}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                        cx="50%"
                        cy="40%" // Décale le centre vers le haut pour laisser la place à la légende
                        onMouseEnter={(_, index) => setActiveIndex(index)}
                        onMouseLeave={() => setActiveIndex(null)}
                    >
                      {chartData.map((entry, index) => (
                          <Cell
                              key={entry.status}
                              fill={STATUS_COLOR[entry.status]}
                              // Effet d'atténuation sur les tranches non survolées
                              opacity={activeIndex === null || activeIndex === index ? 1 : 0.4}
                              className="transition-opacity duration-200 cursor-pointer outline-none"
                          />
                      ))}
                    </Pie>

                    <Tooltip content={<DonutCustomTooltip />} />

                    <Legend
                        verticalAlign="bottom"
                        align="center"
                        iconSize={8}
                        iconType="circle"
                        wrapperStyle={{
                          fontSize: 11,
                          fontWeight: 500,
                          color: '#6B7280',
                          paddingTop: 10
                        }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                {/* Indicateur Central (Total) parfaitement calibré sur l'axe Y=40% */}
                <div className="pointer-events-none absolute top-0 left-0 right-0 h-[232px] flex flex-col items-center justify-center select-none">
              <span className="text-3xl font-black tracking-tight text-nero leading-none">
                {total}
              </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-grigio-400 mt-1">
                {t('dashboard.totalOrders')}
              </span>
                </div>
              </div>
          )}
        </div>
      </Card>
  );
}

export default StatusDonutChart;
