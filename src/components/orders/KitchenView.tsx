import { useState, type DragEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Radar, CheckCircle, Scooter } from '@/lib/lucide-custom';
import { OrderKitchenCard } from '@/components/orders/OrderKitchenCard';
import { cn } from '@/lib/cn';
import { t } from '@/i18n';
import { getAllowedNextStatuses } from '@/lib/order-transitions';
import type { OrderResponse, OrderStatus } from '@/api/types';

interface KitchenViewProps {
  orders: OrderResponse[];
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
  descKey: 'orders.kitchenPaidDesc' | 'orders.kitchenPreparingDesc' | 'orders.kitchenReadyDesc';
  Icon: React.ElementType;
  next: Extract<OrderStatus, 'PREPARING' | 'READY'> | null;
  accent: string;
  iconColor: string;
  dropAccent: string;
}

// Combo d'icônes adaptatif et isolé pour éviter les bugs sur ton PNG custom
const ReadyIconCombo = ({ className, ...props }: any) => {
  // Détecte dynamiquement si on est dans l'en-tête (h-7) ou dans l'état vide (h-10)
  const isLarge = className?.includes('h-10');

  return (
      <div className="flex items-center -space-x-1.5">
        {/* Le CheckCircle (SVG) hérite proprement des styles de la colonne */}
        <CheckCircle className={className} {...props} />
        {/* Le Scooter (PNG) gère sa propre taille sans subir les styles SVG (fill-transparent, etc.) */}
        <Scooter
            className={cn(
                isLarge
                    ? "h-7 w-7 opacity-40 translate-y-1"
                    : "h-5 w-5 opacity-80 translate-y-0.5"
            )}
            aria-hidden
        />
      </div>
  );
};

const COLUMNS: ColumnDef[] = [
  {
    status: 'PAID',
    titleKey: 'orders.kitchenPaidCol',
    descKey: 'orders.kitchenPaidDesc',
    Icon: Play,
    next: 'PREPARING',
    accent: 'border-t-[3px] border-t-info border-x border-b border-grigio-200/40 bg-bianco-soft',
    iconColor: 'text-info',
    dropAccent: 'border-dashed border-[2px] border-info bg-info/[0.03] shadow-md',
  },
  {
    status: 'PREPARING',
    titleKey: 'orders.kitchenPreparingCol',
    descKey: 'orders.kitchenPreparingDesc',
    Icon: Radar,
    next: 'READY',
    accent: 'border-t-[3px] border-t-warning border-x border-b border-grigio-200/40 bg-bianco-soft',
    iconColor: 'text-warning',
    dropAccent: 'border-dashed border-[2px] border-warning bg-warning/[0.03] shadow-md',
  },
  {
    status: 'READY',
    titleKey: 'orders.kitchenReadyCol',
    descKey: 'orders.kitchenReadyDesc',
    Icon: ReadyIconCombo,
    next: null,
    accent: 'border-t-[3px] border-t-verde border-x border-b border-grigio-200/40 bg-bianco-soft',
    iconColor: 'text-verde',
    dropAccent: 'border-dashed border-[2px] border-verde bg-verde/[0.03] shadow-md',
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

  const canDrop = (col: ColumnDef): boolean => {
    if (!canTransition || !draggedOrder || !col.next) return false;
    if (draggedOrder.status === col.status) return false;
    return getAllowedNextStatuses(draggedOrder.status).includes(col.next);
  };

  const handleDragOver = (e: DragEvent<HTMLElement>, col: ColumnDef) => {
    if (!canDrop(col)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dropTargetStatus !== col.status) setDropTargetStatus(col.status);
  };

  const handleDragLeave = (e: DragEvent<HTMLElement>) => {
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
    if (!getAllowedNextStatuses(order.status).includes(col.next)) return;
    onAdvance(order, col.next);
  };

  return (
      <div className="grid gap-6 lg:grid-cols-3 p-2">
        {COLUMNS.map((col) => {
          const items = byStatus[col.status] ?? [];
          const isDropTarget = dropTargetStatus === col.status && canDrop(col);

          return (
              <motion.section
                  layout
                  key={col.status}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: isDropTarget ? 1.02 : 1
                  }}
                  transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  onDragOver={(e) => handleDragOver(e as unknown as DragEvent<HTMLElement>, col)}
                  onDragLeave={(e) => handleDragLeave(e as unknown as DragEvent<HTMLElement>)}
                  onDrop={(e) => handleDrop(e as unknown as DragEvent<HTMLElement>, col)}
                  className={cn(
                      'flex max-h-[calc(100vh-280px)] min-h-[360px] flex-col rounded-2xl will-change-transform',
                      !isDropTarget && col.accent,
                      isDropTarget ? col.dropAccent : 'border-solid'
                  )}
                  aria-label={t(col.titleKey)}
              >
                <header className="flex items-center gap-4 bg-transparent px-5 py-4">
                  <motion.div
                      animate={{ rotate: isDropTarget ? [0, -10, 10, 0] : 0 }}
                      transition={{ duration: 0.4, ease: "easeInOut" }}
                      className={cn("flex items-center justify-center", col.iconColor)}
                  >
                    <col.Icon className="h-7 w-7 stroke-[2.5px] fill-transparent" aria-hidden />
                  </motion.div>

                  <div className="flex-1">
                    <h3 className="font-display text-base font-bold tracking-tight text-nero">
                      {t(col.titleKey)}
                    </h3>
                    <p className="text-xs font-medium text-grigio-400 mt-0.5">{t(col.descKey)}</p>
                  </div>

                  <motion.span
                      key={items.length}
                      initial={{ scale: 1.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="flex h-7 min-w-[28px] items-center justify-center rounded-full bg-grigio-100 px-2.5 text-xs font-bold text-nero shadow-sm ring-1 ring-grigio-200/50"
                  >
                    {items.length}
                  </motion.span>
                </header>

                <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-4 scrollbar-thin scrollbar-thumb-grigio-200">
                  <AnimatePresence mode="popLayout">
                    {items.length === 0 ? (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 0.6 }}
                            exit={{ opacity: 0 }}
                            className="flex h-full flex-col items-center justify-center py-10"
                        >
                          <col.Icon className="h-10 w-10 text-grigio-300 mb-3 stroke-[1.5px] fill-transparent" />
                          <p className="text-center text-sm font-medium text-grigio-500">
                            {isDropTarget
                                ? 'Relâche pour lancer !'
                                : t('orders.kitchenEmptyCol')}
                          </p>
                        </motion.div>
                    ) : (
                        items.map((order) => (
                            <motion.div
                                layoutId={order.id}
                                key={order.id}
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={{ type: "spring", stiffness: 350, damping: 25 }}
                            >
                              <OrderKitchenCard
                                  order={order}
                                  nextStatus={col.next}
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
                            </motion.div>
                        ))
                    )}
                  </AnimatePresence>
                </div>
              </motion.section>
          );
        })}
      </div>
  );
}
