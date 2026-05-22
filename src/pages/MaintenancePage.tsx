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
} from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { AlertDialog } from '@/components/ui/AlertDialog';
import { LiveDot } from '@/components/ui/LiveDot';
import {
  KNOWN_SERVICES,
  disableMaintenance,
  enableMaintenance,
  fetchMaintenanceFlags,
} from '@/api/maintenance';
import { useFlagsStore } from '@/stores/flags.store';
import { formatRelativeOrAbsolute } from '@/lib/format';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';
import { cn } from '@/lib/cn';
import type { MaintenanceFlagResponse } from '@/api/types';

type ServiceRow = {
  serviceName: string;
  flag?: MaintenanceFlagResponse;
};

type StatusFilter = 'ALL' | 'OPERATIONAL' | 'MAINTENANCE';

function serviceLabel(name: string): string {
  const key = `maintenancePage.service.${name}` as const;
  return t(key, name);
}

/**
 * Règle métier : un service est OPÉRATIONNEL dans deux cas
 *  1. son flag `maintenance.<service>` existe et `enabled = false`
 *  2. son flag n'existe pas du tout en BDD (= pas de maintenance forcée)
 *
 * Le flag n'est créé en BDD qu'au premier toggle. Tant qu'on n'a pas cliqué,
 * il n'apparaît pas — mais ça ne veut PAS dire qu'il y a un problème : le
 * service tourne par défaut.
 */
function isInMaintenance(flag?: MaintenanceFlagResponse): boolean {
  return flag?.enabled === true;
}

