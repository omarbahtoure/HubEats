import { useEffect, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Tag,
  Banknote,
  Building2,
  ReceiptText
} from '@/lib/lucide-custom';

import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { EXPENSE_CATEGORIES, createExpense, updateExpense } from '@/api/expenses';
import { expenseSchema, type ExpenseFormValues } from '@/lib/schemas';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';
import type { ExpenseCategory, ExpenseResponse } from '@/api/types';

interface ExpenseFormDialogProps {
  open: boolean;
  onClose: () => void;
  editing?: ExpenseResponse | null;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

const DEFAULT_VALUES: ExpenseFormValues = {
  category: 'SUPPLIES',
  description: '',
  amountCents: 0,
  currency: 'MAD',
  expenseDate: todayIso(),
  supplier: '',
  invoiceRef: '',
  notes: '',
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

export function ExpenseFormDialog({ open, onClose, editing }: ExpenseFormDialogProps) {
  const queryClient = useQueryClient();
  const isEditing = !!editing;

  // Extraction de `control` pour notre Custom Select
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    if (!open) return;
    if (editing) {
      reset({
        category: editing.category,
        description: editing.description,
        amountCents: editing.amountCents,
        currency: editing.currency || 'MAD',
        expenseDate: editing.expenseDate,
        supplier: editing.supplier ?? '',
        invoiceRef: editing.invoiceRef ?? '',
        notes: editing.notes ?? '',
      });
    } else {
      reset({ ...DEFAULT_VALUES, expenseDate: todayIso() });
    }
  }, [open, editing, reset]);

  const mutation = useMutation({
    mutationFn: (values: ExpenseFormValues) => {
      const body = {
        category: values.category,
        description: values.description,
        amountCents: Number(values.amountCents),
        currency: values.currency,
        expenseDate: values.expenseDate,
        supplier: values.supplier || null,
        invoiceRef: values.invoiceRef || null,
        notes: values.notes || null,
      };
      return isEditing ? updateExpense(editing!.id, body) : createExpense(body);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['expenses'] });
      toast.success(t('expenses.saved'));
      onClose();
    },
    onError: (e) => {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },
  });

  const onSubmit = (values: ExpenseFormValues) => mutation.mutate(values);

  const categoryOptions = useMemo(() =>
          EXPENSE_CATEGORIES.map((cat) => ({
            value: cat,
            label: t(`expenses.category.${cat}` as `expenses.category.${ExpenseCategory}`)
          })),
      []);

  return (
      <Dialog
          open={open}
          onClose={onClose}
          title={isEditing ? t('expenses.editTitle') : t('expenses.createTitle')}
          className="max-w-2xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-6" noValidate>

          {/* BLOC 1 : Informations Principales */}
          <div className="space-y-4 rounded-xl border border-grigio-100 bg-grigio-50/30 p-4 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-2">

              {/* Utilisation de Controller pour le Custom Select */}
              <Controller
                  name="category"
                  control={control}
                  render={({ field }) => (
                      <Select
                          label={t('expenses.fieldCategory')}
                          leftIcon={<Tag className="h-4 w-4" />}
                          options={categoryOptions}
                          error={errors.category?.message}
                          value={field.value}
                          onValueChange={field.onChange}
                      />
                  )}
              />

              <Input
                  label={t('expenses.fieldDate')}
                  type="date"
                  max={todayIso()}
                  error={errors.expenseDate?.message}
                  {...register('expenseDate')}
              />
            </div>

            <Textarea
                label={t('expenses.fieldDescription')}
                placeholder="Ex: Achat farine 50 kg pour la semaine"
                rows={2}
                error={errors.description?.message}
                {...register('description')}
            />
          </div>

          {/* BLOC 2 : Montant et Devise */}
          <div className="rounded-xl border border-verde/20 bg-verde/5 p-4 shadow-sm">
            <div className="flex items-center gap-1.5 mb-3 text-xs font-bold uppercase tracking-wide text-verde-dark">
              <Banknote className="h-4 w-4" />
              Détails Financiers
            </div>
            <div className="grid gap-4 sm:grid-cols-3 items-start">
              <div className="sm:col-span-2">
                <Input
                    label={t('expenses.fieldAmount')}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    className="font-mono text-lg"
                    defaultValue={centsToDhInput(editing?.amountCents ?? 0)}
                    error={errors.amountCents?.message}
                    {...register('amountCents', { setValueAs: dhInputToCents })}
                />
              </div>
              <Input
                  label={t('expenses.fieldCurrency')}
                  maxLength={3}
                  placeholder="MAD"
                  className="font-mono font-medium uppercase text-center"
                  error={errors.currency?.message}
                  {...register('currency')}
              />
            </div>
          </div>

          {/* BLOC 3 : Traçabilité & Notes */}
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                  label={t('expenses.fieldSupplier')}
                  optional
                  leftElement={<Building2 className="h-4 w-4" />}
                  placeholder="Moulin Atlas"
                  error={errors.supplier?.message}
                  {...register('supplier')}
              />

              <Input
                  label={t('expenses.fieldInvoiceRef')}
                  optional
                  leftElement={<ReceiptText className="h-4 w-4" />}
                  placeholder="FA-2026-1234"
                  className="font-mono text-sm"
                  error={errors.invoiceRef?.message}
                  {...register('invoiceRef')}
              />
            </div>

            <Textarea
                label={t('expenses.fieldNotes')}
                optional
                placeholder="Informations complémentaires, modalités de paiement..."
                rows={2}
                error={errors.notes?.message}
                {...register('notes')}
            />
          </div>

          {/* PIED DE FORMULAIRE */}
          <div className="mt-8 flex items-center justify-end gap-3 border-t border-grigio-100 pt-5">
            <Button variant="outline" type="button" onClick={onClose} className="px-5">
              {t('common.cancel')}
            </Button>
            <Button
                type="submit"
                variant="primary"
                className="px-6 shadow-md transition-transform active:scale-95"
                loading={isSubmitting || mutation.isPending}
            >
              {isEditing ? t('expenses.saveCta') : t('expenses.createCta')}
            </Button>
          </div>
        </form>
      </Dialog>
  );
}
