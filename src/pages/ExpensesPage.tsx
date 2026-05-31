import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  // Actions générales
  Plus,
  Download,
  RotateCcw,

  // Pagination et tableau
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  Receipt,

  // Filtres
  Search as SearchIcon,
  Filter,
  Tag,
  CalendarDays,

  // NOUVELLES ICÔNES KPI (Pro & Financières)
  CreditCard,
  BarChart3,
  LineChart,
  Landmark,
} from '@/lib/lucide-custom';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { AlertDialog } from '@/components/ui/AlertDialog';
import { ExpenseFormDialog } from '@/components/expenses/ExpenseFormDialog';
import { ExpensesByCategoryChart } from '@/components/expenses/ExpensesByCategoryChart';
import {
  EXPENSE_CATEGORIES,
  deleteExpense,
  exportExpensesCsv,
  getExpensesByCategory,
  getExpensesSummary,
  listExpenses,
} from '@/api/expenses';
import { useAuth } from '@/hooks/useAuth';
import { hasPermission } from '@/config/rbac';
import { formatDate, formatPrice } from '@/lib/format';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';
import { cn } from '@/lib/cn';
import type { ExpenseCategory, ExpenseResponse } from '@/api/types';

const PAGE_SIZE = 20;

const CATEGORY_ACCENT: Record<ExpenseCategory, string> = {
  SUPPLIES: 'bg-verde-light text-verde-dark',
  UTILITIES: 'bg-info-light text-info-dark',
  RENT: 'bg-purple-light text-purple-dark',
  SALARIES: 'bg-warning-light text-warning-dark',
  MAINTENANCE: 'bg-info-light text-info-dark',
  MARKETING: 'bg-rosso-light text-rosso-dark',
  TAXES: 'bg-grigio-100 text-grigio-700',
  OTHER: 'bg-grigio-100 text-grigio-500',
};

