import { LogOut, Menu, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { RoleBadge } from '@/components/shared/RoleBadge';
import { NotificationsBell } from '@/components/shared/NotificationsBell';
import { WsStatusIndicator } from '@/components/shared/WsStatusIndicator';
import { SoundToggle } from '@/components/shared/SoundToggle';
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
  const { user, userEmail, role } = useAuth();
  const restaurantOpen = useFlag('restaurant.is_open', true);

  return (
    <header className="flex h-16 items-center justify-between border-b border-grigio-200 bg-bianco px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onMenuClick}
          aria-label="Ouvrir le menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        {!restaurantOpen && (
          <Badge variant="danger" className="hidden items-center gap-1.5 sm:inline-flex">
            <AlertCircle className="h-3.5 w-3.5" aria-hidden />
            Restaurant fermé
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-2 sm:gap-3">
        {wsStatus && <WsStatusIndicator status={wsStatus} />}
        <SoundToggle />
        <NotificationsBell />
        {role && (
          <div className="hidden md:block">
            <RoleBadge role={role} />
          </div>
        )}
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium text-nero">
            {user?.firstName} {user?.lastName}
          </p>
          <p className="text-xs text-grigio-500">{userEmail}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={onLogout} className="gap-1">
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">{t('auth.logout')}</span>
        </Button>
      </div>
    </header>
  );
}
