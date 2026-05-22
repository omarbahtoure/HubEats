import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardHeader } from '@/components/ui/Card';
import { formatPrice, formatShortDate } from '@/lib/format';
import { t } from '@/i18n';
import type { DailyRevenuePoint } from '@/api/types';

interface RevenueChartProps {
  data: DailyRevenuePoint[];
  loading?: boolean;
}

/** Format compact pour le YAxis : 1 250 → "1k", 12 500 → "12k", 1 200 000 → "1.2M". */
function shortMoney(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
  return String(Math.round(value));
}

export function RevenueChart({ data, loading }: RevenueChartProps) {
  const chartData = useMemo(() => {
    const safe = Array.isArray(data) ? data : [];
    // Tri chronologique ascendant — important pour le rendu de courbe
    return [...safe]
      .filter((d) => d != null)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((d) => ({
        ...d,
        label: formatShortDate(d.date),
        revenue: (d.revenueCents ?? 0) / 100,
      }));
  }, [data]);

  // Total + max pour les KPIs du header
  const total = chartData.reduce((s, d) => s + (d.revenueCents ?? 0), 0);
  const peak = chartData.reduce((m, d) => Math.max(m, d.revenueCents ?? 0), 0);

  // YAxis domain avec un peu d'air en haut pour éviter qu'un pic touche le bord
  const yMax = peak / 100;
  const yDomainMax = yMax > 0 ? Math.ceil(yMax * 1.15) : 100;

  return (
    <Card className="flex h-[380px] flex-col">
      <CardHeader
        title={t('dashboard.revenueChart')}
        action={
          chartData.length > 0 && (
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-grigio-400">
                Total période
              </p>
              <p className="font-display text-base font-bold text-verde">
                {formatPrice(total)}
              </p>
            </div>
          )
        }
      />

      <div className="-mx-2 flex-1">
        {loading ? (
          <div className="mx-2 h-full animate-pulse rounded-lg bg-grigio-100" />
        ) : chartData.length === 0 ? (
          <div className="flex h-full items-center justify-center px-6 text-center text-sm text-grigio-500">
            {t('dashboard.noData')}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
            >
              <defs>
                <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#009246" stopOpacity={0.4} />
                  <stop offset="50%" stopColor="#009246" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="#009246" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="2 4"
                stroke="#E5E7EB"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: '#9CA3AF' }}
                tickLine={false}
                axisLine={{ stroke: '#E5E7EB' }}
                interval="preserveStartEnd"
                minTickGap={28}
                padding={{ left: 8, right: 8 }}
              />
              <YAxis
                domain={[0, yDomainMax]}
                tick={{ fontSize: 10, fill: '#9CA3AF' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `${shortMoney(v)} DH`}
                width={56}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: '1px solid #E5E7EB',
                  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
                  padding: '8px 12px',
                }}
                labelStyle={{ color: '#6B7280', fontSize: 11, fontWeight: 600, marginBottom: 4 }}
                cursor={{ stroke: '#009246', strokeWidth: 1, strokeDasharray: '4 4' }}
                formatter={(_value, _name, item) => {
                  const p = item?.payload as
                    | { revenueCents?: number; orderCount?: number }
                    | undefined;
                  return [
                    p ? formatPrice(p.revenueCents ?? 0) : '—',
                    `Revenu${p?.orderCount ? ` (${p.orderCount} cmd)` : ''}`,
                  ];
                }}
              />
              <Area
                type="natural"
                dataKey="revenue"
                stroke="#009246"
                strokeWidth={2.5}
                fill="url(#revenueGrad)"
                fillOpacity={1}
                animationDuration={900}
                dot={{ r: 0, fill: '#009246', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#009246', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {chartData.length > 0 && (
        <p className="mt-1 text-right text-[10px] text-grigio-400">
          Pic : <span className="font-mono font-semibold text-grigio-600">{formatPrice(peak)}</span>
        </p>
      )}
    </Card>
  );
}
