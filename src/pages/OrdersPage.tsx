import { useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Download,
  RefreshCw,
  Search,
  ArrowRightLeft,
  Ban,
  Radio,
  ShoppingBag,
  ChefHat,
  LayoutList,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Filter,
  Tag,
  Hash,
  Activity,
  Wallet,
  CreditCard,
} from '@/lib/lucide-custom';

import { Skeleton } from '@/components/ui/Skeleton';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input'; // <-- Nos super-composants
import { Dialog } from '@/components/ui/Dialog';
import { Sheet } from '@/components/ui/Sheet';
import { OrderStatusBadge } from '@/components/shared/OrderStatusBadge';
import { PriceTag } from '@/components/shared/PriceTag';
import { KitchenView } from '@/components/orders/KitchenView';
import { CancelOrderDialog } from '@/components/orders/CancelOrderDialog';
import { useOrders } from '@/hooks/useOrders';
import { useAuth } from '@/hooks/useAuth';
import { hasPermission } from '@/config/rbac';
import {
  cancelOrder,
  changeOrderStatus,
  exportOrdersCsv,
  filterOrders,
  type OrderFilters,
  type OrderSort,
  type DatePreset,
} from '@/api/orders';
import type { OrderResponse, OrderStatus, OrderType } from '@/api/types';
import { getAllowedNextStatuses, canCancelOrder } from '@/lib/order-transitions';
import { formatRelativeOrAbsolute } from '@/lib/format';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';
import { cn } from '@/lib/cn';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useOrdersFeedStore } from '@/stores/orders-feed.store';
import { formatOrderNumber, parseOrderInput, findUuidByOrderNumber } from '@/lib/order-numbering';

type OrdersView = 'table' | 'kitchen';

const DEFAULT_FILTERS: OrderFilters = {
  status: 'ALL',
  orderType: 'ALL',
  search: '',
  datePreset: 'all',
  sort: 'dateDesc',
};

const DATE_PRESETS: { value: DatePreset; key: 'orders.dateAll' | 'orders.dateToday' | 'orders.date7d' | 'orders.date30d' }[] = [
  { value: 'all', key: 'orders.dateAll' },
  { value: 'today', key: 'orders.dateToday' },
  { value: '7d', key: 'orders.date7d' },
  { value: '30d', key: 'orders.date30d' },
];

const SORT_OPTIONS: { value: OrderSort; key: 'orders.sortDateDesc' | 'orders.sortDateAsc' | 'orders.sortTotalDesc' | 'orders.sortTotalAsc' }[] = [
  { value: 'dateDesc', key: 'orders.sortDateDesc' },
  { value: 'dateAsc', key: 'orders.sortDateAsc' },
  { value: 'totalDesc', key: 'orders.sortTotalDesc' },
  { value: 'totalAsc', key: 'orders.sortTotalAsc' },
];

function dhToCents(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const n = parseFloat(value.replace(',', '.'));
  return Number.isFinite(n) ? Math.round(n * 100) : undefined;
}

const ALL_STATUSES: (OrderStatus | 'ALL')[] = [
  'ALL',
  'CREATED',
  'PENDING_PAYMENT',
  'PAID',
  'PREPARING',
  'READY',
  'DELIVERED',
  'CANCELLED',
];

const ORDER_TYPES: (OrderType | 'ALL')[] = ['ALL', 'DELIVERY', 'TAKEAWAY'];

