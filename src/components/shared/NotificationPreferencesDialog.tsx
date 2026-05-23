import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Bell, Mail, ShoppingBag, CreditCard, Truck, Loader2 } from '@/lib/lucide-custom';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import {
  getMyPreferences,
  updateMyPreferences,
} from '@/api/notifications';
import type { NotificationType } from '@/api/types';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';

interface PreferencesState {
  emailEnabled: boolean;
  pushEnabled: boolean;
  typePreferences: Record<NotificationType, boolean>;
}

const DEFAULT_TYPE_PREFS: Record<NotificationType, boolean> = {
  ORDER_STATUS_CHANGED: true,
  PAYMENT_VALIDATED: true,
  DELIVERY_STATUS_CHANGED: true,
};

const TYPE_META: {
  key: NotificationType;
  labelKey: 'notifications.typeOrder' | 'notifications.typePayment' | 'notifications.typeDelivery';
  Icon: typeof ShoppingBag;
}[] = [
  { key: 'ORDER_STATUS_CHANGED', labelKey: 'notifications.typeOrder', Icon: ShoppingBag },
  { key: 'PAYMENT_VALIDATED', labelKey: 'notifications.typePayment', Icon: CreditCard },
  { key: 'DELIVERY_STATUS_CHANGED', labelKey: 'notifications.typeDelivery', Icon: Truck },
];

function ToggleRow({
  label,
  Icon,
  checked,
  onChange,
}: {
  label: string;
  Icon: typeof Bell;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-grigio-100 bg-bianco px-3 py-2.5 transition-colors hover:bg-grigio-50">
      <span className="flex items-center gap-2.5">
        <Icon className="h-4 w-4 text-grigio-500" aria-hidden />
        <span className="text-sm text-nero">{label}</span>
      </span>
      <span
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
          checked ? 'bg-verde' : 'bg-grigio-300',
        )}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only"
        />
        <span
          className={cn(
            'inline-block h-4 w-4 transform rounded-full bg-bianco shadow transition-transform',
            checked ? 'translate-x-[18px]' : 'translate-x-0.5',
          )}
        />
      </span>
    </label>
  );
}

export function NotificationPreferencesDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<PreferencesState | null>(null);

  const prefsQuery = useQuery({
    queryKey: ['notifications', 'preferences'],
    queryFn: getMyPreferences,
    enabled: open,
  });

  useEffect(() => {
    if (prefsQuery.data) {
      setDraft({
        emailEnabled: prefsQuery.data.emailEnabled,
        pushEnabled: prefsQuery.data.pushEnabled,
        typePreferences: {
          ...DEFAULT_TYPE_PREFS,
          ...prefsQuery.data.typePreferences,
        },
      });
    }
  }, [prefsQuery.data]);

  const mutation = useMutation({
    mutationFn: updateMyPreferences,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications', 'preferences'] });
      toast.success(t('notifications.prefsSaved'));
      onClose();
    },
    onError: (e) => {
      toast.error(isApiError(e) ? errorMessage(e.code) : errorMessage('default'));
    },
  });

  const onSave = () => {
    if (!draft) return;
    mutation.mutate({
      emailEnabled: draft.emailEnabled,
      pushEnabled: draft.pushEnabled,
      typePreferences: draft.typePreferences,
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('notifications.preferencesTitle')}
      description={t('notifications.preferencesDesc')}
    >
      {prefsQuery.isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-grigio-400" />
        </div>
      ) : prefsQuery.isError ? (
        <p className="py-6 text-center text-sm text-rosso">
          {t('notifications.prefsLoadError')}
        </p>
      ) : draft ? (
        <div className="space-y-5">
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-grigio-500">
              {t('notifications.channels')}
            </h3>
            <div className="space-y-2">
              <ToggleRow
                label={t('notifications.emailEnabled')}
                Icon={Mail}
                checked={draft.emailEnabled}
                onChange={(v) => setDraft((d) => (d ? { ...d, emailEnabled: v } : d))}
              />
              <ToggleRow
                label={t('notifications.pushEnabled')}
                Icon={Bell}
                checked={draft.pushEnabled}
                onChange={(v) => setDraft((d) => (d ? { ...d, pushEnabled: v } : d))}
              />
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-grigio-500">
              {t('notifications.types')}
            </h3>
            <div className="space-y-2">
              {TYPE_META.map(({ key, labelKey, Icon }) => (
                <ToggleRow
                  key={key}
                  label={t(labelKey)}
                  Icon={Icon}
                  checked={draft.typePreferences[key] ?? true}
                  onChange={(v) =>
                    setDraft((d) =>
                      d
                        ? {
                            ...d,
                            typePreferences: { ...d.typePreferences, [key]: v },
                          }
                        : d,
                    )
                  }
                />
              ))}
            </div>
          </section>

          <div className="flex justify-end gap-2 border-t border-grigio-100 pt-4">
            <Button variant="outline" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              loading={mutation.isPending}
              onClick={onSave}
            >
              {t('notifications.savePrefs')}
            </Button>
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
