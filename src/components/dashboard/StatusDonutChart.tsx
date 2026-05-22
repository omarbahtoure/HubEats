import { useMemo } from 'react';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardHeader } from '@/components/ui/Card';
import { t } from '@/i18n';
import { useOrdersFeedStore } from '@/stores/orders-feed.store';
import type { OrderStatus, OrderStatusCount } from '@/api/types';

const STATUS_COLOR: Record<OrderStatus, string> = {
  CREATED: '#3B82F6',
  PENDING_PAYMENT: '#F59E0B',
  PAID: '#009246',
  PREPARING: '#1E40AF',
  READY: '#86EFAC',
  DELIVERED: '#007a3a',
  CANCELLED: '#CE2B37',
};

export function StatusDonutChart({
  data,
  loading,
}: {
  data: OrderStatusCount[];
  loading?: boolean;
}) {
  // Si le BFF ne renvoie pas la segmentation, on retombe sur le store local
  const localOrders = useOrdersFeedStore((s) => s.orders);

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

    // Fallback : compter depuis les commandes en mémoire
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
    <Card className="h-[380px]">
      <CardHeader
        title={t('dashboard.byStatusTitle')}
        description={t('dashboard.byStatusSubtitle')}
      />
      {loading ? (
        <div className="h-[280px] animate-pulse rounded-lg bg-grigio-100" />
      ) : chartData.length === 0 ? (
        <p className="py-12 text-center text-sm text-grigio-500">
          {t('dashboard.noData')}
        </p>
      ) : (
        <div className="relative">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                innerRadius={64}
                outerRadius={100}
                paddingAngle={2}
                animationDuration={600}
                stroke="#FFFFFF"
                strokeWidth={2}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.status} fill={STATUS_COLOR[entry.status]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: '1px solid #E5E7EB',
                  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                }}
                formatter={(value: number, name: string) => [`${value} cmd`, name]}
              />
              <Legend
                wrapperStyle={{ fontSize: 12, color: '#6B7280' }}
                iconSize={10}
                iconType="circle"
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-12">
            <span className="font-display text-2xl font-bold text-nero">{total}</span>
            <span className="text-xs uppercase tracking-wide text-grigio-400">
              {t('dashboard.totalOrders')}
            </span>
          </div>
        </div>
      )}
    </Card>
  );
}
