import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth.js";
import { getRoleHomePath } from "./roleRouting.js";

export function ProtectedRoute({ allowedRole }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return <Outlet />;
}
