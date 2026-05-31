import { useState, type DragEvent } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ChefHat, Flame, CircleCheck } from '@/lib/lucide-custom';
import { OrderKitchenCard } from '@/components/orders/OrderKitchenCard';
import { cn } from '@/lib/cn';
import { t } from '@/i18n';
import { getAllowedNextStatuses } from '@/lib/order-transitions';
import type { OrderResponse, OrderStatus } from '@/api/types';

interface KitchenViewProps {
  orders: OrderResponse[];
  /** Si false, on n'autorise pas le drag&drop (rôle insuffisant). */
  canTransition?: boolean;
  onAdvance: (order: OrderResponse, target: OrderStatus) => void;
  onCancel?: (order: OrderResponse) => void;
  onOpenDetail?: (order: OrderResponse) => void;
  advancingId?: string | null;
  cancellingId?: string | null;
}

interface ColumnDef {
  status: Extract<OrderStatus, 'PAID' | 'PREPARING' | 'READY'>;
  titleKey: 'orders.kitchenPaidCol' | 'orders.kitchenPreparingCol' | 'orders.kitchenReadyCol';
  descKey:
    | 'orders.kitchenPaidDesc'
    | 'orders.kitchenPreparingDesc'
    | 'orders.kitchenReadyDesc';
  Icon: typeof ChefHat;
  next: Extract<OrderStatus, 'PREPARING' | 'READY' | 'DELIVERED'> | null;
  accent: string;
  iconBg: string;
  dropAccent: string;
}

const COLUMNS: ColumnDef[] = [
  {
    status: 'PAID',
    titleKey: 'orders.kitchenPaidCol',
    descKey: 'orders.kitchenPaidDesc',
    Icon: ChefHat,
    next: 'PREPARING',
    accent: 'border-info/40 bg-info-light/30',
    iconBg: 'bg-info-light text-info-dark',
    dropAccent: 'ring-2 ring-info ring-offset-2 bg-info-light/60',
  },
  {
    status: 'PREPARING',
    titleKey: 'orders.kitchenPreparingCol',
    descKey: 'orders.kitchenPreparingDesc',
    Icon: Flame,
    next: 'READY',
    accent: 'border-warning/40 bg-warning-light/40',
    iconBg: 'bg-warning-light text-warning-dark',
    dropAccent: 'ring-2 ring-warning ring-offset-2 bg-warning-light/70',
  },
  {
    status: 'READY',
    titleKey: 'orders.kitchenReadyCol',
    descKey: 'orders.kitchenReadyDesc',
    Icon: CircleCheck,
    next: null,
    accent: 'border-verde/40 bg-verde-light/40',
    iconBg: 'bg-verde-light text-verde-dark',
    dropAccent: 'ring-2 ring-verde ring-offset-2 bg-verde-light/70',
  },
];

export function KitchenView({
  orders,
  canTransition = true,
  onAdvance,
  onCancel,
  onOpenDetail,
  advancingId,
  cancellingId,
}: KitchenViewProps) {
  const [draggedOrder, setDraggedOrder] = useState<OrderResponse | null>(null);
  const [dropTargetStatus, setDropTargetStatus] = useState<OrderStatus | null>(null);

  const byStatus = COLUMNS.reduce<Record<string, OrderResponse[]>>((acc, col) => {
    acc[col.status] = orders.filter((o) => o.status === col.status);
    return acc;
  }, {});

  /** True si la colonne accepte un drop depuis l'order actuellement draggé. */
  const canDrop = (col: ColumnDef): boolean => {
    if (!canTransition || !draggedOrder || !col.next) return false;
    if (draggedOrder.status === col.status) return false;
    return getAllowedNextStatuses(draggedOrder.status, draggedOrder.orderType).includes(col.next);
  };

  const handleDragOver = (e: DragEvent<HTMLElement>, col: ColumnDef) => {
    if (!canDrop(col)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dropTargetStatus !== col.status) setDropTargetStatus(col.status);
  };

  const handleDragLeave = (e: DragEvent<HTMLElement>) => {
    // Évite le flicker quand on passe sur les enfants : ne reset que si on quitte vraiment la zone
    const related = e.relatedTarget as HTMLElement | null;
    if (related && (e.currentTarget as HTMLElement).contains(related)) return;
    setDropTargetStatus(null);
  };

  const handleDrop = (e: DragEvent<HTMLElement>, col: ColumnDef) => {
    e.preventDefault();
    setDropTargetStatus(null);
    const id = e.dataTransfer.getData('text/plain');
    setDraggedOrder(null);
    if (!id || !col.next) return;
    const order = orders.find((o) => o.id === id);
    if (!order) return;
    if (order.status === col.status) return;
    if (!getAllowedNextStatuses(order.status, order.orderType).includes(col.next)) return;
    onAdvance(order, col.next);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {COLUMNS.map((col) => {
        const items = byStatus[col.status] ?? [];
        const isDropTarget = dropTargetStatus === col.status && canDrop(col);
        return (
          <section
            key={col.status}
            onDragOver={(e) => handleDragOver(e, col)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, col)}
            className={cn(
              'flex max-h-[calc(100vh-280px)] min-h-[360px] flex-col rounded-xl border bg-bianco-soft transition-shadow',
              col.accent,
              isDropTarget && col.dropAccent,
            )}
            aria-label={t(col.titleKey)}
          >
            <header className="flex items-center gap-3 border-b border-grigio-200/70 bg-bianco/70 px-4 py-3 backdrop-blur-sm">
              <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg', col.iconBg)}>
                <col.Icon className="h-4 w-4" aria-hidden />
              </div>
              <div className="flex-1">
                <h3 className="font-display text-sm font-semibold text-nero">
                  {t(col.titleKey)}
                </h3>
                <p className="text-[11px] text-grigio-500">{t(col.descKey)}</p>
              </div>
              <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-nero px-2 text-xs font-bold text-bianco">
                {items.length}
              </span>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto p-3">
              <AnimatePresence mode="popLayout">
                {items.length === 0 ? (
                  <p className="py-10 text-center text-xs text-grigio-400">
                    {isDropTarget
                      ? 'Déposer ici pour déplacer'
                      : t('orders.kitchenEmptyCol')}
                  </p>
                ) : (
                  items.map((order) => {
                    // V7 : pour les TAKEAWAY en READY, on offre un bouton
                    // "Récupérée par le client" (READY → DELIVERED) pour
                    // sortir la carte de la queue cuisine. Pour DELIVERY,
                    // READY reste terminal en cuisine (le coursier prend
                    // le relais via delivery-service).
                    const perOrderNext =
                      col.next ??
                      (col.status === 'READY' && order.orderType === 'TAKEAWAY'
                        ? 'DELIVERED' as const
                        : null);
                    return (
                    <OrderKitchenCard
                      key={order.id}
                      order={order}
                      nextStatus={perOrderNext}
                      draggable={canTransition && !!col.next}
                      beingDragged={draggedOrder?.id === order.id}
                      onAdvance={onAdvance}
                      onCancel={onCancel}
                      onOpenDetail={onOpenDetail}
                      onDragStart={(o) => setDraggedOrder(o)}
                      onDragEnd={() => {
                        setDraggedOrder(null);
                        setDropTargetStatus(null);
                      }}
                      advancing={advancingId === order.id}
                      cancelling={cancellingId === order.id}
                    />
                    );
                  })
                )}
              </AnimatePresence>
            </div>
          </section>
        );
      })}
    </div>
  );
}
