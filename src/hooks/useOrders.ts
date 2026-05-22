import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useOrdersFeedStore } from '@/stores/orders-feed.store';
import { getStatsSummary } from '@/api/orders';

export function useOrders() {
  const queryClient = useQueryClient();
  /** Ne pas appeler list() dans le sélecteur Zustand-nouvelle ref à chaque fois → boucle infinie. */
  const ordersRecord = useOrdersFeedStore((s) => s.orders);
  const orders = useMemo(
    () =>
      Object.values(ordersRecord).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [ordersRecord],
  );
  const upsert = useOrdersFeedStore((s) => s.upsert);
  const fetchAndUpsert = useOrdersFeedStore((s) => s.fetchAndUpsert);

  const statsQuery = useQuery({
    queryKey: ['orders', 'stats-summary'],
    queryFn: getStatsSummary,
  });

  const refreshStats = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['orders', 'stats-summary'] });
  }, [queryClient]);

  return {
    orders,
    upsert,
    fetchAndUpsert,
    stats: statsQuery.data,
    statsLoading: statsQuery.isLoading,
    refreshStats,
  };
}
