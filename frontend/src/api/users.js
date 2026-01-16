import { apiFetch } from "./client";

export function createUser(token, payload) {
  return apiFetch("/users/", {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

export function resetTempPassword(token, userId) {
  return apiFetch(`/users/${userId}/reset-password`, {
    method: "POST",
    token,
  });
}

export function listUsers(token, { skip = 0, limit = 100, role = null } = {}) {
  const params = new URLSearchParams();
  params.append("skip", String(skip));
  params.append("limit", String(limit));
  if (role) params.append("role", role);
  return apiFetch(`/users/?${params.toString()}`, { token });
}

export function getUser(token, userId) {
  return apiFetch(`/users/${userId}`, { token });
}

export function deleteUser(token, userId) {
  return apiFetch(`/users/${userId}`, { method: "DELETE", token });
}

export function changePassword(token, payload) {
  return apiFetch("/users/change-password", { method: "POST", token, body: JSON.stringify(payload) });
}

export function firstLoginChangePassword(token, payload) {
  return apiFetch("/users/first-login", { method: "POST", token, body: JSON.stringify(payload) });
}
