import { baseAPI } from './index'

export const evaluationsAPI = {
  // Create evaluation
  create: async (evaluationData) => {
    return baseAPI.post('/evaluations/', evaluationData)
  },

  // Get single evaluation
  getById: async (evaluationId) => {
    return baseAPI.get(`/evaluations/${evaluationId}`)
  },

  // Get apprenti evaluations
  getByApprenti: async (apprentiId, skip = 0, limit = 50) => {
    return baseAPI.get(`/evaluations/apprenti/${apprentiId}`, {
      params: { skip, limit }
    })
  },

  // Get MA evaluations
  getByMA: async (maId, skip = 0, limit = 50) => {
    return baseAPI.get(`/evaluations/ma/${maId}`, {
      params: { skip, limit }
    })
  },

  // Get deliverable evaluations
  getByDeliverable: async (deliverableId) => {
    return baseAPI.get(`/evaluations/deliverable/${deliverableId}`)
  },

  // Get journal evaluations
  getByJournal: async (journalId) => {
    return baseAPI.get(`/evaluations/journal/${journalId}`)
  },

  // Update evaluation
  update: async (evaluationId, data) => {
    return baseAPI.put(`/evaluations/${evaluationId}`, data)
  },

  // Delete evaluation
  delete: async (evaluationId) => {
    return baseAPI.delete(`/evaluations/${evaluationId}`)
  }
}

export const notificationsAPI = {
  // Get user notifications
  getAll: async (skip = 0, limit = 50, unreadOnly = false) => {
    return baseAPI.get('/notifications/', {
      params: { skip, limit, unread_only: unreadOnly }
    })
  },

  // Get unread count
  getUnreadCount: async () => {
    return baseAPI.get('/notifications/unread-count')
  },

  // Mark as read
  markAsRead: async (notificationId) => {
    return baseAPI.post(`/notifications/${notificationId}/read`)
  },

  // Mark all as read
  markAllAsRead: async () => {
    return baseAPI.post('/notifications/read-all')
  },

  // Delete notification
  delete: async (notificationId) => {
    return baseAPI.delete(`/notifications/${notificationId}`)
  }
}
