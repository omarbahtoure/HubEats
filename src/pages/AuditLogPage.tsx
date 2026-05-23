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
  Filter,
  User,
  Activity,
  Target,
} from '@/lib/lucide-custom';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input'; // <-- Nos super-composants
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

  // Options pour le Select de filtrage d'action
  const actionOptions = useMemo(() => [
    { value: '', label: t('audit.allActions') },
    ...ACTIONS.map((a) => ({
      value: a,
      label: auditActionLabel(a),
    }))
  ], []);

  return (
      <div className="space-y-6">

        {/* HEADER */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between animate-in fade-in duration-500">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
              {t('audit.title')}
            </h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-grigio-500">
              <ScrollText className="h-4 w-4" strokeWidth={1.5} aria-hidden />
              {t('audit.subtitle')}
            </p>
          </div>
          <Button
              variant="outline"
              size="sm"
              onClick={() => query.refetch()}
              loading={query.isFetching && !query.isLoading}
              className="shadow-sm"
          >
            <RefreshCw className="mr-2 h-4 w-4" strokeWidth={1.5} aria-hidden />
            Actualiser
          </Button>
        </div>

        {/* BLOC FILTRES */}
        <Card className="p-5 animate-in slide-in-from-bottom-4 duration-500 delay-100 fill-mode-both">
          <div className="mb-5 flex items-start gap-3">
            <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-grigio-50 text-grigio-500">
              <Filter className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="text-base font-bold text-nero">{t('audit.search')}</h2>
              <p className="text-sm text-grigio-500">Traçabilité complète des actions effectuées sur le système.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Input
                placeholder="utilisateur@domaine.com"
                label={t('audit.filterActor')}
                leftElement={<User className="h-4 w-4" strokeWidth={1.5} />}
                value={filtersDraft.actorEmail}
                onChange={(e) =>
                    setFiltersDraft((f) => ({ ...f, actorEmail: e.target.value }))
                }
                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
            />

            <Select
                label={t('audit.filterAction')}
                leftIcon={<Activity className="h-4 w-4" strokeWidth={1.5} />}
                options={actionOptions}
                value={filtersDraft.action}
                onValueChange={(val) => setFiltersDraft((f) => ({ ...f, action: val }))}
            />

            <Input
                placeholder="Ex: id-1234, payment.online"
                label={t('audit.filterTarget')}
                leftElement={<Target className="h-4 w-4" strokeWidth={1.5} />}
                value={filtersDraft.target}
                onChange={(e) =>
                    setFiltersDraft((f) => ({ ...f, target: e.target.value }))
                }
                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-grigio-100 pt-4">
            <div className="flex items-center gap-2">
              <Button variant="primary" size="sm" onClick={applyFilters} className="shadow-sm">
                <Search className="mr-1.5 h-4 w-4" strokeWidth={2} aria-hidden />
                {t('audit.search')}
              </Button>
              {hasActiveFilters && (
                  <Button variant="ghost" size="sm" onClick={resetFilters}>
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                    {t('audit.reset')}
                  </Button>
              )}
            </div>

            {/* Chips de filtres actifs */}
            {hasActiveFilters && (
                <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-grigio-400 mr-1">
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
          </div>
        </Card>

        {/* LISTE D'AUDIT */}
        {query.isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full rounded-xl" />
              ))}
            </div>
        ) : query.isError ? (
            <Card className="flex flex-col items-center justify-center py-16 text-center shadow-sm">
              <ScrollText className="mb-3 h-10 w-10 text-rosso/60" strokeWidth={1.5} aria-hidden />
              <p className="text-sm font-medium text-nero">{t('audit.loadError')}</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => query.refetch()}>
                Réessayer
              </Button>
            </Card>
        ) : rows.length === 0 ? (
            <Card className="flex flex-col items-center justify-center py-20 text-center shadow-sm">
              <Search className="mb-4 h-12 w-12 text-grigio-300" strokeWidth={1} aria-hidden />
              <p className="text-base font-semibold text-nero">{t('audit.empty')}</p>
              <p className="mt-1 text-sm text-grigio-500">Aucun événement ne correspond à vos filtres.</p>
            </Card>
        ) : (
            <Card className="overflow-hidden p-0 animate-in slide-in-from-bottom-4 duration-500 delay-200 fill-mode-both">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="border-b border-grigio-200 bg-grigio-50">
                  <tr>
                    <th className="px-5 py-3.5 font-medium uppercase tracking-wide text-grigio-500">{t('audit.colTime')}</th>
                    <th className="px-5 py-3.5 font-medium uppercase tracking-wide text-grigio-500">{t('audit.colActor')}</th>
                    <th className="px-5 py-3.5 font-medium uppercase tracking-wide text-grigio-500">{t('audit.colAction')}</th>
                    <th className="px-5 py-3.5 font-medium uppercase tracking-wide text-grigio-500">{t('audit.colTarget')}</th>
                    <th className="px-5 py-3.5 font-medium uppercase tracking-wide text-grigio-500">{t('audit.colChange')}</th>
                    <th className="px-5 py-3.5" />
                  </tr>
                  </thead>
                  <tbody>
                  {rows.map((entry) => (
                      <tr
                          key={entry.id}
                          className="border-b border-grigio-100 transition-colors hover:bg-grigio-50/60"
                      >
                        <td className="whitespace-nowrap px-5 py-4">
                          <div className="text-sm font-medium text-grigio-700">{formatRelativeOrAbsolute(entry.occurredAt)}</div>
                          <div className="mt-0.5 text-[11px] text-grigio-400">
                            {formatDate(entry.occurredAt)}
                          </div>
                        </td>
                        <td className="px-5 py-4 font-semibold text-nero">{entry.actorEmail}</td>
                        <td className="px-5 py-4">
                      <span
                          className={cn(
                              'inline-flex rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-wide shadow-sm',
                              auditActionAccent(entry.action),
                          )}
                      >
                        {auditActionLabel(entry.action)}
                      </span>
                        </td>
                        <td className="px-5 py-4 font-mono text-[11px] font-medium text-grigio-500">
                          {entry.target}
                        </td>
                        <td className="px-5 py-4">{renderAuditChange(entry)}</td>
                        <td className="px-3 py-4 text-right">
                          <button
                              type="button"
                              onClick={() => setDetailEntry(entry)}
                              aria-label={t('audit.viewDetail')}
                              title={t('audit.viewDetail')}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-grigio-400 transition-all hover:bg-grigio-100 hover:text-nero hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde"
                          >
                            <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                          </button>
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
            <div className="flex items-center justify-center gap-4 pt-4">
              <Button
                  variant="outline"
                  disabled={data.first}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  aria-label="Page précédente"
                  className="h-10 w-10 rounded-full p-0"
              >
                <ChevronLeft className="h-5 w-5" strokeWidth={1.5} aria-hidden />
              </Button>
              <span className="rounded-xl border border-grigio-200 bg-bianco px-4 py-2 text-sm font-semibold text-grigio-600 shadow-sm">
            {t('audit.page')} {data.number + 1} / {data.totalPages} · {data.totalElements} {t('audit.total')}
          </span>
              <Button
                  variant="outline"
                  disabled={data.last}
                  onClick={() => setPage((p) => p + 1)}
                  aria-label="Page suivante"
                  className="h-10 w-10 rounded-full p-0"
              >
                <ChevronRight className="h-5 w-5" strokeWidth={1.5} aria-hidden />
              </Button>
            </div>
        )}

        {/* MODAL DE DÉTAIL (VISIONNEUSE DE DIFFÉRENTIEL) */}
        <Dialog
            open={!!detailEntry}
            onClose={() => setDetailEntry(null)}
            title={t('audit.detailTitle')}
            description={
              detailEntry
                  ? `Événement capturé le ${formatDate(detailEntry.occurredAt)}`
                  : undefined
            }
            className="max-w-3xl"
        >
          {detailEntry && (
              <div className="mt-4 space-y-6">

                {/* Méta-informations */}
                <div className="rounded-xl border border-grigio-100 bg-grigio-50 p-4 shadow-sm">
                  <div className="mb-4 flex items-center gap-2">
                <span
                    className={cn(
                        'inline-flex rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shadow-sm',
                        auditActionAccent(detailEntry.action),
                    )}
                >
                  {auditActionLabel(detailEntry.action)}
                </span>
                  </div>
                  <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Label k={t('audit.colActor')} v={detailEntry.actorEmail} />
                    <Label k={t('audit.colTarget')} v={detailEntry.target} mono />
                    <Label k="IDENTIFIANT D'ÉVÉNEMENT" v={detailEntry.id} mono small />
                  </dl>
                </div>

                {/* Vue Avant / Après (Diff) */}
                <div className="grid gap-4 sm:grid-cols-2">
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

// ----------------------------------------------------------------------
// SOUS-COMPOSANTS UX
// ----------------------------------------------------------------------

function FilterChip({
                      label,
                      onRemove,
                    }: {
  label: string;
  onRemove: () => void;
}) {
  return (
      <span className="inline-flex items-center gap-1 rounded-full border border-info/20 bg-info-light/50 px-3 py-1 text-xs font-semibold text-info-dark shadow-sm transition-colors hover:bg-info-light">
      {label}
        <button
            type="button"
            onClick={onRemove}
            aria-label={`Retirer ${label}`}
            className="ml-1 flex h-4 w-4 items-center justify-center rounded-full text-info-dark/60 hover:bg-info/20 hover:text-info-dark"
        >
        <X className="h-3 w-3" strokeWidth={2.5} aria-hidden />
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
      <div className="space-y-1">
        <dt className="text-[10px] font-bold uppercase tracking-wider text-grigio-400">
          {k}
        </dt>
        <dd
            className={cn(
                'truncate font-medium text-nero',
                mono && 'font-mono text-[11px] text-grigio-600 bg-bianco px-1.5 py-0.5 rounded-md border border-grigio-200 inline-flex',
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
              'flex flex-col overflow-hidden rounded-xl border shadow-sm',
              tone === 'success'
                  ? 'border-verde/20'
                  : 'border-grigio-200',
          )}
      >
        <div
            className={cn(
                'flex items-center px-4 py-2 border-b',
                tone === 'success'
                    ? 'bg-verde-light/50 border-verde/20'
                    : 'bg-grigio-100 border-grigio-200'
            )}
        >
          <h4
              className={cn(
                  'text-[11px] font-bold uppercase tracking-wider',
                  tone === 'success' ? 'text-verde-dark' : 'text-grigio-500',
              )}
          >
            {title}
          </h4>
        </div>

        <div className={cn('flex-1 bg-bianco p-4', value === null && 'flex items-center justify-center')}>
          {value === null ? (
              <span className="text-xs italic text-grigio-400">Aucune donnée</span>
          ) : (
              <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-grigio-600">
            {prettyJson(value)}
          </pre>
          )}
        </div>
      </div>
  );
}
