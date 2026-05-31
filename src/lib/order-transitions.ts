import type { OrderStatus, OrderType } from '@/api/types';

/**
 * Transitions autorisées côté back-office (STAFF+).
 *
 * V7 : pour une commande TAKEAWAY (à emporter), READY → DELIVERED est
 * autorisé manuellement (bouton "Récupérée"). Pour DELIVERY, cette
 * transition reste gérée par delivery-service via event séparé — le
 * staff cuisine ne doit pas pouvoir clôturer une commande livraison.
 */
export function getAllowedNextStatuses(
  current: OrderStatus,
  orderType?: OrderType,
): OrderStatus[] {
  const next: OrderStatus[] = [];
  if (current === 'PAID') next.push('PREPARING');
  if (current === 'PREPARING') next.push('READY');
  if (current === 'READY' && orderType === 'TAKEAWAY') next.push('DELIVERED');
  if (current !== 'DELIVERED' && current !== 'CANCELLED') {
    next.push('CANCELLED');
  }
  return next;
}

export function canCancelOrder(status: OrderStatus): boolean {
  return ['CREATED', 'PENDING_PAYMENT', 'PAID', 'PREPARING', 'READY'].includes(status);
}
