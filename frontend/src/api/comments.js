import { apiFetch } from './client';

/**
 * Service API pour les commentaires (MA3)
 */

// Créer un commentaire
export const createComment = async (commentData, token) => {
  return apiFetch('/comments', {
    method: 'POST',
    body: JSON.stringify(commentData),
    token
  });
};

// Récupérer les commentaires d'un journal
export const getJournalComments = async (journalId, token) => {
  return apiFetch(`/comments/journal/${journalId}`, { token });
};

// Récupérer les commentaires d'un livrable
export const getDeliverableComments = async (deliverableId, token) => {
  return apiFetch(`/comments/deliverable/${deliverableId}`, { token });
};

// Récupérer un commentaire spécifique
export const getComment = async (commentId, token) => {
  return apiFetch(`/comments/${commentId}`, { token });
};

// Mettre à jour un commentaire
export const updateComment = async (commentId, commentData, token) => {
  return apiFetch(`/comments/${commentId}`, {
    method: 'PUT',
    body: JSON.stringify(commentData),
    token
  });
};

// Supprimer un commentaire
export const deleteComment = async (commentId, token) => {
  return apiFetch(`/comments/${commentId}`, {
    method: 'DELETE',
    token
  });
};
