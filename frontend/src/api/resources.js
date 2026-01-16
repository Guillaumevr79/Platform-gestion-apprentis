import { apiFetch } from "./client";

export function fetchResources(token) {
  // Use the trailing slash to match the FastAPI route (`/resources/`) and avoid
  // automatic 307 redirects which can cause repeated client requests.
  return apiFetch("/resources/", { token });
}
