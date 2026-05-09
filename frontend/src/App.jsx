import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageSquare, List, FileText, Wifi, WifiOff, Menu, X } from 'lucide-react'
import Scene3D from './components/Scene3D'
import ChatPanel from './components/ChatPanel'
import Dashboard from './components/Dashboard'
import IncidentFeed from './components/IncidentFeed'
import EscalationAlert from './components/EscalationAlert'
import ThreatMeter from './components/ThreatMeter'
import useStore from './store/useStore'
import { healthAPI, incidentsAPI } from './api/client'

function TopBar({ online }) {
  const { activePanel, setActivePanel } = useStore()

  const tabs = [
    { id: 'chat', icon: MessageSquare, label: 'ARIA CHAT' },
    { id: 'incidents', icon: List, label: 'INCIDENTS' },
    { id: 'audit', icon: FileText, label: 'AUDIT' },
  ]

  return (
    <div className="fixed top-0 left-0 right-0 z-20 glass-panel border-b border-cyan-900/20"
      style={{ borderTop: 'none', borderLeft: 'none', borderRight: 'none' }}>
      <div className="flex items-center h-12 px-4 gap-4">
        {/* Logo */}
        <div className="flex items-center gap-2.5 flex-shrink-0">
          <div className="relative">
            <div className="w-6 h-6 border border-cyan-500/60 rounded flex items-center justify-center">
              <div className="w-3 h-3 border border-cyan-400 rounded-sm rotate-45
                animate-spin" style={{ animationDuration: '8s' }} />
            </div>
            <div className="absolute inset-0 rounded animate-ping opacity-20"
              style={{ border: '1px solid #00d4ff' }} />
          </div>
          <div>
            <div className="text-xs font-display font-black text-glow-cyan tracking-[0.2em]">ARIA</div>
            <div className="text-[8px] text-slate-600 tracking-widest leading-none">SOC ANALYST v1.0</div>
          </div>
        </div>

        {/* Tab nav */}
        <div className="flex items-center gap-1 flex-1">
          {tabs.map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => setActivePanel(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-[10px] font-mono
                uppercase tracking-widest transition-all duration-200
                ${activePanel === id
                  ? 'bg-cyan-900/30 border border-cyan-700/40 text-cyan-400'
                  : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/30'
                }`}
            >
              <Icon size={11} />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        {/* Threat meter */}
        <div className="hidden lg:block">
          <ThreatMeter />
        </div>

        {/* Connection */}
        <div className={`flex items-center gap-1.5 text-[10px] px-2 py-1 rounded flex-shrink-0
          ${online
            ? 'text-green-400 bg-green-900/15 border border-green-900/30'
            : 'text-red-400 bg-red-900/15 border border-red-900/30'
          }`}>
          {online ? <Wifi size={10} /> : <WifiOff size={10} />}
          <span className="hidden sm:inline">{online ? 'CONNECTED' : 'OFFLINE'}</span>
        </div>
      </div>
    </div>
  )
}

function AuditPanel() {
  const { auditLogs, setAuditLogs } = useStore()
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const { default: api } = await import('./api/client')
        const res = await api.get('/audit/logs?limit=50')
        setAuditLogs(res.data)
      } catch {}
      setLoading(false)
    }
    load()
    const t = setInterval(load, 15000)
    return () => clearInterval(t)
  }, [])

  const sevColor = { INFO: '#00aaff', WARNING: '#ffaa00', CRITICAL: '#ff0040' }

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2.5 border-b border-cyan-900/30 flex-shrink-0">
        <div className="text-[10px] font-display font-bold text-cyan-400 tracking-widest">
          AUDIT LOG
          {loading && <span className="ml-2 text-[9px] text-slate-500 animate-pulse">updating...</span>}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {auditLogs.map((log, i) => (
          <div key={i} className="flex items-start gap-2 px-3 py-1.5 border-b border-slate-900/60
            hover:bg-slate-900/20 transition-colors">
            <div className="w-1 h-1 rounded-full flex-shrink-0 mt-1.5"
              style={{ background: sevColor[log.severity] || '#555' }} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-mono text-cyan-600">{log.event_type}</span>
                <span className="text-[9px] text-slate-600">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5 truncate">{log.description}</div>
            </div>
          </div>
        ))}
        {auditLogs.length === 0 && (
          <div className="flex items-center justify-center h-24 text-[11px] text-slate-600">
            No audit events yet
          </div>
        )}
      </div>
    </div>
  )
}

export default function App() {
  const { incidents, setSystemStatus, llmConfigured, activePanel } = useStore()
  const [online, setOnline] = useState(false)

  useEffect(() => {
    const check = async () => {
      try {
        const res = await healthAPI.check()
        setOnline(true)
        setSystemStatus(true, res.data.llm_configured)
      } catch {
        setOnline(false)
        setSystemStatus(false, false)
      }
    }
    check()
    const t = setInterval(check, 30000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="fixed inset-0 overflow-hidden bg-cyber-bg">
      {/* 3D Background */}
      <Scene3D incidents={incidents} />

      {/* Escalation alerts (float above everything) */}
      <EscalationAlert />

      {/* Top navigation */}
      <TopBar online={online} />

      {/* Main content grid */}
      <div className="fixed inset-0 pt-12 pointer-events-none">
        <div className="flex h-full gap-0">

          {/* LEFT SIDEBAR: Dashboard stats */}
          <div className="hidden xl:flex flex-col w-64 h-full p-3 pointer-events-auto">
            <div className="flex-1 glass-panel rounded overflow-hidden overflow-y-auto scrollbar-thin p-3">
              <Dashboard />
            </div>
          </div>

          {/* CENTER: intentionally empty (shows 3D globe) */}
          <div className="flex-1 pointer-events-none" />

          {/* RIGHT PANEL: tabbed content */}
          <div className="flex flex-col w-80 xl:w-96 h-full p-3 pointer-events-auto">
            <AnimatePresence mode="wait">
              {activePanel === 'chat' && (
                <motion.div
                  key="chat"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="flex-1 glass-panel-bright rounded overflow-hidden flex flex-col"
                >
                  <ChatPanel />
                </motion.div>
              )}
              {activePanel === 'incidents' && (
                <motion.div
                  key="incidents"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="flex-1 glass-panel rounded overflow-hidden flex flex-col"
                >
                  <IncidentFeed />
                </motion.div>
              )}
              {activePanel === 'audit' && (
                <motion.div
                  key="audit"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="flex-1 glass-panel rounded overflow-hidden flex flex-col"
                >
                  <AuditPanel />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>
      </div>

      {/* Mobile dashboard (bottom strip) */}
      <div className="xl:hidden fixed bottom-0 left-0 right-0 z-10 glass-panel
        border-t border-cyan-900/20 px-4 py-2 pointer-events-auto">
        <ThreatMeter />
      </div>

      {/* Scanline overlay */}
      <div className="fixed inset-0 pointer-events-none z-30 overflow-hidden opacity-[0.015]"
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,212,255,0.3) 2px, rgba(0,212,255,0.3) 3px)',
          backgroundSize: '100% 3px',
        }}
      />
    </div>
  )
}