export function ExpensesPage() {
  const queryClient = useQueryClient();
  const { role } = useAuth();
  const canWrite = hasPermission(role, 'expensesWrite');
  const canDelete = hasPermission(role, 'expensesDelete');

  const [page, setPage] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'ALL'>('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExpenseResponse | null>(null);

  const serverFilters = {
    category: categoryFilter !== 'ALL' ? categoryFilter : undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  };

  const listQuery = useQuery({
    queryKey: ['expenses', 'list', page, serverFilters],
    queryFn: () => listExpenses({ page, size: PAGE_SIZE, ...serverFilters }),
    placeholderData: (prev) => prev,
  });

  const summaryQuery = useQuery({
    queryKey: ['expenses', 'summary'],
    queryFn: getExpensesSummary,
  });

  const byCategoryQuery = useQuery({
    queryKey: ['expenses', 'by-category', fromDate, toDate],
    queryFn: () => getExpensesByCategory(fromDate || undefined, toDate || undefined),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteExpense,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['expenses'] });
      toast.success(t('expenses.deleted'));
      setDeleteTarget(null);
    },
    onError: (e) => {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },
  });

  const sourceList = listQuery.data?.content ?? [];

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sourceList;
    return sourceList.filter((e) => {
      return (
          e.description.toLowerCase().includes(q) ||
          (e.supplier ?? '').toLowerCase().includes(q) ||
          (e.invoiceRef ?? '').toLowerCase().includes(q)
      );
    });
  }, [sourceList, search]);

  const hasActiveFilters =
      categoryFilter !== 'ALL' || fromDate !== '' || toDate !== '' || search !== '';

  const resetFilters = () => {
    setCategoryFilter('ALL');
    setFromDate('');
    setToDate('');
    setSearch('');
    setPage(0);
  };

  const handleExport = async () => {
    try {
      const blob = await exportExpensesCsv(serverFilters);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `depenses-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(t('expenses.exportDone'));
    } catch (e) {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    }
  };

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (expense: ExpenseResponse) => {
    setEditing(expense);
    setFormOpen(true);
  };

  const summary = summaryQuery.data;
  const currency = summary?.currency ?? 'MAD';
  const data = listQuery.data;

  const categoryOptions = useMemo(
      () => [
        { value: 'ALL', label: t('expenses.allCategories') },
        ...EXPENSE_CATEGORIES.map((c) => ({
          value: c,
          label: t(`expenses.category.${c}` as `expenses.category.${ExpenseCategory}`),
        })),
      ],
      []
  );

  return (
      <div className="space-y-6">
        {/* HEADER */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
              {t('expenses.title')}
            </h1>
            <p className="mt-1 text-sm text-grigio-500">{t('expenses.subtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canWrite && (
                <Button variant="primary" size="sm" onClick={openCreate}>
                  <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                  {t('expenses.addCta')}
                </Button>
            )}
            {canWrite && (
                <Button variant="outline" size="sm" onClick={() => void handleExport()}>
                  <Download className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                  {t('expenses.exportCsv')}
                </Button>
            )}
          </div>
        </div>

        {/* KPI CARDS (Mises à jour avec les icônes Pro) */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
              icon={CreditCard}
              label={t('expenses.kpiToday')}
              value={summary ? formatPrice(summary.todayCents, currency) : ', '}
              loading={summaryQuery.isLoading}
              tone="verde"
          />
          <KpiCard
              icon={BarChart3}
              label={t('expenses.kpiMonth')}
              value={summary ? formatPrice(summary.monthCents, currency) : ', '}
              loading={summaryQuery.isLoading}
              tone="info"
          />
          <KpiCard
              icon={LineChart}
              label={t('expenses.kpiYear')}
              value={summary ? formatPrice(summary.yearCents, currency) : ', '}
              loading={summaryQuery.isLoading}
              tone="purple"
          />
          <KpiCard
              icon={Landmark}
              label={t('expenses.kpiTotal')}
              value={summary ? formatPrice(summary.totalCents, currency) : ', '}
              loading={summaryQuery.isLoading}
              tone="nero"
          />
        </div>

        {/* GRAPHIQUE + FILTRES */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <ExpensesByCategoryChart
                data={byCategoryQuery.data ?? []}
                loading={byCategoryQuery.isLoading}
                currency={currency}
            />
          </div>

          <Card className="lg:col-span-2">
            <div className="mb-6 flex items-start gap-3">
              <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-grigio-50 text-grigio-500">
                <Filter className="h-4 w-4" strokeWidth={1.5} />
              </div>
              <div>
                <h2 className="text-base font-bold text-nero">Filtres</h2>
                <p className="text-sm text-grigio-500">
                  Les filtres date et catégorie s'appliquent côté serveur (impacte aussi le graphique).
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                  label={t('expenses.search')}
                  placeholder="Description, fournisseur…"
                  leftElement={<SearchIcon className="h-4 w-4" strokeWidth={1.5} />}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
              />

              <Select
                  label={t('expenses.filterCategory')}
                  leftIcon={<Tag className="h-4 w-4" strokeWidth={1.5} />}
                  options={categoryOptions}
                  value={categoryFilter}
                  onValueChange={(val) => {
                    setCategoryFilter(val as ExpenseCategory | 'ALL');
                    setPage(0);
                  }}
              />

              <Input
                  label={t('expenses.filterFrom')}
                  type="date"
                  leftElement={<CalendarDays className="h-4 w-4" strokeWidth={1.5} />}
                  value={fromDate}
                  max={toDate || undefined}
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setPage(0);
                  }}
              />

              <Input
                  label={t('expenses.filterTo')}
                  type="date"
                  leftElement={<CalendarDays className="h-4 w-4" strokeWidth={1.5} />}
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setPage(0);
                  }}
              />
            </div>

            {hasActiveFilters && (
                <div className="mt-5 flex justify-end border-t border-grigio-100 pt-4">
                  <Button variant="ghost" size="sm" onClick={resetFilters}>
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                    {t('expenses.filterReset')}
                  </Button>
                </div>
            )}
          </Card>
        </div>

        {/* LISTE DES DÉPENSES */}
        {listQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
        ) : listQuery.isError ? (
            <Card className="flex flex-col items-center justify-center py-12 text-center">
              <Receipt className="mb-3 h-10 w-10 text-rosso/60" strokeWidth={1.5} aria-hidden />
              <p className="text-sm font-medium text-nero">{t('expenses.loadError')}</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => listQuery.refetch()}>
                Réessayer
              </Button>
            </Card>
        ) : sourceList.length === 0 ? (
            <Card className="flex flex-col items-center justify-center py-16 text-center">
              <Receipt className="mb-3 h-12 w-12 text-grigio-300" strokeWidth={1.5} aria-hidden />
              <p className="text-sm font-semibold text-nero">{t('expenses.empty')}</p>
              <p className="mt-1 max-w-[40ch] text-xs text-grigio-500">{t('expenses.emptyHint')}</p>
              {canWrite && (
                  <Button variant="primary" size="sm" className="mt-4" onClick={openCreate}>
                    <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                    {t('expenses.addCta')}
                  </Button>
              )}
            </Card>
        ) : filteredList.length === 0 ? (
            <Card className="py-12 text-center text-sm text-grigio-500">{t('expenses.noResults')}</Card>
        ) : (
            <Card className="overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="border-b border-grigio-200 bg-grigio-50">
                  <tr>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">{t('expenses.colDate')}</th>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">{t('expenses.colDescription')}</th>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">{t('expenses.colCategory')}</th>
                    <th className="px-4 py-3 text-right font-medium uppercase tracking-wide text-grigio-500">{t('expenses.colAmount')}</th>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">{t('expenses.colSupplier')}</th>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">{t('expenses.colInvoice')}</th>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">{t('expenses.colPaidBy')}</th>
                    <th className="px-4 py-3 text-right font-medium uppercase tracking-wide text-grigio-500">{t('expenses.colActions')}</th>
                  </tr>
                  </thead>
                  <tbody>
                  {filteredList.map((expense) => (
                      <tr key={expense.id} className="border-b border-grigio-100 transition-colors hover:bg-grigio-50/60">
                        <td className="whitespace-nowrap px-4 py-3 text-grigio-500">
                          <div className="text-sm font-medium text-nero">{formatDate(expense.expenseDate)}</div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-nero">{expense.description}</p>
                          {expense.notes && <p className="mt-0.5 line-clamp-1 text-[11px] italic text-grigio-400">{expense.notes}</p>}
                        </td>
                        <td className="px-4 py-3">
                      <span className={cn('inline-flex rounded-md px-1.5 py-0.5 text-[11px] font-medium', CATEGORY_ACCENT[expense.category])}>
                        {t(`expenses.category.${expense.category}` as `expenses.category.${ExpenseCategory}`)}
                      </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-nero">
                          {formatPrice(expense.amountCents, expense.currency || 'MAD')}
                        </td>
                        <td className="px-4 py-3 text-grigio-600">{expense.supplier ?? ', '}</td>
                        <td className="px-4 py-3 font-mono text-xs text-grigio-500">{expense.invoiceRef ?? ', '}</td>
                        <td className="px-4 py-3 text-xs text-grigio-500">{expense.paidBy}</td>
                        <td className="px-2 py-3">
                          <div className="flex items-center justify-end gap-1">
                            {canWrite && (
                                <button
                                    type="button"
                                    onClick={() => openEdit(expense)}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-grigio-400 transition-colors hover:bg-grigio-100 hover:text-nero focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde"
                                >
                                  <Pencil className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                                </button>
                            )}
                            {canDelete && (
                                <button
                                    type="button"
                                    onClick={() => setDeleteTarget(expense)}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-grigio-400 transition-colors hover:bg-rosso-light hover:text-rosso focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosso"
                                >
                                  <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                                </button>
                            )}
                          </div>
                        </td>
                      </tr>
                  ))}
                  </tbody>
                </table>
              </div>
            </Card>
        )}

        {/* PAGINATION */}
        {data && data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-4">
              <Button variant="outline" size="sm" disabled={data.first} onClick={() => setPage((p) => Math.max(0, p - 1))}>
                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden />
              </Button>
              <span className="text-sm text-grigio-600">
            Page {data.number + 1} / {data.totalPages} · {data.totalElements} dépense{data.totalElements > 1 ? 's' : ''}
          </span>
              <Button variant="outline" size="sm" disabled={data.last} onClick={() => setPage((p) => p + 1)}>
                <ChevronRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
              </Button>
            </div>
        )}

        <ExpenseFormDialog
            open={formOpen}
            onClose={() => {
              setFormOpen(false);
              setEditing(null);
            }}
            editing={editing}
        />

        <AlertDialog
            open={!!deleteTarget}
            onClose={() => setDeleteTarget(null)}
            onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            title={t('expenses.deleteTitle')}
            description={deleteTarget ? `${t('expenses.deleteBody')}\n\n« ${deleteTarget.description} » (${formatPrice(deleteTarget.amountCents, deleteTarget.currency || 'MAD')})` : t('expenses.deleteBody')}
            confirmLabel={t('expenses.deleteCta')}
            variant="danger"
            loading={deleteMutation.isPending}
        />
      </div>
  );
}

// ==========================================
// COMPOSANT KPI CARD CORRIGÉ
// ==========================================
interface KpiCardProps {
  icon: React.ElementType; // Utilisation d'un type plus générique pour accepter n'importe quelle icône Lucide
  label: string;
  value: string;
  loading?: boolean;
  tone: 'verde' | 'info' | 'purple' | 'nero';
}

const KPI_TONE: Record<KpiCardProps['tone'], string> = {
  verde: 'bg-verde-light/50 text-verde-dark border-verde/20',
  info: 'bg-info-light/50 text-info-dark border-info/20',
  purple: 'bg-purple-light/50 text-purple-dark border-purple/20',
  nero: 'bg-grigio-50 text-nero border-grigio-200',
};

function KpiCard({ icon: Icon, label, value, loading, tone }: KpiCardProps) {
  return (
      <Card className="group flex items-center gap-4 p-5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md hover:shadow-grigio-200/50 cursor-default">
        <div
            className={cn(
                'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border transition-all duration-300 ease-out group-hover:scale-110 group-hover:shadow-sm',
                KPI_TONE[tone]
            )}
        >
          <Icon className="h-[22px] w-[22px] transition-transform duration-300" strokeWidth={1.5} aria-hidden />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-grigio-400 transition-colors duration-300 group-hover:text-grigio-500">
            {label}
          </p>

          <div className="mt-1 h-7">
            {loading ? (
                <Skeleton className="h-full w-20 rounded-md" />
            ) : (
                <p className="truncate font-display text-2xl font-bold tracking-tight text-nero animate-in fade-in slide-in-from-bottom-1 duration-300">
                  {value}
                </p>
            )}
          </div>
        </div>
      </Card>
  );
}
