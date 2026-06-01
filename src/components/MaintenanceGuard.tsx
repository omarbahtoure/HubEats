import { Outlet } from 'react-router-dom';
import { useFlag } from '@/hooks/useFlag';
import { useAuth } from '@/hooks/useAuth';
import { MaintenanceModePage } from '@/pages/MaintenanceModePage';

/**
 * Bloque les routes protégées si le flag `web.admin.maintenance_mode = true`.
 *
 * Règles :
 *  - SUPER_ADMIN : bypass (sinon il ne peut plus accéder à /flags pour désactiver
 *    le flag ,  catch-22)
 *  - Tous les autres rôles authentifiés : voient l'écran maintenance avec un
 *    bouton "Se déconnecter" pour permettre à un SUPER_ADMIN de se reconnecter
 *    depuis le même device
 */
export function MaintenanceGuard() {
  const maintenance = useFlag('web.admin.maintenance_mode', false);
  const { isSuperAdmin } = useAuth();

  if (maintenance && !isSuperAdmin) {
    return <MaintenanceModePage />;
  }

  return <Outlet />;
}
