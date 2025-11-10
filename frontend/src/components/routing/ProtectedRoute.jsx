import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth.js";
import { getRoleHomePath } from "./roleRouting.js";

export function ProtectedRoute({ allowedRole, allowedRoles }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const hasPermission = allowedRoles 
    ? allowedRoles.includes(user.role)
    : allowedRole === user.role;

  if (!hasPermission) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return <Outlet />;
}
