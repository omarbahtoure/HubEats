import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { createFeatureFlag } from '@/api/flags';
import { createFlagSchema, type CreateFlagFormValues } from '@/lib/schemas';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';

interface CreateFlagDialogProps {
  open: boolean;
  onClose: () => void;
}

const DEFAULT_VALUES: CreateFlagFormValues = {
  name: '',
  description: '',
  enabled: false,
};

export function CreateFlagDialog({ open, onClose }: CreateFlagDialogProps) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateFlagFormValues>({
    resolver: zodResolver(createFlagSchema),
    defaultValues: DEFAULT_VALUES,
  });

  // Reset à chaque ouverture pour éviter les valeurs polluées
  useEffect(() => {
    if (open) reset(DEFAULT_VALUES);
  }, [open, reset]);

  const enabled = watch('enabled');

  const mutation = useMutation({
    mutationFn: (values: CreateFlagFormValues) =>
      createFeatureFlag({
        name: values.name,
        description: values.description || undefined,
        enabled: values.enabled,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['flags'] });
      toast.success(t('flags.created'));
      onClose();
    },
    onError: (e) => {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },
  });

  const onSubmit = (values: CreateFlagFormValues) => mutation.mutate(values);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('flags.createTitle')}
      description={t('flags.createHint')}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label={t('flags.fieldName')}
          helper={t('flags.fieldNameHint')}
          placeholder="payment.youcan_enabled"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          error={errors.name?.message}
          {...register('name')}
        />

        <div className="space-y-1.5">
          <label
            htmlFor="flag-description"
            className="block text-sm font-medium text-grigio-700"
          >
            {t('flags.fieldDescription')}
          </label>
          <textarea
            id="flag-description"
            rows={3}
            placeholder={t('flags.fieldDescriptionHint')}
            className="flex w-full rounded-lg border border-grigio-200 bg-bianco px-3 py-2 text-sm text-nero placeholder:text-grigio-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde focus-visible:ring-offset-0"
            {...register('description')}
          />
          {errors.description && (
            <p className="text-xs text-rosso" role="alert">
              {errors.description.message}
            </p>
          )}
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-grigio-200 bg-bianco px-3 py-2.5">
          <span className="text-sm font-medium text-nero">
            {t('flags.fieldEnabled')}
          </span>
          <Switch
            checked={enabled}
            onChange={(v) => setValue('enabled', v, { shouldDirty: true })}
            ariaLabel={t('flags.fieldEnabled')}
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
            {t('flags.createCta')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
