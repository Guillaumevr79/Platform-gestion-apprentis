import { notifyUnauthorized } from "./sessionManager.js";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000/api").replace(/\/$/, "");

export async function apiFetch(path, { token, headers, skipAuthHandling = false, ...options } = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...options,
  });

  // Gérer les réponses 204 No Content (pas de corps de réponse)
  if (response.status === 204) {
    return null;
  }

  const isJson = response.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    if (response.status === 401 && token && !skipAuthHandling) {
      await notifyUnauthorized();
    }
    const errorMessage = typeof data === "string" ? data : (data?.detail ? JSON.stringify(data.detail) : JSON.stringify(data));
    throw new Error(errorMessage || "Une erreur est survenue");
  }

  return data;
}

export { API_BASE_URL };
