import { useCallback, useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useOrdersFeedStore } from '@/stores/orders-feed.store';
import { getStatsSummary, listRecentOrders } from '@/api/orders';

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
  const bulkUpsert = useOrdersFeedStore((s) => s.bulkUpsert);
  const fetchAndUpsert = useOrdersFeedStore((s) => s.fetchAndUpsert);

  // Bootstrap ,  fetch initial des commandes récentes. Le cache TanStack
  // sera invalidé par useAdminFeed à chaque event WS pertinent, donc la
  // liste reste à jour sans polling agressif.
  const listQuery = useQuery({
    queryKey: ['orders', 'list'],
    queryFn: () => listRecentOrders({ page: 0, size: 100 }),
    staleTime: 30_000,
  });

  // Quand la query résout, on hydrate le store Zustand local (source de
  // vérité pour le Kanban et la table). On garde Zustand comme cache
  // local car les events WS y poussent en direct.
  useEffect(() => {
    if (listQuery.data && listQuery.data.length > 0) {
      bulkUpsert(listQuery.data);
    }
  }, [listQuery.data, bulkUpsert]);

  const statsQuery = useQuery({
    queryKey: ['orders', 'stats-summary'],
    queryFn: getStatsSummary,
  });

  const refreshStats = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['orders', 'stats-summary'] });
  }, [queryClient]);

  const refreshList = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['orders', 'list'] });
  }, [queryClient]);

  return {
    orders,
    upsert,
    fetchAndUpsert,
    stats: statsQuery.data,
    statsLoading: statsQuery.isLoading,
    listLoading: listQuery.isLoading,
    refreshStats,
    refreshList,
  };
}
