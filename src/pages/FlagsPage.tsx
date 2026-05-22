import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus, Search, Radio, RadioReceiver, Flag } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { FlagCard } from '@/components/flags/FlagCard';
import { CreateFlagDialog } from '@/components/flags/CreateFlagDialog';
import { fetchFeatureFlags, updateFeatureFlag } from '@/api/flags';
import {
  CATEGORY_ORDER,
  categoryLabel,
  categoryOf,
  type FlagCategoryKey,
} from '@/lib/flag-categories';
import { useFlagsStore } from '@/stores/flags.store';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';
import { cn } from '@/lib/cn';
import type { FeatureFlagResponse } from '@/api/types';

/**
 * Page Feature Flags-SUPER_ADMIN uniquement.
 * - Liste groupée par catégorie (préfixe domaine)
 * - Recherche + filtre catégorie
 * - Toggle / création / suppression
 * - Indicateur de propagation WS temps réel
 * - Optimistic updates rollback sur erreur
 */
export function FlagsPage() {
  const queryClient = useQueryClient();
  const wsConnected = useFlagsStore((s) => s.wsConnected);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<FlagCategoryKey | 'ALL'>('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [pendingToggle, setPendingToggle] = useState<string | null>(null);

  const listQuery = useQuery({
    queryKey: ['flags', 'admin-list'],
    queryFn: fetchFeatureFlags,
    staleTime: 10_000,
  });

  const toggleMutation = useMutation({
    mutationFn: ({ name, enabled, description }: {
      name: string;
      enabled: boolean;
      description: string;
    }) => updateFeatureFlag(name, { enabled, description }),

    // Optimistic update : on inverse localement avant l'aller-retour serveur
    onMutate: async ({ name, enabled }) => {
      setPendingToggle(name);
      await queryClient.cancelQueries({ queryKey: ['flags', 'admin-list'] });
      const previous = queryClient.getQueryData<FeatureFlagResponse[]>([
        'flags',
        'admin-list',
      ]);
      if (previous) {
        queryClient.setQueryData<FeatureFlagResponse[]>(
          ['flags', 'admin-list'],
          previous.map((f) => (f.name === name ? { ...f, enabled } : f)),
        );
      }
      return { previous };
    },

    onError: (e, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(['flags', 'admin-list'], ctx.previous);
      }
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },

    onSuccess: () => {
      toast.success(t('flags.toggled'));
    },

    onSettled: () => {
      setPendingToggle(null);
      void queryClient.invalidateQueries({ queryKey: ['flags', 'admin-list'] });
    },
  });

  // Groupage par catégorie + filtrage
  const grouped = useMemo(() => {
    const all = listQuery.data ?? [];
    const normalizedSearch = search.trim().toLowerCase();

    const filtered = all.filter((f) => {
      if (categoryFilter !== 'ALL' && categoryOf(f.name) !== categoryFilter) return false;
      if (!normalizedSearch) return true;
      return (
        f.name.toLowerCase().includes(normalizedSearch) ||
        (f.description ?? '').toLowerCase().includes(normalizedSearch)
      );
    });

    const map = new Map<FlagCategoryKey, FeatureFlagResponse[]>();
    for (const flag of filtered) {
      const cat = categoryOf(flag.name);
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(flag);
    }

    // Trier chaque groupe alphabétiquement
    for (const list of map.values()) {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    // Retourner dans l'ordre canonique défini par CATEGORY_ORDER
    return CATEGORY_ORDER.filter((cat) => map.has(cat)).map((cat) => ({
      category: cat,
      flags: map.get(cat)!,
    }));
  }, [listQuery.data, search, categoryFilter]);

  const totalCount = listQuery.data?.length ?? 0;
  const filteredCount = grouped.reduce((sum, g) => sum + g.flags.length, 0);
  const hasResults = filteredCount > 0;
  const allCategories = useMemo(() => {
    const all = listQuery.data ?? [];
    return Array.from(new Set(all.map((f) => categoryOf(f.name))));
  }, [listQuery.data]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
            {t('flags.title')}
          </h1>
          <p className="mt-1 text-sm text-grigio-500">{t('flags.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium',
              wsConnected
                ? 'border-verde/30 bg-verde-light text-verde-dark'
                : 'border-grigio-200 bg-grigio-50 text-grigio-500',
            )}
            role="status"
            aria-live="polite"
          >
            {wsConnected ? (
              <Radio className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <RadioReceiver className="h-3.5 w-3.5" aria-hidden />
            )}
            {wsConnected ? t('flags.live') : t('flags.offline')}
          </div>
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            {t('flags.create')}
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-sm font-medium text-grigio-700">
              {t('flags.search')}
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-grigio-400"
                aria-hidden
              />
              <Input
                placeholder={t('flags.search')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-grigio-700">
              {t('flags.filterCategory')}
            </label>
            <select
              className="h-10 w-full rounded-lg border border-grigio-200 bg-bianco px-3 text-sm text-nero focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde lg:w-56"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as FlagCategoryKey | 'ALL')
              }
              aria-label={t('flags.filterCategory')}
            >
              <option value="ALL">{t('flags.allCategories')}</option>
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {categoryLabel(cat)}
                </option>
              ))}
            </select>
          </div>
        </div>
        {totalCount > 0 && (
          <p className="mt-3 text-xs text-grigio-500">
            {filteredCount} / {totalCount} flag{totalCount > 1 ? 's' : ''}
          </p>
        )}
      </Card>

      {listQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>
      ) : listQuery.isError ? (
        <Card className="flex flex-col items-center justify-center py-12 text-center">
          <Flag className="mb-3 h-10 w-10 text-rosso/60" aria-hidden />
          <p className="text-sm font-medium text-nero">
            Impossible de charger les feature flags
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => listQuery.refetch()}
          >
            Réessayer
          </Button>
        </Card>
      ) : totalCount === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <Flag className="mb-3 h-12 w-12 text-grigio-300" aria-hidden />
          <p className="text-sm font-semibold text-nero">{t('flags.empty')}</p>
          <p className="mt-1 max-w-[40ch] text-xs text-grigio-500">
            {t('flags.emptyHint')}
          </p>
          <Button
            variant="primary"
            size="sm"
            className="mt-4"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="h-4 w-4" aria-hidden />
            {t('flags.create')}
          </Button>
        </Card>
      ) : !hasResults ? (
        <Card className="py-12 text-center text-sm text-grigio-500">
          {t('flags.noResults')}
        </Card>
      ) : (
        <div className="space-y-6">
          {grouped.map(({ category, flags }) => (
            <section key={category} aria-labelledby={`cat-${category}`}>
              <header className="mb-2 flex items-center gap-2">
                <h2
                  id={`cat-${category}`}
                  className="font-display text-sm font-semibold uppercase tracking-wider text-grigio-500"
                >
                  {categoryLabel(category)}
                </h2>
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-grigio-100 px-1.5 text-[10px] font-bold text-grigio-600">
                  {flags.length}
                </span>
              </header>
              <div className="space-y-2">
                {flags.map((flag) => (
                  <FlagCard
                    key={flag.name}
                    flag={flag}
                    onToggle={(next) =>
                      toggleMutation.mutate({
                        name: flag.name,
                        enabled: next,
                        description: flag.description ?? '',
                      })
                    }
                    toggling={pendingToggle === flag.name}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <CreateFlagDialog open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