export function OrdersPage() {
  const { role } = useAuth();
  const { orders, fetchAndUpsert, stats, statsLoading, refreshStats } = useOrders();
  const upsert = useOrdersFeedStore((s) => s.upsert);

  const highlightedIds = useOrdersFeedStore((s) => s.highlightedIds);
  const [view, setView] = useLocalStorage<OrdersView>(
      'orders.view',
      'table',
      (v): v is OrdersView => v === 'table' || v === 'kitchen',
  );
  const [filters, setFilters] = useLocalStorage<OrderFilters>(
      'orders.filters',
      DEFAULT_FILTERS,
      (v): v is OrderFilters => v != null && typeof v === 'object',
  );
  const [showAdvanced, setShowAdvanced] = useLocalStorage<boolean>(
      'orders.showAdvanced',
      false,
      (v): v is boolean => typeof v === 'boolean',
  );

  const [amountMinStr, setAmountMinStr] = useState(
      filters.amountMinCents != null ? (filters.amountMinCents / 100).toString() : '',
  );
  const [amountMaxStr, setAmountMaxStr] = useState(
      filters.amountMaxCents != null ? (filters.amountMaxCents / 100).toString() : '',
  );

  const [loadId, setLoadId] = useState('');
  const [loadingId, setLoadingId] = useState(false);
  const [selected, setSelected] = useState<OrderResponse | null>(null);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<OrderStatus | null>(null);
  const [cancelTarget, setCancelTarget] = useState<OrderResponse | null>(null);

  const filtered = useMemo(() => filterOrders(orders, filters), [orders, filters]);
  const canExport = hasPermission(role, 'exportCsv');
  const canTransition = hasPermission(role, 'orderTransitions');

  /**
   * Statuts livraison à exclure du kanban cuisine.
   * Dès que le livreur a récupéré la commande, elle quitte la file (le
   * statut commande reste READY tant que la livraison n'est pas DELIVERED).
   */
  const deliveryStatuses = useOrdersFeedStore((s) => s.deliveryStatuses);
  const kitchenOrders = useMemo(() => {
    return filtered.filter((o) => {
      const ds = deliveryStatuses[o.id];
      return ds !== 'PICKED_UP' && ds !== 'IN_TRANSIT' && ds !== 'DELIVERED';
    });
  }, [filtered, deliveryStatuses]);

  const hasActiveFilters =
      (filters.status && filters.status !== 'ALL') ||
      (filters.orderType && filters.orderType !== 'ALL') ||
      (filters.search ?? '').length > 0 ||
      (filters.datePreset && filters.datePreset !== 'all') ||
      filters.amountMinCents != null ||
      filters.amountMaxCents != null ||
      (filters.sort && filters.sort !== 'dateDesc');

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setAmountMinStr('');
    setAmountMaxStr('');
  };

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
        changeOrderStatus(id, status),
    onSuccess: (order) => {
      upsert(order);
      setSelected(order);
      setStatusDialogOpen(false);
      setPendingStatus(null);
      toast.success(t('orders.statusUpdated'));
    },
    onError: (e) => {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => cancelOrder(id, reason),
    onSuccess: (order) => {
      upsert(order);
      setSelected(order);
      setCancelTarget(null);
      toast.success(t('orders.cancelled'));
    },
    onError: (e) => {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },
  });

  const handleLoadById = async () => {
    const raw = loadId.trim();
    if (!raw) return;

    const parsed = parseOrderInput(raw);

    // Format non reconnu (ni UUID ni numéro)
    if (parsed.kind === 'unknown') {
      toast.error('Format invalide : utilise N°0042 ou un UUID complet.');
      return;
    }

    // Numéro séquentiel : on le résout EN MÉMOIRE sur la liste chargée
    // (plus de cache localStorage). Absent de la liste courante → on
    // invite à saisir l'UUID complet (pas d'endpoint back numéro→UUID).
    let uuid: string;
    if (parsed.kind === 'number') {
      const resolved = findUuidByOrderNumber(parsed.n, orders);
      if (!resolved) {
        toast.error(
          `N°${parsed.n} introuvable dans la liste courante. Charge-la via son UUID complet.`,
        );
        return;
      }
      uuid = resolved;
    } else {
      uuid = parsed.uuid;
    }

    setLoadingId(true);
    try {
      await fetchAndUpsert(uuid);
      toast.success(t('orders.loaded'));
      setLoadId('');
    } catch (e) {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    } finally {
      setLoadingId(false);
    }
  };

  const handleExport = async () => {
    try {
      const blob = await exportOrdersCsv({
        status: filters.status !== 'ALL' ? filters.status : undefined,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `commandes-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(t('orders.exportDone'));
    } catch (e) {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    }
  };

  const allowedNext = selected ? getAllowedNextStatuses(selected.status, selected.orderType) : [];

  // Options pour nos Select personnalisés
  const statusOptions = useMemo(() => ALL_STATUSES.map(s => ({
    value: s, label: s === 'ALL' ? t('orders.all') : t(`orderStatus.${s}` as `orderStatus.${OrderStatus}`)
  })), []);

  const typeOptions = useMemo(() => ORDER_TYPES.map((ot) => ({
    value: ot, label: ot === 'ALL' ? t('orders.all') : ot
  })), []);

  const sortOptions = useMemo(() => SORT_OPTIONS.map(o => ({
    value: o.value, label: t(o.key)
  })), []);

  return (
      <div className="space-y-6">
        {/* HEADER */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
              {t('orders.title')}
            </h1>
            <p className="mt-1 flex items-center gap-2 text-sm font-medium text-grigio-500">
              <Radio className="h-4 w-4 animate-pulse text-verde" strokeWidth={2} aria-hidden />
              {t('orders.liveHint')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* SÉLECTEUR DE VUE (Style Segmented Control iOS) */}
            <div className="inline-flex rounded-xl bg-grigio-100 p-1">
              <button
                  onClick={() => setView('table')}
                  className={cn(
                      'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-200',
                      view === 'table'
                          ? 'bg-bianco text-nero shadow-sm'
                          : 'text-grigio-500 hover:text-nero',
                  )}
              >
                <LayoutList className="h-4 w-4" strokeWidth={1.5} />
                {t('orders.viewList')}
              </button>
              <button
                  onClick={() => setView('kitchen')}
                  className={cn(
                      'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-200',
                      view === 'kitchen'
                          ? 'bg-verde text-bianco shadow-sm'
                          : 'text-grigio-500 hover:text-nero hover:bg-grigio-200/50',
                  )}
              >
                <ChefHat className="h-4 w-4" strokeWidth={1.5} />
                {t('orders.viewKitchen')}
              </button>
            </div>

            <Button variant="outline" onClick={() => refreshStats()}>
              <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
              <span className="hidden sm:inline">{t('orders.refresh')}</span>
            </Button>

            {canExport && (
                <Button variant="outline" onClick={() => void handleExport()}>
                  <Download className="h-4 w-4" strokeWidth={1.5} />
                  <span className="hidden sm:inline">{t('orders.exportCsv')}</span>
                </Button>
            )}
          </div>
        </div>

        {/* KPI CARDS (Style Premium) */}
        {statsLoading ? (
            <div className="grid gap-4 sm:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                  <Card key={i} className="p-5">
                    <Skeleton className="mb-3 h-3 w-24" />
                    <Skeleton className="h-8 w-32" />
                  </Card>
              ))}
            </div>
        ) : stats ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <Card className="group flex flex-col p-5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md cursor-default">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-grigio-400 transition-colors group-hover:text-grigio-500">
                  {t('orders.statsTotal')}
                </p>
                <p className="mt-1 font-display text-3xl font-bold tracking-tight text-nero animate-in fade-in slide-in-from-bottom-1 duration-300">
                  {stats.totalOrderCount}
                </p>
              </Card>
              <Card className="group flex flex-col p-5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md cursor-default">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-grigio-400 transition-colors group-hover:text-grigio-500">
                  {t('orders.statsRevenue')}
                </p>
                <p className="mt-1 font-display text-3xl font-bold tracking-tight text-nero animate-in fade-in slide-in-from-bottom-1 duration-300">
                  <PriceTag cents={stats.totalRevenueCents} currency={stats.currency} />
                </p>
              </Card>
              <Card className="group flex flex-col p-5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md cursor-default">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-grigio-400 transition-colors group-hover:text-grigio-500">
                  {t('orders.statsBasket')}
                </p>
                <p className="mt-1 font-display text-3xl font-bold tracking-tight text-nero animate-in fade-in slide-in-from-bottom-1 duration-300">
                  <PriceTag cents={stats.avgBasketCents} currency={stats.currency} />
                </p>
              </Card>
            </div>
        ) : null}

        {/* RECHERCHE SPÉCIFIQUE (Par ID) */}
        <Card className="p-5 shadow-sm">
          <div className="mb-4 flex items-start gap-3">
            <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-info-light/50 text-info-dark">
              <Hash className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="text-base font-bold text-nero">{t('orders.loadById')}</h2>
              <p className="text-sm text-grigio-500">{t('orders.loadByIdHint')}</p>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row items-end">
            <div className="flex-1">
              <Input
                  placeholder="Ex: N°0042-ou UUID complet"
                  leftElement={<Search className="h-4 w-4" strokeWidth={1.5} />}
                  value={loadId}
                  onChange={(e) => setLoadId(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void handleLoadById()}
              />
            </div>
            <Button variant="secondary" onClick={() => void handleLoadById()} loading={loadingId}>
              {t('orders.load')}
            </Button>
          </div>
        </Card>

        {/* FILTRES PRINCIPAUX */}
        <Card className="p-5">
          <div className="mb-5 flex items-start gap-3">
            <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-grigio-50 text-grigio-500">
              <Filter className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="text-base font-bold text-nero">Filtres de commandes</h2>
              <p className="text-sm text-grigio-500">Affinez votre vue par recherche textuelle, statut ou type.</p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 items-end">
            <Input
                label={t('orders.filterSearch')}
                placeholder={t('orders.searchPlaceholder')}
                leftElement={<Search className="h-4 w-4" strokeWidth={1.5} />}
                value={filters.search ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            />

            <Select
                label={t('orders.filterStatus')}
                leftIcon={<Activity className="h-4 w-4" strokeWidth={1.5} />}
                options={statusOptions}
                value={filters.status ?? 'ALL'}
                onValueChange={(val) => setFilters((f) => ({ ...f, status: val as OrderStatus | 'ALL' }))}
            />

            <Select
                label={t('orders.filterType')}
                leftIcon={<Tag className="h-4 w-4" strokeWidth={1.5} />}
                options={typeOptions}
                value={filters.orderType ?? 'ALL'}
                onValueChange={(val) => setFilters((f) => ({ ...f, orderType: val as OrderType | 'ALL' }))}
            />
          </div>

          {/* BARRE D'ACTIONS FILTRES */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-grigio-100 pt-4">
            <div className="flex items-center gap-3">
              <button
                  type="button"
                  onClick={() => setShowAdvanced((s) => !s)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-grigio-600 transition-colors hover:bg-grigio-100 hover:text-nero"
                  aria-expanded={showAdvanced}
              >
                <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />
                {showAdvanced ? t('orders.hideFilters') : t('orders.advancedFilters')}
                {showAdvanced ? <ChevronUp className="h-4 w-4" strokeWidth={1.5} /> : <ChevronDown className="h-4 w-4" strokeWidth={1.5} />}
              </button>
              {hasActiveFilters && (
                  <Button variant="ghost" size="sm" onClick={resetFilters}>
                    <RotateCcw className="mr-2 h-3.5 w-3.5" strokeWidth={1.5} />
                    {t('orders.resetFilters')}
                  </Button>
              )}
            </div>
            <span className="rounded-md bg-grigio-50 px-2 py-1 text-xs font-medium text-grigio-500 border border-grigio-200">
            {filtered.length} {t('orders.resultCount')}
          </span>
          </div>

          {/* FILTRES AVANCÉS */}
          {showAdvanced && (
              <div className="mt-4 grid gap-5 rounded-xl border border-grigio-100 bg-grigio-50/50 p-4 sm:grid-cols-2 lg:grid-cols-4 animate-in fade-in slide-in-from-top-2 duration-200">

                {/* Période (Boutons groupés) */}
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-grigio-500">
                    {t('orders.datePeriod')}
                  </label>
                  <div className="flex flex-wrap gap-1">
                    {DATE_PRESETS.map((preset) => {
                      const active = (filters.datePreset ?? 'all') === preset.value;
                      return (
                          <button
                              key={preset.value}
                              type="button"
                              onClick={() => setFilters((f) => ({ ...f, datePreset: preset.value }))}
                              className={cn(
                                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 border',
                                  active
                                      ? 'border-verde bg-verde text-bianco shadow-sm'
                                      : 'border-grigio-200 bg-bianco text-grigio-600 hover:border-grigio-300 hover:bg-grigio-50 hover:text-nero',
                              )}
                          >
                            {t(preset.key)}
                          </button>
                      );
                    })}
                  </div>
                </div>

                <Input
                    label={t('orders.amountMin')}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={amountMinStr}
                    onChange={(e) => {
                      setAmountMinStr(e.target.value);
                      setFilters((f) => ({ ...f, amountMinCents: dhToCents(e.target.value) }));
                    }}
                />

                <Input
                    label={t('orders.amountMax')}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    placeholder="∞"
                    value={amountMaxStr}
                    onChange={(e) => {
                      setAmountMaxStr(e.target.value);
                      setFilters((f) => ({ ...f, amountMaxCents: dhToCents(e.target.value) }));
                    }}
                />

                <Select
                    label={t('orders.sortBy')}
                    options={sortOptions}
                    value={filters.sort ?? 'dateDesc'}
                    onValueChange={(val) => setFilters((f) => ({ ...f, sort: val as OrderSort }))}
                />
              </div>
          )}
        </Card>

        {/* VUE KITCHEN OU TABLEAU */}
        {view === 'kitchen' ? (
            <KitchenView
                orders={kitchenOrders}
                canTransition={canTransition}
                onAdvance={(order, target) => statusMutation.mutate({ id: order.id, status: target })}
                onCancel={canTransition ? (order) => setCancelTarget(order) : undefined}
                onOpenDetail={(order) => setSelected(order)}
                advancingId={statusMutation.isPending ? (statusMutation.variables?.id ?? null) : null}
                cancellingId={cancelTarget?.id ?? null}
            />
        ) : filtered.length === 0 ? (
            <Card className="flex flex-col items-center justify-center py-20 text-center">
              <ShoppingBag className="mb-4 h-16 w-16 text-grigio-300" strokeWidth={1} aria-hidden />
              <p className="text-lg font-semibold text-nero">{t('orders.empty')}</p>
              <p className="mt-1 text-sm text-grigio-500">{t('orders.emptyHint')}</p>
              {hasActiveFilters && (
                  <Button variant="outline" className="mt-4" onClick={resetFilters}>
                    Réinitialiser les filtres
                  </Button>
              )}
            </Card>
        ) : (
            <Card className="overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="border-b border-grigio-200 bg-grigio-50">
                  <tr>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">N°</th>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">{t('orders.colClient')}</th>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">{t('orders.colStatus')}</th>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">{t('orders.colType')}</th>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">{t('orders.colTotal')}</th>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">{t('orders.colItems')}</th>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">{t('orders.colDate')}</th>
                  </tr>
                  </thead>
                  <tbody>
                  {filtered.map((order) => {
                    const isHighlighted = highlightedIds.includes(order.id);
                    return (
                        <tr
                            key={order.id}
                            className={cn(
                                'cursor-pointer border-b border-grigio-100 transition-colors hover:bg-grigio-50',
                                isHighlighted && 'animate-pulse bg-verde-light/60',
                            )}
                            onClick={() => setSelected(order)}
                        >
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-verde-dark">
                            {formatOrderNumber(order)}
                          </td>
                          <td className="px-4 py-3 font-medium text-nero">{order.customerEmail}</td>
                          <td className="px-4 py-3">
                            <OrderStatusBadge status={order.status} />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="inline-flex rounded-md bg-grigio-100 px-2 py-0.5 text-[11px] font-medium text-grigio-700">
                                {order.orderType}
                              </span>
                              {/* V7 : pastille CASH/CARTE — pour distinguer en un coup d'œil
                                  les commandes dont l'argent reste à percevoir. */}
                              {order.paymentMethod === 'CASH' && (
                                <span
                                  className="inline-flex items-center gap-1 rounded-md bg-warning-light px-2 py-0.5 text-[11px] font-semibold text-warning-dark"
                                  title="Cash à encaisser à la livraison / au retrait"
                                >
                                  <Wallet className="h-3 w-3" aria-hidden />
                                  Cash
                                </span>
                              )}
                              {order.paymentMethod === 'ONLINE' && (
                                <span
                                  className="inline-flex items-center gap-1 rounded-md bg-info-light px-2 py-0.5 text-[11px] font-semibold text-info-dark"
                                  title="Payée en ligne (carte)"
                                >
                                  <CreditCard className="h-3 w-3" aria-hidden />
                                  Carte
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-semibold text-nero">
                            <PriceTag cents={order.totalCents} currency={order.currency} />
                          </td>
                          <td className="px-4 py-3 font-mono text-grigio-500">{order.lines.length}</td>
                          <td className="px-4 py-3 text-xs text-grigio-500">
                            {formatRelativeOrAbsolute(order.createdAt)}
                          </td>
                        </tr>
                    );
                  })}
                  </tbody>
                </table>
              </div>
            </Card>
        )}

        {/* PANNEAU LATÉRAL (SHEET) DE DÉTAIL */}
        <Sheet
            open={!!selected}
            onClose={() => setSelected(null)}
            title={selected ? `${t('orders.detail')} ${formatOrderNumber(selected)}` : ''}
        >
          {selected && (
              <div className="flex h-full flex-col">
                {/* ZONE CONTENU (scrollable) */}
                <div className="flex-1 space-y-5 overflow-y-auto pb-6 pr-2">

                  {/* EN-TÊTE : Badges et Date */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <OrderStatusBadge status={selected.status} />
                      <span className="rounded-md border border-grigio-200 bg-grigio-100 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-grigio-700">
              {selected.orderType}
            </span>
                    </div>
                    <span className="text-[11px] font-medium text-grigio-400">
            {formatRelativeOrAbsolute(selected.createdAt)}
          </span>
                  </div>

                  {/* INFO CLIENT (Compacte) */}
                  <div className="rounded-lg border border-grigio-100 bg-grigio-50/60 p-3">
                    <div className="flex flex-col gap-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-grigio-500">
                        {t('orders.colClient')}
                      </p>
                      <p className="text-sm font-medium text-nero">{selected.customerEmail}</p>
                    </div>

                    {selected.deliveryAddress && (
                        <div className="mt-3 border-t border-grigio-200/60 pt-2">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-grigio-500">
                            {t('orders.address')}
                          </p>
                          <p className="mt-0.5 text-sm text-nero">{selected.deliveryAddress}</p>
                        </div>
                    )}

                    {/* V7 : mode de paiement + bandeau d'alerte si CASH
                        (l'argent n'est PAS encaissé tant que pas livré). */}
                    {selected.paymentMethod && (
                      <div className="mt-3 border-t border-grigio-200/60 pt-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-grigio-500">
                          Paiement
                        </p>
                        <div className="mt-1 flex items-center gap-1.5 text-sm font-medium text-nero">
                          {selected.paymentMethod === 'CASH' ? (
                            <>
                              <Wallet className="h-4 w-4 text-warning-dark" aria-hidden />
                              Cash à la livraison
                            </>
                          ) : (
                            <>
                              <CreditCard className="h-4 w-4 text-info-dark" aria-hidden />
                              Carte (en ligne)
                            </>
                          )}
                        </div>
                        {selected.paymentMethod === 'CASH' && (
                          <p className="mt-1.5 rounded-md bg-warning-light px-2 py-1 text-[11px] font-semibold text-warning-dark">
                            ⚠ Argent à encaisser auprès du client.
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* TICKET DE CAISSE : Lignes + Total unifiés */}
                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-grigio-500">
                      {t('orders.lines')}
                    </p>
                    <div className="rounded-lg border border-grigio-200 bg-bianco shadow-sm">
                      {/* Lignes d'articles */}
                      <ul className="divide-y divide-grigio-100">
                        {selected.lines.map((line) => (
                            <li
                                key={line.menuItemId}
                                className="flex items-start justify-between p-3 text-sm transition-colors hover:bg-grigio-50/50"
                            >
                              <div className="flex gap-2">
                                <span className="font-semibold text-grigio-400">{line.quantity}×</span>
                                <span className="font-medium text-nero">{line.name}</span>
                              </div>
                              <PriceTag
                                  cents={line.unitPriceCents * line.quantity}
                                  currency={selected.currency}
                                  className="font-mono text-grigio-700"
                              />
                            </li>
                        ))}
                      </ul>

                      {/* Total */}
                      <div className="flex items-center justify-between rounded-b-lg border-t border-grigio-200 bg-grigio-50 p-3.5">
                        <span className="font-bold tracking-wide text-nero">{t('orders.total')}</span>
                        <PriceTag
                            cents={selected.totalCents}
                            currency={selected.currency}
                            className="text-lg font-bold text-nero"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* ZONE ACTIONS FIXES EN BAS */}
                <div className="flex flex-col gap-2 border-t border-grigio-100 bg-bianco pt-4 mt-auto">
                  {allowedNext.length > 0 && (
                      <Button variant="primary" onClick={() => setStatusDialogOpen(true)} className="w-full">
                        <ArrowRightLeft className="mr-2 h-4 w-4" strokeWidth={1.5} />
                        {t('orders.changeStatus')}
                      </Button>
                  )}
                  {canCancelOrder(selected.status) && (
                      <Button
                          variant="destructive"
                          className="w-full"
                          loading={cancelMutation.isPending && cancelTarget?.id === selected.id}
                          onClick={() => setCancelTarget(selected)}
                      >
                        <Ban className="mr-2 h-4 w-4" strokeWidth={1.5} />
                        {t('orders.cancel')}
                      </Button>
                  )}
                </div>
              </div>
          )}
        </Sheet>

        {/* DIALOG DE CHANGEMENT DE STATUT */}
        <Dialog
            open={statusDialogOpen}
            onClose={() => {
              setStatusDialogOpen(false);
              setPendingStatus(null);
            }}
            title={t('orders.changeStatus')}
            description={t('orders.changeStatusHint')}
            className="max-w-md"
        >
          <div className="mt-4 space-y-4">
            <div className="space-y-2">
              {allowedNext.map((status) => (
                  <button
                      key={status}
                      type="button"
                      onClick={() => setPendingStatus(status)}
                      className={cn(
                          'flex w-full items-center justify-between rounded-xl border p-4 text-left transition-all duration-200 ease-out',
                          pendingStatus === status
                              ? 'border-verde bg-verde-light/30 ring-2 ring-verde/20'
                              : 'border-grigio-200 bg-bianco hover:border-grigio-300 hover:bg-grigio-50 shadow-sm hover:shadow-md'
                      )}
                  >
                    <OrderStatusBadge status={status} />
                  </button>
              ))}
            </div>

            <div className="flex justify-end gap-3 border-t border-grigio-100 pt-5">
              <Button variant="outline" onClick={() => { setStatusDialogOpen(false); setPendingStatus(null); }}>
                {t('common.cancel')}
              </Button>
              <Button
                  disabled={!pendingStatus || !selected}
                  loading={statusMutation.isPending}
                  onClick={() => {
                    if (selected && pendingStatus) {
                      statusMutation.mutate({ id: selected.id, status: pendingStatus });
                    }
                  }}
              >
                {t('orders.confirmStatus')}
              </Button>
            </div>
          </div>
        </Dialog>

        {/* DIALOG D'ANNULATION (confirmation + motif) */}
        <CancelOrderDialog
          open={!!cancelTarget}
          onClose={() => setCancelTarget(null)}
          order={cancelTarget}
          onConfirm={(reason) => {
            if (cancelTarget) {
              cancelMutation.mutate({ id: cancelTarget.id, reason });
            }
          }}
          loading={cancelMutation.isPending}
        />
      </div>
  );
}
