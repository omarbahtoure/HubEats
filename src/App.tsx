import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { FlagsBootstrap } from '@/components/FlagsBootstrap';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { MaintenanceGuard } from '@/components/MaintenanceGuard';
import { RoleRoute } from '@/components/RoleRoute';
import { HomeRedirect } from '@/components/HomeRedirect';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { OrdersPage } from '@/pages/OrdersPage';
import { MenuPage } from '@/pages/MenuPage';
import { UsersPage } from '@/pages/UsersPage';
import { FlagsPage } from '@/pages/FlagsPage';
import { AuditLogPage } from '@/pages/AuditLogPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { MaintenancePage } from '@/pages/MaintenancePage';
import { AccessDeniedPage } from '@/pages/AccessDeniedPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ROUTE_ACCESS } from '@/config/rbac';
import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { getDefaultHome } from '@/config/rbac';
import { Navigate } from 'react-router-dom';
import { BackOfficeAccessDeniedError } from '@/stores/auth.store';
import { useAuthStore } from '@/stores/auth.store';
import toast from 'react-hot-toast';
import { errorMessage } from '@/i18n';

function LoginRedirect() {
  const { isAuthenticated, hydrate, isLoading, user } = useAuth();

  useEffect(() => {
    if (!localStorage.getItem('accessToken')) return;
    void hydrate().catch(async (e) => {
      if (e instanceof BackOfficeAccessDeniedError) {
        await useAuthStore.getState().logout();
        toast.error(errorMessage('BACKOFFICE_ACCESS_DENIED'));
      }
    });
  }, [hydrate]);

  if (isLoading) return null;
  if (isAuthenticated && user?.role) {
    return <Navigate to={getDefaultHome(user.role)} replace />;
  }
  return <LoginPage />;
}

export default function App() {
  return (
    <FlagsBootstrap>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginRedirect />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/access-denied" element={<AccessDeniedPage />} />
            <Route element={<MaintenanceGuard />}>
            <Route element={<AppLayout />}>
              <Route index element={<HomeRedirect />} />
              <Route
                path="dashboard"
                element={
                  <RoleRoute allowed={ROUTE_ACCESS['/dashboard']}>
                    <DashboardPage />
                  </RoleRoute>
                }
              />
              <Route
                path="orders"
                element={
                  <RoleRoute allowed={ROUTE_ACCESS['/orders']}>
                    <OrdersPage />
                  </RoleRoute>
                }
              />
              <Route
                path="menu"
                element={
                  <RoleRoute allowed={ROUTE_ACCESS['/menu']}>
                    <MenuPage />
                  </RoleRoute>
                }
              />
              <Route
                path="stocks"
                element={
                  <RoleRoute allowed={ROUTE_ACCESS['/stocks']}>
                    <PlaceholderPage title="Stocks" />
                  </RoleRoute>
                }
              />
              <Route
                path="expenses"
                element={
                  <RoleRoute allowed={ROUTE_ACCESS['/expenses']}>
                    <PlaceholderPage title="Dépenses" />
                  </RoleRoute>
                }
              />
              <Route
                path="users"
                element={
                  <RoleRoute allowed={ROUTE_ACCESS['/users']}>
                    <UsersPage />
                  </RoleRoute>
                }
              />
              <Route
                path="flags"
                element={
                  <RoleRoute allowed={ROUTE_ACCESS['/flags']}>
                    <FlagsPage />
                  </RoleRoute>
                }
              />
              <Route
                path="audit"
                element={
                  <RoleRoute allowed={ROUTE_ACCESS['/audit']}>
                    <AuditLogPage />
                  </RoleRoute>
                }
              />
              <Route
                path="maintenance"
                element={
                  <RoleRoute allowed={ROUTE_ACCESS['/maintenance']}>
                    <MaintenancePage />
                  </RoleRoute>
                }
              />
            </Route>
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        <Toaster
          position="top-right"
          toastOptions={{
            className: 'text-sm',
            style: { borderRadius: '12px' },
          }}
        />
      </BrowserRouter>
    </FlagsBootstrap>
  );
}
