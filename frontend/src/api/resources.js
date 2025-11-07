import { apiFetch } from "./client";

export function fetchResources(token) {
  return apiFetch("/resources", { token });
}
