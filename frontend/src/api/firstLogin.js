import { apiFetch } from "./client";

export function firstLoginChangePassword(token, body) {
  return apiFetch(`/users/first-login`, {
    method: "POST",
    token,
    body: JSON.stringify(body),
  });
}
