import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ScrollText,
  Search,
  RotateCcw,
  Eye,
  X,
} from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { Dialog } from '@/components/ui/Dialog';
import { fetchAuditLog } from '@/api/audit';
import { formatDate, formatRelativeOrAbsolute } from '@/lib/format';
import {
  auditActionAccent,
  auditActionLabel,
  prettyJson,
  renderAuditChange,
} from '@/lib/audit-formatters';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import type { AuditAction, AuditLogResponse } from '@/api/types';

const ACTIONS: AuditAction[] = [
  'FLAG_CREATED',
  'FLAG_UPDATED',
  'FLAG_DELETED',
  'USER_ROLE_CHANGED',
  'USER_ENABLED_CHANGED',
  'STOCK_DELETED',
  'EXPENSE_DELETED',
  'MENU_ITEM_DELETED',
  'MAINTENANCE_ENABLED',
  'MAINTENANCE_DISABLED',
];

const PAGE_SIZE = 20;

interface Filters {
  actorEmail: string;
  action: string;
  target: string;
}

const EMPTY_FILTERS: Filters = { actorEmail: '', action: '', target: '' };

export function AuditLogPage() {
  const [page, setPage] = useState(0);
  const [filtersDraft, setFiltersDraft] = useState<Filters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<Filters>(EMPTY_FILTERS);
  const [detailEntry, setDetailEntry] = useState<AuditLogResponse | null>(null);

  const hasActiveFilters = useMemo(
    () =>
      appliedFilters.actorEmail !== '' ||
      appliedFilters.action !== '' ||
      appliedFilters.target !== '',
    [appliedFilters],
  );

  const query = useQuery({
    queryKey: ['audit', 'list', page, appliedFilters],
    queryFn: () =>
      fetchAuditLog({
        page,
        size: PAGE_SIZE,
        actorEmail: appliedFilters.actorEmail || undefined,
        action: appliedFilters.action || undefined,
        target: appliedFilters.target || undefined,
      }),
    placeholderData: (prev) => prev,
  });

  const applyFilters = () => {
    setPage(0);
    setAppliedFilters(filtersDraft);
  };

  const resetFilters = () => {
    setFiltersDraft(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(0);
  };

  const removeFilter = (key: keyof Filters) => {
    const next = { ...appliedFilters, [key]: '' };
    setFiltersDraft(next);
    setAppliedFilters(next);
    setPage(0);
  };

  const data = query.data;
  const rows: AuditLogResponse[] = data?.content ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
            {t('audit.title')}
          </h1>
          <p className="mt-1 text-sm text-grigio-500">{t('audit.subtitle')}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => query.refetch()}
          loading={query.isFetching && !query.isLoading}
        >
          <RefreshCw className="h-4 w-4" aria-hidden />
          Actualiser
        </Button>
      </div>

      {/* Bloc filtres */}
      <Card className="p-4">
        <CardHeader title={t('audit.search')} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Input
            placeholder="user@example.com"
            label={t('audit.filterActor')}
            value={filtersDraft.actorEmail}
            onChange={(e) =>
              setFiltersDraft((f) => ({ ...f, actorEmail: e.target.value }))
            }
            onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
          />
          <div className="space-y-1.5">
            <label
              htmlFor="audit-action"
              className="block text-sm font-medium text-grigio-700"
            >
              {t('audit.filterAction')}
            </label>
            <select
              id="audit-action"
              value={filtersDraft.action}
              onChange={(e) =>
                setFiltersDraft((f) => ({ ...f, action: e.target.value }))
              }
              className="h-10 w-full rounded-lg border border-grigio-200 bg-bianco px-3 text-sm text-nero focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde"
            >
              <option value="">{t('audit.allActions')}</option>
              {ACTIONS.map((a) => (
                <option key={a} value={a}>
                  {auditActionLabel(a)}
                </option>
              ))}
            </select>
          </div>
          <Input
            placeholder="payment.online, user@…"
            label={t('audit.filterTarget')}
            value={filtersDraft.target}
            onChange={(e) =>
              setFiltersDraft((f) => ({ ...f, target: e.target.value }))
            }
            onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" onClick={applyFilters}>
            <Search className="h-4 w-4" aria-hidden />
            {t('audit.search')}
          </Button>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              {t('audit.reset')}
            </Button>
          )}
        </div>

        {/* Chips de filtres actifs */}
        {hasActiveFilters && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-grigio-100 pt-3">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-grigio-400">
              {t('audit.activeFilters')} :
            </span>
            {appliedFilters.actorEmail && (
              <FilterChip
                label={`${t('audit.filterActor')} : ${appliedFilters.actorEmail}`}
                onRemove={() => removeFilter('actorEmail')}
              />
            )}
            {appliedFilters.action && (
              <FilterChip
                label={`${t('audit.filterAction')} : ${auditActionLabel(appliedFilters.action)}`}
                onRemove={() => removeFilter('action')}
              />
            )}
            {appliedFilters.target && (
              <FilterChip
                label={`${t('audit.filterTarget')} : ${appliedFilters.target}`}
                onRemove={() => removeFilter('target')}
              />
            )}
          </div>
        )}
      </Card>

      {/* Liste */}
      {query.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      ) : query.isError ? (
        <Card className="flex flex-col items-center justify-center py-12 text-center">
          <ScrollText className="mb-3 h-10 w-10 text-rosso/60" aria-hidden />
          <p className="text-sm font-medium text-nero">{t('audit.loadError')}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => query.refetch()}
          >
            Réessayer
          </Button>
        </Card>
      ) : rows.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <ScrollText className="mb-3 h-12 w-12 text-grigio-300" aria-hidden />
          <p className="text-sm text-grigio-500">{t('audit.empty')}</p>
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-grigio-200 bg-grigio-50">
                <tr>
                  <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">
                    {t('audit.colTime')}
                  </th>
                  <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">
                    {t('audit.colActor')}
                  </th>
                  <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">
                    {t('audit.colAction')}
                  </th>
                  <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">
                    {t('audit.colTarget')}
                  </th>
                  <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">
                    {t('audit.colChange')}
                  </th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {rows.map((entry) => (
                  <tr
                    key={entry.id}
                    className="border-b border-grigio-100 hover:bg-grigio-50/60"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-grigio-500">
                      <div className="text-sm">{formatRelativeOrAbsolute(entry.occurredAt)}</div>
                      <div className="text-[10px] text-grigio-400">
                        {formatDate(entry.occurredAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium text-nero">{entry.actorEmail}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide',
                          auditActionAccent(entry.action),
                        )}
                      >
                        {auditActionLabel(entry.action)}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-grigio-700">
                      {entry.target}
                    </td>
                    <td className="px-4 py-3">{renderAuditChange(entry)}</td>
                    <td className="px-2 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDetailEntry(entry)}
                        aria-label={t('audit.viewDetail')}
                        title={t('audit.viewDetail')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-grigio-400 transition-colors hover:bg-grigio-100 hover:text-nero focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde focus-visible:ring-offset-1"
                      >
                        <Eye className="h-4 w-4" aria-hidden />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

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
            {t('audit.page')} {data.number + 1} {t('audit.of')} {data.totalPages}
            {' · '}
            {data.totalElements} {t('audit.total')}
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

      {/* Dialog détail */}
      <Dialog
        open={!!detailEntry}
        onClose={() => setDetailEntry(null)}
        title={t('audit.detailTitle')}
        description={
          detailEntry
            ? `${auditActionLabel(detailEntry.action)}-${formatDate(detailEntry.occurredAt)}`
            : undefined
        }
        className="max-w-2xl"
      >
        {detailEntry && (
          <div className="space-y-4">
            <dl className="grid grid-cols-3 gap-3 text-sm">
              <Label k={t('audit.colActor')} v={detailEntry.actorEmail} />
              <Label k={t('audit.colTarget')} v={detailEntry.target} mono />
              <Label k="ID" v={detailEntry.id} mono small />
            </dl>

            <div className="grid gap-3 sm:grid-cols-2">
              <DiffPanel
                title={t('audit.before')}
                value={detailEntry.oldValue}
                tone="muted"
              />
              <DiffPanel
                title={t('audit.after')}
                value={detailEntry.newValue}
                tone="success"
              />
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}

function FilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-verde-light px-2.5 py-0.5 text-xs font-medium text-verde-dark">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Retirer ${label}`}
        className="ml-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full hover:bg-verde/20"
      >
        <X className="h-3 w-3" aria-hidden />
      </button>
    </span>
  );
}

function Label({
  k,
  v,
  mono,
  small,
}: {
  k: string;
  v: string;
  mono?: boolean;
  small?: boolean;
}) {
  return (
    <div className="space-y-0.5">
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-grigio-400">
        {k}
      </dt>
      <dd
        className={cn(
          'truncate text-nero',
          mono && 'font-mono text-xs',
          small && 'text-[11px]',
          !mono && !small && 'text-sm',
        )}
        title={v}
      >
        {v}
      </dd>
    </div>
  );
}

function DiffPanel({
  title,
  value,
  tone,
}: {
  title: string;
  value: Record<string, unknown> | null;
  tone: 'muted' | 'success';
}) {
  return (
    <div
      className={cn(
        'rounded-lg border p-3',
        tone === 'success'
          ? 'border-verde/20 bg-verde-light/40'
          : 'border-grigio-200 bg-grigio-50',
      )}
    >
      <h4
        className={cn(
          'mb-2 text-[10px] font-semibold uppercase tracking-wide',
          tone === 'success' ? 'text-verde-dark' : 'text-grigio-500',
        )}
      >
        {title}
      </h4>
      <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words font-mono text-[11px] text-grigio-700">
        {prettyJson(value)}
      </pre>
    </div>
  );
}
