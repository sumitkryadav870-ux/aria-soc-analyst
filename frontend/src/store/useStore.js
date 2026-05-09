import { create } from 'zustand'

const useStore = create((set, get) => ({
  // Session
  sessionId: null,
  setSessionId: (id) => set({ sessionId: id }),

  // Chat
  messages: [],
  isTyping: false,
  addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  setTyping: (v) => set({ isTyping: v }),
  clearMessages: () => set({ messages: [], sessionId: null }),

  // Incidents
  incidents: [],
  incidentStats: null,
  setIncidents: (incidents) => set({ incidents }),
  setIncidentStats: (stats) => set({ incidentStats: stats }),
  addIncident: (incident) =>
    set((s) => ({ incidents: [incident, ...s.incidents].slice(0, 100) })),

  // Escalation alert queue
  escalationAlerts: [],
  addEscalation: (esc) =>
    set((s) => ({ escalationAlerts: [...s.escalationAlerts, { ...esc, id: Date.now() }] })),
  dismissEscalation: (id) =>
    set((s) => ({ escalationAlerts: s.escalationAlerts.filter((e) => e.id !== id) })),

  // System status
  systemOnline: false,
  llmConfigured: false,
  setSystemStatus: (online, llm) => set({ systemOnline: online, llmConfigured: llm }),

  // Threat meter (latest threat score)
  latestThreatScore: 0,
  setLatestThreatScore: (score) => set({ latestThreatScore: score }),

  // Audit logs
  auditLogs: [],
  setAuditLogs: (logs) => set({ auditLogs: logs }),

  // Active panel: 'chat' | 'incidents' | 'audit'
  activePanel: 'chat',
  setActivePanel: (panel) => set({ activePanel: panel }),
}))

export default useStore
