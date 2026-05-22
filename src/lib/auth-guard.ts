import type { AuthUser } from '@/api/types';
import {
  canAccessBackOffice,
  isRoleBlockedFromBackOffice,
} from '@/config/rbac';

export type BackOfficeGateResult =
  | { allowed: true; user: AuthUser }
  | { allowed: false; reason: 'blocked_role' };

/** Vérifie si l'utilisateur peut utiliser le back-office web. */
export function assertBackOfficeAccess(user: AuthUser): BackOfficeGateResult {
  if (isRoleBlockedFromBackOffice(user.role) || !canAccessBackOffice(user.role)) {
    return { allowed: false, reason: 'blocked_role' };
  }
  return { allowed: true, user };
}
