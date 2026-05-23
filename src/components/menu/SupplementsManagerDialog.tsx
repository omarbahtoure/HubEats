import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Check, PackagePlus, Search } from '@/lib/lucide-custom';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { AlertDialog } from '@/components/ui/AlertDialog';
import { Badge } from '@/components/ui/Badge';
import { PriceTag } from '@/components/shared/PriceTag';
import { SupplementFormDialog } from '@/components/menu/SupplementFormDialog';
import {
  deleteSupplement,
  linkSupplementToItem,
  listSupplements,
  listSupplementsForItem,
  unlinkSupplementFromItem,
} from '@/api/supplements';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';
import { cn } from '@/lib/cn';
import type { MenuItemResponse, SupplementResponse } from '@/api/types';

interface SupplementsManagerDialogProps {
  open: boolean;
  onClose: () => void;
  item: MenuItemResponse | null;
  /** Si false, mode lecture seule (pas de toggle, pas de CRUD). */
  canEdit?: boolean;
}

export function SupplementsManagerDialog({
  open,
  onClose,
  item,
  canEdit = true,
}: SupplementsManagerDialogProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SupplementResponse | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SupplementResponse | null>(null);

  const catalogQuery = useQuery({
    queryKey: ['supplements', 'catalog'],
    queryFn: listSupplements,
    enabled: open,
  });

  const linkedQuery = useQuery({
    queryKey: ['supplements', 'for-item', item?.id],
    queryFn: () => listSupplementsForItem(item!.id),
    enabled: open && !!item,
  });

  const linkedIds = useMemo(() => {
    return new Set((linkedQuery.data ?? []).map((s) => s.id));
  }, [linkedQuery.data]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    const all = catalogQuery.data ?? [];
    if (!q) return all;
    return all.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.description ?? '').toLowerCase().includes(q),
    );
  }, [catalogQuery.data, search]);

  const toggleMutation = useMutation({
    mutationFn: ({
      supplementId,
      target,
    }: {
      supplementId: string;
      target: boolean;
    }) => {
      if (!item) throw new Error('No item');
      return target
        ? linkSupplementToItem(item.id, supplementId)
        : unlinkSupplementFromItem(item.id, supplementId);
    },
    onMutate: ({ supplementId }) => setPendingId(supplementId),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: ['supplements', 'for-item', item?.id],
      });
      void queryClient.invalidateQueries({
        queryKey: ['supplements', 'count', item?.id],
      });
      toast.success(
        vars.target ? t('menu.linkedSuccess') : t('menu.unlinkedSuccess'),
      );
    },
    onError: (e) => {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },
    onSettled: () => setPendingId(null),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSupplement,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['supplements'] });
      toast.success(t('menu.supplementDeleted'));
      setDeleteTarget(null);
    },
    onError: (e) => {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },
  });

  if (!item) return null;

  const linkedCount = linkedIds.size;

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        title={t('menu.manageSupplements')}
        description={`${item.name}-${t('menu.supplementsCount').replace('{count}', String(linkedCount))}`}
        className="max-w-2xl"
      >
        <div className="space-y-4">
          {/* Recherche + bouton créer */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-grigio-400"
                aria-hidden
              />
              <Input
                placeholder="Rechercher un supplément…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            {canEdit && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" aria-hidden />
                {t('menu.createSupplementCta')}
              </Button>
            )}
          </div>

          <p className="rounded-lg border border-info/20 bg-info-light/40 px-3 py-2 text-xs text-info-dark">
            {t('menu.supplementsCatalogHint')}
          </p>

          {/* Liste catalogue */}
          {catalogQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-lg" />
              ))}
            </div>
          ) : filteredCatalog.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <PackagePlus className="mb-3 h-10 w-10 text-grigio-300" aria-hidden />
              <p className="text-sm font-semibold text-nero">
                {(catalogQuery.data ?? []).length === 0
                  ? t('menu.supplementsEmpty')
                  : 'Aucun supplément ne correspond'}
              </p>
              {(catalogQuery.data ?? []).length === 0 && (
                <p className="mt-1 max-w-[40ch] text-xs text-grigio-500">
                  {t('menu.supplementsEmptyHint')}
                </p>
              )}
            </div>
          ) : (
            <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {filteredCatalog.map((s) => {
                const isLinked = linkedIds.has(s.id);
                const isPending = pendingId === s.id;

                return (
                  <li
                    key={s.id}
                    className={cn(
                      'flex items-center gap-3 rounded-lg border bg-bianco p-3 transition-colors',
                      isLinked
                        ? 'border-verde/40 bg-verde-light/40'
                        : 'border-grigio-200 hover:border-grigio-300',
                    )}
                  >
                    {/* Checkbox visuelle */}
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isLinked}
                      disabled={!canEdit || isPending || linkedQuery.isLoading}
                      onClick={() =>
                        toggleMutation.mutate({
                          supplementId: s.id,
                          target: !isLinked,
                        })
                      }
                      aria-label={
                        isLinked
                          ? `Retirer ${s.name} de l'article`
                          : `Ajouter ${s.name} à l'article`
                      }
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors',
                        isLinked
                          ? 'border-verde bg-verde text-bianco'
                          : 'border-grigio-300 bg-bianco hover:border-verde',
                        isPending && 'opacity-50',
                        !canEdit && 'cursor-not-allowed opacity-60',
                      )}
                    >
                      {isLinked && <Check className="h-4 w-4" aria-hidden />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <p className="font-semibold text-nero">{s.name}</p>
                        {!s.available && (
                          <Badge variant="danger">{t('menu.unavailable')}</Badge>
                        )}
                        {isLinked && (
                          <span className="rounded-md bg-verde px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-bianco">
                            {t('menu.linkedToItem')}
                          </span>
                        )}
                      </div>
                      {s.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-grigio-500">
                          {s.description}
                        </p>
                      )}
                    </div>

                    <PriceTag
                      cents={s.priceCents}
                      currency={s.currency}
                      className="shrink-0 text-sm"
                    />

                    {canEdit && (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(s);
                            setFormOpen(true);
                          }}
                          aria-label={t('menu.edit')}
                          title={t('menu.edit')}
                          className="flex h-8 w-8 items-center justify-center rounded-md text-grigio-400 transition-colors hover:bg-grigio-100 hover:text-nero focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(s)}
                          aria-label={t('menu.supplementDeleteTitle')}
                          title={t('menu.supplementDeleteTitle')}
                          className="flex h-8 w-8 items-center justify-center rounded-md text-grigio-400 transition-colors hover:bg-rosso-light hover:text-rosso focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosso"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Dialog>

      <SupplementFormDialog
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
        title={t('menu.supplementDeleteTitle')}
        description={
          deleteTarget
            ? `${t('menu.supplementDeleteBody')}\n\n« ${deleteTarget.name} »`
            : t('menu.supplementDeleteBody')
        }
        confirmLabel={t('menu.deleteCta')}
        variant="danger"
        loading={deleteMutation.isPending}
      />
    </>
  );
}
