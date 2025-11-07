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
