import { apiFetch } from './client'

/**
 * Évaluations API
 */
export const getEvaluation = async (evaluationId, token) => {
  return apiFetch(`/evaluations/${evaluationId}`, { token })
}

export const getApprentiEvaluations = async (apprentiId, token, skip = 0, limit = 50) => {
  const params = new URLSearchParams({ skip, limit })
  return apiFetch(`/evaluations/apprenti/${apprentiId}?${params}`, { token })
}

export const getMAEvaluations = async (maId, token, skip = 0, limit = 50) => {
  const params = new URLSearchParams({ skip, limit })
  return apiFetch(`/evaluations/ma/${maId}?${params}`, { token })
}

export const getDeliverableEvaluations = async (deliverableId, token) => {
  return apiFetch(`/evaluations/deliverable/${deliverableId}`, { token })
}

export const getJournalEvaluations = async (journalId, token) => {
  return apiFetch(`/evaluations/journal/${journalId}`, { token })
}

export const createEvaluation = async (data, token) => {
  return apiFetch('/evaluations/', {
    method: 'POST',
    body: JSON.stringify(data),
    token
  })
}

export const updateEvaluation = async (evaluationId, data, token) => {
  return apiFetch(`/evaluations/${evaluationId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
    token
  })
}

export const deleteEvaluation = async (evaluationId, token) => {
  return apiFetch(`/evaluations/${evaluationId}`, {
    method: 'DELETE',
    token
  })
}

export const getAllEvaluations = async (token, skip = 0, limit = 100, apprentiId = null, minScore = null, maxScore = null) => {
  const params = new URLSearchParams()
  params.append('skip', skip)
  params.append('limit', limit)
  if (apprentiId) params.append('apprenti_id', apprentiId)
  if (minScore !== null) params.append('min_score', minScore)
  if (maxScore !== null) params.append('max_score', maxScore)
  return apiFetch(`/evaluations/admin/all?${params}`, { token })
}

/**
 * Notifications API
 */
export const getNotifications = async (token, skip = 0, limit = 50, unreadOnly = false) => {
  const params = new URLSearchParams({ skip, limit, unread_only: unreadOnly })
  return apiFetch(`/notifications/?${params}`, { token })
}

export const getUnreadCount = async (token) => {
  return apiFetch('/notifications/unread-count', { token })
}

export const markNotificationAsRead = async (notificationId, token) => {
  return apiFetch(`/notifications/${notificationId}/read`, {
    method: 'POST',
    token
  })
}

export const markAllNotificationsAsRead = async (token) => {
  return apiFetch('/notifications/read-all', {
    method: 'POST',
    token
  })
}

export const deleteNotification = async (notificationId, token) => {
  return apiFetch(`/notifications/${notificationId}`, {
    method: 'DELETE',
    token
  })
}

