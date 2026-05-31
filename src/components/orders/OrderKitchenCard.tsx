import { useEffect, useState, type DragEvent } from 'react';
import { motion } from 'framer-motion';
import { Clock, ArrowRight, Bike, ShoppingBag, AlertTriangle, Ban, Sparkles, GripVertical, Wallet } from '@/lib/lucide-custom';
import { Button } from '@/components/ui/Button';
import { PriceTag } from '@/components/shared/PriceTag';
import { cn } from '@/lib/cn';
import { t } from '@/i18n';
import { useOrdersFeedStore } from '@/stores/orders-feed.store';
import { formatOrderNumber } from '@/lib/order-numbering';
import type { OrderResponse, OrderStatus } from '@/api/types';

interface OrderKitchenCardProps {
  order: OrderResponse;
  /**
   * Status cible si l'utilisateur valide la transition.
   * Cas standards : PAID→PREPARING, PREPARING→READY.
   * V7 : pour les TAKEAWAY READY, on autorise aussi DELIVERED
   * (bouton "Récupérée" pour clôturer manuellement et libérer la queue).
   */
  nextStatus: Extract<OrderStatus, 'PREPARING' | 'READY' | 'DELIVERED'> | null;
  /** Délai (minutes) au-delà duquel on affiche un warning visuel. */
  slaMinutes?: number;
  /** True quand la carte est draggable (rôle qui peut transitionner). */
  draggable?: boolean;
  onAdvance: (order: OrderResponse, target: OrderStatus) => void;
  onCancel?: (order: OrderResponse) => void;
  onOpenDetail?: (order: OrderResponse) => void;
  onDragStart?: (order: OrderResponse) => void;
  onDragEnd?: () => void;
  advancing?: boolean;
  cancelling?: boolean;
  beingDragged?: boolean;
}

