import type { Role } from '@/api/types';

/** Rôles autorisés sur le back-office web HubEats. */
export const BACKOFFICE_ROLES: readonly Role[] = ['STAFF', 'ADMIN', 'SUPER_ADMIN'];

/** Réservés aux apps mobiles-jamais sur le web admin. */
export const BLOCKED_FROM_BACKOFFICE: readonly Role[] = ['CLIENT', 'COURIER'];

/** Accès par chemin de route (sans query). */
export const ROUTE_ACCESS: Record<string, readonly Role[]> = {
  '/dashboard': ['ADMIN', 'SUPER_ADMIN'],
  '/orders': ['STAFF', 'ADMIN', 'SUPER_ADMIN'],
  '/menu': ['STAFF', 'ADMIN', 'SUPER_ADMIN'],
  '/stocks': ['ADMIN', 'SUPER_ADMIN'],
  '/expenses': ['ADMIN', 'SUPER_ADMIN'],
  '/users': ['ADMIN', 'SUPER_ADMIN'],
  '/couriers': ['STAFF', 'ADMIN', 'SUPER_ADMIN'],
  '/flags': ['SUPER_ADMIN'],
  '/audit': ['SUPER_ADMIN'],
  '/maintenance': ['SUPER_ADMIN'],
  '/notifications-admin': ['STAFF', 'ADMIN', 'SUPER_ADMIN'],
  '/profile': BACKOFFICE_ROLES,
  '/access-denied': BACKOFFICE_ROLES,
};

export type NavRouteKey = keyof typeof ROUTE_ACCESS;

/** Entrées de navigation sidebar (ordre d'affichage). */
export const NAV_ITEMS: {
  to: NavRouteKey;
  labelKey:
    | 'nav.dashboard'
    | 'nav.orders'
    | 'nav.menu'
    | 'nav.stocks'
    | 'nav.expenses'
    | 'nav.users'
    | 'nav.couriers'
    | 'nav.notificationsAdmin'
    | 'nav.flags'
    | 'nav.audit'
    | 'nav.maintenance';
  iconName:
    | 'dashboard'
    | 'orders'
    | 'menu'
    | 'stocks'
    | 'expenses'
    | 'users'
    | 'couriers'
    | 'notificationsAdmin'
    | 'flags'
    | 'audit'
    | 'maintenance';
}[] = [
  { to: '/dashboard', labelKey: 'nav.dashboard', iconName: 'dashboard' },
  { to: '/orders', labelKey: 'nav.orders', iconName: 'orders' },
  { to: '/menu', labelKey: 'nav.menu', iconName: 'menu' },
  { to: '/stocks', labelKey: 'nav.stocks', iconName: 'stocks' },
  { to: '/expenses', labelKey: 'nav.expenses', iconName: 'expenses' },
  { to: '/users', labelKey: 'nav.users', iconName: 'users' },
  { to: '/couriers', labelKey: 'nav.couriers', iconName: 'couriers' },
  { to: '/notifications-admin', labelKey: 'nav.notificationsAdmin', iconName: 'notificationsAdmin' },
  { to: '/flags', labelKey: 'nav.flags', iconName: 'flags' },
  { to: '/audit', labelKey: 'nav.audit', iconName: 'audit' },
  { to: '/maintenance', labelKey: 'nav.maintenance', iconName: 'maintenance' },
];

/** Capacités fines (boutons / exports)-réutilisées par les pages. */
export const PERMISSIONS = {
  exportCsv: ['ADMIN', 'SUPER_ADMIN'] as const satisfies readonly Role[],
  manageUsers: ['ADMIN', 'SUPER_ADMIN'] as const satisfies readonly Role[],
  featureFlags: ['SUPER_ADMIN'] as const satisfies readonly Role[],
  auditLog: ['SUPER_ADMIN'] as const satisfies readonly Role[],
  maintenanceServices: ['SUPER_ADMIN'] as const satisfies readonly Role[],
  stocksWrite: ['ADMIN', 'SUPER_ADMIN'] as const satisfies readonly Role[],
  stocksMovements: ['STAFF', 'ADMIN', 'SUPER_ADMIN'] as const satisfies readonly Role[],
  stocksDelete: ['SUPER_ADMIN'] as const satisfies readonly Role[],
  expensesWrite: ['ADMIN', 'SUPER_ADMIN'] as const satisfies readonly Role[],
  expensesDelete: ['SUPER_ADMIN'] as const satisfies readonly Role[],
  orderTransitions: ['STAFF', 'ADMIN', 'SUPER_ADMIN'] as const satisfies readonly Role[],
  menuWrite: ['STAFF', 'ADMIN', 'SUPER_ADMIN'] as const satisfies readonly Role[],
  /** Soft delete menu-ADMIN+ uniquement (BFF). */
  menuDelete: ['ADMIN', 'SUPER_ADMIN'] as const satisfies readonly Role[],
} as const;

export function canAccessBackOffice(role: Role | undefined): boolean {
  return role != null && (BACKOFFICE_ROLES as readonly Role[]).includes(role);
}

export function isRoleBlockedFromBackOffice(role: Role): boolean {
  return (BLOCKED_FROM_BACKOFFICE as readonly Role[]).includes(role);
}

export function getDefaultHome(role: Role): string {
  if (role === 'STAFF') return '/orders';
  if (role === 'ADMIN' || role === 'SUPER_ADMIN') return '/dashboard';
  return '/login';
}

export function canAccessRoute(role: Role | undefined, path: string): boolean {
  if (!role) return false;
  const base = path.split('?')[0].replace(/\/$/, '') || '/';
  const allowed = ROUTE_ACCESS[base];
  if (!allowed) return true;
  return (allowed as readonly Role[]).includes(role);
}

export function hasPermission(
  role: Role | undefined,
  permission: keyof typeof PERMISSIONS,
): boolean {
  if (!role) return false;
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}

export function getNavItemsForRole(role: Role | undefined) {
  if (!role) return [];
  return NAV_ITEMS.filter((item) => canAccessRoute(role, item.to));
}
