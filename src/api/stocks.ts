import { apiClient, apiDelete, apiGet, apiPost, apiPut } from '@/api/client';
import type {
  MovementRequest,
  MovementType,
  Page,
  StockMovementResponse,
  StockRequest,
  StockResponse,
  StockType,
  StockUnit,
} from '@/api/types';

export interface ListStocksParams {
  type?: StockType;
  page?: number;
  size?: number;
  sort?: string;
}

export function listStocks(params: ListStocksParams = {}): Promise<Page<StockResponse>> {
  const search = new URLSearchParams();
  if (params.type) search.set('type', params.type);
  search.set('page', String(params.page ?? 0));
  search.set('size', String(params.size ?? 20));
  if (params.sort) search.set('sort', params.sort);
  return apiGet<Page<StockResponse>>(`/api/v1/admin/stocks?${search.toString()}`);
}

export function getStock(id: string): Promise<StockResponse> {
  return apiGet<StockResponse>(`/api/v1/admin/stocks/${id}`);
}

export function listLowStockAlerts(): Promise<StockResponse[]> {
  return apiGet<StockResponse[]>('/api/v1/admin/stocks/alerts/low-stock').then(
    (raw) => (Array.isArray(raw) ? raw : []),
  );
}

export function createStock(body: StockRequest): Promise<StockResponse> {
  return apiPost<StockResponse>('/api/v1/admin/stocks', body);
}

export function updateStock(id: string, body: StockRequest): Promise<StockResponse> {
  return apiPut<StockResponse>(`/api/v1/admin/stocks/${id}`, body);
}

export function deleteStock(id: string): Promise<void> {
  return apiDelete(`/api/v1/admin/stocks/${id}`);
}

export function createMovement(
  stockId: string,
  body: MovementRequest,
): Promise<StockMovementResponse> {
  return apiPost<StockMovementResponse>(
    `/api/v1/admin/stocks/${stockId}/movements`,
    body,
  );
}

export interface ListMovementsParams {
  page?: number;
  size?: number;
}

export function listMovements(
  stockId: string,
  params: ListMovementsParams = {},
): Promise<Page<StockMovementResponse>> {
  const search = new URLSearchParams();
  search.set('page', String(params.page ?? 0));
  search.set('size', String(params.size ?? 20));
  return apiGet<Page<StockMovementResponse>>(
    `/api/v1/admin/stocks/${stockId}/movements?${search.toString()}`,
  );
}

export async function exportStocksCsv(type?: StockType): Promise<Blob> {
  const qs = type ? `?type=${type}` : '';
  const { data } = await apiClient.get<Blob>(`/api/v1/admin/stocks/export${qs}`, {
    responseType: 'blob',
  });
  return data;
}

// ===== Constants partagées =====

export const STOCK_TYPES: StockType[] = ['RAW_MATERIAL', 'FINISHED_PRODUCT'];

export const STOCK_UNITS: { value: StockUnit; label: string }[] = [
  { value: 'KG', label: 'kg' },
  { value: 'GRAM', label: 'g' },
  { value: 'LITER', label: 'L' },
  { value: 'ML', label: 'mL' },
  { value: 'UNIT', label: 'unité' },
  { value: 'PIECE', label: 'pièce' },
];

export const MOVEMENT_TYPES: { value: MovementType; label: string }[] = [
  { value: 'IN', label: 'Entrée (réception)' },
  { value: 'OUT', label: 'Sortie (consommation)' },
  { value: 'ADJUSTMENT', label: 'Ajustement (inventaire)' },
  { value: 'WASTE', label: 'Perte / casse' },
];

export function unitLabel(unit: StockUnit): string {
  return STOCK_UNITS.find((u) => u.value === unit)?.label ?? unit.toLowerCase();
}