function formatElapsed(ms: number): string {
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return '< 1 min';
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h} h` : `${h} h ${m}`;
}

export function OrderKitchenCard({
  order,
  nextStatus,
  slaMinutes = 15,
  draggable = false,
  onAdvance,
  onCancel,
  onOpenDetail,
  onDragStart,
  onDragEnd,
  advancing,
  cancelling,
  beingDragged,
}: OrderKitchenCardProps) {
  const [now, setNow] = useState(() => Date.now());
  const isHighlighted = useOrdersFeedStore((s) => s.highlightedIds.includes(order.id));

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(interval);
  }, []);

  const createdMs = new Date(order.createdAt).getTime();
  const elapsedMs = Math.max(0, now - createdMs);
  const overSla = elapsedMs > slaMinutes * 60_000 && order.status !== 'READY';

  const totalQty = order.lines.reduce((s, l) => s + l.quantity, 0);
  const typeIcon = order.orderType === 'DELIVERY' ? Bike : ShoppingBag;
  const TypeIcon = typeIcon;

  const nextLabel =
    nextStatus === 'PREPARING'
      ? t('orders.kitchenStart')
      : nextStatus === 'READY'
        ? t('orders.kitchenMarkReady')
        : nextStatus === 'DELIVERED'
          ? 'Récupérée par le client'
          : null;

  const handleDragStart = (e: DragEvent<HTMLElement>) => {
    if (!draggable) return;
    e.dataTransfer.setData('text/plain', order.id);
    e.dataTransfer.effectAllowed = 'move';
    onDragStart?.(order);
  };

  const handleDragEnd = () => {
    if (!draggable) return;
    onDragEnd?.();
  };

  // On wrap dans un div natif pour le drag&drop HTML5 :
  // motion.article expose un onDragStart Framer Motion incompatible avec la signature native DragEvent.
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ type: 'spring', damping: 24, stiffness: 280 }}
    >
    <article
      draggable={draggable}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      data-order-id={order.id}
      className={cn(
        'flex flex-col gap-3 rounded-xl border bg-bianco p-4 shadow-sm transition-shadow',
        draggable && 'cursor-grab active:cursor-grabbing',
        beingDragged && 'opacity-40',
        overSla
          ? 'border-rosso/40 ring-1 ring-rosso/20'
          : isHighlighted
            ? 'animate-pulse border-verde/50 shadow-verde ring-2 ring-verde/40'
            : 'border-grigio-200 hover:shadow-md',
      )}
    >
      {isHighlighted && (
        <div className="-mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-verde">
          <Sparkles className="h-3 w-3" aria-hidden />
          Nouvelle commande
        </div>
      )}
      <header className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-1.5">
          {draggable && (
            <GripVertical
              className="mt-1 h-3.5 w-3.5 shrink-0 text-grigio-300"
              aria-hidden
            />
          )}
          <button
            type="button"
            onClick={() => onOpenDetail?.(order)}
            className="min-w-0 text-left transition-colors hover:text-verde"
          >
            <p className="font-mono text-xs font-semibold text-verde">
              {formatOrderNumber(order)}
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-nero">
              {order.customerEmail}
            </p>
          </button>
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium',
            order.orderType === 'DELIVERY'
              ? 'bg-info-light text-info-dark'
              : 'bg-warning-light text-warning-dark',
          )}
        >
          <TypeIcon className="h-3 w-3" aria-hidden />
          {order.orderType === 'DELIVERY' ? 'Livraison' : 'À emporter'}
        </span>
      </header>

      {/* V7 : badge "Cash à encaisser" — la commande arrive en PAID
          (autorisée cuisine) mais l'argent n'est PAS encore perçu, le
          coursier/staff doit l'encaisser à la livraison/au retrait. */}
      {order.paymentMethod === 'CASH' && (
        <div
          className="flex items-center gap-1.5 rounded-md bg-warning-light px-2 py-1 text-[11px] font-semibold text-warning-dark"
          role="note"
        >
          <Wallet className="h-3.5 w-3.5" aria-hidden />
          Cash à encaisser à la livraison
        </div>
      )}

      <div className="rounded-lg bg-grigio-50 p-2.5">
        <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-grigio-400">
          {t('orders.kitchenItemsTitle')}
        </p>
        <ul className="space-y-1 text-sm text-nero">
          {order.lines.slice(0, 4).map((line) => (
            <li key={line.menuItemId} className="flex items-baseline justify-between gap-2">
              <span className="truncate">{line.name}</span>
              <span className="shrink-0 font-mono text-xs font-semibold text-verde">
                ×{line.quantity}
              </span>
            </li>
          ))}
          {order.lines.length > 4 && (
            <li className="text-xs text-grigio-500">+ {order.lines.length - 4} autres</li>
          )}
        </ul>
      </div>

      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 text-grigio-500">
          <Clock className={cn('h-3.5 w-3.5', overSla && 'text-rosso')} aria-hidden />
          <span className={cn(overSla && 'font-semibold text-rosso')}>
            {formatElapsed(elapsedMs)}
          </span>
        </span>
        <span className="flex items-center gap-2 text-grigio-500">
          <span>{totalQty} art.</span>
          <PriceTag cents={order.totalCents} currency={order.currency} className="text-xs" />
        </span>
      </div>

      {overSla && (
        <div className="flex items-center gap-1.5 rounded-md bg-rosso-light px-2 py-1 text-[11px] font-medium text-rosso-dark">
          <AlertTriangle className="h-3 w-3" aria-hidden />
          {t('orders.kitchenSlaWarning')} ({slaMinutes} min)
        </div>
      )}

      <div className="flex gap-2 pt-1">
        {nextStatus && nextLabel && (
          <Button
            variant="primary"
            size="sm"
            className="flex-1"
            loading={advancing}
            onClick={() => onAdvance(order, nextStatus)}
          >
            {nextLabel}
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        )}
        {onCancel && (
          <Button
            variant="ghost"
            size="sm"
            loading={cancelling}
            onClick={() => onCancel(order)}
            aria-label={t('orders.cancel')}
            title={t('orders.cancel')}
          >
            <Ban className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </article>
    </motion.div>
  );
}
