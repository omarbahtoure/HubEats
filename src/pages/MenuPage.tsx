import { useRef, useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  ImageOff,
  ImageMinus,
  ChevronLeft,
  ChevronRight,
  UtensilsCrossed,
  PackagePlus,
  Filter,
  Tag,
  Eye,
  EyeOff,
  Info,
} from '@/lib/lucide-custom';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Dialog } from '@/components/ui/Dialog';
import { AlertDialog } from '@/components/ui/AlertDialog';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { PriceTag } from '@/components/shared/PriceTag';
import { FlagGuard } from '@/components/shared/FlagGuard';
import { SupplementsManagerDialog } from '@/components/menu/SupplementsManagerDialog';
import { SupplementsCountBadge } from '@/components/menu/SupplementsCountBadge';
import { useAuth } from '@/hooks/useAuth';
import { useFlag } from '@/hooks/useFlag';
import { hasPermission } from '@/config/rbac';
import {
  createMenuItem,
  deleteMenuItem,
  deleteMenuImage,
  listMenuItems,
  MENU_CATEGORIES,
  updateMenuItem,
  uploadMenuImage,
} from '@/api/menu';
import type { MenuCategory, MenuItemResponse } from '@/api/types';
import { menuItemSchema, type MenuItemFormValues } from '@/lib/schemas';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';
import { cn } from '@/lib/cn';

const PAGE_SIZE = 12;

function centsToDhInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

