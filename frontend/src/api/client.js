import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
})

export const chatAPI = {
  send: (message, sessionId, userId = 'analyst') =>
    api.post('/chat/send', { message, session_id: sessionId, user_id: userId }),
  getHistory: (sessionId) =>
    api.get(`/chat/history/${sessionId}`),
}

export const incidentsAPI = {
  list: (params = {}) => api.get('/incidents/', { params }),
  getStats: () => api.get('/incidents/stats'),
  get: (id) => api.get(`/incidents/${id}`),
  updateStatus: (id, status) => api.put(`/incidents/${id}/status`, { status }),
  getEscalations: (id) => api.get(`/incidents/${id}/escalations`),
}

export const auditAPI = {
  getLogs: (params = {}) => api.get('/audit/logs', { params }),
  getStats: () => api.get('/audit/stats'),
}

export const healthAPI = {
  check: () => api.get('/health'),
}

export default api
