import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Radio,
  RadioReceiver,
  Flag,
  Filter,
  Tag
} from '@/lib/lucide-custom';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input'; // <-- Nos super-composants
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

  // Options pour le Select personnalisé
  const categoryOptions = useMemo(() => [
    { value: 'ALL', label: t('flags.allCategories') },
    ...allCategories.map(cat => ({
      value: cat,
      label: categoryLabel(cat)
    }))
  ], [allCategories]);

  return (
      <div className="space-y-6">
        {/* HEADER */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between animate-in fade-in duration-500">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
              {t('flags.title')}
            </h1>
            <p className="mt-1 text-sm text-grigio-500">{t('flags.subtitle')}</p>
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
            >
              {wsConnected ? (
                  <>
                    <Radio className="h-4 w-4 animate-pulse" strokeWidth={2} aria-hidden />
                    {t('flags.live')}
                  </>
              ) : (
                  <>
                    <RadioReceiver className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                    {t('flags.offline')}
                  </>
              )}
            </div>
            <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)} className="shadow-sm">
              <Plus className="mr-1.5 h-4 w-4" strokeWidth={2} aria-hidden />
              {t('flags.create')}
            </Button>
          </div>
        </div>

        {/* FILTRES */}
        <Card className="p-5 animate-in slide-in-from-bottom-4 duration-500 delay-100 fill-mode-both">
          <div className="mb-4 flex items-start gap-3">
            <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-grigio-50 text-grigio-500">
              <Filter className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="text-base font-bold text-nero">Recherche & Filtrage</h2>
              <p className="text-sm text-grigio-500">Gérez vos fonctionnalités par clé ou domaine.</p>
            </div>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                  label={t('flags.search')}
                  placeholder="Rechercher un flag par nom ou description..."
                  leftElement={<Search className="h-4 w-4" strokeWidth={1.5} />}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="sm:w-64">
              <Select
                  label={t('flags.filterCategory')}
                  leftIcon={<Tag className="h-4 w-4" strokeWidth={1.5} />}
                  options={categoryOptions}
                  value={categoryFilter}
                  onValueChange={(val) => setCategoryFilter(val as FlagCategoryKey | 'ALL')}
              />
            </div>
          </div>

          {totalCount > 0 && (
              <div className="mt-4 flex items-center gap-2 border-t border-grigio-100 pt-3">
            <span className="inline-flex items-center rounded-md bg-grigio-50 px-2 py-1 text-xs font-medium text-grigio-500 border border-grigio-200">
              {filteredCount} / {totalCount} flag{totalCount > 1 ? 's' : ''} affichés
            </span>
              </div>
          )}
        </Card>

        {/* LISTE DES FLAGS */}
        {listQuery.isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 w-full rounded-xl" />
              ))}
            </div>
        ) : listQuery.isError ? (
            <Card className="flex flex-col items-center justify-center py-16 text-center shadow-sm">
              <Flag className="mb-3 h-12 w-12 text-rosso/60" strokeWidth={1.5} aria-hidden />
              <p className="text-sm font-medium text-nero">
                Impossible de charger les feature flags
              </p>
              <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => listQuery.refetch()}
              >
                Réessayer
              </Button>
            </Card>
        ) : totalCount === 0 ? (
            <Card className="flex flex-col items-center justify-center py-20 text-center shadow-sm">
              <Flag className="mb-4 h-16 w-16 text-grigio-300" strokeWidth={1} aria-hidden />
              <p className="text-lg font-semibold text-nero">{t('flags.empty')}</p>
              <p className="mt-1 max-w-[40ch] text-sm text-grigio-500">
                {t('flags.emptyHint')}
              </p>
              <Button
                  variant="primary"
                  size="sm"
                  className="mt-6"
                  onClick={() => setCreateOpen(true)}
              >
                <Plus className="mr-1.5 h-4 w-4" strokeWidth={2} aria-hidden />
                {t('flags.create')}
              </Button>
            </Card>
        ) : !hasResults ? (
            <Card className="py-16 text-center text-sm text-grigio-500 shadow-sm">
              {t('flags.noResults')}
            </Card>
        ) : (
            <div className="space-y-8">
              {grouped.map(({ category, flags }, index) => (
                  <section
                      key={category}
                      aria-labelledby={`cat-${category}`}
                      className="animate-in slide-in-from-bottom-4 fade-in duration-500 fill-mode-both"
                      style={{ animationDelay: `${(index + 1) * 100}ms` }} /* Animation en cascade 🤩 */
                  >
                    <header className="mb-3 flex items-center gap-3">
                      <h2
                          id={`cat-${category}`}
                          className="font-display text-sm font-bold uppercase tracking-wider text-grigio-500"
                      >
                        {categoryLabel(category)}
                      </h2>
                      <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-grigio-200/50 px-1.5 text-[10px] font-bold text-grigio-600">
                  {flags.length}
                </span>
                      <div className="h-px flex-1 bg-gradient-to-r from-grigio-200 to-transparent" />
                    </header>
                    <div className="space-y-3">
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
