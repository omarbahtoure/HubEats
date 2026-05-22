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
} from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Dialog } from '@/components/ui/Dialog';
import { Sheet } from '@/components/ui/Sheet';
import { OrderStatusBadge } from '@/components/shared/OrderStatusBadge';
import { PriceTag } from '@/components/shared/PriceTag';
import { KitchenView } from '@/components/orders/KitchenView';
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
import { formatOrderNumber } from '@/lib/order-numbering';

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

  const filtered = useMemo(() => filterOrders(orders, filters), [orders, filters]);
  const canExport = hasPermission(role, 'exportCsv');
  const canTransition = hasPermission(role, 'orderTransitions');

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
    mutationFn: (id: string) => cancelOrder(id, 'Annulée depuis le back-office'),
    onSuccess: (order) => {
      upsert(order);
      setSelected(order);
      toast.success(t('orders.cancelled'));
    },
    onError: (e) => {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },
  });

  const handleLoadById = async () => {
    const id = loadId.trim();
    if (!id) return;
    setLoadingId(true);
    try {
      await fetchAndUpsert(id);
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

  const allowedNext = selected ? getAllowedNextStatuses(selected.status) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
            {t('orders.title')}
          </h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-grigio-500">
            <Radio className="h-4 w-4 animate-pulse text-verde" aria-hidden />
            {t('orders.liveHint')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Vue"
            className="inline-flex rounded-lg border border-grigio-200 bg-bianco p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={view === 'table'}
              onClick={() => setView('table')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                view === 'table'
                  ? 'bg-verde text-bianco shadow-sm'
                  : 'text-grigio-600 hover:bg-grigio-100',
              )}
            >
              <LayoutList className="h-4 w-4" aria-hidden />
              {t('orders.viewList')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'kitchen'}
              onClick={() => setView('kitchen')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                view === 'kitchen'
                  ? 'bg-verde text-bianco shadow-sm'
                  : 'text-grigio-600 hover:bg-grigio-100',
              )}
            >
              <ChefHat className="h-4 w-4" aria-hidden />
              {t('orders.viewKitchen')}
            </button>
          </div>
          <Button variant="outline" size="sm" onClick={() => refreshStats()}>
            <RefreshCw className="h-4 w-4" />
            {t('orders.refresh')}
          </Button>
          {canExport && (
            <Button variant="outline" size="sm" onClick={() => void handleExport()}>
              <Download className="h-4 w-4" />
              {t('orders.exportCsv')}
            </Button>
          )}
        </div>
      </div>

      {statsLoading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="p-4">
              <Skeleton className="mb-3 h-3 w-24" />
              <Skeleton className="h-7 w-32" />
            </Card>
          ))}
        </div>
      ) : stats ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="p-4">
            <p className="text-xs uppercase tracking-wide text-grigio-400">
              {t('orders.statsTotal')}
            </p>
            <p className="mt-2 font-display text-2xl font-bold text-nero">
              {stats.totalOrderCount}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs uppercase tracking-wide text-grigio-400">
              {t('orders.statsRevenue')}
            </p>
            <p className="mt-2 font-display text-2xl font-bold text-nero">
              <PriceTag cents={stats.totalRevenueCents} currency={stats.currency} />
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs uppercase tracking-wide text-grigio-400">
              {t('orders.statsBasket')}
            </p>
            <p className="mt-2 font-display text-2xl font-bold text-nero">
              <PriceTag cents={stats.avgBasketCents} currency={stats.currency} />
            </p>
          </Card>
        </div>
      ) : null}

      <Card>
        <CardHeader title={t('orders.loadById')} description={t('orders.loadByIdHint')} />
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            placeholder="UUID commande"
            value={loadId}
            onChange={(e) => setLoadId(e.target.value)}
            className="flex-1"
          />
          <Button
            variant="secondary"
            onClick={() => void handleLoadById()}
            loading={loadingId}
          >
            <Search className="h-4 w-4" />
            {t('orders.load')}
          </Button>
        </div>
      </Card>

      <Card>
        <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-sm font-medium text-grigio-700">
              {t('orders.filterSearch')}
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-grigio-400"
                aria-hidden
              />
              <Input
                placeholder={t('orders.searchPlaceholder')}
                value={filters.search ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                className="pl-9"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-grigio-700">
              {t('orders.filterStatus')}
            </label>
            <select
              className="h-10 w-full rounded-lg border border-grigio-200 bg-bianco px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde lg:w-44"
              value={filters.status ?? 'ALL'}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  status: e.target.value as OrderStatus | 'ALL',
                }))
              }
            >
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s === 'ALL' ? t('orders.all') : t(`orderStatus.${s}` as `orderStatus.${OrderStatus}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-grigio-700">
              {t('orders.filterType')}
            </label>
            <select
              className="h-10 w-full rounded-lg border border-grigio-200 bg-bianco px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde lg:w-40"
              value={filters.orderType ?? 'ALL'}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  orderType: e.target.value as OrderType | 'ALL',
                }))
              }
            >
              {ORDER_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type === 'ALL' ? t('orders.all') : type}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-grigio-100 pt-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAdvanced((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-grigio-700 transition-colors hover:bg-grigio-100"
              aria-expanded={showAdvanced}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden />
              {showAdvanced ? t('orders.hideFilters') : t('orders.advancedFilters')}
              {showAdvanced ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden />
              )}
            </button>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw className="h-3.5 w-3.5" />
                {t('orders.resetFilters')}
              </Button>
            )}
          </div>
          <span className="text-xs text-grigio-500">
            {filtered.length} {t('orders.resultCount')}
          </span>
        </div>

        {showAdvanced && (
          <div className="mt-3 grid gap-3 rounded-lg border border-grigio-100 bg-grigio-50/50 p-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-grigio-500">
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
                        'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                        active
                          ? 'bg-verde text-bianco'
                          : 'bg-bianco text-grigio-600 hover:bg-grigio-100',
                      )}
                    >
                      {t(preset.key)}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-grigio-500">
                {t('orders.amountMin')}
              </label>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="0"
                value={amountMinStr}
                onChange={(e) => {
                  setAmountMinStr(e.target.value);
                  setFilters((f) => ({ ...f, amountMinCents: dhToCents(e.target.value) }));
                }}
                className="h-9 w-full rounded-md border border-grigio-200 bg-bianco px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-grigio-500">
                {t('orders.amountMax')}
              </label>
              <input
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
                className="h-9 w-full rounded-md border border-grigio-200 bg-bianco px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-grigio-500">
                {t('orders.sortBy')}
              </label>
              <select
                className="h-9 w-full rounded-md border border-grigio-200 bg-bianco px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde"
                value={filters.sort ?? 'dateDesc'}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, sort: e.target.value as OrderSort }))
                }
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {t(opt.key)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="mt-4">
          {view === 'kitchen' ? (
            <KitchenView
              orders={filtered}
              canTransition={canTransition}
              onAdvance={(order, target) =>
                statusMutation.mutate({ id: order.id, status: target })
              }
              onCancel={canTransition ? (order) => cancelMutation.mutate(order.id) : undefined}
              onOpenDetail={(order) => setSelected(order)}
              advancingId={
                statusMutation.isPending ? (statusMutation.variables?.id ?? null) : null
              }
              cancellingId={
                cancelMutation.isPending ? (cancelMutation.variables ?? null) : null
              }
            />
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ShoppingBag className="mb-3 h-12 w-12 text-grigio-300" aria-hidden />
              <p className="text-grigio-500">{t('orders.empty')}</p>
              <p className="mt-2 text-sm text-grigio-400">{t('orders.emptyHint')}</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-grigio-200">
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
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-verde">
                        {formatOrderNumber(order.id)}
                      </td>
                      <td className="px-4 py-3 font-medium text-nero">{order.customerEmail}</td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3 text-grigio-600">{order.orderType}</td>
                      <td className="px-4 py-3">
                        <PriceTag cents={order.totalCents} currency={order.currency} />
                      </td>
                      <td className="px-4 py-3 text-grigio-600">{order.lines.length}</td>
                      <td className="px-4 py-3 text-grigio-500">
                        {formatRelativeOrAbsolute(order.createdAt)}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      <Sheet
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `${t('orders.detail')} ${formatOrderNumber(selected.id)}` : ''}
      >
        {selected && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <OrderStatusBadge status={selected.status} />
              <span className="rounded-md bg-grigio-100 px-2 py-0.5 text-xs font-medium text-grigio-700">
                {selected.orderType}
              </span>
            </div>

            <div>
              <p className="text-xs text-grigio-500">{t('orders.colClient')}</p>
              <p className="font-medium text-nero">{selected.customerEmail}</p>
            </div>

            {selected.deliveryAddress && (
              <div>
                <p className="text-xs text-grigio-500">{t('orders.address')}</p>
                <p className="text-sm text-nero">{selected.deliveryAddress}</p>
              </div>
            )}

            <div>
              <p className="mb-2 text-sm font-medium text-nero">{t('orders.lines')}</p>
              <ul className="space-y-2">
                {selected.lines.map((line) => (
                  <li
                    key={line.menuItemId}
                    className="flex justify-between rounded-lg bg-grigio-50 px-3 py-2 text-sm"
                  >
                    <span>
                      {line.name} × {line.quantity}
                    </span>
                    <PriceTag cents={line.unitPriceCents * line.quantity} currency={selected.currency} />
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-between border-t border-grigio-200 pt-4">
              <span className="font-semibold">{t('orders.total')}</span>
              <PriceTag cents={selected.totalCents} currency={selected.currency} className="text-base font-bold" />
            </div>

            <p className="text-xs text-grigio-500">
              {formatRelativeOrAbsolute(selected.createdAt)}
            </p>

            <div className="flex flex-col gap-2 border-t border-grigio-200 pt-4">
              {allowedNext.length > 0 && (
                <Button
                  variant="primary"
                  onClick={() => setStatusDialogOpen(true)}
                  className="w-full"
                >
                  <ArrowRightLeft className="h-4 w-4" />
                  {t('orders.changeStatus')}
                </Button>
              )}
              {canCancelOrder(selected.status) && (
                <Button
                  variant="destructive"
                  className="w-full"
                  loading={cancelMutation.isPending}
                  onClick={() => cancelMutation.mutate(selected.id)}
                >
                  <Ban className="h-4 w-4" />
                  {t('orders.cancel')}
                </Button>
              )}
            </div>
          </div>
        )}
      </Sheet>

      <Dialog
        open={statusDialogOpen}
        onClose={() => {
          setStatusDialogOpen(false);
          setPendingStatus(null);
        }}
        title={t('orders.changeStatus')}
        description={t('orders.changeStatusHint')}
      >
        <div className="space-y-3">
          {allowedNext.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setPendingStatus(status)}
              className={`flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors ${
                pendingStatus === status
                  ? 'border-verde bg-verde-light'
                  : 'border-grigio-200 hover:bg-grigio-50'
              }`}
            >
              <OrderStatusBadge status={status} />
            </button>
          ))}
          <Button
            className="mt-4 w-full"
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
      </Dialog>
    </div>
  );
}
