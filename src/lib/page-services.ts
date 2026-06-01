import type { KnownServiceName } from '@/api/maintenance';

/**
 * Associe chaque route du back-office au microservice dont elle dépend.
 * Quand le flag `maintenance.<service>` est actif, la page concernée bascule
 * en mode maintenance (cf. ContentMaintenanceGuard).
 *
 * Volontairement NON mappées :
 *  - `/dashboard` : agrège plusieurs services, bloquer sur un seul induirait
 *    en erreur.
 *  - `/profile` : doit rester accessible (gestion de session / déconnexion).
 *  - `/flags`, `/audit`, `/maintenance` : réservées SUPER_ADMIN, qui bypass
 *    de toute façon le mode maintenance.
 */
export const PAGE_SERVICE: Readonly<Record<string, KnownServiceName>> = {
  '/orders': 'ordering',
  '/menu': 'catalog',
  '/stocks': 'stock',
  '/expenses': 'expense',
  '/users': 'identity',
  '/couriers': 'identity',
  '/notifications-admin': 'notification',
};

/** Retourne le service maintenance lié à un chemin, ou null si non mappé. */
export function serviceForPath(pathname: string): KnownServiceName | null {
  const base = pathname.split('?')[0].replace(/\/+$/, '') || '/';
  return PAGE_SERVICE[base] ?? null;
}

/** Nom du flag feature correspondant à un service maintenance. */
export function maintenanceFlagName(service: KnownServiceName | string): string {
  return `maintenance.${service}`;
}
