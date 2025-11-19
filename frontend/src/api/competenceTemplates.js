import { apiFetch } from './client';

/**
 * Service API pour les templates de compétences (nouveau système)
 * Phase 2: Gestion par la coordinatrice
 */

// ============================================================================
// LECTURE (tous les rôles avec auth)
// ============================================================================

/**
 * Récupérer toutes les catégories de compétences
 * @returns {Promise<string[]>} Liste des catégories
 */
export const getCompetenceCategories = async () => {
  return apiFetch('/competences/templates/categories');
};

/**
 * Lister tous les templates de compétences
 * @param {Object} params - Paramètres de pagination
 * @param {number} params.skip - Nombre d'éléments à sauter
 * @param {number} params.limit - Nombre max d'éléments
 * @param {string} token - Token d'authentification
 * @returns {Promise<Array>} Liste des templates
 */
export const listTemplates = async ({ skip = 0, limit = 100 }, token) => {
  return apiFetch(`/competences/templates?skip=${skip}&limit=${limit}`, { token });
};

/**
 * Lister les templates par catégorie
 * @param {string} category - Catégorie à filtrer
 * @param {string} token - Token d'authentification
 * @returns {Promise<Array>} Liste des templates
 */
export const listTemplatesByCategory = async (category, token) => {
  return apiFetch(`/competences/templates/by-category/${encodeURIComponent(category)}`, { token });
};

/**
 * Lister les templates par semestre
 * @param {string} semester - Semestre (S1, S2, S3)
 * @param {string} token - Token d'authentification
 * @returns {Promise<Array>} Liste des templates
 */
export const listTemplatesBySemester = async (semester, token) => {
  return apiFetch(`/competences/templates/by-semester/${semester}`, { token });
};

/**
 * Récupérer un template par ID
 * @param {number} templateId - ID du template
 * @param {string} token - Token d'authentification
 * @returns {Promise<Object>} Template
 */
export const getTemplate = async (templateId, token) => {
  return apiFetch(`/competences/templates/${templateId}`, { token });
};

// ============================================================================
// ÉCRITURE (coordinatrice uniquement)
// ============================================================================

/**
 * Créer un nouveau template
 * @param {Object} templateData - Données du template
 * @param {string} templateData.name - Nom du template
 * @param {string} templateData.category - Catégorie
 * @param {string} templateData.description - Description
 * @param {number} templateData.display_order - Ordre d'affichage
 * @param {string} templateData.semester - Semestre (S1, S2, S3)
 * @param {boolean} templateData.is_active - Actif ou non
 * @param {string} token - Token d'authentification
 * @returns {Promise<Object>} Template créé
 */
export const createTemplate = async (templateData, token) => {
  return apiFetch('/competences/templates', {
    method: 'POST',
    body: JSON.stringify(templateData),
    token
  });
};

/**
 * Mettre à jour un template
 * @param {number} templateId - ID du template
 * @param {Object} templateData - Données à mettre à jour (partielles)
 * @param {string} token - Token d'authentification
 * @returns {Promise<Object>} Template mis à jour
 */
export const updateTemplate = async (templateId, templateData, token) => {
  return apiFetch(`/competences/templates/${templateId}`, {
    method: 'PUT',
    body: JSON.stringify(templateData),
    token
  });
};

/**
 * Supprimer un template (soft delete)
 * @param {number} templateId - ID du template
 * @param {string} token - Token d'authentification
 * @returns {Promise<void>}
 */
export const deleteTemplate = async (templateId, token) => {
  return apiFetch(`/competences/templates/${templateId}`, {
    method: 'DELETE',
    token
  });
};
