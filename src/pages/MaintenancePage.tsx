import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Wrench,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  Search as SearchIcon,
  Info,
  Radio,
  RadioReceiver,
  Filter,
  Activity,
} from '@/lib/lucide-custom';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input'; // <-- Nos super-composants
import { Skeleton } from '@/components/ui/Skeleton';
import { AlertDialog } from '@/components/ui/AlertDialog';
import { LiveDot } from '@/components/ui/LiveDot';
import { disableMaintenance, enableMaintenance, KNOWN_SERVICES } from '@/api/maintenance';
import { fetchFeatureFlags } from '@/api/flags';
import { useFlagsStore } from '@/stores/flags.store';
import { formatRelativeOrAbsolute } from '@/lib/format';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';
import { cn } from '@/lib/cn';
import type { FeatureFlagResponse } from '@/api/types';

const MAINTENANCE_PREFIX = 'maintenance.';

type ServiceRow = {
  serviceName: string;
  flag?: FeatureFlagResponse;
};

type StatusFilter = 'ALL' | 'OPERATIONAL' | 'MAINTENANCE';

function serviceLabel(name: string): string {
  const key = `maintenancePage.service.${name}` as const;
  return t(key, name);
}

function stripMaintenancePrefix(flagName: string): string {
  return flagName.startsWith(MAINTENANCE_PREFIX)
      ? flagName.slice(MAINTENANCE_PREFIX.length)
      : flagName;
}

/** Service en maintenance ssi son flag existe ET `enabled === true`. */
function isInMaintenance(flag?: FeatureFlagResponse): boolean {
  return flag?.enabled === true;
}

