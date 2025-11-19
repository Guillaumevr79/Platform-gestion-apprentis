import { apiFetch } from './client';

/**
 * Service API pour le calendrier école (MA5)
 */

// Créer un événement
export const createCalendarEvent = async (eventData, token) => {
  return apiFetch('/calendar', {
    method: 'POST',
    body: JSON.stringify(eventData),
    token
  });
};

// Rechercher des événements par période
export const searchCalendarEvents = async (startDate, endDate, apprentiId = null, token) => {
  return apiFetch('/calendar/search', {
    method: 'POST',
    body: JSON.stringify({
      start_date: startDate,
      end_date: endDate,
      apprenti_id: apprentiId
    }),
    token
  });
};

// Récupérer mes événements
export const getMyEvents = async (token) => {
  return apiFetch('/calendar/my-events', { token });
};

// Récupérer les événements d'un apprenti
export const getApprentiEvents = async (apprentiId, token) => {
  return apiFetch(`/calendar/apprenti/${apprentiId}`, { token });
};

// Récupérer un événement spécifique
export const getCalendarEvent = async (eventId, token) => {
  return apiFetch(`/calendar/${eventId}`, { token });
};

// Mettre à jour un événement
export const updateCalendarEvent = async (eventId, eventData, token) => {
  return apiFetch(`/calendar/${eventId}`, {
    method: 'PUT',
    body: JSON.stringify(eventData),
    token
  });
};

// Supprimer un événement
export const deleteCalendarEvent = async (eventId, token) => {
  return apiFetch(`/calendar/${eventId}`, {
    method: 'DELETE',
    token
  });
};
