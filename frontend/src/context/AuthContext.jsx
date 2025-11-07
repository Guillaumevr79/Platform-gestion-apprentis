import { createContext, useCallback, useEffect, useState } from "react";

import { fetchProfile, login as loginRequest, logout as logoutRequest } from "../api/auth";
import { clearUnauthorizedHandler, setUnauthorizedHandler } from "../api/sessionManager.js";

const AuthContext = createContext({});

const INITIAL_STATE = {
  user: null,
  token: null,
  loading: false,
  error: null,
};

export function AuthProvider({ children }) {
  const [state, setState] = useState(INITIAL_STATE);
  const [autoLogoutMessage, setAutoLogoutMessage] = useState(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedToken = window.localStorage.getItem("sigl_token");
    if (!savedToken) return;

    const loadProfile = async () => {
      try {
        const profile = await fetchProfile(savedToken);
        setState({ user: profile, token: savedToken, loading: false, error: null });
      } catch (error) {
        window.localStorage.removeItem("sigl_token");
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
      const tokenToRevoke =
        state.token || (typeof window !== "undefined" ? window.localStorage.getItem("sigl_token") : null);

      if (tokenToRevoke) {
        try {
          await logoutRequest(tokenToRevoke);
        } catch (error) {
          console.warn("Erreur de déconnexion", error);
        }
      }

      if (typeof window !== "undefined") {
        window.localStorage.removeItem("sigl_token");
      }
      setState(INITIAL_STATE);
      setAutoLogoutMessage(reason);
    },
    [state.token]
  );

  const clearAutoLogoutMessage = useCallback(() => setAutoLogoutMessage(null), []);

  const handleUnauthorized = useCallback(async () => {
    await logout({
      reason: "Votre session a expiré. Veuillez vous reconnecter.",
    });
  }, [logout]);

  useEffect(() => {
    setUnauthorizedHandler(handleUnauthorized);
    return () => clearUnauthorizedHandler(handleUnauthorized);
  }, [handleUnauthorized]);

  const contextValue = { ...state, login, logout, autoLogoutMessage, clearAutoLogoutMessage };

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}

export { AuthContext };
