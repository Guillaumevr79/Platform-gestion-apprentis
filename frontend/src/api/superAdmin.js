import { apiFetch } from "./client.js";

// ===========================
// Gestion des établissements (Super Admin)
// ===========================

export async function listAllEtablissements(includeArchived = false) {
  const token = localStorage.getItem("sigl_token");
  const url = `/super-admin/etablissements?include_archived=${includeArchived}`;
  return apiFetch(url, { token });
}

export async function createEtablissement(data) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/super-admin/etablissements`, {
    method: "POST",
    body: JSON.stringify(data),
    token
  });
}

export async function updateEtablissement(id, data) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/super-admin/etablissements/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
    token
  });
}

export async function archiveEtablissement(id) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/super-admin/etablissements/${id}/archive`, {
    method: "POST",
    token
  });
}

export async function unarchiveEtablissement(id) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/super-admin/etablissements/${id}/unarchive`, {
    method: "POST",
    token
  });
}

export async function deleteEtablissement(id) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/super-admin/etablissements/${id}`, {
    method: "DELETE",
    token
  });
}

// ===========================
// Gestion des coordinatrices (Super Admin)
// ===========================

export async function listCoordinatrices() {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/super-admin/coordinatrices`, { token });
}

export async function assignEtablissementToCoordinatrice(coordinatriceId, etablissementId) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(
    `/super-admin/coordinatrices/${coordinatriceId}/assign-etablissement?etablissement_id=${etablissementId}`,
    { method: "POST", token }
  );
}

export async function unassignEtablissementFromCoordinatrice(coordinatriceId, etablissementId) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(
    `/super-admin/coordinatrices/${coordinatriceId}/unassign-etablissement/${etablissementId}`,
    { method: "DELETE", token }
  );
}

export async function getCoordinatriceEtablissements(coordinatriceId) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/super-admin/coordinatrices/${coordinatriceId}/etablissements`, { token });
}
