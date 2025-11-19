import { apiFetch } from './client';

/**
 * Service API pour les évaluations de compétences (nouveau système)
 * Phase 1: Grille d'évaluation pour Tuteur/MA/RH
 */

// ============================================================================
// ÉVALUATIONS
// ============================================================================

/**
 * Créer une nouvelle évaluation
 * @param {Object} evaluationData - Données de l'évaluation
 * @param {number} evaluationData.competence_template_id - ID du template
 * @param {number} evaluationData.apprenti_id - ID de l'apprenti
 * @param {number} evaluationData.rating - Note (1-5)
 * @param {string} evaluationData.semester - Semestre (S1, S2, S3)
 * @param {string} evaluationData.comments - Commentaires optionnels
 * @param {string} token - Token d'authentification
 * @returns {Promise<Object>} Évaluation créée
 */
export const createEvaluation = async (evaluationData, token) => {
  return apiFetch('/competences/evaluations', {
    method: 'POST',
    body: JSON.stringify(evaluationData),
    token
  });
};

/**
 * Récupérer mes évaluations (en tant qu'évaluateur)
 * @param {string} token - Token d'authentification
 * @returns {Promise<Array>} Liste des évaluations
 */
export const getMyEvaluations = async (token) => {
  return apiFetch('/competences/evaluations/my-evaluations', { token });
};

/**
 * Récupérer une évaluation par ID
 * @param {number} evaluationId - ID de l'évaluation
 * @param {string} token - Token d'authentification
 * @returns {Promise<Object>} Évaluation
 */
export const getEvaluation = async (evaluationId, token) => {
  return apiFetch(`/competences/evaluations/${evaluationId}`, { token });
};

/**
 * Mettre à jour une évaluation
 * @param {number} evaluationId - ID de l'évaluation
 * @param {Object} evaluationData - Données à mettre à jour
 * @param {string} token - Token d'authentification
 * @returns {Promise<Object>} Évaluation mise à jour
 */
export const updateEvaluation = async (evaluationId, evaluationData, token) => {
  return apiFetch(`/competences/evaluations/${evaluationId}`, {
    method: 'PUT',
    body: JSON.stringify(evaluationData),
    token
  });
};

/**
 * Supprimer une évaluation
 * @param {number} evaluationId - ID de l'évaluation
 * @param {string} token - Token d'authentification
 * @returns {Promise<void>}
 */
export const deleteEvaluation = async (evaluationId, token) => {
  return apiFetch(`/competences/evaluations/${evaluationId}`, {
    method: 'DELETE',
    token
  });
};

// ============================================================================
// GRILLE DE COMPÉTENCES
// ============================================================================

/**
 * Récupérer la grille complète de compétences d'un apprenti
 * @param {number} apprentiId - ID de l'apprenti
 * @param {Object} params - Paramètres optionnels
 * @param {string} params.semester - Filtrer par semestre (S1, S2, S3)
 * @param {string} token - Token d'authentification
 * @returns {Promise<Object>} Grille avec templates et évaluations
 * @returns {number} return.apprenti_id - ID de l'apprenti
 * @returns {Array} return.rows - Lignes de la grille (template + évaluations)
 * @returns {Object} return.stats - Statistiques (total, évalués, moyenne)
 */
export const getApprentiGrid = async (apprentiId, params = {}, token) => {
  const queryParams = new URLSearchParams();
  if (params.semester) {
    queryParams.append('semester', params.semester);
  }
  
  const url = `/competences/evaluations/apprenti/${apprentiId}/grid${
    queryParams.toString() ? '?' + queryParams.toString() : ''
  }`;
  
  return apiFetch(url, { token });
};
