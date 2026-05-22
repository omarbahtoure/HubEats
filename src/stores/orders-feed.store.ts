import { create } from 'zustand';
import { getOrder } from '@/api/orders';
import type {
  OrderResponse,
  OrderStatus,
  OrderStatusChangedEvent,
  PaymentValidatedEvent,
} from '@/api/types';

const HIGHLIGHT_MS = 6000;

/** Status considérés comme "fraîchement entrants" → mérite un highlight visuel + son. */
const FRESH_STATUSES: ReadonlySet<OrderStatus> = new Set(['CREATED', 'PAID', 'PENDING_PAYMENT']);

interface OrdersFeedState {
  orders: Record<string, OrderResponse>;
  /** IDs des commandes nouvellement entrées — utilisé pour l'effet glow + bip. */
  highlightedIds: string[];
  /** Compteur monotone : incrémenté chaque fois qu'une commande "fraîche" arrive. Utilisé pour déclencher le son. */
  freshOrderTick: number;

  upsert: (order: OrderResponse) => void;
  remove: (id: string) => void;
  fetchAndUpsert: (id: string) => Promise<void>;
  patchStatus: (id: string, status: OrderStatus) => void;
  handleWsMessage: (type: string, data: unknown) => void;
  list: () => OrderResponse[];

  markHighlighted: (id: string) => void;
  clearHighlight: (id: string) => void;
}

export const useOrdersFeedStore = create<OrdersFeedState>((set, get) => ({
  orders: {},
  highlightedIds: [],
  freshOrderTick: 0,

  upsert: (order) =>
    set((s) => {
      const wasNew = !s.orders[order.id];
      const isFresh = wasNew && FRESH_STATUSES.has(order.status);
      const next: Partial<OrdersFeedState> = {
        orders: { ...s.orders, [order.id]: order },
      };
      if (isFresh) {
        next.freshOrderTick = s.freshOrderTick + 1;
        // Déclenche le highlight de manière asynchrone pour éviter setState-in-setState
        setTimeout(() => get().markHighlighted(order.id), 0);
      }
      return next;
    }),

  remove: (id) =>
    set((s) => {
      const { [id]: _, ...rest } = s.orders;
      return { orders: rest };
    }),

  fetchAndUpsert: async (id) => {
    const order = await getOrder(id);
    get().upsert(order);
  },

  patchStatus: (id, status) =>
    set((s) => {
      const existing = s.orders[id];
      if (!existing) return s;
      return {
        orders: {
          ...s.orders,
          [id]: { ...existing, status },
        },
      };
    }),

  handleWsMessage: (type, data) => {
    if (type === 'order.status-changed') {
      const ev = data as OrderStatusChangedEvent;
      const existing = get().orders[ev.orderId];
      if (existing) {
        get().patchStatus(ev.orderId, ev.newStatus);
      } else {
        void get().fetchAndUpsert(ev.orderId);
      }
      return;
    }
    if (type === 'payment.validated') {
      const ev = data as PaymentValidatedEvent;
      void get().fetchAndUpsert(ev.orderId);
    }
  },

  list: () => {
    const orders = Object.values(get().orders);
    return orders.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  },

  markHighlighted: (id) => {
    const { highlightedIds } = get();
    if (highlightedIds.includes(id)) return;
    set({ highlightedIds: [...highlightedIds, id] });
    setTimeout(() => get().clearHighlight(id), HIGHLIGHT_MS);
  },

  clearHighlight: (id) =>
    set((s) => ({ highlightedIds: s.highlightedIds.filter((x) => x !== id) })),
}));
