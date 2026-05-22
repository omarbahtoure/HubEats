import { useRef, useState } from 'react';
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
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Dialog } from '@/components/ui/Dialog';
import { AlertDialog } from '@/components/ui/AlertDialog';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { PriceTag } from '@/components/shared/PriceTag';
import { FlagGuard } from '@/components/shared/FlagGuard';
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
      const code = e instanceof Error && e.message === 'PAYLOAD_TOO_LARGE' ? 'PAYLOAD_TOO_LARGE' : isApiError(e) ? e.code : 'default';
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
            {t('menu.title')}
          </h1>
          <p className="mt-1 text-sm text-grigio-500">{t('menu.subtitle')}</p>
        </div>
        <FlagGuard flag="catalog.write_enabled">
          {canWrite && (
            <Button variant="primary" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              {t('menu.add')}
            </Button>
          )}
        </FlagGuard>
      </div>

      {!catalogWrite && (
        <div className="rounded-xl border border-warning/40 bg-warning-light px-4 py-3 text-sm text-warning-dark">
          {t('menu.writeDisabled')}
        </div>
      )}

      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div>
            <label className="mb-1 block text-sm font-medium text-grigio-700">
              {t('menu.filterCategory')}
            </label>
            <select
              className="h-10 w-full rounded-lg border border-grigio-200 bg-bianco px-3 text-sm lg:w-48"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as MenuCategory | 'ALL');
                setPage(0);
              }}
            >
              <option value="ALL">{t('menu.allCategories')}</option>
              {MENU_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t(`menu.category.${c}` as `menu.category.${MenuCategory}`)}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm text-grigio-600">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => {
                setAvailableOnly(e.target.checked);
                setPage(0);
              }}
              className="rounded border-grigio-300 text-verde focus:ring-verde"
            />
            {t('menu.availableOnly')}
          </label>
        </div>
      </Card>

      {listQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <UtensilsCrossed className="mb-3 h-12 w-12 text-grigio-300" aria-hidden />
          <p className="text-sm text-grigio-500">{t('menu.empty')}</p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Card key={item.id} className="overflow-hidden p-0">
              <div className="relative aspect-[4/3] bg-grigio-100">
                {item.imageUrl || item.thumbnailUrl ? (
                  <img
                    src={item.thumbnailUrl ?? item.imageUrl!}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-grigio-400">
                    <ImageOff className="h-10 w-10" />
                  </div>
                )}
                {!item.available && (
                  <Badge variant="danger" className="absolute left-2 top-2">
                    {t('menu.unavailable')}
                  </Badge>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-nero">{item.name}</h3>
                    <p className="text-xs text-grigio-500">{item.categoryLabel}</p>
                  </div>
                  <PriceTag cents={item.priceCents} currency={item.currency} />
                </div>
                {item.description && (
                  <p className="mt-2 line-clamp-2 text-sm text-grigio-500">{item.description}</p>
                )}
                {canWrite && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEdit(item)}>
                      <Pencil className="h-3.5 w-3.5" />
                      {t('menu.edit')}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setUploadTargetId(item.id);
                        fileInputRef.current?.click();
                      }}
                      loading={uploadMutation.isPending && uploadTargetId === item.id}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {t('menu.upload')}
                    </Button>
                    {(item.imageUrl || item.thumbnailUrl) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeImageMutation.mutate(item.id)}
                        aria-label={t('menu.removeImage')}
                        title={t('menu.removeImage')}
                      >
                        <ImageMinus className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={t('menu.deleteCta')}
                        title={t('menu.deleteCta')}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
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
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm text-grigio-600">
            {t('menu.page')} {data.number + 1} / {data.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={data.last}
            onClick={() => setPage((p) => p + 1)}
            aria-label="Page suivante"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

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

      <Dialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setEditing(null);
        }}
        title={editing ? t('menu.editTitle') : t('menu.createTitle')}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label={t('menu.fieldName')} error={errors.name?.message} {...register('name')} />
          <div>
            <label className="mb-1 block text-sm font-medium text-grigio-700">
              {t('menu.fieldDescription')}
            </label>
            <textarea
              className="flex min-h-[80px] w-full rounded-lg border border-grigio-200 bg-bianco px-3 py-2 text-sm"
              {...register('description')}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-grigio-700">
                {t('menu.fieldPrice')}
              </label>
              <Controller
                name="priceCents"
                control={control}
                render={({ field }) => (
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="flex h-10 w-full rounded-lg border border-grigio-200 px-3 text-sm"
                    value={centsToDhInput(field.value)}
                    onChange={(e) => field.onChange(dhInputToCents(e.target.value))}
                  />
                )}
              />
              {errors.priceCents && (
                <p className="mt-1 text-xs text-rosso">{errors.priceCents.message}</p>
              )}
            </div>
            <Input
              label={t('menu.fieldCurrency')}
              maxLength={3}
              error={errors.currency?.message}
              {...register('currency')}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-grigio-700">
              {t('menu.fieldCategory')}
            </label>
            <select
              className="h-10 w-full rounded-lg border border-grigio-200 px-3 text-sm"
              {...register('category')}
            >
              {MENU_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t(`menu.category.${c}` as `menu.category.${MenuCategory}`)}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...register('available')} className="rounded text-verde" />
            {t('menu.fieldAvailable')}
          </label>
          <Button
            type="submit"
            className="w-full"
            loading={isSubmitting || saveMutation.isPending}
          >
            {editing ? t('menu.save') : t('menu.create')}
          </Button>
        </form>
      </Dialog>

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
    </div>
  );
}
