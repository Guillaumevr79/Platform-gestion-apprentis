import { apiFetch } from "./client.js";

// ===========================
// Etablissements
// ===========================

export async function listEtablissements() {
  const token = localStorage.getItem("sigl_token");
  return apiFetch("/etablissements", { token });
}

export async function createEtablissement(data) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch("/etablissements", {
    method: "POST",
    body: JSON.stringify(data),
    token
  });
}

export async function getEtablissement(id) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/etablissements/${id}`, { token });
}

export async function updateEtablissement(id, data) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/etablissements/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
    token
  });
}

export async function deleteEtablissement(id) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/etablissements/${id}`, {
    method: "DELETE",
    token
  });
}

// ===========================
// Promotions
// ===========================

export async function listPromotions(etablissementId = null) {
  const token = localStorage.getItem("sigl_token");
  const params = etablissementId ? `?etablissement_id=${etablissementId}` : "";
  return apiFetch(`/promotions${params}`, { token });
}

export async function createPromotion(data) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch("/promotions", {
    method: "POST",
    body: JSON.stringify(data),
    token
  });
}

export async function getPromotion(id) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/promotions/${id}`, { token });
}

export async function updatePromotion(id, data) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/promotions/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
    token
  });
}

export async function deletePromotion(id) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/promotions/${id}`, {
    method: "DELETE",
    token
  });
}

// ===========================
// Journal Templates (Admin)
// ===========================

export async function listJournalTemplates(promotionId = null) {
  const token = localStorage.getItem("sigl_token");
  const params = promotionId ? `?promotion_id=${promotionId}` : "";
  return apiFetch(`/journal-templates${params}`, { token });
}

export async function createJournalTemplate(data) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch("/journal-templates", {
    method: "POST",
    body: JSON.stringify(data),
    token
  });
}

export async function getJournalTemplate(id) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/journal-templates/${id}`, { token });
}

export async function updateJournalTemplate(id, data) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/journal-templates/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
    token
  });
}

export async function deleteJournalTemplate(id) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/journal-templates/${id}`, {
    method: "DELETE",
    token
  });
}

// ===========================
// Deposit Zone Templates & Zones (Admin / Apprentis)
// ===========================

export async function listDepositZoneTemplates(promotionId = null) {
  const token = localStorage.getItem("sigl_token");
  const params = promotionId ? `?promotion_id=${promotionId}` : "";
  return apiFetch(`/deposit-zone-templates${params}`, { token });
}

export async function createDepositZoneTemplate(data) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch("/deposit-zone-templates", {
    method: "POST",
    body: JSON.stringify(data),
    token
  });
}

export async function getDepositZoneTemplate(id) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/deposit-zone-templates/${id}`, { token });
}

export async function updateDepositZoneTemplate(id, data) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/deposit-zone-templates/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
    token
  });
}

export async function deleteDepositZoneTemplate(id) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/deposit-zone-templates/${id}`, {
    method: "DELETE",
    token
  });
}

export async function toggleAllZones(templateId, data) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/deposit-zone-templates/${templateId}/toggle-all`, {
    method: "POST",
    body: JSON.stringify(data),
    token
  });
}

export async function listZonesByTemplate(templateId) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/deposit-zone-templates/${templateId}/zones`, { token });
}

export async function getDepositZone(id) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/deposit-zones/${id}`, { token });
}

export async function updateDepositZone(id, data) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/deposit-zones/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
    token
  });
}

export async function toggleDepositZone(id, data) {
  const token = localStorage.getItem("sigl_token");
  return apiFetch(`/deposit-zones/${id}/toggle`, {
    method: "POST",
    body: JSON.stringify(data),
    token
  });
}

// Endpoint used by apprentis to check if they can deposit for a given type (e.g., "journal" or "deliverable")
export async function getDepositStatus(depositType) {
  const token = localStorage.getItem("sigl_token");
  const params = depositType ? `?deposit_type=${encodeURIComponent(depositType)}` : "";
  return apiFetch(`/deposit-zones/status${params}`, { token });
}
