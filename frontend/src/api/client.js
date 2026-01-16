import { notifyUnauthorized } from "./sessionManager.js";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000/api").replace(/\/$/, "");

export async function apiFetch(path, { token, headers, skipAuthHandling = false, isFormData = false, ...options } = {}) {
  const fetchHeaders = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  // Ne pas ajouter Content-Type pour FormData (le navigateur le fait automatiquement avec le boundary)
  if (!isFormData) {
    fetchHeaders["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: fetchHeaders,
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
