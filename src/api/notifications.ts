import { apiGet, apiPatch, apiPut } from '@/api/client';
import type {
  NotificationPreferenceRequest,
  NotificationPreferenceResponse,
  NotificationResponse,
  UnreadCountResponse,
} from '@/api/types';

function toArray<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.content)) return obj.content as T[];
    if (Array.isArray(obj.data)) return obj.data as T[];
  }
  return [];
}

/** Inbox in-app du user courant. Tolère `[]` direct ou `Page<T>`. */
export async function listMyNotifications(size = 10): Promise<NotificationResponse[]> {
  const raw = await apiGet<unknown>(`/api/v1/notifications/me?page=0&size=${size}`);
  return toArray<NotificationResponse>(raw);
}

export async function getUnreadCount(): Promise<UnreadCountResponse> {
  const raw = await apiGet<unknown>('/api/v1/notifications/me/unread-count');
  if (raw && typeof raw === 'object' && 'count' in raw) {
    const c = (raw as { count: unknown }).count;
    return { count: typeof c === 'number' ? c : 0 };
  }
  return { count: 0 };
}

export async function markNotificationRead(id: string): Promise<void> {
  await apiPatch(`/api/v1/notifications/${id}/read`);
}

export function getMyPreferences(): Promise<NotificationPreferenceResponse> {
  return apiGet<NotificationPreferenceResponse>('/api/v1/notifications/preferences/me');
}

export function updateMyPreferences(
  body: NotificationPreferenceRequest,
): Promise<NotificationPreferenceResponse> {
  return apiPut<NotificationPreferenceResponse>(
    '/api/v1/notifications/preferences/me',
    body,
  );
}
