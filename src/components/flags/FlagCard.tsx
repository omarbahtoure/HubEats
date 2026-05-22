import { History } from 'lucide-react';
import { Switch } from '@/components/ui/Switch';
import { formatRelativeOrAbsolute } from '@/lib/format';
import { cn } from '@/lib/cn';
import { t } from '@/i18n';
import type { FeatureFlagResponse } from '@/api/types';

interface FlagCardProps {
  flag: FeatureFlagResponse;
  onToggle: (next: boolean) => void;
  toggling?: boolean;
}

/**
 * Une ligne de feature flag. Sobre : switch + meta.
 *
 * Note : la suppression n'est volontairement PAS exposée ici. Toggler ON/OFF
 * suffit. Supprimer un flag est dangereux (les services consommateurs retombent
 * sur leur valeur par défaut codée, ce qui est imprévisible et peut casser
 * silencieusement une feature en prod). À faire en BDD si vraiment nécessaire.
 */
export function FlagCard({ flag, onToggle, toggling }: FlagCardProps) {
  return (
    <article
      className={cn(
        'flex flex-col gap-3 rounded-lg border border-grigio-200 bg-bianco p-4 transition-colors',
        'hover:border-grigio-300',
        flag.enabled ? 'border-l-4 border-l-verde' : 'border-l-4 border-l-grigio-300',
      )}
    >
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="font-mono text-sm font-semibold text-nero">{flag.name}</h3>
            <span
              className={cn(
                'rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                flag.enabled
                  ? 'bg-verde-light text-verde-dark'
                  : 'bg-grigio-100 text-grigio-500',
              )}
            >
              {flag.enabled ? 'ON' : 'OFF'}
            </span>
          </div>
          {flag.description && (
            <p className="mt-1 text-sm text-grigio-600">{flag.description}</p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-grigio-400">
            <span className="inline-flex items-center gap-1">
              <History className="h-3 w-3" aria-hidden />
              {t('flags.version')} {flag.version}
            </span>
            {flag.updatedAt && (
              <span>
                {t('flags.updatedAt')} {formatRelativeOrAbsolute(flag.updatedAt)}
              </span>
            )}
            {flag.updatedBy && (
              <span>
                {t('flags.updatedBy')}{' '}
                <span className="font-medium text-grigio-600">{flag.updatedBy}</span>
              </span>
            )}
          </div>
        </div>

        <div className="shrink-0">
          <Switch
            checked={flag.enabled}
            onChange={onToggle}
            loading={toggling}
            ariaLabel={`Basculer ${flag.name}`}
          />
        </div>
      </div>
    </article>
  );
}
