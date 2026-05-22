import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { createElement } from 'react';
import { useOrdersFeedStore } from '@/stores/orders-feed.store';
import { playOrderChime } from '@/lib/audio';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { NewOrderToast } from '@/components/shared/NewOrderToast';

/**
 * Joue un chime + affiche un toast cliquable à chaque nouvelle commande "fraîche".
 * Le hook utilise `createElement` plutôt que du JSX pour rester en .ts (le toast lui-même est en .tsx).
 */
export function useNewOrderAlert(): {
  soundEnabled: boolean;
  toggleSound: () => void;
} {
  const navigate = useNavigate();
  const [soundEnabled, setSoundEnabled] = useLocalStorage<boolean>(
    'ui.soundEnabled',
    false,
    (v): v is boolean => typeof v === 'boolean',
  );
  const soundEnabledRef = useRef(soundEnabled);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const freshOrderTick = useOrdersFeedStore((s) => s.freshOrderTick);
  const highlightedIds = useOrdersFeedStore((s) => s.highlightedIds);
  const orders = useOrdersFeedStore((s) => s.orders);
  const previousTickRef = useRef(freshOrderTick);

  useEffect(() => {
    if (previousTickRef.current === freshOrderTick) return;
    const grew = freshOrderTick > previousTickRef.current;
    previousTickRef.current = freshOrderTick;
    if (!grew) return;

    const lastFreshId = highlightedIds[highlightedIds.length - 1];
    const order = lastFreshId ? orders[lastFreshId] : undefined;

    if (soundEnabledRef.current) {
      playOrderChime();
    }

    if (order) {
      toast.custom(
        (toastInstance) =>
          createElement(NewOrderToast, {
            order,
            onClick: () => {
              navigate('/orders');
              toast.dismiss(toastInstance.id);
            },
          }),
        { duration: 6000, position: 'top-right' },
      );
    }
  }, [freshOrderTick, highlightedIds, orders, navigate]);

  return {
    soundEnabled,
    toggleSound: () => setSoundEnabled((s) => !s),
  };
}
