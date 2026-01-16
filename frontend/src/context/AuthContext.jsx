import { createContext, useCallback, useEffect, useState } from "react";

import { fetchProfile, login as loginRequest, logout as logoutRequest } from "../api/auth";
import { clearUnauthorizedHandler, setUnauthorizedHandler } from "../api/sessionManager.js";

const AuthContext = createContext({});

const INITIAL_STATE = {
  user: null,
  token: null,
  loading: true, // Commence en loading pour éviter le flash
  error: null,
};

export function AuthProvider({ children }) {
  const [state, setState] = useState(INITIAL_STATE);
  const [autoLogoutMessage, setAutoLogoutMessage] = useState(null);

  useEffect(() => {
    if (typeof window === "undefined") {
      setState((prev) => ({ ...prev, loading: false }));
      return;
    }
    
    const savedToken = window.localStorage.getItem("sigl_token");
    if (!savedToken) {
      setState((prev) => ({ ...prev, loading: false }));
      return;
    }

    const loadProfile = async () => {
      try {
        const profile = await fetchProfile(savedToken);
        setState({ user: profile, token: savedToken, loading: false, error: null });
      } catch (error) {
        console.error("Erreur lors du chargement du profil:", error);
        window.localStorage.removeItem("sigl_token");
        setState({ user: null, token: null, loading: false, error: null });
      }
    };

    loadProfile();
  }, []);

  const login = useCallback(async (email, password) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await loginRequest({ email, password });
      if (typeof window !== "undefined") {
        window.localStorage.setItem("sigl_token", data.access_token);
      }
      setAutoLogoutMessage(null);
      setState({ user: data.user, token: data.access_token, loading: false, error: null });
      return data.user;
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: error.message }));
      throw error;
    }
  }, []);

  const logout = useCallback(
    async ({ reason = null } = {}) => {
      setState((prevState) => {
        const tokenToRevoke = prevState.token || (typeof window !== "undefined" ? window.localStorage.getItem("sigl_token") : null);
        
        // Effectuer la révocation de manière asynchrone sans bloquer
        if (tokenToRevoke) {
          logoutRequest(tokenToRevoke).catch((error) => {
            console.warn("Erreur de déconnexion", error);
          });
        }

        if (typeof window !== "undefined") {
          window.localStorage.removeItem("sigl_token");
        }
        
        setAutoLogoutMessage(reason);
        return { user: null, token: null, loading: false, error: null };
      });
    },
    []
  );

  const clearAutoLogoutMessage = useCallback(() => setAutoLogoutMessage(null), []);

  const updateProfile = useCallback(
    async (profileData) => {
      if (!state.token) throw new Error("Authentification requise");
      
      try {
        const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000/api").replace(/\/$/, "");
        const response = await fetch(`${API_BASE_URL}/users/me`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${state.token}`,
          },
          body: JSON.stringify(profileData),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.detail || "Erreur lors de la mise à jour du profil");
        }

        const updatedUser = await response.json();
        setState((prev) => ({ ...prev, user: updatedUser }));
        return updatedUser;
      } catch (error) {
        console.error("Erreur updateProfile:", error);
        throw error;
      }
    },
    [state.token]
  );

  const handleUnauthorized = useCallback(async () => {
    await logout({
      reason: "Votre session a expiré. Veuillez vous reconnecter.",
    });
  }, [logout]);

  useEffect(() => {
    setUnauthorizedHandler(handleUnauthorized);
    return () => clearUnauthorizedHandler(handleUnauthorized);
  }, [handleUnauthorized]);

  const contextValue = { ...state, login, logout, autoLogoutMessage, clearAutoLogoutMessage, updateProfile };

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}

export { AuthContext };
