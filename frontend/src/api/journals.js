import { apiFetch } from './client';

/**
 * Service API pour les journaux de formation (MA1)
 */

// Récupérer mes journaux (apprenti)
export const getMyJournals = async (token) => {
  return apiFetch('/journals/my-journals', { token });
};

// Récupérer les journaux d'un apprenti (MA)
export const getApprentiJournals = async (apprentiId, token) => {
  return apiFetch(`/journals/apprenti/${apprentiId}`, { token });
};

// Récupérer un journal spécifique
export const getJournal = async (journalId, token) => {
  return apiFetch(`/journals/${journalId}`, { token });
};

// Créer un nouveau journal (apprenti)
export const createJournal = async (journalData, token) => {
  return apiFetch('/journals', {
    method: 'POST',
    body: JSON.stringify(journalData),
    token
  });
};

// Mettre à jour un journal
export const updateJournal = async (journalId, journalData, token) => {
  return apiFetch(`/journals/${journalId}`, {
    method: 'PUT',
    body: JSON.stringify(journalData),
    token
  });
};

// Supprimer un journal
export const deleteJournal = async (journalId, token) => {
  return apiFetch(`/journals/${journalId}`, {
    method: 'DELETE',
    token
  });
};

// Soumettre un journal (passer de brouillon à soumis)
export const submitJournal = async (journalId, token) => {
  return apiFetch(`/journals/${journalId}/submit`, {
    method: 'POST',
    token
  });
};
