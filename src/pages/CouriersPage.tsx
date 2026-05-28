import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Search,
  Bike,
  UserX,
  UserCheck,
  Filter,
  X as XIcon,
  Phone,
  Mail,
} from '@/lib/lucide-custom';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/hooks/useAuth';
import { canEditUser } from '@/lib/user-permissions';
import { listUsers, updateUserEnabled, type AdminUser } from '@/api/users';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';

const FETCH_SIZE = 200;

export function CouriersPage() {
  const queryClient = useQueryClient();
  const { role: actorRole, userEmail: currentUserEmail } = useAuth();

  const [localQuery, setLocalQuery] = useState('');

  const listQuery = useQuery({
    queryKey: ['users', 'list', 'couriers', FETCH_SIZE],
    queryFn: () => listUsers(0, FETCH_SIZE),
  });

  const enabledMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      updateUserEnabled(id, enabled),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(t('couriers.enabledUpdated'));
    },
    onError: (e) => {
      toast.error(isApiError(e) ? errorMessage(e.code) : errorMessage('default'));
    },
  });

  const couriers = useMemo(
    () => (listQuery.data?.content ?? []).filter((u) => u.role === 'COURIER'),
    [listQuery.data],
  );

  const filtered = useMemo(() => {
    const q = localQuery.trim().toLowerCase();
    if (!q) return couriers;
    return couriers.filter((u) => {
      const fullName = `${u.firstName} ${u.lastName}`.toLowerCase();
      const phone = (u.phone ?? '').toLowerCase();
      return (
        fullName.includes(q) ||
        phone.includes(q) ||
        u.userEmail.toLowerCase().includes(q)
      );
    });
  }, [couriers, localQuery]);

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
          {t('couriers.title')}
        </h1>
        <p className="mt-1 text-sm text-grigio-500">{t('couriers.subtitle')}</p>
      </div>

      {/* FILTRE LOCAL */}
      <Card className="p-5 shadow-sm">
        <div className="mb-5 flex items-start gap-3">
          <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-grigio-50 text-grigio-500">
            <Filter className="h-4 w-4" strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="text-base font-bold text-nero">{t('couriers.search')}</h2>
            <p className="text-sm text-grigio-500">{t('couriers.searchPlaceholder')}</p>
          </div>
        </div>

        <Input
          placeholder={t('couriers.searchPlaceholder')}
          leftElement={<Search className="h-4 w-4" strokeWidth={1.5} />}
          value={localQuery}
          onChange={(e) => setLocalQuery(e.target.value)}
        />

        {localQuery.trim() !== '' && (
          <div className="mt-4 flex justify-end border-t border-grigio-100 pt-4">
            <Button variant="ghost" size="sm" onClick={() => setLocalQuery('')}>
              <XIcon className="mr-2 h-3.5 w-3.5" strokeWidth={1.5} />
              {t('common.cancel')}
            </Button>
          </div>
        )}
      </Card>

      {/* LISTE */}
      {listQuery.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <Bike className="mb-3 h-12 w-12 text-grigio-300" strokeWidth={1.5} aria-hidden />
          <p className="text-sm font-medium text-grigio-500">
            {localQuery.trim() !== '' ? t('couriers.noMatch') : t('couriers.empty')}
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-grigio-200 bg-grigio-50">
                <tr>
                  <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">
                    {t('couriers.name')}
                  </th>
                  <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">
                    {t('couriers.email')}
                  </th>
                  <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">
                    {t('couriers.phone')}
                  </th>
                  <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">
                    {t('couriers.status')}
                  </th>
                  <th className="px-4 py-3 text-right font-medium uppercase tracking-wide text-grigio-500">
                    {t('couriers.actions')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user: AdminUser) => {
                  const editable = canEditUser(actorRole, user);
                  const isSelf = user.userEmail === currentUserEmail;
                  return (
                    <tr
                      key={user.id}
                      className="border-b border-grigio-100 transition-colors hover:bg-grigio-50/80"
                    >
                      <td className="px-4 py-3 text-grigio-700">
                        <span className="font-semibold text-nero">
                          {user.firstName} {user.lastName}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-2 text-grigio-700">
                          <Mail className="h-3.5 w-3.5 text-grigio-400" strokeWidth={1.5} />
                          {user.userEmail}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {user.phone ? (
                          <span className="inline-flex items-center gap-2 font-mono text-grigio-700">
                            <Phone className="h-3.5 w-3.5 text-grigio-400" strokeWidth={1.5} />
                            {user.phone}
                          </span>
                        ) : (
                          <span className="text-grigio-400">{t('couriers.phoneNone')}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {user.enabled ? (
                          <Badge variant="success" className="shadow-sm">
                            {t('couriers.active')}
                          </Badge>
                        ) : (
                          <Badge variant="danger" className="shadow-sm">
                            {t('couriers.disabled')}
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {editable && !isSelf && (
                            <Button
                              variant={user.enabled ? 'destructive' : 'primary'}
                              size="sm"
                              loading={
                                enabledMutation.isPending &&
                                enabledMutation.variables?.id === user.id
                              }
                              onClick={() =>
                                enabledMutation.mutate({
                                  id: user.id,
                                  enabled: !user.enabled,
                                })
                              }
                            >
                              {user.enabled ? (
                                <>
                                  <UserX className="h-3.5 w-3.5" strokeWidth={1.5} />
                                  {t('couriers.deactivate')}
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                                  {t('couriers.activate')}
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-grigio-100 bg-grigio-50/50 px-4 py-2 text-right text-xs text-grigio-500">
            {filtered.length} {t('couriers.total')}
          </div>
        </Card>
      )}
    </div>
  );
}
