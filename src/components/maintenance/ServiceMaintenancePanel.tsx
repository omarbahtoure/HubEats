import { Construction, RefreshCw } from '@/lib/lucide-custom';
import { Button } from '@/components/ui/Button';
import { t } from '@/i18n';
import type { I18nKey } from '@/i18n';

interface ServiceMaintenancePanelProps {
  /** Nom du service en maintenance (ex: "ordering"). */
  service: string;
}

/**
 * Affiché à la place du contenu d'une page lorsque le microservice qui
 * l'alimente est en maintenance (`maintenance.<service> = true`).
 * La sidebar et la topbar restent visibles : l'utilisateur peut naviguer
 * vers les autres pages opérationnelles.
 *
 * Aucune action requise : la page se restaure automatiquement dès que le
 * flag retombe (mise à jour temps réel via le WS feature-flags).
 */
export function ServiceMaintenancePanel({ service }: ServiceMaintenancePanelProps) {
  const serviceLabel = t(`maintenancePage.service.${service}` as I18nKey, service);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div className="relative flex h-20 w-20 items-center justify-center rounded-[1.75rem] border border-warning/20 bg-gradient-to-br from-warning-light/80 to-warning-light/30 text-warning-dark shadow-sm animate-in zoom-in duration-500">
        <Construction className="h-10 w-10" strokeWidth={1.5} aria-hidden />
      </div>

      <h2 className="mt-7 font-display text-2xl font-semibold text-nero animate-in fade-in slide-in-from-bottom-3 duration-500 delay-100 fill-mode-both">
        {t('serviceMaintenance.title')}
      </h2>

      <p className="mt-3 max-w-md text-base leading-relaxed text-grigio-500 animate-in fade-in slide-in-from-bottom-3 duration-500 delay-200 fill-mode-both">
        {t('serviceMaintenance.body')}
      </p>

      <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-warning/30 bg-warning-light/40 px-4 py-1.5 text-sm font-medium text-warning-dark animate-in fade-in duration-500 delay-300 fill-mode-both">
        <span className="h-2 w-2 rounded-full bg-warning-dark" aria-hidden />
        {serviceLabel}
      </div>

      <p className="mt-6 max-w-sm text-xs leading-relaxed text-grigio-400 animate-in fade-in duration-500 delay-500 fill-mode-both">
        {t('serviceMaintenance.autoRestore')}
      </p>

      <Button
        variant="ghost"
        size="sm"
        className="mt-4 animate-in fade-in duration-500 delay-500 fill-mode-both"
        onClick={() => window.location.reload()}
      >
        <RefreshCw className="mr-2 h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
        {t('serviceMaintenance.retry')}
      </Button>
    </div>
  );
}
