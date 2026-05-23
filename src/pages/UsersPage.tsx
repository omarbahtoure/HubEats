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
  Mail,
} from '@/lib/lucide-custom';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input'; // <-- Nos super-composants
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
import { cn } from '@/lib/cn';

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

  // Préparation des options pour le Custom Select
  const roleOptions = useMemo(() => [
    { value: 'ALL', label: t('users.allRoles') },
    ...ALL_ROLES.map((r) => ({
      value: r,
      label: t(`roles.${r}` as `roles.${Role}`),
    }))
  ], []);

  return (
      <div className="space-y-6">
        {/* HEADER */}
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
            {t('users.title')}
          </h1>
          <p className="mt-1 text-sm text-grigio-500">{t('users.subtitle')}</p>
          {actorRole === 'ADMIN' && (
              <p className="mt-2 text-sm font-medium text-warning-dark">{t('users.adminHint')}</p>
          )}
        </div>

        {/* RECHERCHE CIBLÉE */}
        <Card className="p-5 shadow-sm">
          <div className="mb-4 flex items-start gap-3">
            <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-info-light/50 text-info-dark">
              <Mail className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="text-base font-bold text-nero">{t('users.searchByEmail')}</h2>
              <p className="text-sm text-grigio-500">{t('users.exactEmailHint')}</p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                  type="email"
                  placeholder="client@example.com"
                  leftElement={<Mail className="h-4 w-4" strokeWidth={1.5} />}
                  value={searchEmail}
                  onChange={(e) => setSearchEmail(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void handleSearch()}
              />
            </div>
            <Button variant="primary" onClick={() => void handleSearch()} loading={searching}>
              <Search className="h-4 w-4" strokeWidth={1.5} aria-hidden />
              {t('users.search')}
            </Button>
            {searchResult && (
                <Button variant="outline" onClick={clearSearch}>
                  <XIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                  {t('users.clearSearch')}
                </Button>
            )}
          </div>
        </Card>

        {/* FILTRES LOCAUX (Si pas de recherche ciblée) */}
        {!searchResult && (
            <Card className="p-5 shadow-sm">
              <div className="mb-5 flex items-start gap-3">
                <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-grigio-50 text-grigio-500">
                  <Filter className="h-4 w-4" strokeWidth={1.5} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-nero">{t('users.filterTitle')}</h2>
                  <p className="text-sm text-grigio-500">{t('users.filterTitleDesc')}</p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 items-end">
                <div className="lg:col-span-2">
                  <Input
                      label={t('users.quickFilter')}
                      placeholder={t('users.quickFilterPlaceholder')}
                      leftElement={<Search className="h-4 w-4" strokeWidth={1.5} />}
                      value={localQuery}
                      onChange={(e) => setLocalQuery(e.target.value)}
                  />
                </div>

                <Select
                    label={t('users.filterRole')}
                    leftIcon={<Shield className="h-4 w-4" strokeWidth={1.5} />}
                    options={roleOptions}
                    value={roleFilter}
                    onValueChange={(val) => setRoleFilter(val as Role | 'ALL')}
                />
              </div>

              {hasActiveLocalFilter && (
                  <div className="mt-4 flex justify-end border-t border-grigio-100 pt-4">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setLocalQuery('');
                          setRoleFilter('ALL');
                        }}
                    >
                      <XIcon className="mr-2 h-3.5 w-3.5" strokeWidth={1.5} />
                      {t('common.cancel')}
                    </Button>
                  </div>
              )}
            </Card>
        )}

        {/* TABLEAU DES UTILISATEURS */}
        {listQuery.isLoading && !searchResult ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full rounded-xl" />
              ))}
            </div>
        ) : displayUsers.length === 0 ? (
            <Card className="flex flex-col items-center justify-center py-16 text-center">
              <UsersRound className="mb-3 h-12 w-12 text-grigio-300" strokeWidth={1.5} aria-hidden />
              <p className="text-sm font-medium text-grigio-500">
                {hasActiveLocalFilter ? t('users.noMatch') : t('users.empty')}
              </p>
              {hasActiveLocalFilter && (
                  <Button variant="outline" size="sm" className="mt-4" onClick={() => { setLocalQuery(''); setRoleFilter('ALL'); }}>
                    Réinitialiser les filtres
                  </Button>
              )}
            </Card>
        ) : (
            <Card className="overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="border-b border-grigio-200 bg-grigio-50">
                  <tr>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">{t('auth.userEmail')}</th>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">{t('users.name')}</th>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">{t('users.role')}</th>
                    <th className="px-4 py-3 font-medium uppercase tracking-wide text-grigio-500">{t('users.status')}</th>
                    <th className="px-4 py-3 text-right font-medium uppercase tracking-wide text-grigio-500">{t('users.actions')}</th>
                  </tr>
                  </thead>
                  <tbody>
                  {displayUsers.map((user) => {
                    const editable = canEditUser(actorRole, user);
                    const isSelf = user.userEmail === currentUserEmail;

                    return (
                        <tr
                            key={user.id}
                            className="border-b border-grigio-100 hover:bg-grigio-50/80 transition-colors"
                        >
                          <td className="px-4 py-3 font-medium text-nero">{user.userEmail}</td>
                          <td className="px-4 py-3 text-grigio-700">
                            <span className="font-semibold">{user.firstName} {user.lastName}</span>
                            {user.phone && (
                                <span className="block mt-0.5 font-mono text-[11px] text-grigio-500">{user.phone}</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <RoleBadge role={user.role} />
                          </td>
                          <td className="px-4 py-3">
                            {user.enabled ? (
                                <Badge variant="success" className="shadow-sm">{t('users.active')}</Badge>
                            ) : (
                                <Badge variant="danger" className="shadow-sm">{t('users.disabled')}</Badge>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center justify-end gap-2">
                              {editable && !isSelf && (
                                  <>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => openRoleDialog(user)}
                                    >
                                      <Shield className="h-3.5 w-3.5" strokeWidth={1.5} />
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
                                            <UserX className="h-3.5 w-3.5" strokeWidth={1.5} />
                                            {t('users.deactivate')}
                                          </>
                                      ) : (
                                          <>
                                            <UserCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                                            {t('users.activate')}
                                          </>
                                      )}
                                    </Button>
                                  </>
                              )}
                              {isSelf && (
                                  <span className="inline-flex items-center rounded-md bg-grigio-100 px-2 py-1 text-xs font-medium text-grigio-500">
                              {t('users.you')}
                            </span>
                              )}
                              {!editable && !isSelf && (
                                  <span className="text-xs italic text-grigio-400">{t('users.readOnly')}</span>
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

        {/* PAGINATION */}
        {!searchResult && data && data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-4">
              <Button
                  variant="outline"
                  size="sm"
                  disabled={data.first}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  aria-label="Page précédente"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
              </Button>
              <span className="text-sm font-medium text-grigio-600">
            {t('users.page')} {data.number + 1} / {data.totalPages} · {data.totalElements} {t('users.total')}
          </span>
              <Button
                  variant="outline"
                  size="sm"
                  disabled={data.last}
                  onClick={() => setPage((p) => p + 1)}
                  aria-label="Page suivante"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </div>
        )}

        {/* DIALOG DE CHANGEMENT DE RÔLE */}
        <Dialog
            open={!!roleDialogUser}
            onClose={() => {
              setRoleDialogUser(null);
              setSelectedRole(null);
            }}
            title={t('users.changeRoleTitle')}
            description={
              roleDialogUser
                  ? `${roleDialogUser.userEmail} - ${t('users.changeRoleHint')}`
                  : undefined
            }
            className="max-w-md"
        >
          {roleDialogUser && (
              <div className="mt-4 space-y-4">
                <div className="space-y-2">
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
                            className={cn(
                                'flex w-full items-center justify-between rounded-xl border p-4 text-left transition-all duration-200 ease-out',
                                !canPick
                                    ? 'cursor-not-allowed border-grigio-100 bg-grigio-50/50 opacity-50'
                                    : selectedRole === r
                                        ? 'border-verde bg-verde-light/30 ring-2 ring-verde/20'
                                        : 'border-grigio-200 bg-bianco hover:border-grigio-300 hover:bg-grigio-50 shadow-sm hover:shadow-md'
                            )}
                        >
                          <RoleBadge role={r} />
                          {!allowed && (
                              <span className="text-[11px] uppercase tracking-wide font-medium text-rosso/70">
                        {t('users.roleForbidden')}
                      </span>
                          )}
                        </button>
                    );
                  })}
                </div>

                <div className="flex justify-end gap-3 border-t border-grigio-100 pt-5">
                  <Button
                      variant="outline"
                      onClick={() => { setRoleDialogUser(null); setSelectedRole(null); }}
                  >
                    {t('common.cancel')}
                  </Button>
                  <Button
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
              </div>
          )}
        </Dialog>
      </div>
  );
}
