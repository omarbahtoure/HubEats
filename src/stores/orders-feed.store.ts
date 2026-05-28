import { create } from 'zustand';
import { getOrder } from '@/api/orders';
import type {
  OrderCreatedEvent,
  OrderResponse,
  OrderStatus,
  OrderStatusChangedEvent,
  PaymentValidatedEvent,
  DeliveryStatusChangedEvent,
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
  /**
   * Hydrate le store avec une liste d'orders (typiquement au bootstrap de
   * la page Orders). N'incrémente PAS le `freshOrderTick` pour éviter
   * de jouer le son pour les orders qui existaient déjà.
   */
  bulkUpsert: (orders: OrderResponse[]) => void;
  remove: (id: string) => void;
  fetchAndUpsert: (id: string) => Promise<void>;
  patchStatus: (id: string, status: OrderStatus) => void;
  handleWsMessage: (type: string, data: unknown) => void;
  list: () => OrderResponse[];

  markHighlighted: (id: string) => void;
  clearHighlight: (id: string) => void;

  /** Mode démo : injecte une commande factice pour vérifier le flux toast+son. */
  simulateNewOrder: () => void;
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

  bulkUpsert: (orders) =>
    set((s) => {
      const merged = { ...s.orders };
      for (const o of orders) {
        merged[o.id] = o;
      }
      return { orders: merged };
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
    if (type === 'order.created' || type === 'order.new') {
      // Nouvelle commande créée par un client mobile → fetch détails + push
      const ev = data as Partial<OrderCreatedEvent> & { orderId?: string; id?: string };
      const orderId = ev.orderId ?? ev.id;
      if (orderId) {
        void get().fetchAndUpsert(orderId);
      }
      return;
    }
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
      return;
    }
    if (type === 'delivery.status-changed') {
      // Quand un livreur prend en charge / livre la commande, le back met à
      // jour le statut de la commande (READY → DELIVERED). On resync pour
      // que la carte disparaisse de la colonne "Prêtes" du kanban.
      const ev = data as DeliveryStatusChangedEvent;
      if (ev?.orderId) {
        void get().fetchAndUpsert(ev.orderId);
      }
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

  simulateNewOrder: () => {
    const fakeId =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `sim-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const fakeOrder: OrderResponse = {
      id: fakeId,
      orderNumber: null,
      customerEmail: 'demo@hubeats.test',
      status: 'PAID', // status "fresh" → déclenche le tick + le son + le toast
      orderType: Math.random() > 0.5 ? 'DELIVERY' : 'TAKEAWAY',
      totalCents: 12500 + Math.round(Math.random() * 20000),
      currency: 'MAD',
      deliveryAddress: 'Démo — 12 Rue Mohammed V, Casablanca',
      deliveryAddressLat: null,
      deliveryAddressLng: null,
      lines: [
        {
          menuItemId: 'sim-item-1',
          name: 'Pizza Margherita',
          unitPriceCents: 7500,
          quantity: 1,
        },
        {
          menuItemId: 'sim-item-2',
          name: 'Coca Cola',
          unitPriceCents: 2500,
          quantity: 2,
        },
      ],
      createdAt: new Date().toISOString(),
    };
    get().upsert(fakeOrder);
  },
}));
