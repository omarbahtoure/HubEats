import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from '@/api/client';
import type {
  DeviceTokenResponse,
  NotificationPreferenceRequest,
  NotificationPreferenceResponse,
  NotificationResponse,
  TestPushRequest,
  TestPushResponse,
  UnreadCountResponse,
} from '@/api/types';

/** Enveloppe générique tolérée pour les retours paginés ou enveloppés du serveur */
interface ServerEnvelope<T> {
  content?: T[];
  data?: T[];
}

/** * Utilitaire interne sécurisé pour extraire un tableau propre,
 * que le serveur réponde un tableau brut ou un objet paginé.
 */
function extractArray<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object') {
    const obj = raw as ServerEnvelope<T>;
    if (Array.isArray(obj.content)) return obj.content;
    if (Array.isArray(obj.data)) return obj.data;
  }
  return [];
}

// ==========================================
// 🔔 INBOX & IN-APP USER NOTIFICATIONS
// ==========================================

/** Récupère l'inbox des notifications de l'utilisateur connecté (gère le format brut ou paginé) */
export async function listMyNotifications(size = 10): Promise<NotificationResponse[]> {
  const raw = await apiGet<unknown>(`/api/v1/notifications/me?page=0&size=${size}`);
  return extractArray<NotificationResponse>(raw);
}

/** Récupère le compteur exact des notifications non lues avec fallback défensif à 0 */
export async function getUnreadCount(): Promise<UnreadCountResponse> {
  const raw = await apiGet<unknown>('/api/v1/notifications/me/unread-count');

  if (raw && typeof raw === 'object' && 'count' in raw) {
    const c = (raw as { count: unknown }).count;
    return { count: typeof c === 'number' ? c : 0 };
  }

  return { count: 0 };
}

/** Passe le statut d'une notification à "lue" */
export async function markNotificationRead(id: string): Promise<void> {
  await apiPatch(`/api/v1/notifications/${id}/read`);
}

// ==========================================
// ⚙️ USER PREFERENCES
// ==========================================

/** Récupère les préférences de routage des notifications du user courant (Push, Email, In-App...) */
export function getMyPreferences(): Promise<NotificationPreferenceResponse> {
  return apiGet<NotificationPreferenceResponse>('/api/v1/notifications/preferences/me');
}

/** Met à jour les préférences de notification */
export function updateMyPreferences(
    body: NotificationPreferenceRequest,
): Promise<NotificationPreferenceResponse> {
  return apiPut<NotificationPreferenceResponse>('/api/v1/notifications/preferences/me', body);
}

// ==========================================
// 📱 PUSH DEVICES / PUSH TOKENS
// ==========================================

/** Liste les appareils et tokens FCM/APNS enregistrés pour le user connecté */
export async function listMyDevices(): Promise<DeviceTokenResponse[]> {
  const raw = await apiGet<unknown>('/api/v1/notifications/devices/me');
  return extractArray<DeviceTokenResponse>(raw);
}

/** Supprime un appareil (ex: déconnexion de l'application mobile pour invalider le push token) */
export function deleteMyDevice(id: string): Promise<void> {
  return apiDelete(`/api/v1/notifications/devices/${id}`);
}

// ==========================================
// 🛡️ ADMIN ACTIONS (Back-Office Administration)
// ==========================================

/** Envoie un push de test ciblé à un utilisateur spécifique */
export function sendTestPush(body: TestPushRequest): Promise<TestPushResponse> {
  return apiPost<TestPushResponse>('/api/v1/notifications/admin/test-push', body);
}

/** Diffuse une notification générale à un topic Firebase spécifique (ex: "all_clients", "riders_marrakech") */
export function broadcastToTopic(
    topic: string,
    body: { title: string; body: string; data?: Record<string, string> },
): Promise<TestPushResponse> {
  const qs = new URLSearchParams({ topic }).toString();
  return apiPost<TestPushResponse>(`/api/v1/notifications/admin/broadcast?${qs}`, body);
}

/** Enregistre manuellement un token device à un canal thématique (Topic) */
export function subscribeTokenToTopic(fcmToken: string, topic: string): Promise<void> {
  const qs = new URLSearchParams({ fcmToken, topic }).toString();
  return apiPost<void>(`/api/v1/notifications/admin/topics/subscribe?${qs}`);
}

/** Désabonne un token d'un canal thématique */
export function unsubscribeTokenFromTopic(fcmToken: string, topic: string): Promise<void> {
  const qs = new URLSearchParams({ fcmToken, topic }).toString();
  return apiPost<void>(`/api/v1/notifications/admin/topics/unsubscribe?${qs}`);
}
