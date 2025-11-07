import { apiFetch } from "./client";

export function login(credentials) {
  return apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export function fetchProfile(token) {
  return apiFetch("/auth/me", { token });
}

export function logout(token) {
  return apiFetch("/auth/logout", {
    method: "POST",
    token,
    skipAuthHandling: true,
  });
}
