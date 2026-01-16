import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../hooks/useAuth.js";
import { LoginForm } from "../components/auth/LoginForm.jsx";
import { getRoleHomePath } from "../components/routing/roleRouting.js";
import "./LoginPage.css";

export function LoginPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Ne rien faire pendant le chargement
    if (loading) return;
    
    // Si l'utilisateur est connecté et n'a pas de mot de passe temporaire
    if (user && !user.is_temp_password) {
      navigate(getRoleHomePath(user.role), { replace: true });
    }
  }, [navigate, user, loading]);

  return (
    <div className="login-page-wrapper">
      <LoginForm />
    </div>
  );
}
