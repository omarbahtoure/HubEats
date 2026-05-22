import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { getDefaultHome } from '@/config/rbac';

export function HomeRedirect() {
  const { role, isAuthenticated } = useAuth();
  if (!isAuthenticated || !role) return <Navigate to="/login" replace />;
  return <Navigate to={getDefaultHome(role)} replace />;
}
