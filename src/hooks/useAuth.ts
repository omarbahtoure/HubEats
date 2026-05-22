import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { canAccessBackOffice, canAccessRoute } from '@/config/rbac';

export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);
  const login = useAuthStore((s) => s.login);
  const logout = useAuthStore((s) => s.logout);
  const hydrate = useAuthStore((s) => s.hydrate);
  const role = user?.role;

  return {
    user,
    userEmail: user?.userEmail ?? null,
    role,
    isAuthenticated,
    isLoading,
    login,
    logout,
    hydrate,
    canAccessBackOffice: canAccessBackOffice(role),
    isStaff: role === 'STAFF',
    isManager: role === 'ADMIN',
    isPlatformAdmin: role === 'SUPER_ADMIN',
    /** ADMIN ou SUPER_ADMIN (accès manager + KPIs). */
    isAdmin: role === 'ADMIN' || role === 'SUPER_ADMIN',
    isSuperAdmin: role === 'SUPER_ADMIN',
    canAccessRoute: (path: string) => canAccessRoute(role, path),
  };
}

export function useRequireAuth() {
  const { isAuthenticated, isLoading, hydrate } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    const onExpired = () => {
      void useAuthStore.getState().logout();
      navigate('/login', { replace: true });
    };
    window.addEventListener('auth:session-expired', onExpired);
    return () => window.removeEventListener('auth:session-expired', onExpired);
  }, [navigate]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate]);

  return { isLoading, isAuthenticated };
}
