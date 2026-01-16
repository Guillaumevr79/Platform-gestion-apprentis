import { Navigate } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth.js";
import { getRoleHomePath } from "./roleRouting.js";

export function RoleRedirect() {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // If the user must change a temporary password, redirect there first.
  if (user.is_temp_password) {
    return <Navigate to="/change-password" replace />;
  }

  return <Navigate to={getRoleHomePath(user.role)} replace />;
}
