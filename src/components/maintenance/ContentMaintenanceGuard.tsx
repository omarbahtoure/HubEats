import { useLocation } from 'react-router-dom';
import { AlertTriangle } from '@/lib/lucide-custom';
import { useFlag } from '@/hooks/useFlag';
import { useAuth } from '@/hooks/useAuth';
import { serviceForPath, maintenanceFlagName } from '@/lib/page-services';
import { ServiceMaintenancePanel } from '@/components/maintenance/ServiceMaintenancePanel';
import { t } from '@/i18n';
import type { I18nKey } from '@/i18n';

/**
 * Garde au niveau de la zone de contenu (à l'intérieur de l'AppLayout, donc
 * sidebar/topbar conservées).
 *
 * Si la page courante dépend d'un microservice en maintenance
 * (`maintenance.<service> = true`) :
 *  - rôles standards → panneau "service en maintenance" à la place du contenu
 *  - SUPER_ADMIN     → contenu accessible, précédé d'un bandeau d'avertissement
 *
 * Réactif en temps réel : `useFlag` lit le store flags alimenté par le WS
 * feature-flags, donc le contenu se rétablit dès que le flag retombe ,  sans
 * rechargement.
 */
export function ContentMaintenanceGuard({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { isSuperAdmin } = useAuth();
  const service = serviceForPath(location.pathname);

  // Appel de hook inconditionnel : si pas de service mappé, on lit un flag
  // neutre qui n'existe pas (→ false) pour respecter les règles des hooks.
  const flagName = service ? maintenanceFlagName(service) : '__no_service__';
  const inMaintenance = useFlag(flagName, false);

  if (!service || !inMaintenance) {
    return <>{children}</>;
  }

  if (!isSuperAdmin) {
    return <ServiceMaintenancePanel service={service} />;
  }

  // SUPER_ADMIN : bypass + bandeau d'avertissement
  const serviceLabel = t(`maintenancePage.service.${service}` as I18nKey, service);
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning-light/40 p-4">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-warning-dark"
          strokeWidth={1.5}
          aria-hidden
        />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-warning-dark">
            {t('serviceMaintenance.bypassTitle')}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-warning-dark/80">
            {t('serviceMaintenance.bypassBody').replace('{service}', serviceLabel)}
          </p>
        </div>
      </div>
      {children}
    </div>
  );
}
