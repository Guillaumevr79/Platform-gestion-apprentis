import { apiFetch } from './client';

/**
 * Service API pour les livrables (MA2)
 */

// Récupérer mes livrables (apprenti)
export const getMyDeliverables = async (token) => {
  return apiFetch('/deliverables/my-deliverables', { token });
};

// Récupérer les livrables d'un apprenti (MA)
export const getApprentiDeliverables = async (apprentiId, token) => {
  return apiFetch(`/deliverables/apprenti/${apprentiId}`, { token });
};

// Récupérer un livrable spécifique
export const getDeliverable = async (deliverableId, token) => {
  return apiFetch(`/deliverables/${deliverableId}`, { token });
};

// Créer un nouveau livrable (apprenti)
export const createDeliverable = async (deliverableData, token) => {
  return apiFetch('/deliverables', {
    method: 'POST',
    body: JSON.stringify(deliverableData),
    token
  });
};

// Mettre à jour un livrable
export const updateDeliverable = async (deliverableId, deliverableData, token) => {
  return apiFetch(`/deliverables/${deliverableId}`, {
    method: 'PUT',
    body: JSON.stringify(deliverableData),
    token
  });
};

// Supprimer un livrable
export const deleteDeliverable = async (deliverableId, token) => {
  return apiFetch(`/deliverables/${deliverableId}`, {
    method: 'DELETE',
    token
  });
};

// Soumettre un livrable (passer de brouillon à soumis)
export const submitDeliverable = async (deliverableId, token) => {
  return apiFetch(`/deliverables/${deliverableId}/submit`, {
    method: 'POST',
    token
  });
};;

// Approuver un livrable (MA)
export const approveDeliverable = async (deliverableId, token) => {
  return apiFetch(`/deliverables/${deliverableId}`, {
    method: 'PUT',
    body: JSON.stringify({ status: 'approved' }),
    token
  });
};

// Rejeter un livrable (MA)
export const rejectDeliverable = async (deliverableId, token) => {
  return apiFetch(`/deliverables/${deliverableId}`, {
    method: 'PUT',
    body: JSON.stringify({ status: 'rejected' }),
    token
  });
};

// Remettre un livrable à l'état initial (submitted)
export const resetDeliverable = async (deliverableId, token) => {
  return apiFetch(`/deliverables/${deliverableId}`, {
    method: 'PUT',
    body: JSON.stringify({ status: 'submitted' }),
    token
  });
};
