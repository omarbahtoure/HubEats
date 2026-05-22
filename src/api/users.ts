import { apiGet, apiPut } from '@/api/client';
import type { Page, Role, UserApiResponse } from '@/api/types';

/** Utilisateur admin-identifiant canonique `userEmail`. */
export interface AdminUser {
  id: string;
  userEmail: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: Role;
  enabled: boolean;
  createdAt?: string;
}

export function mapAdminUserFromApi(u: UserApiResponse): AdminUser {
  return {
    id: u.id,
    userEmail: u.email,
    firstName: u.firstName,
    lastName: u.lastName,
    phone: u.phone,
    role: u.role,
    enabled: u.enabled,
    createdAt: u.createdAt,
  };
}

export function listUsers(page = 0, size = 20): Promise<Page<AdminUser>> {
  return apiGet<Page<UserApiResponse>>(`/api/v1/admin/users?page=${page}&size=${size}`).then(
    (p) => ({
      ...p,
      content: p.content.map(mapAdminUserFromApi),
    }),
  );
}

export function getUserByEmail(userEmail: string): Promise<AdminUser> {
  return apiGet<UserApiResponse>(
    `/api/v1/admin/users/by-email?email=${encodeURIComponent(userEmail)}`,
  ).then(mapAdminUserFromApi);
}

export function getUserById(id: string): Promise<AdminUser> {
  return apiGet<UserApiResponse>(`/api/v1/admin/users/${id}`).then(mapAdminUserFromApi);
}

export function updateUserRole(id: string, role: Role): Promise<AdminUser> {
  return apiPut<UserApiResponse>(`/api/v1/admin/users/${id}/role`, { role }).then(
    mapAdminUserFromApi,
  );
}

export function updateUserEnabled(id: string, enabled: boolean): Promise<AdminUser> {
  return apiPut<UserApiResponse>(`/api/v1/admin/users/${id}/enabled`, { enabled }).then(
    mapAdminUserFromApi,
  );
}
