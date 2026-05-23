import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  BellRing,
  CheckCheck,
  Inbox,
  Loader2,
  Settings,
  X,
} from '@/lib/lucide-custom';
import { Button } from '@/components/ui/Button';
import { NotificationPreferencesDialog } from '@/components/shared/NotificationPreferencesDialog';
import { cn } from '@/lib/cn';
import { formatRelativeOrAbsolute } from '@/lib/format';
import {
  getUnreadCount,
  listMyNotifications,
  markNotificationRead,
} from '@/api/notifications';
import type { NotificationResponse, NotificationType } from '@/api/types';
import { t } from '@/i18n';

const TYPE_DOT: Record<NotificationType, string> = {
  ORDER_STATUS_CHANGED: 'bg-info',
  PAYMENT_VALIDATED: 'bg-verde',
  DELIVERY_STATUS_CHANGED: 'bg-warning',
};

/** Retourne la route vers la ressource concernée (deep link). */
function deepLinkFor(notif: NotificationResponse): string | null {
  const id = notif.relatedEntityId;
  if (!id) return null;
  switch (notif.type) {
    case 'ORDER_STATUS_CHANGED':
    case 'PAYMENT_VALIDATED':
    case 'DELIVERY_STATUS_CHANGED':
      // Pas de route /orders/:id côté admin pour le moment → drawer ouvrable via la liste
      return '/orders';
    default:
      return null;
  }
}

export function NotificationsBell() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const countQuery = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: getUnreadCount,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  const listQuery = useQuery({
    queryKey: ['notifications', 'list'],
    queryFn: () => listMyNotifications(8),
    enabled: open,
  });

  const markMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  // Click outside fermeture
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // Esc pour fermer
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open]);

  const count = countQuery.data?.count ?? 0;
  const notifications = listQuery.data ?? [];
  const unread = notifications.filter((n) => !n.readAt);

  const handleMarkAllRead = async () => {
    await Promise.all(unread.map((n) => markMutation.mutateAsync(n.id)));
  };

  const handleClickNotif = (notif: NotificationResponse) => {
    if (!notif.readAt) {
      markMutation.mutate(notif.id);
    }
    const route = deepLinkFor(notif);
    if (route) {
      navigate(route);
      setOpen(false);
    }
  };

  const handleDismiss = (e: React.MouseEvent, notif: NotificationResponse) => {
    e.stopPropagation();
    if (!notif.readAt) markMutation.mutate(notif.id);
  };

  return (
    <div ref={containerRef} className="relative">
      <Button
        variant="ghost"
        size="icon"
        aria-label={t('notifications.openLabel')}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="relative"
      >
        {count > 0 ? (
          <BellRing className="h-5 w-5 text-verde" />
        ) : (
          <Bell className="h-5 w-5" />
        )}
        {count > 0 && (
          <span
            className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rosso px-1 text-[10px] font-bold text-bianco shadow-rosso"
            aria-label={`${count} notifications non lues`}
          >
            {count > 9 ? '9+' : count}
          </span>
        )}
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label={t('notifications.title')}
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full z-40 mt-2 w-80 overflow-hidden rounded-xl border border-grigio-200 bg-bianco shadow-xl sm:w-96"
          >
            <header className="flex items-center justify-between gap-2 border-b border-grigio-200 px-4 py-3">
              <h3 className="font-display text-sm font-semibold text-nero">
                {t('notifications.title')}
              </h3>
              <div className="flex items-center gap-1">
                {unread.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleMarkAllRead()}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-verde transition-colors hover:bg-verde-light"
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden />
                    {t('notifications.markAllRead')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPrefsOpen(true)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-grigio-500 transition-colors hover:bg-grigio-100 hover:text-nero"
                  aria-label={t('notifications.preferences')}
                  title={t('notifications.preferences')}
                >
                  <Settings className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
            </header>

            <div className="max-h-96 overflow-y-auto">
              {listQuery.isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-grigio-400" aria-hidden />
                </div>
              ) : notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
                  <Inbox className="mb-2 h-8 w-8 text-grigio-300" aria-hidden />
                  <p className="text-sm text-grigio-500">{t('notifications.empty')}</p>
                </div>
              ) : (
                <ul className="divide-y divide-grigio-100">
                  {notifications.map((notif) => {
                    const isUnread = !notif.readAt;
                    const route = deepLinkFor(notif);
                    return (
                      <li key={notif.id} className="group relative">
                        <button
                          type="button"
                          onClick={() => handleClickNotif(notif)}
                          className={cn(
                            'flex w-full gap-3 px-4 py-3 pr-10 text-left transition-colors hover:bg-grigio-50',
                            isUnread && 'bg-verde-light/40',
                          )}
                        >
                          <span
                            className={cn(
                              'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                              TYPE_DOT[notif.type] ?? 'bg-grigio-400',
                            )}
                            aria-hidden
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className={cn(
                                'text-sm text-nero',
                                isUnread ? 'font-semibold' : 'font-medium',
                              )}
                            >
                              {notif.subject}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-xs text-grigio-500">
                              {notif.body}
                            </p>
                            <p className="mt-1 flex items-center gap-2 text-[11px] text-grigio-400">
                              <span>{formatRelativeOrAbsolute(notif.createdAt)}</span>
                              {route && (
                                <span className="rounded-sm bg-grigio-100 px-1.5 py-0.5 text-[10px] font-medium text-grigio-600">
                                  Ouvrir
                                </span>
                              )}
                            </p>
                          </div>
                        </button>
                        {isUnread && (
                          <button
                            type="button"
                            onClick={(e) => handleDismiss(e, notif)}
                            aria-label={t('notifications.dismiss')}
                            title={t('notifications.dismiss')}
                            className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-md text-grigio-400 opacity-0 transition-all hover:bg-grigio-200 hover:text-nero group-hover:opacity-100"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <NotificationPreferencesDialog
        open={prefsOpen}
        onClose={() => setPrefsOpen(false)}
      />
    </div>
  );
}
