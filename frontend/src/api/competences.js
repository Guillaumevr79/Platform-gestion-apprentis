import { apiFetch } from './client';

/**
 * Service API pour les grilles de compétences (MA4)
 * NOTE: Ancien système (deprecated), routes migr ées vers /competences-old
 */

// Créer une évaluation de compétence
export const createCompetence = async (competenceData, token) => {
  return apiFetch('/competences-old', {
    method: 'POST',
    body: JSON.stringify(competenceData),
    token
  });
};

// Récupérer les compétences d'un apprenti
export const getApprentiCompetences = async (apprentiId, token) => {
  return apiFetch(`/competences-old/apprenti/${apprentiId}`, { token });
};

// Récupérer le résumé des compétences d'un apprenti
export const getApprentiCompetencesSummary = async (apprentiId, token) => {
  return apiFetch(`/competences-old/apprenti/${apprentiId}/summary`, { token });
};

// Récupérer mes évaluations (MA)
export const getMyEvaluations = async (token) => {
  return apiFetch('/competences-old/my-evaluations', { token });
};

// Récupérer une compétence spécifique
export const getCompetence = async (competenceId, token) => {
  return apiFetch(`/competences-old/${competenceId}`, { token });
};

// Mettre à jour une compétence
export const updateCompetence = async (competenceId, competenceData, token) => {
  return apiFetch(`/competences-old/${competenceId}`, {
    method: 'PUT',
    body: JSON.stringify(competenceData),
    token
  });
};

// Supprimer une compétence
export const deleteCompetence = async (competenceId, token) => {
  return apiFetch(`/competences-old/${competenceId}`, {
    method: 'DELETE',
    token
  });
};
