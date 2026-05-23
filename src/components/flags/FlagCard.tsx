import { History, User } from '@/lib/lucide-custom';
import { Switch } from '@/components/ui/Switch';
import { LiveDot } from '@/components/ui/LiveDot';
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
 * Ligne d'un feature flag. Design inspiré des dashboards de gouvernance
 * (LaunchDarkly, Statsig, Vercel) : badge live, border-left coloré, switch
 * à droite, méta en pied compact.
 */
export function FlagCard({ flag, onToggle, toggling }: FlagCardProps) {
  return (
    <article
      className={cn(
        'group flex items-start gap-4 rounded-lg border border-grigio-200 bg-bianco p-4 transition-all',
        'hover:border-grigio-300 hover:shadow-sm',
        flag.enabled
          ? 'border-l-[3px] border-l-verde'
          : 'border-l-[3px] border-l-grigio-300',
      )}
    >
      {/* Live indicator + meta */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <LiveDot status={flag.enabled ? 'online' : 'offline'} />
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
          <p className="mt-1.5 text-sm text-grigio-600">{flag.description}</p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-grigio-400">
          <span className="inline-flex items-center gap-1">
            <History className="h-3 w-3" aria-hidden />
            {t('flags.version')} {flag.version}
          </span>
          {flag.updatedAt && (
            <span>
              {t('flags.updatedAt')}{' '}
              <span className="text-grigio-600">
                {formatRelativeOrAbsolute(flag.updatedAt)}
              </span>
            </span>
          )}
          {flag.updatedBy && (
            <span className="inline-flex items-center gap-1">
              <User className="h-3 w-3" aria-hidden />
              <span className="font-medium text-grigio-600">{flag.updatedBy}</span>
            </span>
          )}
        </div>
      </div>

      <div className="shrink-0 pt-0.5">
        <Switch
          checked={flag.enabled}
          onChange={onToggle}
          loading={toggling}
          ariaLabel={`Basculer ${flag.name}`}
        />
      </div>
    </article>
  );
}