function dhInputToCents(value: string): number {
  const n = parseFloat(value.replace(',', '.'));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export function MenuPage() {
  const queryClient = useQueryClient();
  const { role } = useAuth();
  const catalogWrite = useFlag('catalog.write_enabled', true);
  const canWrite = hasPermission(role, 'menuWrite') && catalogWrite;
  const canDelete = hasPermission(role, 'menuDelete');

  const [page, setPage] = useState(0);
  const [category, setCategory] = useState<MenuCategory | 'ALL'>('ALL');
  const [availableOnly, setAvailableOnly] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItemResponse | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploadTargetId, setUploadTargetId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MenuItemResponse | null>(null);
  const [supplementsTarget, setSupplementsTarget] = useState<MenuItemResponse | null>(null);

  const listQuery = useQuery({
    queryKey: ['menu', 'items', page, category, availableOnly],
    queryFn: () =>
        listMenuItems({
          page,
          size: PAGE_SIZE,
          category: category === 'ALL' ? undefined : category,
          availableOnly,
        }),
  });

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<MenuItemFormValues>({
    resolver: zodResolver(menuItemSchema),
    defaultValues: {
      name: '',
      description: '',
      priceCents: 0,
      currency: 'MAD',
      category: 'PIZZAS',
      available: true,
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (values: MenuItemFormValues) => {
      const body = {
        name: values.name,
        description: values.description || null,
        priceCents: values.priceCents,
        currency: values.currency,
        category: values.category,
        available: values.available,
        imageUrl: editing?.imageUrl ?? null,
      };
      if (editing) return updateMenuItem(editing.id, body);
      return createMenuItem(body);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['menu'] });
      setDialogOpen(false);
      setEditing(null);
      toast.success(t('menu.saved'));
    },
    onError: (e) => {
      toast.error(isApiError(e) ? errorMessage(e.code) : errorMessage('default'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMenuItem,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['menu'] });
      setDeleteTarget(null);
      toast.success(t('menu.deleted'));
    },
    onError: (e) => {
      toast.error(isApiError(e) ? errorMessage(e.code) : errorMessage('default'));
    },
  });

  const uploadMutation = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => uploadMenuImage(id, file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['menu'] });
      toast.success(t('menu.imageUploaded'));
      setUploadTargetId(null);
    },
    onError: (e) => {
      const code =
          e instanceof Error && e.message === 'PAYLOAD_TOO_LARGE'
              ? 'PAYLOAD_TOO_LARGE'
              : isApiError(e)
                  ? e.code
                  : 'default';
      toast.error(errorMessage(code));
    },
  });

  const removeImageMutation = useMutation({
    mutationFn: deleteMenuImage,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['menu'] });
      toast.success(t('menu.imageRemoved'));
    },
    onError: (e) => {
      toast.error(isApiError(e) ? errorMessage(e.code) : errorMessage('default'));
    },
  });

  const openCreate = () => {
    setEditing(null);
    reset({
      name: '',
      description: '',
      priceCents: 0,
      currency: 'MAD',
      category: 'PIZZAS',
      available: true,
    });
    setDialogOpen(true);
  };

  const openEdit = (item: MenuItemResponse) => {
    setEditing(item);
    reset({
      name: item.name,
      description: item.description ?? '',
      priceCents: item.priceCents,
      currency: item.currency,
      category: item.category,
      available: item.available,
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: MenuItemFormValues) => {
    saveMutation.mutate(values);
  };

  const data = listQuery.data;
  const items = data?.content ?? [];

  // Options pour nos sélecteurs premium
  const categoryOptions = useMemo(
      () => [
        { value: 'ALL', label: t('menu.allCategories') },
        ...MENU_CATEGORIES.map((c) => ({
          value: c,
          label: t(`menu.category.${c}` as `menu.category.${MenuCategory}`),
        })),
      ],
      []
  );

  const formCategoryOptions = useMemo(
      () =>
          MENU_CATEGORIES.map((c) => ({
            value: c,
            label: t(`menu.category.${c}` as `menu.category.${MenuCategory}`),
          })),
      []
  );

  return (
      <div className="space-y-6">
        {/* HEADER */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
              {t('menu.title')}
            </h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-grigio-500">
              <UtensilsCrossed className="h-4 w-4" strokeWidth={1.5} aria-hidden />
              {t('menu.subtitle')}
            </p>
          </div>
          <FlagGuard flag="catalog.write_enabled">
            {canWrite && (
                <Button variant="primary" onClick={openCreate} className="shadow-sm">
                  <Plus className="mr-2 h-4 w-4" strokeWidth={2} />
                  {t('menu.add')}
                </Button>
            )}
          </FlagGuard>
        </div>

        {!catalogWrite && (
            <div className="flex items-center gap-3 rounded-xl border border-warning/40 bg-warning-light/50 p-4 text-sm font-medium text-warning-dark">
              <Info className="h-5 w-5 shrink-0" strokeWidth={2} />
              {t('menu.writeDisabled')}
            </div>
        )}

        {/* FILTRES */}
        <Card className="p-5">
          <div className="mb-4 flex items-start gap-3">
            <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-grigio-50 text-grigio-500">
              <Filter className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="text-base font-bold text-nero">Filtres du menu</h2>
              <p className="text-sm text-grigio-500">Affinez votre vue par catégorie ou par disponibilité.</p>
            </div>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end lg:w-2/3">
            <div className="flex-1">
              <Select
                  label={t('menu.filterCategory')}
                  leftIcon={<Tag className="h-4 w-4" strokeWidth={1.5} />}
                  options={categoryOptions}
                  value={category}
                  onValueChange={(val) => {
                    setCategory(val as MenuCategory | 'ALL');
                    setPage(0);
                  }}
              />
            </div>

            <button
                type="button"
                onClick={() => {
                  setAvailableOnly(!availableOnly);
                  setPage(0);
                }}
                className={cn(
                    'flex h-[42px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-all duration-200',
                    availableOnly
                        ? 'bg-verde text-bianco shadow-sm hover:bg-verde-hover'
                        : 'bg-grigio-100 text-grigio-600 hover:bg-grigio-200 hover:text-nero'
                )}
            >
              {availableOnly ? (
                  <Eye className="h-4 w-4" strokeWidth={2} />
              ) : (
                  <EyeOff className="h-4 w-4" strokeWidth={2} />
              )}
              {t('menu.availableOnly')}
            </button>
          </div>
        </Card>

        {/* GRILLE D'ARTICLES */}
        {listQuery.isLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="flex flex-col overflow-hidden rounded-2xl border border-grigio-100 bg-bianco">
                    <Skeleton className="aspect-[4/3] w-full rounded-none" />
                    <div className="flex-1 p-4">
                      <Skeleton className="mb-2 h-5 w-3/4" />
                      <Skeleton className="mb-4 h-4 w-1/2" />
                      <Skeleton className="h-8 w-full" />
                    </div>
                  </div>
              ))}
            </div>
        ) : items.length === 0 ? (
            <Card className="flex flex-col items-center justify-center py-20 text-center shadow-sm">
              <UtensilsCrossed className="mb-4 h-16 w-16 text-grigio-300" strokeWidth={1} aria-hidden />
              <p className="text-lg font-semibold text-nero">{t('menu.empty')}</p>
              <p className="mt-1 text-sm text-grigio-500">Essayez de modifier vos filtres ou ajoutez un nouveau produit.</p>
            </Card>
        ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((item) => (
                  <Card
                      key={item.id}
                      className="group flex flex-col overflow-hidden p-0 transition-all duration-300 hover:-translate-y-1 hover:shadow-md animate-in fade-in zoom-in-95"
                  >
                    <div className="relative aspect-[4/3] bg-grigio-50 overflow-hidden">
                      {item.imageUrl || item.thumbnailUrl ? (
                          <img
                              src={item.thumbnailUrl ?? item.imageUrl!}
                              alt={item.name}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                      ) : (
                          <div className="flex h-full items-center justify-center text-grigio-300">
                            <ImageOff className="h-12 w-12" strokeWidth={1} />
                          </div>
                      )}
                      {/* Overlay discret pour faire ressortir les badges */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                      {!item.available && (
                          <Badge variant="danger" className="absolute left-3 top-3 shadow-sm backdrop-blur-md bg-rosso/90">
                            {t('menu.unavailable')}
                          </Badge>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-bold text-nero line-clamp-1">{item.name}</h3>
                          <p className="mt-0.5 text-xs font-medium uppercase tracking-wider text-grigio-500">
                            {item.categoryLabel}
                          </p>
                        </div>
                        <div className="shrink-0">
                          <PriceTag cents={item.priceCents} currency={item.currency} className="font-bold text-nero bg-grigio-50 px-2 py-1 rounded-lg border border-grigio-100" />
                        </div>
                      </div>

                      {item.description && (
                          <p className="mt-3 line-clamp-2 text-sm text-grigio-500 flex-1">{item.description}</p>
                      )}

                      <div className="mt-4 flex items-center justify-between border-t border-grigio-100 pt-4">
                        <div className="flex items-center gap-2">
                          <SupplementsCountBadge itemId={item.id} />
                          <button
                              type="button"
                              onClick={() => setSupplementsTarget(item)}
                              className="text-[11px] font-semibold text-verde transition-colors hover:text-verde-hover"
                          >
                            {t('menu.manageSupplements')}
                          </button>
                        </div>
                      </div>

                      {canWrite && (
                          <div className="mt-4 grid grid-cols-4 gap-2">
                            <Button variant="outline" size="sm" onClick={() => openEdit(item)} className="col-span-1 px-0" title={t('menu.edit')}>
                              <Pencil className="h-4 w-4" strokeWidth={1.5} />
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => setSupplementsTarget(item)} className="col-span-1 px-0" title={t('menu.supplements')}>
                              <PackagePlus className="h-4 w-4" strokeWidth={1.5} />
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                className="col-span-1 px-0"
                                title={t('menu.upload')}
                                onClick={() => {
                                  setUploadTargetId(item.id);
                                  fileInputRef.current?.click();
                                }}
                                loading={uploadMutation.isPending && uploadTargetId === item.id}
                            >
                              <Upload className="h-4 w-4" strokeWidth={1.5} />
                            </Button>

                            <div className="col-span-1 flex gap-2">
                              {(item.imageUrl || item.thumbnailUrl) ? (
                                  <Button
                                      variant="ghost"
                                      size="sm"
                                      className="w-full px-0 text-warning-dark hover:bg-warning-light hover:text-warning-dark"
                                      onClick={() => removeImageMutation.mutate(item.id)}
                                      title={t('menu.removeImage')}
                                  >
                                    <ImageMinus className="h-4 w-4" strokeWidth={1.5} />
                                  </Button>
                              ) : canDelete ? (
                                  <Button
                                      variant="ghost"
                                      size="sm"
                                      className="w-full px-0 text-rosso hover:bg-rosso-light hover:text-rosso-dark"
                                      onClick={() => setDeleteTarget(item)}
                                      title={t('menu.deleteCta')}
                                  >
                                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                                  </Button>
                              ) : (
                                  <div className="w-full" />
                              )}
                            </div>
                          </div>
                      )}
                    </div>
                  </Card>
              ))}
            </div>
        )}

        {/* PAGINATION */}
        {data && data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 pt-4">
              <Button
                  variant="outline"
                  disabled={data.first}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  aria-label="Page précédente"
                  className="rounded-full h-10 w-10 p-0"
              >
                <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
              </Button>
              <span className="rounded-xl bg-bianco px-4 py-2 text-sm font-semibold text-grigio-600 shadow-sm border border-grigio-200">
            {t('menu.page')} {data.number + 1} / {data.totalPages}
          </span>
              <Button
                  variant="outline"
                  disabled={data.last}
                  onClick={() => setPage((p) => p + 1)}
                  aria-label="Page suivante"
                  className="rounded-full h-10 w-10 p-0"
              >
                <ChevronRight className="h-5 w-5" strokeWidth={1.5} />
              </Button>
            </div>
        )}

        {/* INPUT FICHIER CACHÉ */}
        <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && uploadTargetId) {
                uploadMutation.mutate({ id: uploadTargetId, file });
              }
              e.target.value = '';
            }}
        />

        {/* DIALOG DE CRÉATION / ÉDITION */}
        <Dialog
            open={dialogOpen}
            onClose={() => {
              setDialogOpen(false);
              setEditing(null);
            }}
            title={editing ? t('menu.editTitle') : t('menu.createTitle')}
            className="max-w-lg"
        >
          <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-5">
            <Input
                label={t('menu.fieldName')}
                placeholder="Ex: Pizza Margherita"
                error={errors.name?.message}
                {...register('name')}
            />

            <div>
              <label className="mb-2 block text-sm font-semibold text-nero">
                {t('menu.fieldDescription')}
              </label>
              <textarea
                  placeholder="Description appétissante du produit..."
                  className="flex min-h-[100px] w-full rounded-xl border border-grigio-200 bg-bianco px-4 py-3 text-sm text-nero placeholder:text-grigio-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde transition-shadow resize-none"
                  {...register('description')}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Controller
                  name="priceCents"
                  control={control}
                  render={({ field }) => (
                      <Input
                          label={t('menu.fieldPrice')}
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          value={centsToDhInput(field.value)}
                          onChange={(e) => field.onChange(dhInputToCents(e.target.value))}
                          error={errors.priceCents?.message}
                      />
                  )}
              />

              <Input
                  label={t('menu.fieldCurrency')}
                  maxLength={3}
                  placeholder="MAD"
                  error={errors.currency?.message}
                  {...register('currency')}
              />
            </div>

            <Controller
                name="category"
                control={control}
                render={({ field }) => (
                    <Select
                        label={t('menu.fieldCategory')}
                        options={formCategoryOptions}
                        value={field.value}
                        onValueChange={field.onChange}
                    />
                )}
            />

            <div className="flex items-center justify-between rounded-xl border border-grigio-100 bg-grigio-50 p-4">
              <div>
                <p className="text-sm font-semibold text-nero">{t('menu.fieldAvailable')}</p>
                <p className="text-xs text-grigio-500">Le produit sera visible sur la carte.</p>
              </div>
              <label className="relative inline-flex cursor-pointer items-center">
                <input type="checkbox" {...register('available')} className="peer sr-only" />
                <div className="h-6 w-11 rounded-full bg-grigio-300 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-grigio-200 after:bg-white after:transition-all after:content-[''] peer-checked:bg-verde peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-verde peer-focus:ring-offset-2"></div>
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-grigio-100">
              <Button variant="outline" type="button" onClick={() => setDialogOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button
                  type="submit"
                  loading={isSubmitting || saveMutation.isPending}
              >
                {editing ? t('menu.save') : t('menu.create')}
              </Button>
            </div>
          </form>
        </Dialog>

        {/* DIALOG DE SUPPRESSION */}
        <AlertDialog
            open={!!deleteTarget}
            onClose={() => setDeleteTarget(null)}
            onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            title={t('menu.deleteTitle')}
            description={
              deleteTarget
                  ? `${t('menu.deleteBody')}\n\n« ${deleteTarget.name} »`
                  : t('menu.deleteBody')
            }
            confirmLabel={t('menu.deleteCta')}
            cancelLabel={t('menu.keep')}
            variant="danger"
            loading={deleteMutation.isPending}
        />

        <SupplementsManagerDialog
            open={!!supplementsTarget}
            onClose={() => setSupplementsTarget(null)}
            item={supplementsTarget}
            canEdit={canWrite}
        />
      </div>
  );
}
