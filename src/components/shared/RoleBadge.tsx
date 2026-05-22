import { Badge } from '@/components/ui/Badge';
import type { Role } from '@/api/types';
import { t } from '@/i18n';

const roleVariant: Record<
  Role,
  'default' | 'info' | 'warning' | 'success' | 'purple' | 'danger'
> = {
  CLIENT: 'default',
  COURIER: 'warning',
  STAFF: 'info',
  ADMIN: 'success',
  SUPER_ADMIN: 'purple',
};

type RoleLabelKey =
  | 'roles.CLIENT'
  | 'roles.COURIER'
  | 'roles.STAFF'
  | 'roles.ADMIN'
  | 'roles.SUPER_ADMIN';

const roleLabelKey: Record<Role, RoleLabelKey> = {
  CLIENT: 'roles.CLIENT',
  COURIER: 'roles.COURIER',
  STAFF: 'roles.STAFF',
  ADMIN: 'roles.ADMIN',
  SUPER_ADMIN: 'roles.SUPER_ADMIN',
};

export function RoleBadge({ role }: { role: Role }) {
  const label = t(roleLabelKey[role]);

  return (
    <Badge variant={roleVariant[role]} className="shrink-0">
      {label}
    </Badge>
  );
}
