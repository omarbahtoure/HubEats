import type { OrderStatus } from '@/api/types';

/** Transitions autorisées côté back-office (STAFF+). */
export function getAllowedNextStatuses(current: OrderStatus): OrderStatus[] {
  const next: OrderStatus[] = [];
  if (current === 'PAID') next.push('PREPARING');
  if (current === 'PREPARING') next.push('READY');
  if (current !== 'DELIVERED' && current !== 'CANCELLED') {
    next.push('CANCELLED');
  }
  return next;
}

export function canCancelOrder(status: OrderStatus): boolean {
  return ['CREATED', 'PENDING_PAYMENT', 'PAID', 'PREPARING', 'READY'].includes(status);
}
