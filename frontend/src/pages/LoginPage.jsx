import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../hooks/useAuth.js";
import { LoginForm } from "../components/auth/LoginForm.jsx";
import { getRoleHomePath } from "../components/routing/roleRouting.js";

export function LoginPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    // If the user is required to change a temporary password, let AppLayout handle
    // the redirect to /change-password. Only navigate to role home when not in first-login state.
    if (user.is_temp_password) return;
    navigate(getRoleHomePath(user.role), { replace: true });
  }, [navigate, user]);

  return (
    <div style={{ display: "grid", placeItems: "center", minHeight: "60vh", padding: "2rem" }}>
      <LoginForm />
    </div>
  );
}