export function MaintenancePage() {
  const queryClient = useQueryClient();
  const loadFlagsStore = useFlagsStore((s) => s.load);
  const [pendingService, setPendingService] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [confirm, setConfirm] = useState<
    { service: string; targetEnabled: boolean } | null
  >(null);

  const listQuery = useQuery({
    queryKey: ['maintenance', 'list'],
    queryFn: fetchMaintenanceFlags,
    staleTime: 5_000,
    refetchInterval: 15_000,
  });

  // Fusion : known services + flags retournés par le back
  const rows = useMemo<ServiceRow[]>(() => {
    const backFlags = listQuery.data ?? [];
    const byName = new Map(backFlags.map((f) => [f.serviceName, f]));
    const known = KNOWN_SERVICES.map<ServiceRow>((s) => ({
      serviceName: s,
      flag: byName.get(s),
    }));
    const extras = backFlags
      .filter((f) => !KNOWN_SERVICES.includes(f.serviceName as never))
      .map<ServiceRow>((f) => ({ serviceName: f.serviceName, flag: f }));
    return [...known, ...extras];
  }, [listQuery.data]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (q) {
        const inLabel = serviceLabel(row.serviceName).toLowerCase().includes(q);
        const inName = row.serviceName.toLowerCase().includes(q);
        const inFlag = (row.flag?.flagName ?? '').toLowerCase().includes(q);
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

    // Optimistic update : on persiste immédiatement le changement dans le cache
    // local. Rollback automatique si l'appel échoue.
    onMutate: async ({ service, target }) => {
      setPendingService(service);
      await queryClient.cancelQueries({ queryKey: ['maintenance', 'list'] });

      const previous = queryClient.getQueryData<MaintenanceFlagResponse[]>([
        'maintenance',
        'list',
      ]);

      if (previous) {
        const idx = previous.findIndex((f) => f.serviceName === service);
        const optimistic: MaintenanceFlagResponse = {
          serviceName: service,
          flagName: `maintenance.${service}`,
          enabled: target,
          updatedAt: new Date().toISOString(),
          updatedBy: previous[idx]?.updatedBy ?? 'vous',
          description: previous[idx]?.description ?? null,
        };
        const next =
          idx >= 0
            ? previous.map((f, i) => (i === idx ? optimistic : f))
            : [...previous, optimistic];
        queryClient.setQueryData(['maintenance', 'list'], next);
      }

      return { previous };
    },

    onError: (e, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(['maintenance', 'list'], ctx.previous);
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
      // Refetch serveur pour bien synchroniser version, updatedAt, updatedBy réels
      void queryClient.invalidateQueries({ queryKey: ['maintenance', 'list'] });
      // Refresh le store global des flags (pour la sidebar / autres composants useFlag)
      void queryClient.invalidateQueries({ queryKey: ['flags'] });
      void loadFlagsStore();
    },
  });

  const inMaintenanceCount = rows.filter((r) => isInMaintenance(r.flag)).length;
  const operationalCount = rows.length - inMaintenanceCount;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
            {t('nav.maintenance')}
          </h1>
          <p className="mt-1 text-sm text-grigio-500">
            {t('maintenancePage.subtitle')}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => listQuery.refetch()}
          loading={listQuery.isFetching && !listQuery.isLoading}
        >
          <RefreshCw className="h-4 w-4" aria-hidden />
          Actualiser
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-verde-light text-verde">
            <ShieldCheck className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-grigio-400">
              {t('maintenancePage.disabled')}
            </p>
            <p className="font-display text-2xl font-bold text-nero">{operationalCount}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rosso-light text-rosso">
            <ShieldAlert className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-grigio-400">
              {t('maintenancePage.enabled')}
            </p>
            <p className="font-display text-2xl font-bold text-nero">{inMaintenanceCount}</p>
          </div>
        </Card>
      </div>

      {/* Note d'explication contextuelle (pourquoi pas de flag = opérationnel) */}
      <div className="flex items-start gap-2 rounded-lg border border-info/20 bg-info-light/50 px-3 py-2.5 text-xs text-info-dark">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <p>
          Par défaut, un service est <strong>opérationnel</strong>. Le flag{' '}
          <code className="rounded bg-bianco/60 px-1 py-0.5 font-mono text-[11px]">
            maintenance.&lt;service&gt;
          </code>{' '}
          est créé en base au premier basculement. Avant ce premier toggle, le flag
          n'existe pas mais le service fonctionne normalement.
        </p>
      </div>

      <Card>
        <CardHeader
          title={t('maintenancePage.servicesTitle')}
          description={t('maintenancePage.servicesDescription')}
        />

        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-sm font-medium text-grigio-700">
              Rechercher un service
            </label>
            <div className="relative">
              <SearchIcon
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-grigio-400"
                aria-hidden
              />
              <Input
                placeholder="Nom du service ou flag…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-grigio-700">
              État
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="h-10 w-full rounded-lg border border-grigio-200 bg-bianco px-3 text-sm text-nero focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde lg:w-52"
              aria-label="Filtrer par état"
            >
              <option value="ALL">Tous</option>
              <option value="OPERATIONAL">Opérationnel</option>
              <option value="MAINTENANCE">En maintenance</option>
            </select>
          </div>
        </div>

        {listQuery.isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : listQuery.isError ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Wrench className="mb-3 h-10 w-10 text-rosso/60" aria-hidden />
            <p className="text-sm font-medium text-nero">
              {t('maintenancePage.loadError')}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => listQuery.refetch()}
            >
              Réessayer
            </Button>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="py-12 text-center text-sm text-grigio-500">
            Aucun service pour ces critères
          </div>
        ) : (
          <ul className="divide-y divide-grigio-100">
            {filteredRows.map(({ serviceName, flag }) => {
              const inMaintenance = isInMaintenance(flag);
              const targetEnabled = !inMaintenance;
              const isPending = pendingService === serviceName;
              const hasNoFlag = !flag;

              return (
                <li
                  key={serviceName}
                  className={cn(
                    'flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between',
                    inMaintenance && '-mx-2 rounded-lg bg-rosso-light/40 px-2',
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <LiveDot status={inMaintenance ? 'maintenance' : 'online'} />
                      <h3 className="text-sm font-semibold text-nero">
                        {serviceLabel(serviceName)}
                      </h3>
                      <span
                        className={cn(
                          'rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                          inMaintenance
                            ? 'bg-rosso text-bianco'
                            : 'bg-verde-light text-verde-dark',
                        )}
                      >
                        {inMaintenance
                          ? t('maintenancePage.enabled')
                          : t('maintenancePage.disabled')}
                      </span>
                      {hasNoFlag && !inMaintenance && (
                        <span
                          className="rounded-md bg-grigio-100 px-1.5 py-0.5 text-[10px] font-medium text-grigio-500"
                          title="Le flag sera créé en base au premier basculement"
                        >
                          config par défaut
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-grigio-400">
                      maintenance.{serviceName}
                    </p>
                    {flag?.updatedAt && (
                      <p className="mt-1 text-[11px] text-grigio-500">
                        {t('maintenancePage.lastUpdate')} :{' '}
                        {formatRelativeOrAbsolute(flag.updatedAt)}
                        {flag.updatedBy && (
                          <>
                            {' '}
                            <span className="text-grigio-400">
                              par <span className="font-medium">{flag.updatedBy}</span>
                            </span>
                          </>
                        )}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0">
                    <Button
                      variant={inMaintenance ? 'primary' : 'outline'}
                      size="sm"
                      loading={isPending}
                      onClick={() => setConfirm({ service: serviceName, targetEnabled })}
                    >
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
