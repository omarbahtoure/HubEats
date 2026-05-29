import { apiClient, apiGet, apiPost } from '@/api/client';
import { getOrderNumber } from '@/lib/order-numbering';
import type {
  CancelOrderRequest,
  ChangeStatusRequest,
  OrderResponse,
  OrderStatsSummary,
  OrderStatus,
  OrderStatusCount,
  OrderType,
} from '@/api/types';

export function getOrder(id: string): Promise<OrderResponse> {
  return apiGet<OrderResponse>(`/api/v1/orders/${id}`);
}

/**
 * Liste les commandes récentes côté back-office (pagination basique).
 * Tolère les 3 formats de réponse usuels du BFF : array nu, `{content}`,
 * ou `{data}`.
 */
export async function listRecentOrders(params?: {
  page?: number;
  size?: number;
}): Promise<OrderResponse[]> {
  const search = new URLSearchParams();
  search.set('page', String(params?.page ?? 0));
  search.set('size', String(params?.size ?? 100));
  const raw = await apiGet<unknown>(`/api/v1/orders?${search.toString()}`);
  if (Array.isArray(raw)) return raw as OrderResponse[];
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.content)) return obj.content as OrderResponse[];
    if (Array.isArray(obj.data)) return obj.data as OrderResponse[];
  }
  return [];
}

export function changeOrderStatus(id: string, status: OrderStatus): Promise<OrderResponse> {
  return apiPost<OrderResponse>(`/api/v1/orders/${id}/status`, { status } satisfies ChangeStatusRequest);
}

export function cancelOrder(id: string, reason?: string): Promise<OrderResponse> {
  return apiPost<OrderResponse>(`/api/v1/orders/${id}/cancel`, {
    reason,
  } satisfies CancelOrderRequest);
}

export function getStatsSummary(): Promise<OrderStatsSummary> {
  return apiGet<OrderStatsSummary>('/api/v1/orders/stats/summary');
}

const VALID_ORDER_STATUSES: ReadonlySet<OrderStatus> = new Set<OrderStatus>([
  'CREATED',
  'PENDING_PAYMENT',
  'PAID',
  'PREPARING',
  'READY',
  'DELIVERED',
  'CANCELLED',
]);

function isValidStatus(s: string): s is OrderStatus {
  return VALID_ORDER_STATUSES.has(s as OrderStatus);
}

/**
 * Normalise la réponse `by-status` :
 *  - tableau natif `[{ status, count }]` (cas idéal)
 *  - objet Java Map sérialisé `{ CREATED: 12, PAID: 3, ... }`
 *  - wrapper `{ data: [...] }` / `{ content: [...] }`
 *  - rejette les clés génériques (`total`, `byType`, etc.) qui ne sont pas des OrderStatus.
 */
export async function getOrdersByStatus(): Promise<OrderStatusCount[]> {
  const raw = await apiGet<unknown>('/api/v1/orders/stats/by-status');
  return normalizeStatusCounts(raw);
}

function normalizeStatusCounts(raw: unknown): OrderStatusCount[] {
  if (Array.isArray(raw)) {
    return raw
      .filter(
        (e): e is { status: string; count: number } =>
          e != null &&
          typeof e === 'object' &&
          'status' in e &&
          'count' in e &&
          typeof (e as { status: unknown }).status === 'string' &&
          typeof (e as { count: unknown }).count === 'number',
      )
      .filter((e) => isValidStatus(e.status))
      .map((e) => ({ status: e.status as OrderStatus, count: e.count }));
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.data)) return normalizeStatusCounts(obj.data);
    if (Array.isArray(obj.content)) return normalizeStatusCounts(obj.content);
    // Map { CREATED: 12, PAID: 3 } — on filtre `total` et autres clés génériques
    return Object.entries(obj)
      .filter(([k, v]) => typeof v === 'number' && isValidStatus(k))
      .map(([status, count]) => ({
        status: status as OrderStatus,
        count: count as number,
      }));
  }
  return [];
}

export interface ExportOrdersParams {
  fromDate?: string;
  toDate?: string;
  status?: OrderStatus;
}

export async function exportOrdersCsv(params: ExportOrdersParams): Promise<Blob> {
  const search = new URLSearchParams();
  if (params.fromDate) search.set('fromDate', params.fromDate);
  if (params.toDate) search.set('toDate', params.toDate);
  if (params.status) search.set('status', params.status);
  const qs = search.toString();
  const { data } = await apiClient.get<Blob>(`/api/v1/admin/orders/export${qs ? `?${qs}` : ''}`, {
    responseType: 'blob',
  });
  return data;
}

export type OrderSort = 'dateDesc' | 'dateAsc' | 'totalDesc' | 'totalAsc';
export type DatePreset = 'all' | 'today' | '7d' | '30d';

export type OrderFilters = {
  status?: OrderStatus | 'ALL';
  orderType?: OrderType | 'ALL';
  search?: string;
  datePreset?: DatePreset;
  amountMinCents?: number;
  amountMaxCents?: number;
  sort?: OrderSort;
};

function getDateRangeStart(preset: DatePreset): number | null {
  const now = new Date();
  switch (preset) {
    case 'today': {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      return start.getTime();
    }
    case '7d':
      return now.getTime() - 7 * 24 * 3600 * 1000;
    case '30d':
      return now.getTime() - 30 * 24 * 3600 * 1000;
    case 'all':
    default:
      return null;
  }
}

export function filterOrders(orders: OrderResponse[], filters: OrderFilters): OrderResponse[] {
  const since = filters.datePreset ? getDateRangeStart(filters.datePreset) : null;
  const minCents = filters.amountMinCents;
  const maxCents = filters.amountMaxCents;
  const sort = filters.sort ?? 'dateDesc';

  return orders
    .filter((o) => {
      if (filters.status && filters.status !== 'ALL' && o.status !== filters.status) return false;
      if (filters.orderType && filters.orderType !== 'ALL' && o.orderType !== filters.orderType)
        return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        // Extrait les chiffres de la query pour matcher le N° séquentiel
        // (ex: "N°42", "n42", "#0042", "42" → on cherche "42")
        const numericPart = q.replace(/[^0-9]/g, '');
        // Numéro serveur uniquement (V6) — null si le back ne l'a pas
        // fourni : dans ce cas pas de match numérique (on n'invente rien).
        const n = getOrderNumber(o);
        const orderNum = n == null ? '' : String(n);
        const orderNumPadded = n == null ? '' : orderNum.padStart(4, '0');

        const matchesNumber =
          n != null &&
          numericPart.length > 0 &&
          (orderNum === numericPart ||
            orderNumPadded === numericPart ||
            orderNum.startsWith(numericPart) ||
            orderNumPadded.startsWith(numericPart));

        const matches =
          matchesNumber ||
          o.id.toLowerCase().includes(q) ||
          o.customerEmail.toLowerCase().includes(q) ||
          (o.deliveryAddress ?? '').toLowerCase().includes(q) ||
          o.lines.some((l) => l.name.toLowerCase().includes(q));
        if (!matches) return false;
      }
      if (since != null) {
        const ts = new Date(o.createdAt).getTime();
        if (ts < since) return false;
      }
      if (minCents != null && o.totalCents < minCents) return false;
      if (maxCents != null && o.totalCents > maxCents) return false;
      return true;
    })
    .sort((a, b) => {
      switch (sort) {
        case 'dateAsc':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'totalDesc':
          return b.totalCents - a.totalCents;
        case 'totalAsc':
          return a.totalCents - b.totalCents;
        case 'dateDesc':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
}
