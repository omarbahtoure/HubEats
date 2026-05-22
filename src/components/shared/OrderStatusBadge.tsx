import { Badge } from '@/components/ui/Badge';
import { t } from '@/i18n';
import type { OrderStatus } from '@/api/types';

/**
 * Mapping aligné sur DESIGN-SYSTEM.md §2 "Mapping statuts métier".
 *  CREATED         → info (bleu)
 *  PENDING_PAYMENT → warning (jaune)
 *  PAID            → success (verde)
 *  PREPARING       → info (bleu)
 *  READY           → success (verde-light : statut prêt côté DS)
 *  DELIVERED       → success (verde)
 *  CANCELLED       → danger (rosso)
 */
const statusVariant: Record<
  OrderStatus,
  'default' | 'info' | 'warning' | 'success' | 'danger' | 'purple'
> = {
  CREATED: 'info',
  PENDING_PAYMENT: 'warning',
  PAID: 'success',
  PREPARING: 'info',
  READY: 'success',
  DELIVERED: 'success',
  CANCELLED: 'danger',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const key = `orderStatus.${status}` as `orderStatus.${OrderStatus}`;
  return <Badge variant={statusVariant[status]}>{t(key)}</Badge>;
}
