import { useEffect, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Package, Barcode, Tag, Scale, AlertTriangle, Coins, Building2 } from '@/lib/lucide-custom';

import { Dialog } from '@/components/ui/Dialog';
import { Input, Select } from '@/components/ui/Input'; // <-- Import de Select
import { Button } from '@/components/ui/Button';
import { STOCK_TYPES, STOCK_UNITS, createStock, updateStock } from '@/api/stocks';
import { stockSchema, type StockFormValues } from '@/lib/schemas';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';
import type { StockResponse, StockType } from '@/api/types';

interface StockFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** Si présent, mode édition. Sinon, création. */
  editing?: StockResponse | null;
}

const DEFAULT_VALUES: StockFormValues = {
  name: '',
  sku: '',
  type: 'RAW_MATERIAL',
  unit: 'KG',
  minThreshold: 0,
  unitCostCents: null,
  currency: 'MAD',
  supplier: '',
};

/** Conversion DH → centimes pour le champ input. */
function dhInputToCents(value: string | null | undefined): number | null {
  if (value == null || value === '') return null;
  const n = parseFloat(String(value).replace(',', '.'));
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

function centsToDhInput(cents: number | null | undefined): string {
  if (cents == null) return '';
  return (cents / 100).toFixed(2);
}

export function StockFormDialog({ open, onClose, editing }: StockFormDialogProps) {
  const queryClient = useQueryClient();
  const isEditing = !!editing;

  const {
    register,
    control, // <-- Extraction de control pour le Custom Select
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<StockFormValues>({
    resolver: zodResolver(stockSchema),
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    if (!open) return;
    if (editing) {
      reset({
        name: editing.name,
        sku: editing.sku,
        type: editing.type,
        unit: editing.unit,
        minThreshold: editing.minThreshold,
        unitCostCents: editing.unitCostCents,
        currency: editing.currency ?? 'MAD',
        supplier: editing.supplier ?? '',
      });
    } else {
      reset(DEFAULT_VALUES);
    }
  }, [open, editing, reset]);

  const mutation = useMutation({
    mutationFn: (values: StockFormValues) => {
      const body = {
        name: values.name,
        sku: values.sku.toUpperCase(), // On garde ton auto-uppercase
        type: values.type,
        unit: values.unit,
        minThreshold: Number(values.minThreshold),
        unitCostCents: values.unitCostCents ?? null,
        currency: values.currency || null,
        supplier: values.supplier || null,
      };
      return isEditing ? updateStock(editing!.id, body) : createStock(body);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['stocks'] });
      toast.success(t('stocks.saved'));
      onClose();
    },
    onError: (e) => {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },
  });

  const onSubmit = (values: StockFormValues) => mutation.mutate(values);

  // Préparation des options pour les Select personnalisés
  const typeOptions = useMemo(() =>
          STOCK_TYPES.map((tp) => ({
            value: tp as string,
            label: t(`stocks.type.${tp}` as `stocks.type.${StockType}`)
          })),
      []);

  const unitOptions = useMemo(() =>
          STOCK_UNITS.map((u) => ({
            value: u.value as string,
            label: `${u.label} (${u.value})`
          })),
      []);

  return (
      <Dialog
          open={open}
          onClose={onClose}
          title={isEditing ? t('stocks.editTitle') : t('stocks.createTitle')}
          className="max-w-2xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-6" noValidate>

          {/* BLOC 1: Informations Principales */}
          <div className="space-y-4 rounded-xl border border-grigio-100 bg-grigio-50/30 p-4 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                  label={t('stocks.fieldName')}
                  placeholder="Farine 00"
                  leftElement={<Package className="h-4 w-4" strokeWidth={1.5} />}
                  error={errors.name?.message}
                  {...register('name')}
              />
              <Input
                  label={t('stocks.fieldSku')}
                  placeholder="FAR-00"
                  helper={t('stocks.fieldSkuHint')}
                  leftElement={<Barcode className="h-4 w-4" strokeWidth={1.5} />}
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  error={errors.sku?.message}
                  {...register('sku')}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                  name="type"
                  control={control}
                  render={({ field }) => (
                      <Select
                          label={t('stocks.fieldType')}
                          options={typeOptions}
                          leftIcon={<Tag className="h-4 w-4" strokeWidth={1.5} />}
                          error={errors.type?.message}
                          value={field.value}
                          onValueChange={field.onChange}
                      />
                  )}
              />

              <Controller
                  name="unit"
                  control={control}
                  render={({ field }) => (
                      <Select
                          label={t('stocks.fieldUnit')}
                          options={unitOptions}
                          leftIcon={<Scale className="h-4 w-4" strokeWidth={1.5} />}
                          error={errors.unit?.message}
                          value={field.value}
                          onValueChange={field.onChange}
                      />
                  )}
              />
            </div>
          </div>

          {/* BLOC 2: Limites et Coûts */}
          <div className="rounded-xl border border-info/20 bg-info/5 p-4 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                  label={t('stocks.fieldMinThreshold')}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  helper={t('stocks.fieldMinThresholdHint')}
                  leftElement={<AlertTriangle className="h-4 w-4 text-warning" strokeWidth={1.5} />}
                  error={errors.minThreshold?.message}
                  {...register('minThreshold')}
              />
              <Input
                  label={t('stocks.fieldUnitCost')}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  leftElement={<Coins className="h-4 w-4" strokeWidth={1.5} />}
                  defaultValue={centsToDhInput(editing?.unitCostCents ?? null)}
                  error={errors.unitCostCents?.message}
                  {...register('unitCostCents', {
                    setValueAs: (v) => dhInputToCents(typeof v === 'string' ? v : String(v ?? '')),
                  })}
              />
              <Input
                  label={t('stocks.fieldCurrency')}
                  maxLength={3}
                  placeholder="MAD"
                  className="font-mono font-medium uppercase text-center"
                  error={errors.currency?.message}
                  {...register('currency')}
              />
            </div>
          </div>

          {/* BLOC 3: Fournisseur */}
          <Input
              label={t('stocks.fieldSupplier')}
              placeholder="Moulin Atlas"
              leftElement={<Building2 className="h-4 w-4" strokeWidth={1.5} />}
              optional
              error={errors.supplier?.message}
              {...register('supplier')}
          />

          {/* PIED DE FORMULAIRE */}
          <div className="flex justify-end gap-3 border-t border-grigio-100 pt-5">
            <Button variant="outline" type="button" onClick={onClose} className="px-5">
              {t('common.cancel')}
            </Button>
            <Button
                type="submit"
                variant="primary"
                className="px-6 shadow-md transition-transform active:scale-95"
                loading={isSubmitting || mutation.isPending}
            >
              {isEditing ? t('stocks.saveCta') : t('stocks.createCta')}
            </Button>
          </div>
        </form>
      </Dialog>
  );
}
