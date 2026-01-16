import { apiFetch } from "./client";

export function listPedagogicalDocuments({ token, includeAll = false } = {}) {
  const params = new URLSearchParams();
  if (includeAll) params.set("include_all", "true");
  const query = params.toString();
  const path = query ? `/pedagogical-documents?${query}` : "/pedagogical-documents";
  return apiFetch(path, { token });
}

export function createPedagogicalDocument(payload, token) {
  return apiFetch("/pedagogical-documents", {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

export function updatePedagogicalDocument(docId, payload, token) {
  return apiFetch(`/pedagogical-documents/${docId}`, {
    method: "PUT",
    token,
    body: JSON.stringify(payload),
  });
}

export function deletePedagogicalDocument(docId, token) {
  return apiFetch(`/pedagogical-documents/${docId}`, {
    method: "DELETE",
    token,
  });
}

export function uploadPedagogicalFile(file, token) {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch("/uploads/upload", {
    method: "POST",
    token,
    body: formData,
    isFormData: true,
  });
}
