import { apiDelete, apiGet, apiPost, apiPut } from '@/api/client';
import type { FeatureFlagResponse } from '@/api/types';

/** Liste publique de tous les flags. Pas d'auth requise (utilisé pour bootstrap). */
export function fetchFeatureFlags(): Promise<FeatureFlagResponse[]> {
  return apiGet<FeatureFlagResponse[]>('/api/v1/admin/feature-flags');
}

export function fetchFeatureFlag(name: string): Promise<FeatureFlagResponse> {
  return apiGet<FeatureFlagResponse>(
    `/api/v1/admin/feature-flags/${encodeURIComponent(name)}`,
  );
}

export interface CreateFeatureFlagRequest {
  name: string;
  enabled: boolean;
  description?: string;
}

export interface UpdateFeatureFlagRequest {
  enabled: boolean;
  description?: string;
}

export function createFeatureFlag(
  body: CreateFeatureFlagRequest,
): Promise<FeatureFlagResponse> {
  return apiPost<FeatureFlagResponse>('/api/v1/admin/feature-flags', body);
}

export function updateFeatureFlag(
  name: string,
  body: UpdateFeatureFlagRequest,
): Promise<FeatureFlagResponse> {
  return apiPut<FeatureFlagResponse>(
    `/api/v1/admin/feature-flags/${encodeURIComponent(name)}`,
    body,
  );
}

export function deleteFeatureFlag(name: string): Promise<void> {
  return apiDelete(`/api/v1/admin/feature-flags/${encodeURIComponent(name)}`);
}
