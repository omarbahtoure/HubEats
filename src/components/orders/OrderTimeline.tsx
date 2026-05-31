import { Check, CircleDashed, X as XIcon } from '@/lib/lucide-custom';
import { formatRelativeOrAbsolute } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { OrderResponse, OrderStatus } from '@/api/types';

interface OrderTimelineProps {
  order: OrderResponse;
}

type Step = {
  status: OrderStatus;
  label: string;
  description: string;
};

const NORMAL_STEPS: Step[] = [
  { status: 'CREATED', label: 'Reçue', description: 'La commande est créée côté client' },
  { status: 'PAID', label: 'Payée', description: 'Paiement validé' },
  { status: 'PREPARING', label: 'En préparation', description: 'En cuisine' },
  { status: 'READY', label: 'Prête', description: 'Prête au retrait ou à l’expédition' },
  { status: 'DELIVERED', label: 'Livrée', description: 'Remise au client' },
];

const STATUS_ORDER: OrderStatus[] = [
  'CREATED',
  'PENDING_PAYMENT',
  'PAID',
  'PREPARING',
  'READY',
  'DELIVERED',
];

function statusIndex(status: OrderStatus): number {
  const idx = STATUS_ORDER.indexOf(status);
  return idx === -1 ? 0 : idx;
}

export function OrderTimeline({ order }: OrderTimelineProps) {
  const isCancelled = order.status === 'CANCELLED';
  const isPending = order.status === 'PENDING_PAYMENT';
  const currentIdx = statusIndex(order.status);

  return (
    <ol
      className="relative space-y-4 border-l-2 border-grigio-200 pl-5 dark:border-[hsl(var(--border))]"
      aria-label="Historique des étapes de la commande"
    >
      {NORMAL_STEPS.map((step) => {
        const stepIdx = statusIndex(step.status);
        const isCurrent = order.status === step.status;
        const isCompleted = !isCancelled && stepIdx < currentIdx;
        const isFuture = !isCancelled && stepIdx > currentIdx;

        const accent = isCurrent
          ? 'bg-verde text-bianco ring-4 ring-verde/20'
          : isCompleted
            ? 'bg-verde-light text-verde-dark'
            : 'bg-grigio-100 text-grigio-400 dark:bg-[hsl(220_16%_18%)] dark:text-grigio-500';

        return (
          <li key={step.status} className="relative">
            {/* Pastille sur la ligne */}
            <span
              className={cn(
                'absolute -left-[29px] flex h-5 w-5 items-center justify-center rounded-full transition-colors',
                accent,
              )}
              aria-hidden
            >
              {isCompleted ? (
                <Check className="h-3 w-3" />
              ) : isCurrent ? (
                <span className="h-2 w-2 rounded-full bg-bianco" />
              ) : (
                <CircleDashed className="h-3 w-3 opacity-50" />
              )}
            </span>

            <div className={cn(isFuture && !isCancelled && 'opacity-50')}>
              <div className="flex items-baseline justify-between gap-2">
                <p
                  className={cn(
                    'text-sm',
                    isCurrent ? 'font-bold text-verde-dark dark:text-verde-light' : 'font-semibold text-nero dark:text-[hsl(var(--foreground))]',
                  )}
                >
                  {step.label}
                </p>
                {isCurrent && (
                  <span className="rounded-md bg-verde-light px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-verde-dark">
                    Étape actuelle
                  </span>
                )}
              </div>
              <p className="text-xs text-grigio-500 dark:text-[hsl(var(--muted-foreground))]">
                {step.description}
              </p>
              {step.status === 'CREATED' && (
                <p className="mt-0.5 text-[11px] text-grigio-400">
                  {formatRelativeOrAbsolute(order.createdAt)}
                </p>
              )}
            </div>
          </li>
        );
      })}

      {/* Étape spéciale PENDING_PAYMENT ,  affichée seulement si on y est passé */}
      {isPending && (
        <li className="relative">
          <span
            className="absolute -left-[29px] flex h-5 w-5 items-center justify-center rounded-full bg-warning text-bianco ring-4 ring-warning/20"
            aria-hidden
          >
            <span className="h-2 w-2 rounded-full bg-bianco" />
          </span>
          <p className="text-sm font-bold text-warning-dark">Paiement en attente</p>
          <p className="text-xs text-grigio-500">
            Le client doit finaliser le paiement pour passer à PAID.
          </p>
        </li>
      )}

      {/* Étape spéciale CANCELLED */}
      {isCancelled && (
        <li className="relative">
          <span
            className="absolute -left-[29px] flex h-5 w-5 items-center justify-center rounded-full bg-rosso text-bianco ring-4 ring-rosso/20"
            aria-hidden
          >
            <XIcon className="h-3 w-3" />
          </span>
          <p className="text-sm font-bold text-rosso-dark">Commande annulée</p>
          <p className="text-xs text-grigio-500">
            Le flux normal a été interrompu.
          </p>
        </li>
      )}
    </ol>
  );
}
