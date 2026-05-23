import { useEffect, useState } from 'react';
import { Ban, AlertTriangle } from '@/lib/lucide-custom';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { formatOrderNumber } from '@/lib/order-numbering';
import { t } from '@/i18n';
import type { OrderResponse } from '@/api/types';

interface CancelOrderDialogProps {
  open: boolean;
  onClose: () => void;
  order: OrderResponse | null;
  onConfirm: (reason: string) => void;
  loading?: boolean;
}

const QUICK_REASONS = [
  'Délai trop long',
  'Erreur de saisie',
  'Client absent',
  'Article indisponible',
  'Erreur de paiement',
];

/**
 * Confirmation explicite d'annulation d'une commande, avec :
 *  - Récap visuel (N°, email, total)
 *  - Choix rapide d'un motif (chips) OU saisie libre (textarea)
 *  - Bouton destructive bien visible
 *
 * Le motif est envoyé au backend (`POST /orders/{id}/cancel` body { reason }).
 */
export function CancelOrderDialog({
  open,
  onClose,
  order,
  onConfirm,
  loading,
}: CancelOrderDialogProps) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (open) setReason('');
  }, [open]);

  if (!order) return null;

  const orderNum = formatOrderNumber(order.id);

  return (
    <Dialog
      open={open}
      onClose={loading ? () => {} : onClose}
      title="Annuler cette commande ?"
      description="Cette action est irréversible. Le client sera notifié et un remboursement éventuel devra être traité manuellement."
      className="max-w-md"
    >
      <div className="space-y-4">
        {/* Récap commande */}
        <div className="flex items-start gap-3 rounded-lg border border-rosso/30 bg-rosso-light p-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rosso-dark" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-mono text-xs font-semibold text-rosso-dark">{orderNum}</p>
            <p className="truncate text-sm font-semibold text-nero">{order.customerEmail}</p>
            <p className="mt-0.5 text-xs text-grigio-600">
              {order.lines.length} article{order.lines.length > 1 ? 's' : ''} ·{' '}
              <span className="font-mono font-semibold">
                {(order.totalCents / 100).toFixed(2)} {order.currency || 'MAD'}
              </span>
            </p>
          </div>
        </div>

        {/* Motifs rapides */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-grigio-700">
            Motif (optionnel)
          </label>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {QUICK_REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className={
                  reason === r
                    ? 'rounded-full border border-rosso bg-rosso-light px-2.5 py-0.5 text-xs font-medium text-rosso-dark'
                    : 'rounded-full border border-grigio-200 bg-bianco px-2.5 py-0.5 text-xs text-grigio-600 transition-colors hover:border-grigio-300 hover:bg-grigio-50'
                }
              >
                {r}
              </button>
            ))}
          </div>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            maxLength={500}
            placeholder="Ou tape un motif libre…"
            className="flex w-full rounded-lg border border-grigio-200 bg-bianco px-3 py-2 text-sm text-nero placeholder:text-grigio-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosso"
          />
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-grigio-100 pt-4 sm:flex-row sm:justify-end">
          <Button variant="outline" type="button" onClick={onClose} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="destructive"
            type="button"
            loading={loading}
            onClick={() => onConfirm(reason.trim() || 'Annulée depuis le back-office')}
          >
            <Ban className="h-4 w-4" aria-hidden />
            Annuler la commande
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
