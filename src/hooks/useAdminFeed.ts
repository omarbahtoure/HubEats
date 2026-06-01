import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { WS_BASE } from '@/config/env';
import { getAccessToken } from '@/api/client';
import { useOrdersFeedStore } from '@/stores/orders-feed.store';

export type WsStatus = 'idle' | 'connecting' | 'open' | 'closed' | 'reconnecting';

/**
 * WebSocket feed admin :
 *  - alimente le store commandes
 *  - invalide les queries React Query concernées
 *  - expose un état de connexion observable par le Topbar
 *  - reconnect backoff au close non-auth (4001/4003 = pas de retry)
 */
export function useAdminFeed(enabled: boolean): { status: WsStatus } {
  const queryClient = useQueryClient();
  const wsRef = useRef<WebSocket | null>(null);
  const handleWsMessage = useOrdersFeedStore((s) => s.handleWsMessage);
  const [status, setStatus] = useState<WsStatus>('idle');

  useEffect(() => {
    if (!enabled) {
      setStatus('idle');
      return;
    }

    const token = getAccessToken();
    if (!token) {
      setStatus('idle');
      return;
    }

    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = (isRetry: boolean) => {
      if (cancelled) return;
      setStatus(isRetry ? 'reconnecting' : 'connecting');
      const ws = new WebSocket(
        `${WS_BASE}/ws/v1/admin/dashboard?token=${encodeURIComponent(token)}`,
      );
      wsRef.current = ws;

      ws.onopen = () => {
        if (!cancelled) setStatus('open');
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data) as { type: string; data: unknown };
          if (msg.type === 'ping') return;

          handleWsMessage(msg.type, msg.data);

          if (
            msg.type === 'order.created' ||
            msg.type === 'order.new' ||
            msg.type === 'order.status-changed' ||
            msg.type === 'payment.validated' ||
            msg.type === 'delivery.status-changed'
          ) {
            void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
            void queryClient.invalidateQueries({ queryKey: ['orders'] });
          }
        } catch {
          /* ignore */
        }
      };

      ws.onclose = (ev) => {
        if (cancelled) return;
        // 4001 token KO, 4003 perm/URL → pas de retry
        if (ev.code === 4001 || ev.code === 4003) {
          setStatus('closed');
          return;
        }
        setStatus('closed');
        retryTimer = setTimeout(() => {
          if (!cancelled && getAccessToken()) connect(true);
        }, 5000);
      };

      ws.onerror = () => {
        // L'event close suivra de toute façon
      };
    };

    connect(false);

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      wsRef.current?.close();
      wsRef.current = null;
      setStatus('idle');
    };
  }, [enabled, queryClient, handleWsMessage]);

  return { status };
}
