import { Box, CircularProgress } from '@mui/material';
import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import type { Permission, Role } from '../../types';

type Props = { roles?: Role[]; permissions?: Permission[]; children?: ReactNode };

export function ProtectedRoute({ roles, permissions, children }: Props) {
  const { token, user, initializing, hasRole, hasPermission } = useAuth();
  const location = useLocation();

  if (initializing) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!token || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const roleAllowed = !roles || hasRole(...roles);
  const permissionAllowed = !permissions || permissions.some((permission) => hasPermission(permission));
  if (!roleAllowed || !permissionAllowed) return <Navigate to="/unauthorized" replace />;

  return children ? <>{children}</> : <Outlet />;
}
