import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowDownToLine, ArrowUpFromLine, ClipboardEdit, Trash2, Package } from '@/lib/lucide-custom';

import { Dialog } from '@/components/ui/Dialog';
import { Input, Textarea } from '@/components/ui/Input'; // <-- Nos super-composants
import { Button } from '@/components/ui/Button';
import {  createMovement, unitLabel } from '@/api/stocks';
import { movementSchema, type MovementFormValues } from '@/lib/schemas';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import type { MovementType, StockResponse } from '@/api/types';

interface MovementDialogProps {
  open: boolean;
  onClose: () => void;
  stock: StockResponse | null;
}

const MOVEMENT_ICON: Record<MovementType, typeof ArrowDownToLine> = {
  IN: ArrowDownToLine,
  OUT: ArrowUpFromLine,
  ADJUSTMENT: ClipboardEdit,
  WASTE: Trash2,
};

const MOVEMENT_ACCENT: Record<MovementType, string> = {
  IN: 'border-verde/40 bg-verde-light/40 hover:bg-verde-light text-verde-dark',
  OUT: 'border-info/40 bg-info-light/40 hover:bg-info-light text-info-dark',
  ADJUSTMENT: 'border-grigio-300 bg-grigio-50 hover:bg-grigio-100 text-grigio-700',
  WASTE: 'border-rosso/40 bg-rosso-light/40 hover:bg-rosso-light text-rosso-dark',
};

const SELECTED_ACCENT: Record<MovementType, string> = {
  IN: 'border-verde bg-verde-light ring-2 ring-verde/30',
  OUT: 'border-info bg-info-light ring-2 ring-info/30',
  ADJUSTMENT: 'border-nero bg-grigio-100 ring-2 ring-grigio-400/40',
  WASTE: 'border-rosso bg-rosso-light ring-2 ring-rosso/30',
};

const DEFAULTS: MovementFormValues = { type: 'IN', quantity: 0, reason: '' };

export function MovementDialog({ open, onClose, stock }: MovementDialogProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MovementFormValues>({
    resolver: zodResolver(movementSchema),
    defaultValues: DEFAULTS,
  });

  const movementType = watch('type');

  useEffect(() => {
    if (open) reset(DEFAULTS);
  }, [open, reset]);

  const mutation = useMutation({
    mutationFn: (values: MovementFormValues) => {
      if (!stock) throw new Error('No stock target');
      return createMovement(stock.id, {
        type: values.type,
        quantity: Number(values.quantity),
        reason: values.reason || undefined,
      });
    },
    onSuccess: () => {
      // 1. Rafraîchit le tableau des stocks
      void queryClient.invalidateQueries({ queryKey: ['stocks'] });

      // 2. NOUVEAU : Rafraîchit les alertes du Dashboard immédiatement !
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });

      if (stock) {
        void queryClient.invalidateQueries({
          queryKey: ['stocks', 'movements', stock.id],
        });
      }
      toast.success(t('stocks.movementCreated'));
      onClose();
    },
  });

  const onSubmit = (values: MovementFormValues) => mutation.mutate(values);

  if (!stock) return null;

  return (
      <Dialog
          open={open}
          onClose={onClose}
          title={t('stocks.movementTitle')}
          description={`${stock.name} (${stock.sku}) - ${t('stocks.currentQuantity')} : ${stock.quantity} ${unitLabel(stock.unit)}`}
          className="max-w-lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-6" noValidate>

          {/* GRILLE DES TYPES DE MOUVEMENTS */}
          <div>
            <label className="mb-2 block text-sm font-semibold tracking-tight text-grigio-700">
              {t('stocks.fieldMovementType')}
            </label>
            <div className="grid grid-cols-2 gap-2">

              {/* ON REMPLACE MOVEMENT_TYPES PAR UN TABLEAU EXPLICITE DE STRINGS */}
              {(['IN', 'OUT', 'ADJUSTMENT', 'WASTE'] as MovementType[]).map((type) => {
                // Maintenant "type" est bien une string ('IN', 'OUT'...), donc les icônes vont marcher !
                const Icon = MOVEMENT_ICON[type];
                const isSelected = movementType === type;

                return (
                    <button
                        key={type}
                        type="button"
                        onClick={() => setValue('type', type, { shouldDirty: true, shouldValidate: true })}
                        className={cn(
                            'flex items-center gap-2 rounded-lg border-2 px-3 py-2.5 text-left text-sm font-medium transition-all',
                            isSelected ? SELECTED_ACCENT[type] : MOVEMENT_ACCENT[type],
                        )}
                        aria-pressed={isSelected}
                    >
                      {/* L'icône va récupérer sa vraie forme (Flèches, Poubelle, etc.) */}
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden />

                      {/* La traduction va enfin marcher car la clé sera "stocks.movementType.IN", etc. */}
                      <span>{t(`stocks.movementType.${type}` as any)}</span>
                    </button>
                );
              })}

            </div>
          </div>

          {/* CHAMP QUANTITÉ (Look Premium) */}
          <Input
              label={t('stocks.fieldMovementQuantity')}
              type="number"
              inputMode="decimal"
              min="0.001"
              step="0.001"
              leftElement={<Package className="h-4 w-4" strokeWidth={1.5} />}
              rightElement={<span className="text-xs font-bold text-grigio-400">{unitLabel(stock.unit)}</span>}
              error={errors.quantity?.message}
              className="font-mono text-lg"
              {...register('quantity')}
          />

          {/* CHAMP RAISON */}
          <Textarea
              label={t('stocks.fieldMovementReason')}
              optional
              placeholder={t('stocks.fieldMovementReasonHint')}
              rows={2}
              error={errors.reason?.message}
              {...register('reason')}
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
              {t('stocks.saveCta')}
            </Button>
          </div>
        </form>
      </Dialog>
  );
}
