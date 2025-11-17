import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { notifyUnauthorized } from "../../api/sessionManager.js";
import { useAuth } from "../../hooks/useAuth.js";

export function AppLayout({ children }) {
  const { user, logout, autoLogoutMessage, clearAutoLogoutMessage } = useAuth();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // If the user's account has a temporary password, force redirect to change-password
  // This covers both first login and the case where admin created a user with a temp password
  useEffect(() => {
    if (user && user.is_temp_password) {
      navigate("/change-password", { replace: true });
    }
  }, [user, navigate]);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleSimulateExpiration = async () => {
    await notifyUnauthorized();
  };

  const isDev = import.meta.env?.DEV;

  return (
    <div className="app-shell">
      {autoLogoutMessage ? (
        <div className="toast" role="status">
          <span>{autoLogoutMessage}</span>
          <button type="button" onClick={clearAutoLogoutMessage}>
            Compris
          </button>
        </div>
      ) : null}
      <header className="app-header">
        <div>
          <p className="eyebrow">Plateforme SIGL</p>
          <h1>Accès aux ressources</h1>
          <p>Authentification centralisée et visibilité par rôle.</p>
        </div>
        {user ? (
          <div className="user-actions">
            <p className="user-name">{user.full_name || user.email}</p>
            <div className="user-buttons">
              {isDev ? (
                <button className="ghost" type="button" onClick={handleSimulateExpiration}>
                  Simuler expiration
                </button>
              ) : null}
              <button className="ghost" type="button" onClick={handleLogout} disabled={isLoggingOut}>
                {isLoggingOut ? "Déconnexion..." : "Se déconnecter"}
              </button>
            </div>
          </div>
        ) : null}
      </header>
      <main>{children}</main>
    </div>
  );
}
