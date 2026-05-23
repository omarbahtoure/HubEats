import { apiDelete, apiGet, apiPost, apiPut } from '@/api/client';
import type { SupplementRequest, SupplementResponse } from '@/api/types';

function toArray<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.content)) return obj.content as T[];
    if (Array.isArray(obj.data)) return obj.data as T[];
  }
  return [];
}

/** Catalogue complet des suppléments — public. */
export async function listSupplements(): Promise<SupplementResponse[]> {
  const raw = await apiGet<unknown>('/api/v1/menu/supplements');
  return toArray<SupplementResponse>(raw);
}

export function getSupplement(id: string): Promise<SupplementResponse> {
  return apiGet<SupplementResponse>(`/api/v1/menu/supplements/${id}`);
}

export function createSupplement(body: SupplementRequest): Promise<SupplementResponse> {
  return apiPost<SupplementResponse>('/api/v1/menu/supplements', body);
}

export function updateSupplement(
  id: string,
  body: SupplementRequest,
): Promise<SupplementResponse> {
  return apiPut<SupplementResponse>(`/api/v1/menu/supplements/${id}`, body);
}

export function deleteSupplement(id: string): Promise<void> {
  return apiDelete(`/api/v1/menu/supplements/${id}`);
}

/** Suppléments associés à un MenuItem donné — public. */
export async function listSupplementsForItem(itemId: string): Promise<SupplementResponse[]> {
  const raw = await apiGet<unknown>(`/api/v1/menu/items/${itemId}/supplements`);
  return toArray<SupplementResponse>(raw);
}

/** Lie un supplément à un item — STAFF/ADMIN+. */
export function linkSupplementToItem(itemId: string, supplementId: string): Promise<void> {
  return apiPost<void>(`/api/v1/menu/items/${itemId}/supplements/${supplementId}`);
}

/** Délie un supplément d'un item — STAFF/ADMIN+. */
export function unlinkSupplementFromItem(
  itemId: string,
  supplementId: string,
): Promise<void> {
  return apiDelete(`/api/v1/menu/items/${itemId}/supplements/${supplementId}`);
}
