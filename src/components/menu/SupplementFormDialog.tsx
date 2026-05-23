import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { createSupplement, updateSupplement } from '@/api/supplements';
import { supplementSchema, type SupplementFormValues } from '@/lib/schemas';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';
import type { SupplementResponse } from '@/api/types';

interface SupplementFormDialogProps {
  open: boolean;
  onClose: () => void;
  editing?: SupplementResponse | null;
}

const DEFAULT_VALUES: SupplementFormValues = {
  name: '',
  description: '',
  priceCents: 0,
  currency: 'MAD',
  available: true,
};

function dhInputToCents(value: string | number | null | undefined): number {
  if (value == null || value === '') return 0;
  const n = parseFloat(String(value).replace(',', '.'));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

function centsToDhInput(cents: number | null | undefined): string {
  if (cents == null) return '';
  return (cents / 100).toFixed(2);
}

export function SupplementFormDialog({
  open,
  onClose,
  editing,
}: SupplementFormDialogProps) {
  const queryClient = useQueryClient();
  const isEditing = !!editing;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SupplementFormValues>({
    resolver: zodResolver(supplementSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const available = watch('available');

  useEffect(() => {
    if (!open) return;
    if (editing) {
      reset({
        name: editing.name,
        description: editing.description ?? '',
        priceCents: editing.priceCents,
        currency: editing.currency || 'MAD',
        available: editing.available,
      });
    } else {
      reset(DEFAULT_VALUES);
    }
  }, [open, editing, reset]);

  const mutation = useMutation({
    mutationFn: (values: SupplementFormValues) => {
      const body = {
        name: values.name,
        description: values.description || null,
        priceCents: Number(values.priceCents),
        currency: values.currency,
        available: values.available,
      };
      return isEditing ? updateSupplement(editing!.id, body) : createSupplement(body);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['supplements'] });
      toast.success(isEditing ? t('menu.supplementUpdated') : t('menu.supplementCreated'));
      onClose();
    },
    onError: (e) => {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },
  });

  const onSubmit = (values: SupplementFormValues) => mutation.mutate(values);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEditing ? t('menu.supplementEditTitle') : t('menu.supplementCreateTitle')}
      className="max-w-md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label={t('menu.supplementFieldName')}
          placeholder="Mozzarella supplémentaire"
          error={errors.name?.message}
          {...register('name')}
        />

        <div className="space-y-1.5">
          <label
            htmlFor="supplement-description"
            className="block text-sm font-medium text-grigio-700"
          >
            {t('menu.supplementFieldDescription')}
          </label>
          <textarea
            id="supplement-description"
            rows={2}
            placeholder="+50g, fromage italien"
            className="flex w-full rounded-lg border border-grigio-200 bg-bianco px-3 py-2 text-sm text-nero placeholder:text-grigio-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde"
            {...register('description')}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Input
              label={t('menu.supplementFieldPrice')}
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              defaultValue={centsToDhInput(editing?.priceCents ?? 0)}
              error={errors.priceCents?.message}
              {...register('priceCents', { setValueAs: dhInputToCents })}
            />
          </div>
          <Input
            label={t('menu.supplementFieldCurrency')}
            maxLength={3}
            placeholder="MAD"
            error={errors.currency?.message}
            {...register('currency')}
          />
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-grigio-200 bg-bianco px-3 py-2.5">
          <span className="text-sm font-medium text-nero">
            {t('menu.supplementFieldAvailable')}
          </span>
          <Switch
            checked={available}
            onChange={(v) => setValue('available', v, { shouldDirty: true })}
            ariaLabel={t('menu.supplementFieldAvailable')}
          />
        </label>

        <div className="flex justify-end gap-2 border-t border-grigio-100 pt-4">
          <Button variant="outline" type="button" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting || mutation.isPending}
          >
            {isEditing ? t('menu.save') : t('menu.create')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