export function MaintenancePage() {
  const queryClient = useQueryClient();
  const setFlagInStore = useFlagsStore((s) => s.setFlag);
  const wsConnected = useFlagsStore((s) => s.wsConnected);

  const [pendingService, setPendingService] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [confirm, setConfirm] = useState<{ service: string; targetEnabled: boolean } | null>(null);

  // SOURCE DE VÉRITÉ UNIQUE : la même query que FlagsPage.
  const listQuery = useQuery({
    queryKey: ['flags', 'admin-list'],
    queryFn: fetchFeatureFlags,
    staleTime: 10_000,
    refetchInterval: 15_000,
  });

  const maintenanceFlags = useMemo<FeatureFlagResponse[]>(() => {
    return (listQuery.data ?? []).filter((f) => f.name.startsWith(MAINTENANCE_PREFIX));
  }, [listQuery.data]);

  const rows = useMemo<ServiceRow[]>(() => {
    const byName = new Map(maintenanceFlags.map((f) => [stripMaintenancePrefix(f.name), f]));
    const known = KNOWN_SERVICES.map<ServiceRow>((s) => ({
      serviceName: s,
      flag: byName.get(s),
    }));
    const extras = maintenanceFlags
        .filter((f) => !KNOWN_SERVICES.includes(stripMaintenancePrefix(f.name) as never))
        .map<ServiceRow>((f) => ({
          serviceName: stripMaintenancePrefix(f.name),
          flag: f,
        }));
    return [...known, ...extras];
  }, [maintenanceFlags]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (q) {
        const inLabel = serviceLabel(row.serviceName).toLowerCase().includes(q);
        const inName = row.serviceName.toLowerCase().includes(q);
        const inFlag = (row.flag?.name ?? '').toLowerCase().includes(q);
        if (!inLabel && !inName && !inFlag) return false;
      }
      switch (statusFilter) {
        case 'OPERATIONAL':
          return !isInMaintenance(row.flag);
        case 'MAINTENANCE':
          return isInMaintenance(row.flag);
        default:
          return true;
      }
    });
  }, [rows, search, statusFilter]);

  const toggleMutation = useMutation({
    mutationFn: ({ service, target }: { service: string; target: boolean }) =>
        target ? enableMaintenance(service) : disableMaintenance(service),

    // Optimistic update : on injecte la nouvelle valeur dans le cache
    onMutate: async ({ service, target }) => {
      setPendingService(service);
      await queryClient.cancelQueries({ queryKey: ['flags', 'admin-list'] });

      const previous = queryClient.getQueryData<FeatureFlagResponse[]>(['flags', 'admin-list']);
      const flagName = `${MAINTENANCE_PREFIX}${service}`;

      if (previous) {
        const idx = previous.findIndex((f) => f.name === flagName);
        const now = new Date().toISOString();
        const optimistic: FeatureFlagResponse = {
          name: flagName,
          enabled: target,
          description: previous[idx]?.description ?? '',
          version: (previous[idx]?.version ?? 0) + 1,
          updatedAt: now,
          updatedBy: previous[idx]?.updatedBy ?? 'vous',
        };
        const next =
            idx >= 0
                ? previous.map((f, i) => (i === idx ? optimistic : f))
                : [...previous, optimistic];
        queryClient.setQueryData(['flags', 'admin-list'], next);
      }

      setFlagInStore(flagName, target);
      return { previous };
    },

    onError: (e, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(['flags', 'admin-list'], ctx.previous);
      }
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },

    onSuccess: (_data, { service, target }) => {
      toast.success(
          t(target ? 'maintenancePage.enabledToast' : 'maintenancePage.disabledToast').replace(
              '{service}',
              serviceLabel(service),
          ),
      );
    },

    onSettled: () => {
      setPendingService(null);
      setConfirm(null);
      void queryClient.invalidateQueries({ queryKey: ['flags', 'admin-list'] });
    },
  });

  const inMaintenanceCount = rows.filter((r) => isInMaintenance(r.flag)).length;
  const operationalCount = rows.length - inMaintenanceCount;

  // Options du Custom Select
  const statusOptions = useMemo(() => [
    { value: 'ALL', label: 'Tous les états' },
    { value: 'OPERATIONAL', label: 'Opérationnel' },
    { value: 'MAINTENANCE', label: 'En maintenance' }
  ], []);

  return (
      <div className="space-y-6">

        {/* HEADER */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between animate-in fade-in duration-500">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
              {t('nav.maintenance')}
            </h1>
            <p className="mt-1 text-sm text-grigio-500">
              {t('maintenancePage.subtitle')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {/* BADGE WEBSOCKET PREMIUM */}
            <div
                className={cn(
                    'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-sm transition-all duration-300',
                    wsConnected
                        ? 'border-verde/20 bg-verde-light/50 text-verde-dark'
                        : 'border-grigio-200 bg-grigio-50 text-grigio-500',
                )}
                role="status"
                aria-live="polite"
                title={wsConnected ? 'Synchronisé en temps réel avec les autres admins' : 'Connexion temps réel perdue'}
            >
              {wsConnected ? (
                  <>
                    <Radio className="h-4 w-4 animate-pulse" strokeWidth={2} aria-hidden />
                    Synchronisé
                  </>
              ) : (
                  <>
                    <RadioReceiver className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                    Hors ligne
                  </>
              )}
            </div>
            <Button
                variant="outline"
                size="sm"
                onClick={() => listQuery.refetch()}
                loading={listQuery.isFetching && !listQuery.isLoading}
                className="shadow-sm"
            >
              <RefreshCw className="mr-2 h-4 w-4" strokeWidth={1.5} aria-hidden />
              Actualiser
            </Button>
          </div>
        </div>

        {/* KPI CARDS */}
        <div className="grid gap-4 sm:grid-cols-2 animate-in slide-in-from-bottom-4 duration-500 delay-100 fill-mode-both">
          <Card className="group flex items-center gap-4 p-5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md cursor-default">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-verde/20 bg-verde-light/50 text-verde-dark transition-all duration-300 group-hover:scale-110 group-hover:shadow-sm">
              <ShieldCheck className="h-[22px] w-[22px] transition-transform duration-300" strokeWidth={1.5} aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-grigio-400 transition-colors duration-300 group-hover:text-grigio-500">
                {t('maintenancePage.disabled')}
              </p>
              <p className="mt-1 font-display text-2xl font-bold tracking-tight text-nero">
                {operationalCount}
              </p>
            </div>
          </Card>

          <Card className="group flex items-center gap-4 p-5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md cursor-default">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-rosso/20 bg-rosso-light/50 text-rosso-dark transition-all duration-300 group-hover:scale-110 group-hover:shadow-sm">
              <ShieldAlert className="h-[22px] w-[22px] transition-transform duration-300" strokeWidth={1.5} aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-grigio-400 transition-colors duration-300 group-hover:text-grigio-500">
                {t('maintenancePage.enabled')}
              </p>
              <p className="mt-1 font-display text-2xl font-bold tracking-tight text-nero">
                {inMaintenanceCount}
              </p>
            </div>
          </Card>
        </div>

        {/* NOTE D'EXPLICATION */}
        <div className="animate-in slide-in-from-bottom-4 duration-500 delay-200 fill-mode-both flex items-start gap-3 rounded-xl border border-info/20 bg-info-light/30 px-4 py-3 text-sm text-info-dark shadow-sm">
          <Info className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} aria-hidden />
          <p className="leading-relaxed">
            Par défaut, un service est <strong>opérationnel</strong>. Le flag{' '}
            <code className="rounded-md bg-bianco/80 border border-info/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold shadow-sm">
              maintenance.&lt;service&gt;
            </code>{' '}
            est créé en base au premier basculement. Avant ce premier toggle, le flag
            n'existe pas mais le service fonctionne normalement.
          </p>
        </div>

        {/* RECHERCHE ET LISTE */}
        <Card className="p-5 animate-in slide-in-from-bottom-4 duration-500 delay-300 fill-mode-both">
          <div className="mb-5 flex items-start gap-3">
            <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-grigio-50 text-grigio-500">
              <Filter className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="text-base font-bold text-nero">{t('maintenancePage.servicesTitle')}</h2>
              <p className="text-sm text-grigio-500">{t('maintenancePage.servicesDescription')}</p>
            </div>
          </div>

          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                  label="Rechercher un service"
                  placeholder="Nom du service ou clé de flag..."
                  leftElement={<SearchIcon className="h-4 w-4" strokeWidth={1.5} />}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="sm:w-64">
              <Select
                  label="Filtrer par état"
                  leftIcon={<Activity className="h-4 w-4" strokeWidth={1.5} />}
                  options={statusOptions}
                  value={statusFilter}
                  onValueChange={(val) => setStatusFilter(val as StatusFilter)}
              />
            </div>
          </div>

          {listQuery.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full rounded-xl" />
                ))}
              </div>
          ) : listQuery.isError ? (
              <div className="flex flex-col items-center justify-center py-12 text-center rounded-xl border border-dashed border-grigio-200">
                <Wrench className="mb-3 h-10 w-10 text-rosso/60" strokeWidth={1.5} aria-hidden />
                <p className="text-sm font-medium text-nero">
                  {t('maintenancePage.loadError')}
                </p>
                <Button variant="outline" size="sm" className="mt-4" onClick={() => listQuery.refetch()}>
                  Réessayer
                </Button>
              </div>
          ) : filteredRows.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center rounded-xl border border-dashed border-grigio-200">
                <p className="text-sm font-medium text-grigio-500">Aucun service ne correspond à ces critères.</p>
              </div>
          ) : (
              <ul className="space-y-3">
                {filteredRows.map(({ serviceName, flag }) => {
                  const inMaintenance = isInMaintenance(flag);
                  const targetEnabled = !inMaintenance;
                  const isPending = pendingService === serviceName;
                  const hasNoFlag = !flag;

                  return (
                      <li
                          key={serviceName}
                          className={cn(
                              'flex flex-col gap-4 rounded-xl border p-4 transition-all duration-200 sm:flex-row sm:items-center sm:justify-between',
                              inMaintenance
                                  ? 'border-rosso/30 bg-rosso-light/20 shadow-sm'
                                  : 'border-grigio-100 bg-bianco hover:border-grigio-200 hover:shadow-sm'
                          )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-3">
                            <LiveDot status={inMaintenance ? 'maintenance' : 'online'} />
                            <h3 className="text-base font-bold text-nero">
                              {serviceLabel(serviceName)}
                            </h3>
                            <span
                                className={cn(
                                    'rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-wider shadow-sm',
                                    inMaintenance
                                        ? 'bg-rosso text-bianco'
                                        : 'border border-verde/20 bg-verde-light/50 text-verde-dark'
                                )}
                            >
                        {inMaintenance
                            ? t('maintenancePage.enabled')
                            : t('maintenancePage.disabled')}
                      </span>

                            {hasNoFlag && !inMaintenance && (
                                <span className="rounded-md border border-grigio-200 bg-grigio-50 px-2 py-1 text-[10px] font-semibold text-grigio-500 uppercase tracking-wider" title="Le flag sera créé en base au premier basculement">
                          Config par défaut
                        </span>
                            )}
                          </div>

                          <div className="mt-2 flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
                            <p className="font-mono text-[11px] text-grigio-400 font-medium">
                              maintenance.{serviceName}
                            </p>
                            {flag?.updatedAt && (
                                <p className="text-[11px] font-medium text-grigio-500 flex items-center gap-1">
                                  <span className="hidden sm:inline">•</span>
                                  {t('maintenancePage.lastUpdate')} : {formatRelativeOrAbsolute(flag.updatedAt)}
                                  {flag.updatedBy && (
                                      <span className="text-grigio-400">
                              {' '}par <span className="font-semibold text-grigio-600">{flag.updatedBy}</span>
                            </span>
                                  )}
                                </p>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0">
                          <Button
                              variant={inMaintenance ? 'primary' : 'outline'}
                              className={cn("w-full sm:w-auto shadow-sm", inMaintenance && "bg-nero text-bianco hover:bg-nero/90")}
                              loading={isPending}
                              onClick={() => setConfirm({ service: serviceName, targetEnabled })}
                          >
                            <Wrench className="mr-2 h-4 w-4" strokeWidth={1.5} aria-hidden />
                            {inMaintenance
                                ? t('maintenancePage.disableCta')
                                : t('maintenancePage.enableCta')}
                          </Button>
                        </div>
                      </li>
                  );
                })}
              </ul>
          )}
        </Card>

        {/* DIALOG DE CONFIRMATION */}
        <AlertDialog
            open={!!confirm}
            onClose={() => setConfirm(null)}
            onConfirm={() => {
              if (!confirm) return;
              toggleMutation.mutate({
                service: confirm.service,
                target: confirm.targetEnabled,
              });
            }}
            title={
              confirm
                  ? t(
                      confirm.targetEnabled
                          ? 'maintenancePage.enableConfirmTitle'
                          : 'maintenancePage.disableConfirmTitle',
                  ).replace('{service}', serviceLabel(confirm.service))
                  : ''
            }
            description={
              confirm
                  ? t(
                      confirm.targetEnabled
                          ? 'maintenancePage.enableConfirmBody'
                          : 'maintenancePage.disableConfirmBody',
                  )
                  : ''
            }
            confirmLabel={
              confirm?.targetEnabled
                  ? t('maintenancePage.enableCta')
                  : t('maintenancePage.disableCta')
            }
            variant={confirm?.targetEnabled ? 'danger' : 'primary'}
            loading={toggleMutation.isPending}
        />
      </div>
  );
}
