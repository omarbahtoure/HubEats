import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { createElement } from 'react';
import { useOrdersFeedStore } from '@/stores/orders-feed.store';
import { playSound, type SoundProfile } from '@/lib/audio';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { NewOrderToast } from '@/components/shared/NewOrderToast';

const VALID_PROFILES: SoundProfile[] = ['chime', 'ding', 'bell', 'notif', 'drum'];

function isSoundProfile(v: unknown): v is SoundProfile {
  return typeof v === 'string' && VALID_PROFILES.includes(v as SoundProfile);
}

/**
 * Joue le son sélectionné + toast cliquable à chaque nouvelle commande "fraîche".
 *
 * Le hook expose aussi le profil sonore choisi (5 disponibles) + le toggle
 * d'activation. La sélection est persistée via localStorage et synchronisée
 * cross-tab.
 */
export function useNewOrderAlert(): {
  soundEnabled: boolean;
  toggleSound: () => void;
  soundProfile: SoundProfile;
  setSoundProfile: (next: SoundProfile) => void;
} {
  const navigate = useNavigate();

  const [soundEnabled, setSoundEnabled] = useLocalStorage<boolean>(
    'ui.soundEnabled',
    false,
    (v): v is boolean => typeof v === 'boolean',
  );
  const [soundProfile, setSoundProfile] = useLocalStorage<SoundProfile>(
    'ui.soundProfile',
    'chime',
    isSoundProfile,
  );

  // Refs pour accès dans le useEffect sans re-trigger
  const soundEnabledRef = useRef(soundEnabled);
  const soundProfileRef = useRef(soundProfile);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);
  useEffect(() => {
    soundProfileRef.current = soundProfile;
  }, [soundProfile]);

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
      playSound(soundProfileRef.current);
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
    soundProfile,
    setSoundProfile,
  };
}
