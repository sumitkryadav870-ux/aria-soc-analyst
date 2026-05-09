import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle, CheckCircle, Clock, ChevronRight, RefreshCw } from 'lucide-react'
import useStore from '../store/useStore'
import { incidentsAPI } from '../api/client'

const SEV_CLASSES = {
  CRITICAL: 'badge-critical',
  HIGH: 'badge-high',
  MEDIUM: 'badge-medium',
  LOW: 'badge-low',
  INFO: 'badge-info',
}

const STATUS_COLORS = {
  OPEN: '#00aaff',
  INVESTIGATING: '#ffaa00',
  ESCALATED: '#ff0040',
  RESOLVED: '#00ff88',
}

function timeAgo(dateStr) {
  if (!dateStr) return ''
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

function IncidentCard({ incident, onStatusChange }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className={`rounded border transition-all duration-200 overflow-hidden
        ${incident.escalated
          ? 'border-red-900/60 bg-red-950/20'
          : 'border-slate-800/60 bg-slate-900/30 hover:border-cyan-900/40'
        }`}
      style={incident.escalated ? { animation: 'glowPulse 2s infinite' } : {}}
    >
      <div
        className="flex items-start gap-2 p-2.5 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        {incident.escalated
          ? <AlertTriangle size={12} className="text-red-400 flex-shrink-0 mt-0.5" />
          : <div className="w-3 h-3 rounded-full flex-shrink-0 mt-0.5 border"
              style={{ borderColor: STATUS_COLORS[incident.status] || '#555',
                       background: (STATUS_COLORS[incident.status] || '#555') + '22' }} />
        }

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={SEV_CLASSES[incident.severity] || 'badge-info'}>
              {incident.severity}
            </span>
            {incident.escalated && (
              <span className="badge" style={{
                background: 'rgba(255,0,64,0.15)', border: '1px solid rgba(255,0,64,0.5)', color: '#ff4d6d'
              }}>ESC</span>
            )}
          </div>
          <div className="text-[11px] text-slate-300 mt-1 font-mono truncate">
            {incident.title}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[9px] text-slate-600 flex items-center gap-0.5">
              <Clock size={8} /> {timeAgo(incident.created_at)}
            </span>
            <span className="text-[9px] font-mono" style={{ color: STATUS_COLORS[incident.status] }}>
              {incident.status}
            </span>
            <span className="text-[9px] text-orange-400 font-mono">
              {incident.threat_score?.toFixed(1)}
            </span>
          </div>
        </div>

        <ChevronRight size={10} className={`text-slate-600 flex-shrink-0 mt-1 transition-transform ${expanded ? 'rotate-90' : ''}`} />
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-slate-800/60 px-2.5 pb-2.5 pt-2 space-y-2"
          >
            {incident.mitre_tactics?.length > 0 && (
              <div>
                <div className="text-[9px] text-slate-600 uppercase mb-1">MITRE Tactics</div>
                <div className="flex flex-wrap gap-1">
                  {incident.mitre_tactics.map((t, i) => (
                    <span key={i} className="text-[9px] px-1.5 py-0.5 rounded
                      bg-yellow-950/30 border border-yellow-900/40 text-yellow-400">{t}</span>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="text-[9px] text-slate-600 uppercase mb-1">Update Status</div>
              <div className="flex gap-1.5 flex-wrap">
                {['INVESTIGATING', 'RESOLVED'].map((s) => (
                  <button
                    key={s}
                    onClick={() => onStatusChange(incident.id, s)}
                    className="text-[9px] px-2 py-0.5 rounded border transition-all duration-150
                      border-slate-700/60 text-slate-400 hover:border-cyan-700/60 hover:text-cyan-300"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function IncidentFeed() {
  const { incidents, setIncidents } = useStore()
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState('ALL')

  const loadIncidents = async () => {
    setLoading(true)
    try {
      const res = await incidentsAPI.list({ limit: 30 })
      setIncidents(res.data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => {
    loadIncidents()
    const t = setInterval(loadIncidents, 8000)
    return () => clearInterval(t)
  }, [])

  const handleStatusChange = async (id, status) => {
    try {
      await incidentsAPI.updateStatus(id, status)
      await loadIncidents()
    } catch {}
  }

  const filtered = filter === 'ALL'
    ? incidents
    : filter === 'ESCALATED'
    ? incidents.filter((i) => i.escalated)
    : incidents.filter((i) => i.severity === filter)

  const tabs = ['ALL', 'CRITICAL', 'HIGH', 'ESCALATED']

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-cyan-900/30 flex-shrink-0">
        <div className="text-[10px] font-display font-bold text-cyan-400 tracking-widest">
          INCIDENTS
          <span className="ml-2 text-[9px] text-slate-500 font-mono normal-case">
            ({filtered.length})
          </span>
        </div>
        <button onClick={loadIncidents} className="text-slate-500 hover:text-cyan-400 transition-colors">
          <RefreshCw size={11} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="flex gap-1 px-2 py-2 border-b border-slate-900/60 flex-shrink-0">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`text-[9px] px-2 py-0.5 rounded uppercase tracking-wider transition-all duration-150
              ${filter === t
                ? 'bg-cyan-900/40 border border-cyan-700/50 text-cyan-400'
                : 'text-slate-600 hover:text-slate-400'
              }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1.5 scrollbar-thin">
        <AnimatePresence>
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-24 text-slate-600">
              <CheckCircle size={20} className="mb-1 opacity-30" />
              <span className="text-[10px]">No incidents</span>
            </div>
          ) : (
            filtered.map((inc) => (
              <IncidentCard key={inc.id} incident={inc} onStatusChange={handleStatusChange} />
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
