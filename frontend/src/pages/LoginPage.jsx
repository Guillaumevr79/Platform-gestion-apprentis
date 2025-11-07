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
    navigate(getRoleHomePath(user.role), { replace: true });
  }, [navigate, user]);

  return <LoginForm />;
}
