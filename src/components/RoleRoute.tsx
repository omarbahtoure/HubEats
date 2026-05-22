import { Navigate, useLocation } from 'react-router-dom';
import type { Role } from '@/api/types';
import { canAccessRoute, getDefaultHome } from '@/config/rbac';
import { useAuth } from '@/hooks/useAuth';
import { AccessDeniedPage } from '@/pages/AccessDeniedPage';
import { Skeleton } from '@/components/ui/Skeleton';

interface RoleRouteProps {
  allowed: readonly Role[];
  children: React.ReactNode;
  /** Si true, page dédiée ; sinon redirect vers home du rôle. */
  showDeniedPage?: boolean;
}

export function RoleRoute({ allowed, children, showDeniedPage = true }: RoleRouteProps) {
  const { user, role, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!user || !role) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const pathAllowed = canAccessRoute(role, location.pathname);
  const roleInList = (allowed as readonly Role[]).includes(role);

  if (!pathAllowed || !roleInList) {
    if (showDeniedPage) {
      return <AccessDeniedPage />;
    }
    return <Navigate to={getDefaultHome(role)} replace />;
  }

  return <>{children}</>;
}
