import type { ApiErrorPayload } from '@/api/types';

export class ApiError extends Error {
  status: number;
  code: string;
  path?: string;
  requestId?: string;
  details?: string[];

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'ApiError';
    this.status = payload.status;
    this.code = payload.code;
    this.path = payload.path;
    this.requestId = payload.requestId;
    this.details = payload.details;
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}
