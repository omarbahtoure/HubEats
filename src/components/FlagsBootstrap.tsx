import { useEffect } from 'react';
import { useFlagsStore } from '@/stores/flags.store';

/**
 * Charge les feature flags au boot + maintient la connexion WS.
 *
 * IMPORTANT : ce composant ne bloque PAS l'app si `web.admin.maintenance_mode = true`.
 * Le blocage est géré dans `MaintenanceGuard` (placé après le routeur et l'auth),
 * pour deux raisons :
 *  1. L'écran `/login` doit rester accessible (sinon personne ne peut s'authentifier
 *     pour désactiver le flag).
 *  2. Le rôle SUPER_ADMIN doit pouvoir bypass pour aller débloquer la situation.
 */
export function FlagsBootstrap({ children }: { children: React.ReactNode }) {
  const load = useFlagsStore((s) => s.load);
  const subscribe = useFlagsStore((s) => s.subscribe);

  useEffect(() => {
    void load();
    const unsub = subscribe();
    return unsub;
  }, [load, subscribe]);

  return <>{children}</>;
}
