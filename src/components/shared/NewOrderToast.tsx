import { ShoppingBag } from '@/lib/lucide-custom';
import type { OrderResponse } from '@/api/types';
import { formatOrderNumber } from '@/lib/order-numbering';

interface NewOrderToastProps {
  order: OrderResponse;
  onClick: () => void;
}

/** Toast custom affiché lorsqu'une nouvelle commande arrive via WS. */
export function NewOrderToast({ order, onClick }: NewOrderToastProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="pointer-events-auto flex w-80 items-center gap-3 rounded-xl border border-verde/30 bg-bianco p-3 text-left shadow-verde transition-shadow hover:shadow-verde-lg"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-verde text-bianco shadow-verde">
        <ShoppingBag className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-verde">
          Nouvelle commande
        </p>
        <p className="truncate text-sm font-semibold text-nero">
          {formatOrderNumber(order.id)}-{order.customerEmail}
        </p>
        <p className="mt-0.5 text-[11px] text-grigio-500">Cliquer pour ouvrir</p>
      </div>
    </button>
  );
}
