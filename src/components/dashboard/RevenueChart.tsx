import { useMemo } from 'react';
import {
    Line,
    LineChart,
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

function shortMoney(value: number): string {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
    return String(Math.round(value));
}

/** * 1. Tooltip Premium avec effet Glassmorphism
 */
const ChartCustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;

    const data = payload[0].payload;

    return (
        <div className="rounded-xl border border-grigio-200/80 bg-bianco/90 p-3 shadow-xl backdrop-blur-md select-none animate-in fade-in zoom-in-95 duration-150">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-grigio-400">
                {label}
            </p>
            <div className="flex items-baseline gap-2">
        <span className="tracking-tight text-sm font-bold text-nero">
          {formatPrice(data.revenueCents ?? 0)}
        </span>
                {data.orderCount > 0 && (
                    <span className="rounded bg-grigio-100 px-1.5 py-0.5 text-[10px] font-medium text-grigio-500">
            {data.orderCount} cmd
          </span>
                )}
            </div>
        </div>
    );
};

/** * 2. Un squelette de chargement qui imite la structure du graphique
 */
const ChartSkeleton = () => (
    <div className="flex h-full w-full animate-pulse flex-col justify-between rounded-xl bg-bianco p-6">
        <div className="flex flex-1 items-end gap-2 border-b border-grigio-100/70 pb-4">
            {[40, 55, 45, 60, 75, 50, 65, 80, 95, 70, 85, 100].map((height, i) => (
                <div
                    key={i}
                    className="w-full rounded-t-sm bg-grigio-100"
                    style={{ height: `${height}%`, opacity: (i + 3) / 15 }}
                />
            ))}
        </div>
        <div className="flex select-none justify-between pt-3 text-[10px] text-transparent">
            <span>•••••</span><span>•••••</span><span>•••••</span>
        </div>
    </div>
);

export function RevenueChart({ data, loading }: RevenueChartProps) {
    const chartData = useMemo(() => {
        const safe = Array.isArray(data) ? data : [];
        return [...safe]
            .filter((d) => d != null)
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
            .map((d) => ({
                ...d,
                label: formatShortDate(d.date),
                revenue: (d.revenueCents ?? 0) / 100,
            }));
    }, [data]);

    const total = chartData.reduce((s, d) => s + (d.revenueCents ?? 0), 0);
    const peak = chartData.reduce((m, d) => Math.max(m, d.revenueCents ?? 0), 0);

    const yMax = peak / 100;
    const yDomainMax = yMax > 0 ? Math.ceil(yMax * 1.15) : 100;

    return (
        <Card className="flex h-[390px] flex-col bg-bianco p-2">
            <CardHeader
                title={t('dashboard.revenueChart')}
                action={
                    chartData.length > 0 && (
                        <div className="text-right">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-grigio-400">
                                Total Période
                            </p>
                            <p className="mt-0.5 text-xl font-extrabold tracking-tight text-verde">
                                {formatPrice(total)}
                            </p>
                        </div>
                    )
                }
            />

            <div className="relative mt-4 flex-1">
                {loading ? (
                    <ChartSkeleton />
                ) : chartData.length === 0 ? (
                    <div className="flex h-full items-center justify-center px-6 text-center text-sm font-medium text-grigio-400">
                        {t('dashboard.noData')}
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        {/* On utilise LineChart au lieu de AreaChart */}
                        <LineChart
                            data={chartData}
                            margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                        >
                            {/* Grillage discret */}
                            <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="#F3F4F6"
                                vertical={false}
                            />

                            <XAxis
                                dataKey="label"
                                tick={{ fontSize: 10, fill: '#9CA3AF', fontWeight: 500 }}
                                tickLine={false}
                                axisLine={false}
                                dy={10}
                                interval="preserveStartEnd"
                                minTickGap={30}
                            />

                            <YAxis
                                domain={[0, yDomainMax]}
                                tick={{ fontSize: 10, fill: '#9CA3AF', fontWeight: 500 }}
                                tickLine={false}
                                axisLine={false}
                                dx={-4}
                                tickFormatter={(v) => shortMoney(v)}
                                width={65}
                            />

                            <Tooltip
                                content={<ChartCustomTooltip />}
                                cursor={{ stroke: '#009246', strokeWidth: 1.2, strokeDasharray: '4 4' }}
                            />

                            {/* On utilise Line avec type="natural" pour la courbe parfaite */}
                            <Line
                                type="natural"
                                dataKey="revenue"
                                stroke="#009246"
                                strokeWidth={3} /* Un peu plus épais pour un effet Premium */
                                animationDuration={700}
                                dot={{ r: 0 }}
                                activeDot={{
                                    r: 5,
                                    fill: '#009246',
                                    stroke: '#FFFFFF',
                                    strokeWidth: 2,
                                    className: "shadow-sm"
                                }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                )}
            </div>

            {chartData.length > 0 && !loading && (
                <div className="mt-4 flex items-center justify-between border-t border-grigio-100/60 px-2 pt-2">
          <span className="text-[10px] font-medium text-grigio-400">
            Devise : MAD (DH)
          </span>
                    <p className="text-[10px] font-medium text-grigio-400">
                        Pic d'activité : <span className="font-mono font-bold text-grigio-700">{formatPrice(peak)}</span>
                    </p>
                </div>
            )}
        </Card>
    );
}
