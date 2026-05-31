import { useMemo } from 'react';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieIcon } from '@/lib/lucide-custom';
import { Card, CardHeader } from '@/components/ui/Card';
import { formatPrice } from '@/lib/format';
import { t } from '@/i18n';
import type { ExpenseByCategoryEntry, ExpenseCategory } from '@/api/types';

interface ExpensesByCategoryChartProps {
  data: ExpenseByCategoryEntry[];
  loading?: boolean;
  currency?: string;
}

/** Palette par catégorie ,  alignée DS. */
const CATEGORY_COLOR: Record<ExpenseCategory, string> = {
  SUPPLIES: '#009246',
  UTILITIES: '#3B82F6',
  RENT: '#8B5CF6',
  SALARIES: '#F59E0B',
  MAINTENANCE: '#1E40AF',
  MARKETING: '#CE2B37',
  TAXES: '#374151',
  OTHER: '#9CA3AF',
};

export function ExpensesByCategoryChart({
  data,
  loading,
  currency = 'MAD',
}: ExpensesByCategoryChartProps) {
  const chartData = useMemo(() => {
    const safe = Array.isArray(data) ? data : [];
    return safe
      .filter((d) => d.amountCents > 0)
      .sort((a, b) => b.amountCents - a.amountCents)
      .map((d) => ({
        name: t(`expenses.category.${d.category}` as `expenses.category.${ExpenseCategory}`),
        value: d.amountCents,
        category: d.category,
      }));
  }, [data]);

  const total = chartData.reduce((s, d) => s + d.value, 0);

  return (
    <Card className="flex h-[420px] flex-col">
      <CardHeader
        title={t('expenses.byCategoryTitle')}
        description={t('expenses.byCategorySubtitle')}
      />

      {loading ? (
        <div className="flex-1 animate-pulse rounded-lg bg-grigio-100" />
      ) : chartData.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-info-light text-info-dark">
            <PieIcon className="h-7 w-7" aria-hidden />
          </div>
          <p className="text-sm text-grigio-500">{t('expenses.noCategoryData')}</p>
        </div>
      ) : (
        <div className="relative flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                innerRadius={70}
                outerRadius={110}
                paddingAngle={2}
                animationDuration={500}
                stroke="#FFFFFF"
                strokeWidth={2}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.category} fill={CATEGORY_COLOR[entry.category]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: '1px solid #E5E7EB',
                  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
                  padding: '8px 12px',
                }}
                formatter={(value: number, name: string) => [
                  formatPrice(value, currency),
                  name,
                ]}
              />
              <Legend
                wrapperStyle={{ fontSize: 11, color: '#6B7280' }}
                iconSize={10}
                iconType="circle"
                verticalAlign="bottom"
                height={28}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-12">
            <span className="font-display text-xl font-bold text-nero">
              {formatPrice(total, currency)}
            </span>
            <span className="text-[10px] uppercase tracking-wide text-grigio-400">
              Total période
            </span>
          </div>
        </div>
      )}
    </Card>
  );
}
