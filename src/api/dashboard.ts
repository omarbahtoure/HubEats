import { apiGet } from '@/api/client';
import type { DailyRevenuePoint, DashboardResponse, TopItemPoint } from '@/api/types';

export function getDashboard(): Promise<DashboardResponse> {
  return apiGet<DashboardResponse>('/api/v1/admin/dashboard');
}

/** Force un tableau (gère `[]`, `{ data: [...] }`, `{ content: [...] }`, ou null). */
function toArray<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as T[];
    if (Array.isArray(obj.content)) return obj.content as T[];
  }
  return [];
}

export async function getDailyRevenue(days = 30): Promise<DailyRevenuePoint[]> {
  const raw = await apiGet<unknown>(`/api/v1/orders/stats/daily?days=${days}`);
  return toArray<DailyRevenuePoint>(raw);
}

export async function getTopItems(limit = 10): Promise<TopItemPoint[]> {
  const raw = await apiGet<unknown>(`/api/v1/orders/stats/top-items?limit=${limit}`);
  return toArray<TopItemPoint>(raw);
}
