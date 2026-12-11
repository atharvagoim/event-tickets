import { Navigate, Outlet, useLocation } from 'react-router';
import { useSession } from './useSession';

/** Convenience routing only; the API enforces authentication and roles itself. */
export function RequireUser() {
  const session = useSession();
  const location = useLocation();
  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <Outlet />;
}

export function RequireAdmin() {
  return useSession()?.user.role === 'admin' ? <Outlet /> : <Navigate to="/events" replace />;
}
