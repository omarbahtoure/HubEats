import { motion } from 'framer-motion';
import { Wifi, WifiOff, Loader2 } from '@/lib/lucide-custom';
import type { WsStatus } from '@/hooks/useAdminFeed';
import { cn } from '@/lib/cn';

const LABEL: Record<WsStatus, string> = {
  idle: 'Hors ligne',
  connecting: 'Connexion…',
  open: 'Temps réel actif',
  closed: 'Connexion perdue',
  reconnecting: 'Reconnexion…',
};

const COLOR_DOT: Record<WsStatus, string> = {
  idle: 'bg-grigio-400',
  connecting: 'bg-warning',
  open: 'bg-verde',
  closed: 'bg-rosso',
  reconnecting: 'bg-warning',
};

export function WsStatusIndicator({ status }: { status: WsStatus }) {
  const label = LABEL[status];
  const dotColor = COLOR_DOT[status];
  const Icon =
    status === 'open' ? Wifi : status === 'closed' || status === 'idle' ? WifiOff : Loader2;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      title={label}
      className="hidden items-center gap-2 rounded-full border border-grigio-200 bg-bianco px-2.5 py-1 sm:inline-flex"
    >
      <span className="relative flex h-2 w-2">
        {status === 'open' && (
          <motion.span
            className="absolute inset-0 rounded-full bg-verde"
            initial={{ scale: 1, opacity: 0.5 }}
            animate={{ scale: 2.2, opacity: 0 }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
            aria-hidden
          />
        )}
        <span className={cn('relative h-2 w-2 rounded-full', dotColor)} aria-hidden />
      </span>
      <Icon
        className={cn(
          'h-3.5 w-3.5',
          status === 'open' && 'text-verde',
          status === 'closed' && 'text-rosso',
          (status === 'connecting' || status === 'reconnecting') &&
            'animate-spin text-warning-dark',
          status === 'idle' && 'text-grigio-400',
        )}
        aria-hidden
      />
      <span className="text-xs font-medium text-grigio-600">{label}</span>
    </div>
  );
}
