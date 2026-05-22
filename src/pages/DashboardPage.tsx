import { useQuery } from '@tanstack/react-query';
import { Banknote, Package, Percent, ShoppingCart, AlertTriangle, Radio } from 'lucide-react';
import { getDashboard, getDailyRevenue, getTopItems } from '@/api/dashboard';
import { getOrdersByStatus } from '@/api/orders';
import { MetricCard } from '@/components/shared/MetricCard';
import { RevenueChart } from '@/components/dashboard/RevenueChart';
import { TopItemsChart } from '@/components/dashboard/TopItemsChart';
import { StatusDonutChart } from '@/components/dashboard/StatusDonutChart';
import { formatDate, formatPrice } from '@/lib/format';
import { t } from '@/i18n';

export function DashboardPage() {
  const dashboardQuery = useQuery({
    queryKey: ['dashboard'],
    queryFn: getDashboard,
    refetchInterval: 60_000,
  });

  const revenueQuery = useQuery({
    queryKey: ['dashboard', 'daily-revenue'],
    queryFn: () => getDailyRevenue(30),
  });

  const topItemsQuery = useQuery({
    queryKey: ['dashboard', 'top-items'],
    queryFn: () => getTopItems(8),
  });

  const byStatusQuery = useQuery({
    queryKey: ['dashboard', 'by-status'],
    queryFn: getOrdersByStatus,
  });

  const d = dashboardQuery.data;
  const loading = dashboardQuery.isLoading;
  const currency = d?.sales.currency ?? 'MAD';

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
            {t('dashboard.title')}
          </h1>
          {d?.generatedAt && (
            <p className="mt-1 flex items-center gap-2 text-sm text-grigio-500">
              <Radio className="h-3.5 w-3.5 text-verde" aria-hidden />
              {t('dashboard.updatedAt')} {formatDate(d.generatedAt)}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title={t('dashboard.todayRevenue')}
          value={d?.sales.available ? formatPrice(d.sales.todayRevenueCents, currency) : '—'}
          icon={Banknote}
          loading={loading}
        />
        <MetricCard
          title={t('dashboard.monthRevenue')}
          value={d?.sales.available ? formatPrice(d.sales.monthRevenueCents, currency) : '—'}
          icon={ShoppingCart}
          loading={loading}
        />
        <MetricCard
          title={t('dashboard.avgBasket')}
          value={d?.sales.available ? formatPrice(d.sales.avgBasketCents, currency) : '—'}
          subtitle={
            d?.sales.available
              ? `${d.sales.totalOrderCount} commandes au total`
              : undefined
          }
          icon={Package}
          loading={loading}
        />
        <MetricCard
          title={t('dashboard.margin')}
          value={
            d?.kpi
              ? `${d.kpi.grossMarginMonthPercent.toFixed(1)} %`
              : '—'
          }
          subtitle={
            d?.kpi ? formatPrice(d.kpi.grossMarginMonthCents, currency) : undefined
          }
          icon={Percent}
          loading={loading}
        />
      </div>

      {d?.stock.available && d.stock.lowStockCount > 0 && (
        <div
          className="flex items-center gap-3 rounded-xl border border-warning/30 bg-warning-light px-4 py-3 text-sm text-warning-dark"
          role="status"
        >
          <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden />
          <span>
            {t('dashboard.lowStock')} : <strong>{d.stock.lowStockCount}</strong> article(s)
          </span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <RevenueChart data={revenueQuery.data ?? []} loading={revenueQuery.isLoading} />
        <TopItemsChart data={topItemsQuery.data ?? []} loading={topItemsQuery.isLoading} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <StatusDonutChart data={byStatusQuery.data ?? []} loading={byStatusQuery.isLoading} />
        <div className="rounded-xl border border-grigio-200 bg-bianco p-6 shadow-md">
          <h3 className="text-lg font-semibold text-nero">{t('dashboard.expensesTitle')}</h3>
          <p className="mt-1 text-sm text-grigio-500">{t('dashboard.expensesSubtitle')}</p>
          {d?.expenses.available ? (
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wide text-grigio-400">
                  {t('dashboard.expensesToday')}
                </dt>
                <dd className="mt-1 font-display text-xl font-semibold text-nero">
                  {formatPrice(d.expenses.todayCents, d.expenses.currency)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-grigio-400">
                  {t('dashboard.expensesMonth')}
                </dt>
                <dd className="mt-1 font-display text-xl font-semibold text-nero">
                  {formatPrice(d.expenses.monthCents, d.expenses.currency)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-grigio-400">
                  {t('dashboard.expensesYear')}
                </dt>
                <dd className="mt-1 font-display text-xl font-semibold text-nero">
                  {formatPrice(d.expenses.yearCents, d.expenses.currency)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-grigio-400">
                  {t('dashboard.expensesTotal')}
                </dt>
                <dd className="mt-1 font-display text-xl font-semibold text-nero">
                  {formatPrice(d.expenses.totalCents, d.expenses.currency)}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-6 text-sm text-grigio-400">{t('dashboard.serviceUnavailable')}</p>
          )}
        </div>
      </div>
    </div>
  );
}
