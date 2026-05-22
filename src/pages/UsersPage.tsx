import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Shield,
  UserX,
  UserCheck,
  UsersRound,
  Filter,
  X as XIcon,
} from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Dialog } from '@/components/ui/Dialog';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { RoleBadge } from '@/components/shared/RoleBadge';
import { useAuth } from '@/hooks/useAuth';
import {
  getAssignableRoles,
  canAssignRole,
  canEditUser,
} from '@/lib/user-permissions';
import {
  getUserByEmail,
  listUsers,
  updateUserEnabled,
  updateUserRole,
  type AdminUser,
} from '@/api/users';
import type { Role } from '@/api/types';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';

const PAGE_SIZE = 20;

const ALL_ROLES: Role[] = ['CLIENT', 'COURIER', 'STAFF', 'ADMIN', 'SUPER_ADMIN'];

export function UsersPage() {
  const queryClient = useQueryClient();
  const { role: actorRole, userEmail: currentUserEmail } = useAuth();

  const [page, setPage] = useState(0);
  const [searchEmail, setSearchEmail] = useState('');
  const [searchResult, setSearchResult] = useState<AdminUser | null>(null);
  const [searching, setSearching] = useState(false);
  const [roleDialogUser, setRoleDialogUser] = useState<AdminUser | null>(null);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);

  // Recherche locale (client-side) sur la page courante
  const [localQuery, setLocalQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | 'ALL'>('ALL');

  const listQuery = useQuery({
    queryKey: ['users', 'list', page],
    queryFn: () => listUsers(page, PAGE_SIZE),
    enabled: !searchResult,
  });

  const assignableRoles = actorRole ? getAssignableRoles(actorRole) : [];

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: Role }) => updateUserRole(id, role),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      setRoleDialogUser(null);
      setSelectedRole(null);
      setSearchResult(null);
      toast.success(t('users.roleUpdated'));
    },
    onError: (e) => {
      toast.error(isApiError(e) ? errorMessage(e.code) : errorMessage('default'));
    },
  });

  const enabledMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      updateUserEnabled(id, enabled),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(t('users.enabledUpdated'));
    },
    onError: (e) => {
      toast.error(isApiError(e) ? errorMessage(e.code) : errorMessage('default'));
    },
  });

  const handleSearch = async () => {
    const email = searchEmail.trim();
    if (!email) {
      setSearchResult(null);
      return;
    }
    setSearching(true);
    try {
      const user = await getUserByEmail(email);
      setSearchResult(user);
    } catch (e) {
      setSearchResult(null);
      const code = isApiError(e) ? e.code : 'default';
      toast.error(code === 'USER_NOT_FOUND' ? t('users.notFound') : errorMessage(code));
    } finally {
      setSearching(false);
    }
  };

  const clearSearch = () => {
    setSearchEmail('');
    setSearchResult(null);
  };

  const sourceUsers: AdminUser[] = searchResult
    ? [searchResult]
    : (listQuery.data?.content ?? []);

  // Filtre client-side : nom, prénom, téléphone (case-insensitive) + rôle
  const displayUsers = useMemo(() => {
    const q = localQuery.trim().toLowerCase();
    return sourceUsers.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      const fullName = `${u.firstName} ${u.lastName}`.toLowerCase();
      const phone = (u.phone ?? '').toLowerCase();
      return (
        fullName.includes(q) ||
        u.firstName.toLowerCase().includes(q) ||
        u.lastName.toLowerCase().includes(q) ||
        phone.includes(q) ||
        u.userEmail.toLowerCase().includes(q)
      );
    });
  }, [sourceUsers, localQuery, roleFilter]);

  const hasActiveLocalFilter = localQuery.trim() !== '' || roleFilter !== 'ALL';

  const data = listQuery.data;

  const openRoleDialog = (user: AdminUser) => {
    setRoleDialogUser(user);
    setSelectedRole(user.role);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
          {t('users.title')}
        </h1>
        <p className="mt-1 text-sm text-grigio-500">{t('users.subtitle')}</p>
      </div>

      <Card className="p-4">
        <CardHeader
          title={t('users.searchByEmail')}
          description={t('users.exactEmailHint')}
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              type="email"
              placeholder="client@example.com"
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void handleSearch()}
            />
          </div>
          <Button variant="primary" onClick={() => void handleSearch()} loading={searching}>
            <Search className="h-4 w-4" />
            {t('users.search')}
          </Button>
          {searchResult && (
            <Button variant="outline" onClick={clearSearch}>
              <XIcon className="h-4 w-4" />
              {t('users.clearSearch')}
            </Button>
          )}
        </div>
      </Card>

      {!searchResult && (
        <Card className="p-4">
          <CardHeader
            title={t('users.filterTitle')}
            description={t('users.filterTitleDesc')}
          />
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
            <div className="flex-1">
              <label className="mb-1 block text-sm font-medium text-grigio-700">
                {t('users.quickFilter')}
              </label>
              <div className="relative">
                <Filter
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-grigio-400"
                  aria-hidden
                />
                <Input
                  placeholder={t('users.quickFilterPlaceholder')}
                  value={localQuery}
                  onChange={(e) => setLocalQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-grigio-700">
                {t('users.filterRole')}
              </label>
              <select
                className="h-10 w-full rounded-lg border border-grigio-200 bg-bianco px-3 text-sm text-nero focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde focus-visible:ring-offset-0 lg:w-48"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as Role | 'ALL')}
                aria-label={t('users.filterRole')}
              >
                <option value="ALL">{t('users.allRoles')}</option>
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t(`roles.${r}` as `roles.${Role}`)}
                  </option>
                ))}
              </select>
            </div>
            {hasActiveLocalFilter && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setLocalQuery('');
                  setRoleFilter('ALL');
                }}
                aria-label={t('common.cancel')}
              >
                <XIcon className="h-4 w-4" />
                {t('common.cancel')}
              </Button>
            )}
          </div>
        </Card>
      )}

      {actorRole === 'ADMIN' && (
        <p className="text-sm text-grigio-500">{t('users.adminHint')}</p>
      )}

      {listQuery.isLoading && !searchResult ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : displayUsers.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <UsersRound className="mb-3 h-12 w-12 text-grigio-300" aria-hidden />
          <p className="text-sm text-grigio-500">
            {hasActiveLocalFilter ? t('users.noMatch') : t('users.empty')}
          </p>
          {hasActiveLocalFilter && (
            <Button
              variant="ghost"
              size="sm"
              className="mt-3"
              onClick={() => {
                setLocalQuery('');
                setRoleFilter('ALL');
              }}
            >
              {t('common.cancel')}
            </Button>
          )}
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-grigio-200 bg-grigio-50">
                <tr>
                  <th className="px-4 py-3 font-medium text-grigio-600">{t('auth.userEmail')}</th>
                  <th className="px-4 py-3 font-medium text-grigio-600">{t('users.name')}</th>
                  <th className="px-4 py-3 font-medium text-grigio-600">{t('users.role')}</th>
                  <th className="px-4 py-3 font-medium text-grigio-600">{t('users.status')}</th>
                  <th className="px-4 py-3 font-medium text-grigio-600">{t('users.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {displayUsers.map((user) => {
                  const editable = canEditUser(actorRole, user);
                  const isSelf = user.userEmail === currentUserEmail;

                  return (
                    <tr
                      key={user.id}
                      className="border-b border-grigio-100 hover:bg-grigio-50/80"
                    >
                      <td className="px-4 py-3 font-medium text-nero">{user.userEmail}</td>
                      <td className="px-4 py-3 text-grigio-700">
                        {user.firstName} {user.lastName}
                        {user.phone && (
                          <span className="block text-xs text-grigio-500">{user.phone}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <RoleBadge role={user.role} />
                      </td>
                      <td className="px-4 py-3">
                        {user.enabled ? (
                          <Badge variant="success">{t('users.active')}</Badge>
                        ) : (
                          <Badge variant="danger">{t('users.disabled')}</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          {editable && !isSelf && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openRoleDialog(user)}
                              >
                                <Shield className="h-3.5 w-3.5" />
                                {t('users.changeRole')}
                              </Button>
                              <Button
                                variant={user.enabled ? 'destructive' : 'primary'}
                                size="sm"
                                loading={enabledMutation.isPending}
                                onClick={() =>
                                  enabledMutation.mutate({
                                    id: user.id,
                                    enabled: !user.enabled,
                                  })
                                }
                              >
                                {user.enabled ? (
                                  <>
                                    <UserX className="h-3.5 w-3.5" />
                                    {t('users.deactivate')}
                                  </>
                                ) : (
                                  <>
                                    <UserCheck className="h-3.5 w-3.5" />
                                    {t('users.activate')}
                                  </>
                                )}
                              </Button>
                            </>
                          )}
                          {isSelf && (
                            <span className="text-xs text-grigio-500">{t('users.you')}</span>
                          )}
                          {!editable && (
                            <span className="text-xs text-grigio-400">{t('users.readOnly')}</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {!searchResult && data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-4">
          <Button
            variant="outline"
            size="sm"
            disabled={data.first}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            aria-label="Page précédente"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm text-grigio-600">
            {t('users.page')} {data.number + 1} / {data.totalPages} ({data.totalElements}{' '}
            {t('users.total')})
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={data.last}
            onClick={() => setPage((p) => p + 1)}
            aria-label="Page suivante"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      <Dialog
        open={!!roleDialogUser}
        onClose={() => {
          setRoleDialogUser(null);
          setSelectedRole(null);
        }}
        title={t('users.changeRoleTitle')}
        description={
          roleDialogUser
            ? `${roleDialogUser.userEmail}-${t('users.changeRoleHint')}`
            : undefined
        }
      >
        {roleDialogUser && (
          <div className="space-y-3">
            {ALL_ROLES.map((r) => {
              const allowed = assignableRoles.includes(r);
              const canPick =
                allowed &&
                canAssignRole(actorRole, r, roleDialogUser) &&
                (actorRole === 'SUPER_ADMIN' || r !== 'SUPER_ADMIN');

              return (
                <button
                  key={r}
                  type="button"
                  disabled={!canPick}
                  onClick={() => canPick && setSelectedRole(r)}
                  className={`flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors ${
                    !canPick
                      ? 'cursor-not-allowed border-grigio-100 bg-grigio-50 opacity-50'
                      : selectedRole === r
                        ? 'border-verde bg-verde-light'
                        : 'border-grigio-200 hover:bg-grigio-50'
                  }`}
                >
                  <RoleBadge role={r} />
                  {!allowed && (
                    <span className="text-xs text-grigio-500">{t('users.roleForbidden')}</span>
                  )}
                </button>
              );
            })}
            <Button
              className="mt-2 w-full"
              disabled={
                !selectedRole ||
                selectedRole === roleDialogUser.role ||
                !canAssignRole(actorRole, selectedRole, roleDialogUser)
              }
              loading={roleMutation.isPending}
              onClick={() => {
                if (roleDialogUser && selectedRole) {
                  roleMutation.mutate({ id: roleDialogUser.id, role: selectedRole });
                }
              }}
            >
              {t('users.confirmRole')}
            </Button>
          </div>
        )}
      </Dialog>
    </div>
  );
}
