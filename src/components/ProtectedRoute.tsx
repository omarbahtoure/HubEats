import { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '@/hooks/useAuth';
import { AppLoader } from '@/components/AppLoader';
import { BackOfficeAccessDeniedError } from '@/stores/auth.store';
import { useAuthStore } from '@/stores/auth.store';
import { errorMessage } from '@/i18n';

export function ProtectedRoute() {
  const { isAuthenticated, isLoading, hydrate } = useAuth();
  const [hydrateFailed, setHydrateFailed] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('accessToken')) return;

    void hydrate().catch(async (e) => {
      if (e instanceof BackOfficeAccessDeniedError) {
        await useAuthStore.getState().logout();
        toast.error(errorMessage('BACKOFFICE_ACCESS_DENIED'));
        setHydrateFailed(true);
      }
    });
  }, [hydrate]);

  if (hydrateFailed) {
    return <Navigate to="/login" replace />;
  }

  if (!localStorage.getItem('accessToken') && !isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (isLoading || (localStorage.getItem('accessToken') && !isAuthenticated)) {
    return <AppLoader fullscreen message="Restauration de votre session…" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
