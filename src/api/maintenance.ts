import { apiGet, apiPost } from '@/api/client';
import type {
  FeatureFlagResponse,
  MaintenanceFlagResponse,
} from '@/api/types';

/**
 * Liste les flags maintenance.* (un par microservice).
 * Le BFF peut renvoyer :
 *  - tableau natif `MaintenanceFlagResponse[]`
 *  - tableau de `FeatureFlagResponse` (génériques) avec préfixe `maintenance.`
 *  - objet Map { "maintenance.ordering": true, ... }
 * On normalise dans les 3 cas.
 */
export async function fetchMaintenanceFlags(): Promise<MaintenanceFlagResponse[]> {
  const raw = await apiGet<unknown>('/api/v1/admin/maintenance');
  return normalize(raw);
}

export async function enableMaintenance(
  serviceName: string,
): Promise<MaintenanceFlagResponse> {
  const raw = await apiPost<unknown>(
    `/api/v1/admin/maintenance/${encodeURIComponent(serviceName)}/enable`,
  );
  return normalizeOne(raw, serviceName, true);
}

export async function disableMaintenance(
  serviceName: string,
): Promise<MaintenanceFlagResponse> {
  const raw = await apiPost<unknown>(
    `/api/v1/admin/maintenance/${encodeURIComponent(serviceName)}/disable`,
  );
  return normalizeOne(raw, serviceName, false);
}

export async function getMaintenanceState(
  serviceName: string,
): Promise<MaintenanceFlagResponse> {
  const raw = await apiGet<unknown>(
    `/api/v1/admin/maintenance/${encodeURIComponent(serviceName)}`,
  );
  return normalizeOne(raw, serviceName);
}

/** Services connus du projet HubEats (utilisés pour pré-afficher les rows même si le back ne les liste pas). */
export const KNOWN_SERVICES = [
  'identity',
  'catalog',
  'ordering',
  'payment',
  'delivery',
  'notification',
  'stock',
  'expense',
  'platform-admin',
  'realtime-gateway',
  'api-gateway',
] as const;

export type KnownServiceName = (typeof KNOWN_SERVICES)[number];

// ----------------- helpers -----------------

function stripPrefix(flagName: string): string {
  return flagName.startsWith('maintenance.') ? flagName.slice('maintenance.'.length) : flagName;
}

function isFeatureFlag(o: unknown): o is FeatureFlagResponse {
  return (
    o != null &&
    typeof o === 'object' &&
    'name' in o &&
    'enabled' in o &&
    typeof (o as { name: unknown }).name === 'string'
  );
}

function isMaintenanceFlag(o: unknown): o is MaintenanceFlagResponse {
  return (
    o != null &&
    typeof o === 'object' &&
    'serviceName' in o &&
    'enabled' in o &&
    typeof (o as { serviceName: unknown }).serviceName === 'string'
  );
}

function fromFeatureFlag(f: FeatureFlagResponse): MaintenanceFlagResponse {
  return {
    serviceName: stripPrefix(f.name),
    flagName: f.name,
    enabled: f.enabled,
    description: f.description ?? null,
    updatedAt: f.updatedAt ?? null,
    updatedBy: f.updatedBy ?? null,
  };
}

function normalize(raw: unknown): MaintenanceFlagResponse[] {
  if (Array.isArray(raw)) {
    return raw.flatMap<MaintenanceFlagResponse>((item) => {
      if (isMaintenanceFlag(item)) return [item];
      if (isFeatureFlag(item)) return [fromFeatureFlag(item)];
      return [];
    });
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.data)) return normalize(obj.data);
    if (Array.isArray(obj.content)) return normalize(obj.content);
    // Map { "maintenance.ordering": true, "maintenance.payment": false }
    return Object.entries(obj)
      .filter(([k, v]) => typeof v === 'boolean' && k.startsWith('maintenance.'))
      .map(([flagName, enabled]) => ({
        serviceName: stripPrefix(flagName),
        flagName,
        enabled: enabled as boolean,
      }));
  }
  return [];
}

function normalizeOne(
  raw: unknown,
  fallbackName: string,
  fallbackEnabled?: boolean,
): MaintenanceFlagResponse {
  if (isMaintenanceFlag(raw)) return raw;
  if (isFeatureFlag(raw)) return fromFeatureFlag(raw);
  return {
    serviceName: fallbackName,
    flagName: `maintenance.${fallbackName}`,
    enabled: fallbackEnabled ?? false,
  };
}
