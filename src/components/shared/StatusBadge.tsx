import { Badge } from '@/components/ui/Badge';
import { t } from '@/i18n';
import type { OrderStatus } from '@/api/types';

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

export function StatusBadge({ status }: { status: OrderStatus }) {
  const key = `orderStatus.${status}` as `orderStatus.${OrderStatus}`;
  return <Badge variant={statusVariant[status]}>{t(key)}</Badge>;
}
