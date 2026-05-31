import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Plus,
  Download,
  Search as SearchIcon,
  ChevronLeft,
  ChevronRight,
  Package,
  AlertTriangle,
  Coins,
  Pencil,
  Trash2,
  ArrowLeftRight,
  History,
  RotateCcw,
} from '@/lib/lucide-custom';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { AlertDialog } from '@/components/ui/AlertDialog';
import { StockFormDialog } from '@/components/stocks/StockFormDialog';
import { MovementDialog } from '@/components/stocks/MovementDialog';
import { MovementsHistoryDialog } from '@/components/stocks/MovementsHistoryDialog';
import {
  deleteStock,
  exportStocksCsv,
  listLowStockAlerts,
  listStocks,
  STOCK_TYPES,
  unitLabel,
} from '@/api/stocks';
import { useAuth } from '@/hooks/useAuth';
import { hasPermission } from '@/config/rbac';
import { formatPrice, formatRelativeOrAbsolute } from '@/lib/format';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';
import { cn } from '@/lib/cn';
import type { StockResponse, StockType } from '@/api/types';

const PAGE_SIZE = 20;

export function StocksPage() {
  const queryClient = useQueryClient();
  const { role } = useAuth();
  const canWrite = hasPermission(role, 'stocksWrite');
  const canDelete = hasPermission(role, 'stocksDelete');
  const canMovement = hasPermission(role, 'stocksMovements');

  const [page, setPage] = useState(0);
  const [typeFilter, setTypeFilter] = useState<StockType | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StockResponse | null>(null);
  const [movementTarget, setMovementTarget] = useState<StockResponse | null>(null);
  const [historyTarget, setHistoryTarget] = useState<StockResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StockResponse | null>(null);

  const listQuery = useQuery({
    queryKey: ['stocks', 'list', page, typeFilter],
    queryFn: () =>
      listStocks({
        page,
        size: PAGE_SIZE,
        type: typeFilter !== 'ALL' ? typeFilter : undefined,
      }),
    placeholderData: (prev) => prev,
  });

  const lowStockQuery = useQuery({
    queryKey: ['stocks', 'low-stock'],
    queryFn: listLowStockAlerts,
    refetchInterval: 60_000,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteStock,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['stocks'] });
      toast.success(t('stocks.deleted'));
      setDeleteTarget(null);
    },
    onError: (e) => {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },
  });

  const sourceList = listQuery.data?.content ?? [];

  // Filtres client-side : recherche locale (sur la page courante) + filtre low-stock
  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sourceList.filter((s) => {
      if (lowOnly && !s.lowStock) return false;
      if (q) {
        const inName = s.name.toLowerCase().includes(q);
        const inSku = s.sku.toLowerCase().includes(q);
        const inSupplier = (s.supplier ?? '').toLowerCase().includes(q);
        if (!inName && !inSku && !inSupplier) return false;
      }
      return true;
    });
  }, [sourceList, search, lowOnly]);

  const hasActiveFilters =
    search.trim() !== '' || lowOnly || typeFilter !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setLowOnly(false);
    setTypeFilter('ALL');
    setPage(0);
  };

  const handleExport = async () => {
    try {
      const blob = await exportStocksCsv(typeFilter !== 'ALL' ? typeFilter : undefined);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `stocks-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(t('stocks.exportDone'));
    } catch (e) {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    }
  };

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (stock: StockResponse) => {
    setEditing(stock);
    setFormOpen(true);
  };

  // KPIs : total articles, total alertes, valeur d'inventaire (somme quantity * unitCost)
  const totalCount = listQuery.data?.totalElements ?? 0;
  const lowStockCount = lowStockQuery.data?.length ?? 0;
  const inventoryValueCents = useMemo(
    () =>
      sourceList.reduce(
        (sum, s) => sum + (s.unitCostCents ?? 0) * s.quantity,
        0,
      ),
    [sourceList],
  );

  const data = listQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
            {t('stocks.title')}
          </h1>
          <p className="mt-1 text-sm text-grigio-500">{t('stocks.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canWrite && (
            <Button variant="primary" size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden />
              {t('stocks.addCta')}
            </Button>
          )}
          {canWrite && (
            <Button variant="outline" size="sm" onClick={() => void handleExport()}>
              <Download className="h-4 w-4" aria-hidden />
              {t('stocks.exportCsv')}
            </Button>
          )}
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-verde-light text-verde">
            <Package className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-grigio-400">
              {t('stocks.kpiTotal')}
            </p>
            <p className="font-display text-2xl font-bold text-nero">{totalCount}</p>
          </div>
        </Card>

        <Card
          className={cn(
            'flex items-center gap-3 p-4',
            lowStockCount > 0 && 'border-warning/40 bg-warning-light/30',
          )}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning-light text-warning-dark">
            <AlertTriangle className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-grigio-400">
              {t('stocks.kpiLow')}
            </p>
            <p className="font-display text-2xl font-bold text-nero">
              {lowStockCount}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-info-light text-info-dark">
            <Coins className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-grigio-400">
              {t('stocks.kpiValue')}
            </p>
            <p className="font-display text-2xl font-bold text-nero">
              {formatPrice(inventoryValueCents)}
            </p>
          </div>
        </Card>
      </div>

      {/* Filtres */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-sm font-medium text-grigio-700">
              {t('stocks.search')}
            </label>
            <div className="relative">
              <SearchIcon
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-grigio-400"
                aria-hidden
              />
              <Input
                placeholder={t('stocks.search')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-grigio-700">
              {t('stocks.filterType')}
            </label>
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as StockType | 'ALL');
                setPage(0);
              }}
              className="h-10 w-full rounded-lg border border-grigio-200 bg-bianco px-3 text-sm text-nero focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde lg:w-52"
              aria-label={t('stocks.filterType')}
            >
              <option value="ALL">{t('stocks.allTypes')}</option>
              {STOCK_TYPES.map((tp) => (
                <option key={tp} value={tp}>
                  {t(`stocks.type.${tp}` as `stocks.type.${StockType}`)}
                </option>
              ))}
            </select>
          </div>
          <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-grigio-200 bg-bianco px-3 text-sm text-grigio-600 hover:bg-grigio-50">
            <input
              type="checkbox"
              checked={lowOnly}
              onChange={(e) => setLowOnly(e.target.checked)}
              className="h-4 w-4 rounded border-grigio-300 text-warning focus:ring-warning"
            />
            {t('stocks.filterLowOnly')}
          </label>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              {t('stocks.filterReset')}
            </Button>
          )}
        </div>
      </Card>

      {/* Liste */}
      {listQuery.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      ) : listQuery.isError ? (
        <Card className="flex flex-col items-center justify-center py-12 text-center">
          <Package className="mb-3 h-10 w-10 text-rosso/60" aria-hidden />
          <p className="text-sm font-medium text-nero">{t('stocks.loadError')}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => listQuery.refetch()}
          >
            Réessayer
          </Button>
        </Card>
      ) : sourceList.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <Package className="mb-3 h-12 w-12 text-grigio-300" aria-hidden />
          <p className="text-sm font-semibold text-nero">{t('stocks.empty')}</p>
          <p className="mt-1 max-w-[40ch] text-xs text-grigio-500">
            {t('stocks.emptyHint')}
          </p>
          {canWrite && (
            <Button variant="primary" size="sm" className="mt-4" onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden />
              {t('stocks.addCta')}
            </Button>
          )}
        </Card>
      ) : filteredList.length === 0 ? (
        <Card className="py-12 text-center text-sm text-grigio-500">
          {t('stocks.noResults')}
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-grigio-200 bg-grigio-50">
                <tr>
                  <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">
                    {t('stocks.colName')}
                  </th>
                  <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">
                    {t('stocks.colType')}
                  </th>
                  <th className="px-4 py-3 text-right font-medium uppercase tracking-wide text-grigio-500">
                    {t('stocks.colQuantity')}
                  </th>
                  <th className="px-4 py-3 text-right font-medium uppercase tracking-wide text-grigio-500">
                    {t('stocks.colMin')}
                  </th>
                  <th className="px-4 py-3 text-right font-medium uppercase tracking-wide text-grigio-500">
                    {t('stocks.colCost')}
                  </th>
                  <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">
                    {t('stocks.colSupplier')}
                  </th>
                  <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">
                    {t('stocks.colStatus')}
                  </th>
                  <th className="px-4 py-3 text-right font-medium uppercase tracking-wide text-grigio-500">
                    {t('stocks.colActions')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredList.map((stock) => (
                  <tr
                    key={stock.id}
                    className={cn(
                      'border-b border-grigio-100 transition-colors hover:bg-grigio-50/60',
                      stock.lowStock && 'bg-warning-light/30',
                    )}
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-nero">{stock.name}</p>
                      <p className="font-mono text-[11px] text-grigio-400">{stock.sku}</p>
                    </td>
                    <td className="px-4 py-3 text-grigio-600">
                      <span
                        className={cn(
                          'inline-flex rounded-md px-1.5 py-0.5 text-[11px] font-medium',
                          stock.type === 'RAW_MATERIAL'
                            ? 'bg-info-light text-info-dark'
                            : 'bg-purple-light text-purple-dark',
                        )}
                      >
                        {t(`stocks.type.${stock.type}` as `stocks.type.${StockType}`)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-nero">
                      {stock.quantity} {unitLabel(stock.unit)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-grigio-500 tabular-nums">
                      {stock.minThreshold} {unitLabel(stock.unit)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-grigio-700 tabular-nums">
                      {stock.unitCostCents != null
                        ? formatPrice(stock.unitCostCents, stock.currency ?? 'MAD')
                        : ', '}
                    </td>
                    <td className="px-4 py-3 text-grigio-600">{stock.supplier ?? ', '}</td>
                    <td className="px-4 py-3">
                      {stock.lowStock ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-warning text-bianco px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                          <AlertTriangle className="h-3 w-3" aria-hidden />
                          {t('stocks.statusLow')}
                        </span>
                      ) : (
                        <span className="inline-flex rounded-md bg-verde-light text-verde-dark px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                          {t('stocks.statusOk')}
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {canMovement && (
                          <button
                            type="button"
                            onClick={() => setMovementTarget(stock)}
                            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-verde-dark transition-colors hover:bg-verde-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde"
                            aria-label={t('stocks.movementCta')}
                            title={t('stocks.movementCta')}
                          >
                            <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden />
                            <span className="hidden sm:inline">{t('stocks.movementCta')}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setHistoryTarget(stock)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-grigio-400 transition-colors hover:bg-grigio-100 hover:text-nero focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde"
                          aria-label={t('stocks.movementHistoryCta')}
                          title={t('stocks.movementHistoryCta')}
                        >
                          <History className="h-4 w-4" aria-hidden />
                        </button>
                        {canWrite && (
                          <button
                            type="button"
                            onClick={() => openEdit(stock)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-grigio-400 transition-colors hover:bg-grigio-100 hover:text-nero focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde"
                            aria-label="Modifier"
                            title="Modifier"
                          >
                            <Pencil className="h-4 w-4" aria-hidden />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(stock)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-grigio-400 transition-colors hover:bg-rosso-light hover:text-rosso focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosso"
                            aria-label={t('stocks.deleteCta')}
                            title={t('stocks.deleteCta')}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data?.content[0]?.updatedAt && (
            <div className="border-t border-grigio-100 bg-grigio-50/40 px-4 py-2 text-[10px] text-grigio-400">
              Dernière modification : {formatRelativeOrAbsolute(data.content[0].updatedAt)}
            </div>
          )}
        </Card>
      )}

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-4">
          <Button
            variant="outline"
            size="sm"
            disabled={data.first}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            aria-label="Page précédente"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </Button>
          <span className="text-sm text-grigio-600">
            Page {data.number + 1} / {data.totalPages} · {data.totalElements} article{data.totalElements > 1 ? 's' : ''}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={data.last}
            onClick={() => setPage((p) => p + 1)}
            aria-label="Page suivante"
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      )}

      <StockFormDialog
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        editing={editing}
      />

      <MovementDialog
        open={!!movementTarget}
        onClose={() => setMovementTarget(null)}
        stock={movementTarget}
      />

      <MovementsHistoryDialog
        open={!!historyTarget}
        onClose={() => setHistoryTarget(null)}
        stock={historyTarget}
      />

      <AlertDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title={t('stocks.deleteTitle')}
        description={
          deleteTarget
            ? `${t('stocks.deleteBody')}\n\n« ${deleteTarget.name} » (${deleteTarget.sku})`
            : t('stocks.deleteBody')
        }
        confirmLabel={t('stocks.deleteCta')}
        variant="danger"
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
