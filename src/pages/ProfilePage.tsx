import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Mail,
  Phone,
  Shield,
  User as UserIcon,
  Smartphone,
  Monitor,
  Apple,
  LogOut,
  Sliders,
  Calendar,
  BellRing,
  Laptop,
} from '@/lib/lucide-custom';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { AlertDialog } from '@/components/ui/AlertDialog';
import { RoleBadge } from '@/components/shared/RoleBadge';
import { NotificationPreferencesDialog } from '@/components/shared/NotificationPreferencesDialog';
import { apiGet } from '@/api/client';
import { deleteMyDevice, listMyDevices } from '@/api/notifications';
import { mapUserFromApi } from '@/api/types';
import { useAuth } from '@/hooks/useAuth';
import { formatDate, formatRelativeOrAbsolute } from '@/lib/format';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';
import { cn } from '@/lib/cn';
import type {
  AuthUser,
  DeviceTokenPlatform,
  DeviceTokenResponse,
  UserApiResponse,
} from '@/api/types';

function getMyProfile(): Promise<AuthUser> {
  return apiGet<UserApiResponse>('/api/v1/users/me').then(mapUserFromApi);
}

const PLATFORM_ICON: Record<DeviceTokenPlatform, typeof Smartphone> = {
  IOS: Apple,
  ANDROID: Smartphone,
  WEB: Monitor,
};

const PLATFORM_LABEL: Record<DeviceTokenPlatform, string> = {
  IOS: 'iOS',
  ANDROID: 'Android',
  WEB: 'Web',
};

