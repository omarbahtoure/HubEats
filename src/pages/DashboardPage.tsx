import { useQuery } from '@tanstack/react-query';
import {
  Package,
  Percent,
  AlertTriangle,
  Radio,
  TrendingDown,
  ArrowRight,
  BarChart3,
  Layers,
  LayoutDashboard,
  Wallet,
  Panier,
} from '@/lib/lucide-custom';
import { Link } from 'react-router-dom';

import { getDashboard, getDailyRevenue, getTopItems } from '@/api/dashboard';
import { getOrdersByStatus } from '@/api/orders';
import { MetricCard } from '@/components/shared/MetricCard';
import { RevenueChart } from '@/components/dashboard/RevenueChart';
import { TopItemsChart } from '@/components/dashboard/TopItemsChart';
import { StatusDonutChart } from '@/components/dashboard/StatusDonutChart';
import { formatDate, formatPrice } from '@/lib/format';
import { t } from '@/i18n';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';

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
      <div className="space-y-8 animate-in fade-in duration-500">

        {/* HEADER */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-4">
            <LayoutDashboard className="h-14 w-14 shrink-0" aria-hidden />
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
                {t('dashboard.title')}
              </h1>
              <p className="mt-1 flex items-center gap-2 text-sm font-medium text-grigio-500">
                <Radio className="h-4 w-4 animate-pulse text-verde" strokeWidth={2} aria-hidden />
                {d?.generatedAt ? (
                    <>Mise à jour à {formatDate(d.generatedAt)}</>
                ) : (
                    <>Synchronisation en direct...</>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* ALERTE STOCK (Design Premium & Épuré) */}
        {d?.stock.available && d.stock.lowStockCount > 0 && (
            <div className="group relative overflow-hidden rounded-2xl border border-warning/30 bg-gradient-to-r from-warning-light/90 to-warning-light/30 p-5 shadow-sm transition-all hover:shadow-md animate-in slide-in-from-top-4 duration-500">
              <div className="absolute -right-6 -top-6 text-warning/10 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-12">
                <AlertTriangle className="h-32 w-32" fill="currentColor" />
              </div>
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-warning/20 text-warning-dark shadow-inner">
                    <AlertTriangle className="h-6 w-6" strokeWidth={2} aria-hidden />
                  </div>
                  <div>
                    <h3 className="font-bold text-warning-dark text-base">
                      {t('dashboard.lowStock')}
                    </h3>
                    <p className="text-sm font-medium text-warning-dark/80">
                      <strong className="text-warning-dark text-lg mr-1">{d.stock.lowStockCount}</strong>
                      article(s) nécessitent un réapprovisionnement rapide.
                    </p>
                  </div>
                </div>
                <Link
                    to="/stocks"
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-warning-dark px-5 py-2.5 text-sm font-bold text-bianco transition-all hover:bg-warning hover:shadow-lg hover:shadow-warning/30 active:scale-95"
                >
                  Gérer les stocks
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </Link>
              </div>
            </div>
        )}

        {/* MÉTRIQUES PRINCIPALES */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 animate-in slide-in-from-bottom-4 duration-500 delay-100 fill-mode-both">
          <MetricCard
              title={t('dashboard.todayRevenue')}
              value={d?.sales.available ? formatPrice(d.sales.todayRevenueCents, currency) : ', '}
              icon={Wallet}            /* /icone_personaliser/Wallet.png */
              loading={loading}
          />
          <MetricCard
              title={t('dashboard.monthRevenue')}
              value={d?.sales.available ? formatPrice(d.sales.monthRevenueCents, currency) : ', '}
              icon={Panier}            /* /icone_personaliser/panier.png (à déposer) */
              loading={loading}
          />
          <MetricCard
              title={t('dashboard.avgBasket')}
              value={d?.sales.available ? formatPrice(d.sales.avgBasketCents, currency) : ', '}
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
                    : ', '
              }
              subtitle={
                d?.kpi ? formatPrice(d.kpi.grossMarginMonthCents, currency) : undefined
              }
              icon={Percent}
              loading={loading}
          />
        </div>

        {/* GRAPHIQUE PLEINE LARGEUR : REVENUS */}
        <div className="animate-in slide-in-from-bottom-4 duration-500 delay-200 fill-mode-both">
          <div className="w-full overflow-hidden rounded-2xl border border-grigio-200/60 bg-bianco shadow-sm transition-all duration-300 hover:shadow-md">
            {/* Si ton composant RevenueChart a déjà sa propre Card intégrée, tu pourrais avoir besoin d'ajuster le wrapper. J'assume qu'il s'adapte à son conteneur. */}
            <RevenueChart data={revenueQuery.data ?? []} loading={revenueQuery.isLoading} />
          </div>
        </div>

        {/* LIGNE GRAPHIQUES SECONDAIRES */}
        <div className="grid gap-6 lg:grid-cols-2 animate-in slide-in-from-bottom-4 duration-500 delay-300 fill-mode-both">
          <TopItemsChart data={topItemsQuery.data ?? []} loading={topItemsQuery.isLoading} />
          <StatusDonutChart data={byStatusQuery.data ?? []} loading={byStatusQuery.isLoading} />
        </div>

        {/* LIGNE WIDGETS FINANCIERS ET STOCKS */}
        <div className="grid gap-6 lg:grid-cols-2 animate-in slide-in-from-bottom-4 duration-500 delay-400 fill-mode-both">

          {/* WIDGET FINANCIER: DÉPENSES */}
          <Card className="flex flex-col p-6 transition-all duration-300 hover:shadow-md border-grigio-200/60">
            <div className="mb-6 flex items-start justify-between">
              <div className="flex gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-rosso/20 bg-rosso-light/50 text-rosso-dark shadow-sm">
                  <TrendingDown className="h-[22px] w-[22px]" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold tracking-tight text-nero">
                    {t('dashboard.expensesTitle')}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-grigio-500">
                    {t('dashboard.expensesSubtitle')}
                  </p>
                </div>
              </div>
            </div>

            {d?.expenses.available ? (
                <div className="mt-auto grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-grigio-100 bg-grigio-50/50 p-4 transition-colors hover:border-grigio-200 hover:bg-bianco">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-grigio-500">
                      {t('dashboard.expensesToday')}
                    </p>
                    <p className="mt-1 font-display text-2xl font-bold text-nero">
                      {formatPrice(d.expenses.todayCents, d.expenses.currency)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-grigio-100 bg-grigio-50/50 p-4 transition-colors hover:border-grigio-200 hover:bg-bianco">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-grigio-500">
                      {t('dashboard.expensesMonth')}
                    </p>
                    <p className="mt-1 font-display text-2xl font-bold text-nero">
                      {formatPrice(d.expenses.monthCents, d.expenses.currency)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-grigio-100 bg-grigio-50/50 p-4 transition-colors hover:border-grigio-200 hover:bg-bianco">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-grigio-500">
                      {t('dashboard.expensesYear')}
                    </p>
                    <p className="mt-1 font-display text-2xl font-bold text-nero">
                      {formatPrice(d.expenses.yearCents, d.expenses.currency)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-grigio-200 bg-nero p-4 text-bianco shadow-md">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-grigio-400">
                      {t('dashboard.expensesTotal')}
                    </p>
                    <p className="mt-1 font-display text-2xl font-bold text-bianco">
                      {formatPrice(d.expenses.totalCents, d.expenses.currency)}
                    </p>
                  </div>
                </div>
            ) : (
                <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-grigio-200 bg-grigio-50/50">
                  <p className="text-sm font-medium text-grigio-400">{t('dashboard.serviceUnavailable')}</p>
                </div>
            )}
          </Card>

          {/* NOUVEAU WIDGET : GRAPHIQUE SANTÉ DES STOCKS */}
          <Card className="flex flex-col p-6 transition-all duration-300 hover:shadow-md border-grigio-200/60">
            <div className="mb-6 flex items-start justify-between">
              <div className="flex gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-info/20 bg-info-light/50 text-info-dark shadow-sm">
                  <Layers className="h-[22px] w-[22px]" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold tracking-tight text-nero">
                    Santé des Stocks
                  </h3>
                  <p className="mt-1 text-sm font-medium text-grigio-500">
                    Aperçu de l'état de votre inventaire.
                  </p>
                </div>
              </div>
              <BarChart3 className="h-5 w-5 text-grigio-300" strokeWidth={1.5} />
            </div>

            {loading ? (
                <div className="flex flex-1 flex-col justify-center space-y-4">
                  <div className="h-4 w-full animate-pulse rounded bg-grigio-100" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-grigio-100" />
                </div>
            ) : d?.stock.available ? (
                <div className="mt-auto flex flex-col justify-end space-y-6">

                  {/* Jauge Visuelle */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm font-semibold">
                      <span className="text-nero">Articles critiques</span>
                      <span className={cn(d.stock.lowStockCount > 0 ? "text-warning-dark" : "text-verde-dark")}>
                    {d.stock.lowStockCount} alerte(s)
                  </span>
                    </div>
                    {/* Barre de progression CSS */}
                    <div className="h-3 w-full overflow-hidden rounded-full bg-grigio-100">
                      <div
                          className={cn(
                              "h-full rounded-full transition-all duration-1000",
                              d.stock.lowStockCount > 0 ? "bg-warning" : "bg-verde"
                          )}
                          // On simule un pourcentage pour le visuel. S'il y a des alertes, on remplit un peu la barre rouge.
                          style={{ width: d.stock.lowStockCount > 0 ? '25%' : '100%' }}
                      />
                    </div>
                    <p className="text-[11px] text-grigio-500">
                      {d.stock.lowStockCount === 0
                          ? "Votre inventaire est parfaitement approvisionné."
                          : "Certains articles ont atteint leur seuil critique."}
                    </p>
                  </div>

                  {/* Raccourcis Rapides */}
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-grigio-100">
                    <Link to="/stocks" className="group flex items-center justify-between rounded-xl border border-grigio-200 bg-grigio-50 px-4 py-3 transition-colors hover:bg-bianco hover:border-grigio-300">
                      <span className="text-sm font-semibold text-grigio-700">Inventaire total</span>
                      <ArrowRight className="h-4 w-4 text-grigio-400 transition-transform group-hover:translate-x-1" strokeWidth={2} />
                    </Link>
                    <Link to="/stocks?filter=low" className="group flex items-center justify-between rounded-xl border border-warning/20 bg-warning-light/30 px-4 py-3 transition-colors hover:bg-warning-light/50">
                      <span className="text-sm font-semibold text-warning-dark">Voir les alertes</span>
                      <ArrowRight className="h-4 w-4 text-warning-dark transition-transform group-hover:translate-x-1" strokeWidth={2} />
                    </Link>
                  </div>

                </div>
            ) : (
                <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-grigio-200 bg-grigio-50/50">
                  <p className="text-sm font-medium text-grigio-400">Données de stock indisponibles</p>
                </div>
            )}
          </Card>

        </div>
      </div>
  );
}
