import { LogOut, Menu } from '@/lib/lucide-custom';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { RoleBadge } from '@/components/shared/RoleBadge';
import { NotificationsBell } from '@/components/shared/NotificationsBell';
import { WsStatusIndicator } from '@/components/shared/WsStatusIndicator';
import { SoundToggle } from '@/components/shared/SoundToggle';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { LocaleSwitcher } from '@/components/shared/LocaleSwitcher';
import type { WsStatus } from '@/hooks/useAdminFeed';
import { useAuth } from '@/hooks/useAuth';
import { useFlag } from '@/hooks/useFlag';
import { t } from '@/i18n';

export function Topbar({
                         onMenuClick,
                         onLogout,
                         wsStatus,
                       }: {
  onMenuClick?: () => void;
  onLogout: () => void;
  wsStatus?: WsStatus;
}) {
  const navigate = useNavigate();
  const { user, userEmail, role } = useAuth();
  const restaurantOpen = useFlag('restaurant.is_open', true);

  return (
      <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-grigio-100 bg-bianco/80 px-4 backdrop-blur-md transition-all sm:px-6">

        {/* --- Section Gauche : Menu Mobile & Statut Global --- */}
        <div className="flex items-center gap-4">
          <Button
              variant="ghost"
              size="icon"
              className="lg:hidden text-grigio-500 hover:bg-grigio-50 hover:text-nero transition-colors"
              onClick={onMenuClick}
              aria-label="Ouvrir le menu"
          >
            <Menu className="h-5 w-5" />
          </Button>

          {/* Indicateur de fermeture avec point rouge en pulsation */}
          {!restaurantOpen && (
              <div className="hidden sm:flex items-center gap-2 rounded-full bg-rosso/5 pl-2 pr-3 py-1 ring-1 ring-inset ring-rosso/10 select-none">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rosso opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rosso"></span>
            </span>
                <span className="text-xs font-bold uppercase tracking-wide text-rosso/90">
              Restaurant fermé
            </span>
              </div>
          )}
        </div>

        {/* --- Section Droite : Utilitaires & Profil --- */}
        <div className="flex items-center gap-1.5 sm:gap-3">

          {/* Utilitaires (WebSockets, Langue, Thème, Son, Notifications) */}
          <div className="flex items-center gap-1 sm:gap-2">
            {wsStatus && <WsStatusIndicator status={wsStatus} />}
            <LocaleSwitcher />
            <ThemeToggle />
            <SoundToggle />
            <NotificationsBell />
          </div>

          {/* Séparateur vertical subtil */}
          <div className="hidden sm:block h-6 w-px bg-grigio-200/60 mx-1" />

          {/* Profil Utilisateur (cliquable → /profile) */}
          <div className="flex items-center gap-3">
            {role && (
                <div className="hidden md:block">
                  <RoleBadge role={role} />
                </div>
            )}

            <button
              type="button"
              onClick={() => navigate('/profile')}
              title={t('nav.profile')}
              aria-label={t('nav.profile')}
              className="hidden rounded-md px-2 py-1 text-right transition-colors hover:bg-grigio-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde focus-visible:ring-offset-2 sm:block"
            >
              <p className="text-sm font-bold text-nero leading-tight tracking-tight">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-[11px] font-medium text-grigio-400">
                {userEmail}
              </p>
            </button>

            {/* Séparateur avant déconnexion */}
            <div className="hidden sm:block h-6 w-px bg-grigio-200/60 mx-1" />

            {/* Bouton Déconnexion : Style Destructive-Hint au survol */}
            <Button
                variant="ghost"
                size="sm"
                onClick={onLogout}
                className="gap-2 text-grigio-500 hover:bg-rosso/5 hover:text-rosso transition-all duration-200 px-2 sm:px-3"
                title={t('auth.logout')}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline text-xs font-semibold uppercase tracking-wide">
              {t('auth.logout')}
            </span>
            </Button>
          </div>

        </div>
      </header>
  );
}
