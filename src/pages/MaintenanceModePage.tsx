import { Construction, LogOut, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { t } from '@/i18n';

/**
 * Écran plein écran affiché quand le flag `web.admin.maintenance_mode = true`.
 * Toujours accompagné d'une porte de sortie pour permettre à un SUPER_ADMIN
 * de se reconnecter et désactiver le flag.
 */
export function MaintenanceModePage() {
  const navigate = useNavigate();
  const { isAuthenticated, userEmail, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bianco-soft p-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-verde-light text-verde">
        <Construction className="h-8 w-8" aria-hidden />
      </div>

      <h1 className="mt-6 font-display text-3xl font-bold text-nero">
        <span className="text-verde">Hub</span>
        <span className="text-rosso">Eats</span>
      </h1>
      <h2 className="mt-4 font-display text-xl font-semibold">
        {t('maintenance.title')}
      </h2>
      <p className="mt-2 max-w-md text-grigio-500">{t('maintenance.body')}</p>

      <div className="mt-8 flex w-full max-w-sm flex-col gap-2">
        {isAuthenticated ? (
          <>
            {userEmail && (
              <p className="text-xs text-grigio-400">
                Connecté en tant que <span className="font-medium">{userEmail}</span>
              </p>
            )}
            <Button variant="outline" onClick={() => void handleLogout()}>
              <LogOut className="h-4 w-4" aria-hidden />
              Se déconnecter pour basculer de compte
            </Button>
          </>
        ) : (
          <Button variant="outline" onClick={() => navigate('/login')}>
            <Shield className="h-4 w-4" aria-hidden />
            Connexion technique
          </Button>
        )}
        <p className="mt-2 text-[11px] text-grigio-400">
          Seul un compte technique (SUPER_ADMIN) peut désactiver le mode maintenance.
        </p>
      </div>
    </div>
  );
}
