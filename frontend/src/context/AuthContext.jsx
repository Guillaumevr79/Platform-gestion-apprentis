import { createContext, useEffect, useState } from "react";

import { fetchProfile, login as loginRequest } from "../api/auth";

const AuthContext = createContext({});

const INITIAL_STATE = {
  user: null,
  token: null,
  loading: false,
  error: null,
};

export function AuthProvider({ children }) {
  const [state, setState] = useState(INITIAL_STATE);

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

  const login = async (email, password) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await loginRequest({ email, password });
      if (typeof window !== "undefined") {
        window.localStorage.setItem("sigl_token", data.access_token);
      }
      setState({ user: data.user, token: data.access_token, loading: false, error: null });
      return data.user;
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: error.message }));
      throw error;
    }
  };

  const contextValue = { ...state, login };

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}

export { AuthContext };
