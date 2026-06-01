import { create } from 'zustand';
import { getOrder } from '@/api/orders';
import type {
  OrderCreatedEvent,
  OrderResponse,
  OrderStatus,
  OrderStatusChangedEvent,
  PaymentValidatedEvent,
  DeliveryStatusChangedEvent,
  DeliveryStatus,
} from '@/api/types';

/** Whitelist de validation pour les statuts livraison venant du WS. */
const DELIVERY_STATUSES: ReadonlySet<DeliveryStatus> = new Set([
  'DISPATCHED',
  'PICKED_UP',
  'IN_TRANSIT',
  'DELIVERED',
  'CANCELLED',
]);

function extractDeliveryStatus(ev: DeliveryStatusChangedEvent): DeliveryStatus | null {
  const raw = ev.newStatus ?? ev.deliveryStatus ?? ev.status;
  if (typeof raw === 'string' && (DELIVERY_STATUSES as ReadonlySet<string>).has(raw)) {
    return raw as DeliveryStatus;
  }
  return null;
}

const HIGHLIGHT_MS = 6000;

/** Status considérés comme "fraîchement entrants" → mérite un highlight visuel + son. */
const FRESH_STATUSES: ReadonlySet<OrderStatus> = new Set(['CREATED', 'PAID', 'PENDING_PAYMENT']);

interface OrdersFeedState {
  orders: Record<string, OrderResponse>;
  /**
   * Dernier statut livraison connu pour chaque commande.
   * Le back ne modifie pas `OrderResponse.status` au pickup (PICKED_UP /
   * IN_TRANSIT) : ces transitions n'existent que sur le delivery-service.
   * On les mémorise ici pour pouvoir filtrer la file kanban dès que le
   * livreur récupère la commande.
   */
  deliveryStatuses: Record<string, DeliveryStatus>;
  /** IDs des commandes nouvellement entrées ,  utilisé pour l'effet glow + bip. */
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
  patchDeliveryStatus: (orderId: string, deliveryStatus: DeliveryStatus) => void;
  handleWsMessage: (type: string, data: unknown) => void;
  list: () => OrderResponse[];

  markHighlighted: (id: string) => void;
  clearHighlight: (id: string) => void;

  /** Mode démo : injecte une commande factice pour vérifier le flux toast+son. */
  simulateNewOrder: () => void;
}

export const useOrdersFeedStore = create<OrdersFeedState>((set, get) => ({
  orders: {},
  deliveryStatuses: {},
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
      const { [id]: __, ...restDeliveries } = s.deliveryStatuses;
      return { orders: rest, deliveryStatuses: restDeliveries };
    }),

  patchDeliveryStatus: (orderId, deliveryStatus) =>
    set((s) => {
      if (s.deliveryStatuses[orderId] === deliveryStatus) return s;
      return {
        deliveryStatuses: { ...s.deliveryStatuses, [orderId]: deliveryStatus },
      };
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
      // Le back n'avance le statut commande qu'au DELIVERED final. Les étapes
      // intermédiaires (PICKED_UP, IN_TRANSIT) ne touchent QUE le statut
      // livraison ,  on les mémorise ici pour que la file kanban puisse les
      // exclure dès le pickup.
      const ev = data as DeliveryStatusChangedEvent;
      if (!ev?.orderId) return;
      const deliveryStatus = extractDeliveryStatus(ev);
      if (deliveryStatus) {
        get().patchDeliveryStatus(ev.orderId, deliveryStatus);
      }
      // En parallèle, on refetch : si le statut commande a changé (READY →
      // DELIVERED côté DELIVERED, ou autre transition côté back), on récupère
      // la valeur canonique.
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
      deliveryAddress: 'Démo ,  12 Rue Mohammed V, Casablanca',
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
