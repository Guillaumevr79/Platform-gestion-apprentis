import { apiFetch } from "./client";

export function createRelation(token, payload) {
  return apiFetch("/relations/", {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

export function getApprentiResponsables(token, apprentiId) {
  return apiFetch(`/relations/apprenti/${apprentiId}/responsables`, { token });
}

export function getResponsableApprentis(token, responsableId) {
  return apiFetch(`/relations/responsable/${responsableId}/apprentis`, { token });
}

export function deleteRelation(token, relationId) {
  return apiFetch(`/relations/${relationId}`, { method: "DELETE", token });
}
