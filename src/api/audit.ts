import { apiGet } from '@/api/client';
import type { AuditLogResponse, Page } from '@/api/types';

export interface AuditLogParams {
  page?: number;
  size?: number;
  actorEmail?: string;
  action?: string;
  target?: string;
}

export function fetchAuditLog(params: AuditLogParams = {}): Promise<Page<AuditLogResponse>> {
  const search = new URLSearchParams();
  search.set('page', String(params.page ?? 0));
  search.set('size', String(params.size ?? 20));
  if (params.actorEmail) search.set('actorEmail', params.actorEmail);
  if (params.action) search.set('action', params.action);
  if (params.target) search.set('target', params.target);
  return apiGet<Page<AuditLogResponse>>(
    `/api/v1/admin/audit-log?${search.toString()}`,
  );
}
