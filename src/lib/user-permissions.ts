import type { Role } from '@/api/types';
import type { AdminUser } from '@/api/users';

/** Rôles qu'un acteur peut attribuer via PUT /role. */
export function getAssignableRoles(actorRole: Role): Role[] {
  if (actorRole === 'SUPER_ADMIN') {
    return ['CLIENT', 'COURIER', 'STAFF', 'ADMIN', 'SUPER_ADMIN'];
  }
  if (actorRole === 'ADMIN') {
    return ['CLIENT', 'COURIER', 'STAFF', 'ADMIN'];
  }
  return [];
}

export function canEditUser(actorRole: Role | undefined, target: AdminUser): boolean {
  if (!actorRole) return false;
  if (actorRole === 'SUPER_ADMIN') return true;
  if (actorRole === 'ADMIN' && target.role !== 'SUPER_ADMIN') return true;
  return false;
}

export function canAssignRole(
  actorRole: Role | undefined,
  newRole: Role,
  target: AdminUser,
): boolean {
  if (!canEditUser(actorRole, target)) return false;
  return getAssignableRoles(actorRole!).includes(newRole);
}