export function ProfilePage() {
  const queryClient = useQueryClient();
  const { logout } = useAuth();
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<DeviceTokenResponse | null>(null);

  const profileQuery = useQuery({
    queryKey: ['users', 'me'],
    queryFn: getMyProfile,
  });

  const devicesQuery = useQuery({
    queryKey: ['notifications', 'devices', 'me'],
    queryFn: listMyDevices,
  });

  const removeMutation = useMutation({
    mutationFn: deleteMyDevice,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['notifications', 'devices', 'me'],
      });
      toast.success(t('profile.removedToast'));
      setRemoveTarget(null);
    },
    onError: (e) => {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },
  });

  const profile = profileQuery.data;
  const devices = devicesQuery.data ?? [];

  // Génération des initiales pour l'avatar
  const initials = profile?.firstName && profile?.lastName
      ? `${profile.firstName[0]}${profile.lastName[0]}`.toUpperCase()
      : 'U';

  return (
      <div className="space-y-6">

        {/* HEADER */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between animate-in fade-in duration-500">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
              {t('profile.title')}
            </h1>
            <p className="mt-1 text-sm text-grigio-500">{t('profile.subtitle')}</p>
          </div>
          <Button
              variant="destructive-outline"
              size="sm"
              onClick={() => void logout()}
              className="shadow-sm transition-all hover:shadow-md"
          >
            <LogOut className="mr-2 h-4 w-4" strokeWidth={1.5} aria-hidden />
            Se déconnecter
          </Button>
        </div>

        {/* CARTE IDENTITÉ */}
        <Card className="overflow-hidden p-0 animate-in slide-in-from-bottom-4 duration-500 delay-100 fill-mode-both">
          <div className="border-b border-grigio-100 bg-grigio-50/50 p-5">
            <h2 className="text-base font-bold text-nero">{t('profile.identityTitle')}</h2>
          </div>

          <div className="p-5">
            {profileQuery.isLoading ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                      <Skeleton key={i} className="h-20 w-full rounded-xl" />
                  ))}
                </div>
            ) : profileQuery.isError || !profile ? (
                <div className="flex flex-col items-center justify-center py-10 text-center rounded-xl border border-dashed border-rosso/20 bg-rosso-light/10">
                  <UserIcon className="mb-3 h-10 w-10 text-rosso/50" strokeWidth={1.5} />
                  <p className="text-sm font-medium text-rosso">{t('profile.loadError')}</p>
                </div>
            ) : (
                <div className="space-y-6">
                  {/* En-tête Avatar */}
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-nero to-grigio-600 text-xl font-bold text-bianco shadow-md">
                      {initials}
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-bold text-nero">
                        {profile.firstName} {profile.lastName}
                      </h3>
                      <p className="text-sm font-medium text-grigio-500">{profile.userEmail}</p>
                    </div>
                  </div>

                  {/* Grille de champs Boxés */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <ProfileField
                        icon={UserIcon}
                        label={t('profile.field.firstName')}
                        value={profile.firstName || ', '}
                    />
                    <ProfileField
                        icon={UserIcon}
                        label={t('profile.field.lastName')}
                        value={profile.lastName || ', '}
                    />
                    <ProfileField
                        icon={Mail}
                        label={t('profile.field.userEmail')}
                        value={profile.userEmail}
                        mono
                    />
                    <ProfileField
                        icon={Phone}
                        label={t('profile.field.phone')}
                        value={profile.phone ?? ', '}
                    />
                    <div className="flex flex-col justify-center gap-2 rounded-xl border border-grigio-100 bg-grigio-50/40 p-4 transition-colors hover:bg-grigio-50">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-grigio-400">
                        <Shield className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                        {t('profile.field.role')}
                      </div>
                      <div>
                        <RoleBadge role={profile.role} />
                      </div>
                    </div>
                    {profile.id && (
                        <ProfileField
                            icon={Calendar}
                            label="ID interne"
                            value={profile.id}
                            mono
                            small
                        />
                    )}
                  </div>
                </div>
            )}
          </div>
        </Card>

        {/* CARTE PRÉFÉRENCES (Bannière) */}
        <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center justify-between animate-in slide-in-from-bottom-4 duration-500 delay-200 fill-mode-both border-verde/20 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-verde-light/50 text-verde-dark border border-verde/20">
              <BellRing className="h-6 w-6" strokeWidth={1.5} aria-hidden />
            </div>
            <div>
              <h2 className="text-base font-bold text-nero">{t('profile.preferencesTitle')}</h2>
              <p className="mt-0.5 text-sm text-grigio-500 max-w-md leading-relaxed">
                Choisis quels événements te notifier (commandes, paiements)
                et sur quels canaux (e-mail, push).
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={() => setPrefsOpen(true)} className="shrink-0 w-full sm:w-auto shadow-sm">
            <Sliders className="mr-2 h-4 w-4" strokeWidth={1.5} aria-hidden />
            Modifier
          </Button>
        </Card>

        {/* CARTE APPAREILS */}
        <Card className="p-5 animate-in slide-in-from-bottom-4 duration-500 delay-300 fill-mode-both">
          <div className="mb-5 flex items-start gap-3">
            <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-info-light/50 text-info-dark">
              <Laptop className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            </div>
            <div>
              <h2 className="text-base font-bold text-nero">{t('profile.devicesTitle')}</h2>
              <p className="text-sm text-grigio-500">{t('profile.devicesSubtitle')}</p>
            </div>
          </div>

          {devicesQuery.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 2 }).map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full rounded-xl" />
                ))}
              </div>
          ) : devices.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center rounded-xl border border-dashed border-grigio-200">
                <Smartphone className="mb-4 h-12 w-12 text-grigio-300" strokeWidth={1} aria-hidden />
                <p className="text-sm font-bold text-nero">{t('profile.noDevices')}</p>
                <p className="mt-1 max-w-[40ch] text-sm text-grigio-500">
                  {t('profile.noDevicesHint')}
                </p>
              </div>
          ) : (
              <ul className="space-y-3">
                {devices.map((device) => {
                  const Icon = PLATFORM_ICON[device.platform] ?? Smartphone;
                  const removing = removeMutation.isPending && removeTarget?.id === device.id;

                  return (
                      <li
                          key={device.id}
                          className="flex flex-col gap-4 rounded-xl border border-grigio-100 bg-bianco p-4 transition-all duration-200 hover:border-grigio-200 hover:shadow-sm sm:flex-row sm:items-center"
                      >
                        <div className="flex items-center gap-4 min-w-0 flex-1">
                          <div
                              className={cn(
                                  'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border shadow-sm transition-transform hover:scale-105',
                                  device.platform === 'IOS'
                                      ? 'border-grigio-200 bg-grigio-50 text-nero'
                                      : device.platform === 'ANDROID'
                                          ? 'border-verde/20 bg-verde-light/50 text-verde-dark'
                                          : 'border-info/20 bg-info-light/50 text-info-dark',
                              )}
                          >
                            <Icon className="h-6 w-6" strokeWidth={1.5} aria-hidden />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate font-bold text-nero">
                                {device.deviceName ?? `Appareil ${PLATFORM_LABEL[device.platform]}`}
                              </p>
                              <span className="rounded-md border border-grigio-200 bg-grigio-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-grigio-500 shadow-sm">
                          {PLATFORM_LABEL[device.platform]}
                        </span>
                            </div>
                            <div className="mt-1 flex flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2 text-[11px] font-medium text-grigio-500">
                              <p>
                                <span className="text-grigio-400 uppercase tracking-wider text-[10px] mr-1 font-bold">Actif :</span>
                                {formatRelativeOrAbsolute(device.lastSeenAt)}
                              </p>
                              <span className="hidden text-grigio-300 sm:inline">•</span>
                              <p>
                                <span className="text-grigio-400 uppercase tracking-wider text-[10px] mr-1 font-bold">Ajouté le :</span>
                                {formatDate(device.createdAt)}
                              </p>
                            </div>
                          </div>
                        </div>

                        <Button
                            variant="destructive-outline"
                            size="sm"
                            loading={removing}
                            onClick={() => setRemoveTarget(device)}
                            className="w-full sm:w-auto shrink-0 shadow-sm bg-bianco"
                        >
                          {t('profile.removeDevice')}
                        </Button>
                      </li>
                  );
                })}
              </ul>
          )}
        </Card>

        <NotificationPreferencesDialog
            open={prefsOpen}
            onClose={() => setPrefsOpen(false)}
        />

        <AlertDialog
            open={!!removeTarget}
            onClose={() => setRemoveTarget(null)}
            onConfirm={() => removeTarget && removeMutation.mutate(removeTarget.id)}
            title={t('profile.removeDeviceTitle')}
            description={
              removeTarget
                  ? `${t('profile.removeDeviceBody')}\n\nAppareil : ${removeTarget.deviceName ?? PLATFORM_LABEL[removeTarget.platform]}`
                  : t('profile.removeDeviceBody')
            }
            confirmLabel={t('profile.removeDevice')}
            variant="danger"
            loading={removeMutation.isPending}
        />
      </div>
  );
}

// ----------------------------------------------------------------------
// SOUS-COMPOSANTS UX
// ----------------------------------------------------------------------

interface ProfileFieldProps {
  icon: typeof UserIcon;
  label: string;
  value: string;
  mono?: boolean;
  small?: boolean;
}

function ProfileField({ icon: Icon, label, value, mono, small }: ProfileFieldProps) {
  return (
      <div className="flex flex-col justify-center gap-1.5 rounded-xl border border-grigio-100 bg-grigio-50/40 p-4 transition-colors hover:bg-grigio-50">
        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-grigio-400">
          <Icon className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
          {label}
        </div>
        <p
            className={cn(
                'truncate text-nero',
                mono && 'font-mono text-xs font-medium text-grigio-700',
                small && 'text-[11px]',
                !mono && !small && 'text-sm font-semibold',
            )}
            title={value}
        >
          {value}
        </p>
      </div>
  );
}
